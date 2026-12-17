import crypto from 'node:crypto'
import pkg from 'jsonwebtoken'
import env from '../../../config/envConfig.js'
import eh from '../../utils/errorHandler.js'

const { decode, verify } = pkg

const JWKS_TTL_MS = 10 * 60 * 1000
let jwksCache = {
  domain: null,
  keys: [],
  expiresAt: 0
}

const clearJwksCache = () => {
  jwksCache = { domain: null, keys: [], expiresAt: 0 }
}

const normalizeDomain = (domain) => {
  return String(domain || '')
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
}

const fetchJwksKeys = async (domain, forceRefresh = false) => {
  const now = Date.now()
  if (
    !forceRefresh &&
    jwksCache.domain === domain &&
    jwksCache.keys.length > 0 &&
    now < jwksCache.expiresAt
  ) {
    return jwksCache.keys
  }

  const response = await fetch(`https://${domain}/.well-known/jwks.json`)
  if (!response.ok) {
    eh.throwError('No se pudo obtener JWKS de Auth0', 502)
  }

  const data = await response.json()
  const keys = Array.isArray(data?.keys) ? data.keys : []
  jwksCache = {
    domain,
    keys,
    expiresAt: now + JWKS_TTL_MS
  }

  return keys
}

const verifyAuth0IdToken = async (idToken) => {
  if (!idToken || typeof idToken !== 'string') {
    eh.throwError('idToken de Auth0 requerido', 400)
  }

  const domain = normalizeDomain(env.Auth0Domain)
  const clientId = env.Auth0ClientId

  if (!domain || !clientId) {
    eh.throwError('AUTH0_DOMAIN y AUTH0_CLIENT_ID no están configurados', 503)
  }

  const decodedComplete = decode(idToken, { complete: true })
  if (!decodedComplete || !decodedComplete.header) {
    eh.throwError('Token de Auth0 inválido', 401)
  }

  const { alg, kid } = decodedComplete.header
  if (alg !== 'RS256' || !kid) {
    eh.throwError('Token de Auth0 no soportado', 401)
  }

  let keys = await fetchJwksKeys(domain, false)
  let matchingKey = keys.find((key) => key.kid === kid)

  if (!matchingKey) {
    keys = await fetchJwksKeys(domain, true)
    matchingKey = keys.find((key) => key.kid === kid)
  }

  if (!matchingKey) {
    eh.throwError('Clave pública de Auth0 no encontrada', 401)
  }

  let payload
  try {
    const publicKey = crypto.createPublicKey({ key: matchingKey, format: 'jwk' })
    payload = verify(idToken, publicKey, {
      algorithms: ['RS256'],
      issuer: `https://${domain}/`,
      audience: clientId
    })
  } catch (err) {
    eh.throwError('Token de Auth0 inválido o expirado', 401)
  }

  if (!payload?.sub || !payload?.email) {
    eh.throwError('El token de Auth0 no contiene email o sub', 400)
  }

  return {
    sub: payload.sub,
    email: payload.email,
    nickname: payload.nickname ?? '',
    given_name: payload.given_name ?? payload.name ?? '',
    picture: payload.picture ?? null
  }
}

export {
  verifyAuth0IdToken,
  clearJwksCache
}

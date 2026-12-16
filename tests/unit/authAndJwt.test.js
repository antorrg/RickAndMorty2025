import crypto from 'node:crypto'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import pkg from 'jsonwebtoken'
import env from '../../src/config/envConfig.js'
import {
  generateToken,
  verifyToken,
  checkRole,
  setAuthCookie,
  clearAuthCookie,
  parseCookies,
  verifyAuth0IdToken,
  clearJwksCache
} from '../../src/shared/auth/index.js'

const { sign } = pkg

const createRes = () => {
  const res = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  res.cookie = vi.fn().mockReturnValue(res)
  res.clearCookie = vi.fn().mockReturnValue(res)
  return res
}

describe('JWT & Role Middlewares (shared/auth)', () => {
  let originalSecret
  let originalAuth0Domain
  let originalAuth0ClientId

  beforeEach(() => {
    originalSecret = env.SecretKey
    originalAuth0Domain = env.Auth0Domain
    originalAuth0ClientId = env.Auth0ClientId
    env.SecretKey = 'unit-test-secret-key'
    clearJwksCache()
  })

  afterEach(() => {
    env.SecretKey = originalSecret
    env.Auth0Domain = originalAuth0Domain
    env.Auth0ClientId = originalAuth0ClientId
    vi.restoreAllMocks()
  })

  describe('generateToken + verifyToken', () => {
    it('rechaza con 401 si no se envía token', () => {
      const req = { headers: {} }
      const res = createRes()
      const next = vi.fn()

      verifyToken(req, res, next)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(next).not.toHaveBeenCalled()
    })

    it('rechaza con 401 si el token es inválido', () => {
      const req = { headers: { authorization: 'Bearer token-invalido' } }
      const res = createRes()
      const next = vi.fn()

      verifyToken(req, res, next)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({ error: 'Token inválido.' })
      expect(next).not.toHaveBeenCalled()
    })

    it('rechaza con 401 si el token está expirado', () => {
      const expiredToken = sign({ userId: 'u-1', email: 'a@b.com', role: 1 }, env.SecretKey, { expiresIn: -10 })
      const req = { headers: { 'x-access-token': expiredToken } }
      const res = createRes()
      const next = vi.fn()

      verifyToken(req, res, next)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(res.json).toHaveBeenCalledWith({ error: 'Token expirado.' })
      expect(next).not.toHaveBeenCalled()
    })

    it('acepta Bearer token válido y popula req.user y req.userInfo correctamente', () => {
      const token = generateToken({ id: 'uuid-admin-1', email: 'admin@test.com', role: 0 })
      const req = { headers: { authorization: `Bearer ${token}` } }
      const res = createRes()
      const next = vi.fn()

      verifyToken(req, res, next)

      expect(next).toHaveBeenCalledOnce()
      expect(req.user.userId).toBe('uuid-admin-1')
      expect(req.userInfo).toEqual({ userId: 'uuid-admin-1', userRole: 0 })
    })

    it('acepta JWT desde cookie HttpOnly (gw_session) y soporta setAuthCookie/clearAuthCookie', () => {
      const token = generateToken({ id: 'uuid-cookie-1', email: 'cookie@test.com', role: 1 })
      const res = createRes()
      setAuthCookie(res, token)
      expect(res.cookie).toHaveBeenCalledWith(
        'gw_session',
        token,
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
      )

      const req = { headers: { cookie: `other=1; gw_session=${encodeURIComponent(token)}` } }
      const next = vi.fn()
      verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      expect(req.userInfo).toEqual({ userId: 'uuid-cookie-1', userRole: 1 })
      expect(parseCookies(req.headers.cookie).gw_session).toBe(token)

      clearAuthCookie(res)
      expect(res.clearCookie).toHaveBeenCalledWith(
        'gw_session',
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
      )
    })
  })

  describe('verifyAuth0IdToken (JWKS RS256)', () => {
    it('verifica criptográficamente un id_token RS256 firmado con la JWK de Auth0', async () => {
      env.Auth0Domain = 'example.us.auth0.com'
      env.Auth0ClientId = 'client-123'

      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
      const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-kid-1', use: 'sig', alg: 'RS256' }

      const idToken = sign(
        {
          sub: 'google-oauth2|999',
          email: 'auth0user@test.com',
          nickname: 'auth0nick',
          given_name: 'Auth0 User',
          picture: 'https://img.example.com/a.png'
        },
        privateKey,
        {
          algorithm: 'RS256',
          keyid: 'test-kid-1',
          issuer: 'https://example.us.auth0.com/',
          audience: 'client-123',
          expiresIn: '1h'
        }
      )

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ keys: [publicJwk] })
      })

      const verified = await verifyAuth0IdToken(idToken)
      expect(verified).toEqual({
        sub: 'google-oauth2|999',
        email: 'auth0user@test.com',
        nickname: 'auth0nick',
        given_name: 'Auth0 User',
        picture: 'https://img.example.com/a.png'
      })
    })

    it('rechaza con 401 si el id_token tiene firma o audience inválidos', async () => {
      env.Auth0Domain = 'example.us.auth0.com'
      env.Auth0ClientId = 'client-123'

      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
      const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test-kid-2', use: 'sig', alg: 'RS256' }

      const badAudienceToken = sign(
        { sub: 'auth0|1', email: 'a@b.com' },
        privateKey,
        {
          algorithm: 'RS256',
          keyid: 'test-kid-2',
          issuer: 'https://example.us.auth0.com/',
          audience: 'wrong-client',
          expiresIn: '1h'
        }
      )

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ keys: [publicJwk] })
      })

      await expect(verifyAuth0IdToken(badAudienceToken)).rejects.toMatchObject({ status: 401 })
    })
  })

  describe('checkRole', () => {
    it('rechaza con 401 si falta req.userInfo', () => {
      const req = {}
      const res = createRes()
      const next = vi.fn()

      checkRole([0, 2])(req, res, next)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(next).not.toHaveBeenCalled()
    })

    it('rechaza con 403 si el rol del usuario no está permitido', () => {
      const req = { userInfo: { userId: 'u-1', userRole: 1 } }
      const res = createRes()
      const next = vi.fn()

      checkRole([0, 2])(req, res, next)

      expect(res.status).toHaveBeenCalledWith(403)
      expect(next).not.toHaveBeenCalled()
    })

    it('permite pasar si el rol del usuario está incluido en allowedRoles', () => {
      const req = { userInfo: { userId: 'u-admin', userRole: 0 } }
      const res = createRes()
      const next = vi.fn()

      checkRole([0, 2])(req, res, next)

      expect(next).toHaveBeenCalledOnce()
      expect(res.status).not.toHaveBeenCalled()
    })
  })
})

import crypto from 'node:crypto'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import pkg from 'jsonwebtoken'
import env from '../../src/config/envConfig.js'
import Auth from '../../src/shared/auth/Auth.js'

const { sign } = pkg

const createRes = () => {
  const res = {}
  res.cookie = vi.fn().mockReturnValue(res)
  res.clearCookie = vi.fn().mockReturnValue(res)
  return res
}

describe('Auth static class (shared/auth/Auth.js)', () => {
  let originalSecret
  let originalAuth0Domain
  let originalAuth0ClientId

  beforeEach(() => {
    originalSecret = env.SecretKey
    originalAuth0Domain = env.Auth0Domain
    originalAuth0ClientId = env.Auth0ClientId
    env.SecretKey = 'unit-test-secret-key'
    Auth.clearJwksCache()
  })

  afterEach(() => {
    env.SecretKey = originalSecret
    env.Auth0Domain = originalAuth0Domain
    env.Auth0ClientId = originalAuth0ClientId
    vi.restoreAllMocks()
  })

  describe('Auth.generateToken + Auth.verifyToken', () => {
    it('delega error 401 a next si no se envía token', () => {
      const req = { headers: {} }
      const next = vi.fn()

      Auth.verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      const err = next.mock.calls[0][0]
      expect(err).toBeInstanceOf(Error)
      expect(err.status).toBe(401)
    })

    it('delega error 401 a next si el token es inválido', () => {
      const req = { headers: { authorization: 'Bearer token-invalido' } }
      const next = vi.fn()

      Auth.verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      const err = next.mock.calls[0][0]
      expect(err.status).toBe(401)
      expect(err.message).toBe('Token inválido.')
    })

    it('delega error 401 a next si el token está expirado', () => {
      const expiredToken = sign({ userId: 'u-1', email: 'a@b.com', role: 1 }, env.SecretKey, { expiresIn: -10 })
      const req = { headers: { 'x-access-token': expiredToken } }
      const next = vi.fn()

      Auth.verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      const err = next.mock.calls[0][0]
      expect(err.status).toBe(401)
      expect(err.message).toBe('Token expirado.')
    })

    it('acepta Bearer token válido y popula req.user y req.userInfo correctamente', () => {
      const token = Auth.generateToken({ id: 'uuid-admin-1', email: 'admin@test.com', role: 0 })
      const req = { headers: { authorization: `Bearer ${token}` } }
      const next = vi.fn()

      Auth.verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledWith()
      expect(req.user.userId).toBe('uuid-admin-1')
      expect(req.userInfo).toEqual({ userId: 'uuid-admin-1', userRole: 0 })
    })

    it('acepta JWT desde cookie HttpOnly (gw_session) y soporta setCookie/clearCookie', () => {
      const token = Auth.generateToken({ id: 'uuid-cookie-1', email: 'cookie@test.com', role: 1 })
      const res = createRes()
      Auth.setCookie(res, token)
      expect(res.cookie).toHaveBeenCalledWith(
        'gw_session',
        token,
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
      )

      const req = { headers: { cookie: `other=1; gw_session=${encodeURIComponent(token)}` } }
      const next = vi.fn()
      Auth.verifyToken(req, createRes(), next)

      expect(next).toHaveBeenCalledWith()
      expect(req.userInfo).toEqual({ userId: 'uuid-cookie-1', userRole: 1 })
      expect(Auth.parseCookies(req.headers.cookie).gw_session).toBe(token)

      Auth.clearCookie(res)
      expect(res.clearCookie).toHaveBeenCalledWith(
        'gw_session',
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
      )
    })
  })

  describe('Auth.verifyAuth0IdToken (JWKS RS256)', () => {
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

      const verified = await Auth.verifyAuth0IdToken(idToken)
      expect(verified).toEqual({
        sub: 'google-oauth2|999',
        email: 'auth0user@test.com',
        nickname: 'auth0nick',
        given_name: 'Auth0 User',
        picture: 'https://img.example.com/a.png'
      })
    })

    it('rechaza con 401 si el id_token tiene audience inválido', async () => {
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

      await expect(Auth.verifyAuth0IdToken(badAudienceToken)).rejects.toMatchObject({ status: 401 })
    })
  })

  describe('Auth.checkRole', () => {
    it('delega 401 a next si falta req.userInfo', () => {
      const next = vi.fn()

      Auth.checkRole([0, 2])({}, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      expect(next.mock.calls[0][0].status).toBe(401)
    })

    it('delega 403 a next si el rol del usuario no está permitido', () => {
      const req = { userInfo: { userId: 'u-1', userRole: 1 } }
      const next = vi.fn()

      Auth.checkRole([0, 2])(req, createRes(), next)

      expect(next).toHaveBeenCalledOnce()
      expect(next.mock.calls[0][0].status).toBe(403)
    })

    it('permite pasar si el rol del usuario está incluido en allowedRoles', () => {
      const req = { userInfo: { userId: 'u-admin', userRole: 0 } }
      const next = vi.fn()

      Auth.checkRole([0, 2])(req, createRes(), next)

      expect(next).toHaveBeenCalledWith()
    })
  })
})

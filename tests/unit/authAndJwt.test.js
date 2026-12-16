import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import pkg from 'jsonwebtoken'
import env from '../../src/config/envConfig.js'
import { generateToken, verifyToken, checkRole } from '../../src/shared/auth/index.js'

const { sign } = pkg

const createRes = () => {
  const res = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}

describe('JWT & Role Middlewares (shared/auth)', () => {
  let originalSecret

  beforeEach(() => {
    originalSecret = env.SecretKey
    env.SecretKey = 'unit-test-secret-key'
  })

  afterEach(() => {
    env.SecretKey = originalSecret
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

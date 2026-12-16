import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import env from '../../src/config/envConfig.js'
import { User } from '../../src/config/database.js'
import PasswordHandler from '../../src/shared/utils/passwordHandler.js'
import {
  validUserCreate,
  validUserLog,
  validUserSu,
  verifyUsPas,
  verifyDoNotDel
} from '../../src/shared/auth/index.js'

const createRes = () => {
  const res = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}

describe('superUserGuards & user validators (shared/auth)', () => {
  let originalSuperUser
  let originalEnvUser

  beforeEach(() => {
    originalSuperUser = env.SuperUser
    originalEnvUser = env.User
    env.SuperUser = 'su-secret-token'
    env.User = 'admin1@test.com, admin2@test.com'
  })

  afterEach(() => {
    env.SuperUser = originalSuperUser
    env.User = originalEnvUser
    vi.restoreAllMocks()
  })

  describe('validUserCreate', () => {
    it('falla con 400 si falta email o el formato es inválido', async () => {
      const res1 = createRes()
      const next = vi.fn()
      await validUserCreate({ body: {} }, res1, next)
      expect(res1.status).toHaveBeenCalledWith(400)

      const res2 = createRes()
      await validUserCreate({ body: { email: 'no-es-email', password: '123' } }, res2, next)
      expect(res2.status).toHaveBeenCalledWith(400)
      expect(next).not.toHaveBeenCalled()
    })

    it('falla con 400 si faltan tanto password como sub', async () => {
      const res = createRes()
      const next = vi.fn()
      await validUserCreate({ body: { email: 'user@test.com' } }, res, next)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(next).not.toHaveBeenCalled()
    })

    it('hashea el password usando PasswordHandler y llama next cuando es válido', async () => {
      const req = { body: { email: 'user@test.com', password: 'plainPassword123' } }
      const res = createRes()
      const next = vi.fn()

      await validUserCreate(req, res, next)

      expect(next).toHaveBeenCalledOnce()
      expect(req.body.password).not.toBe('plainPassword123')
      expect(await PasswordHandler.compare('plainPassword123', req.body.password)).toBe(true)
    })
  })

  describe('validUserLog', () => {
    it('valida email y password requeridos', () => {
      const res = createRes()
      const next = vi.fn()
      validUserLog({ body: { email: 'user@test.com' } }, res, next)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(next).not.toHaveBeenCalled()

      validUserLog({ body: { email: 'user@test.com', password: 'secret' } }, createRes(), next)
      expect(next).toHaveBeenCalledOnce()
    })
  })

  describe('validUserSu', () => {
    it('rechaza con 401 sin token y 403 con token incorrecto', () => {
      const next = vi.fn()
      const res401 = createRes()
      validUserSu({ headers: {} }, res401, next)
      expect(res401.status).toHaveBeenCalledWith(401)

      const res403 = createRes()
      validUserSu({ headers: { 'x-access-token': 'wrong' } }, res403, next)
      expect(res403.status).toHaveBeenCalledWith(403)
      expect(next).not.toHaveBeenCalled()
    })

    it('permite pasar con el token correcto', () => {
      const next = vi.fn()
      validUserSu({ headers: { 'x-access-token': 'su-secret-token' } }, createRes(), next)
      expect(next).toHaveBeenCalledOnce()
    })
  })

  describe('verifyUsPas & verifyDoNotDel (protección de ambos superusuarios)', () => {
    it('bloquea el borrado tanto del primer como del segundo superusuario', async () => {
      vi.spyOn(User, 'findOne').mockImplementation(async ({ where }) => {
        if (where.email === 'admin1@test.com') return { id: 'su-id-1' }
        if (where.email === 'admin2@test.com') return { id: 'su-id-2' }
        return null
      })

      const res1 = createRes()
      const next1 = vi.fn()
      await verifyDoNotDel({ params: { id: 'su-id-1' } }, res1, next1)
      expect(res1.status).toHaveBeenCalledWith(403)
      expect(next1).not.toHaveBeenCalled()

      const res2 = createRes()
      const next2 = vi.fn()
      await verifyDoNotDel({ params: { id: 'su-id-2' } }, res2, next2)
      expect(res2.status).toHaveBeenCalledWith(403)
      expect(next2).not.toHaveBeenCalled()

      const resRegular = createRes()
      const nextRegular = vi.fn()
      await verifyDoNotDel({ params: { id: 'regular-user-id' } }, resRegular, nextRegular)
      expect(nextRegular).toHaveBeenCalledOnce()
    })

    it('bloquea cambio de password a superusuarios pero no crashea si findOne devuelve null', async () => {
      vi.spyOn(User, 'findOne').mockImplementation(async ({ where }) => {
        if (where.email === 'admin2@test.com') return { id: 'su-id-2' }
        return null
      })

      const resBlocked = createRes()
      const nextBlocked = vi.fn()
      await verifyUsPas({ params: { id: 'su-id-2' }, body: { password: 'new' } }, resBlocked, nextBlocked)
      expect(resBlocked.status).toHaveBeenCalledWith(403)
      expect(nextBlocked).not.toHaveBeenCalled()

      const resAllowed = createRes()
      const nextAllowed = vi.fn()
      await verifyUsPas({ params: { id: 'su-id-2' }, body: { nickname: 'newNick' } }, resAllowed, nextAllowed)
      expect(nextAllowed).toHaveBeenCalledOnce()
    })
  })
})

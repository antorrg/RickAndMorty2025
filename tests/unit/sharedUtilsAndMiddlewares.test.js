import { describe, it, expect, vi } from 'vitest'
import BaseRepository from '../../src/shared/repositories/BaseRepository.js'
import PasswordHandler from '../../src/shared/utils/passwordHandler.js'
import UuidHandler from '../../src/shared/utils/uuidHandler.js'
import { responder } from '../../src/shared/utils/responder.js'

describe('BaseRepository, PasswordHandler, UuidHandler y responder', () => {
  describe('BaseRepository', () => {
    it('delega métodos ORM comunes y ejecuta softDelete correctamente', async () => {
      const updateMock = vi.fn().mockResolvedValue(undefined)
      const fakeModel = {
        findByPk: vi.fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 2, deleteAt: true })
          .mockResolvedValueOnce({ id: 3, deleteAt: false, update: updateMock }),
        findAll: vi.fn().mockResolvedValue([{ id: 1 }]),
        create: vi.fn().mockResolvedValue({ id: 10 })
      }

      const repo = new BaseRepository(fakeModel)

      expect(await repo.findAll({ where: { deleteAt: false } })).toEqual([{ id: 1 }])
      expect(await repo.create({ name: 'RPG' })).toEqual({ id: 10 })

      expect((await repo.softDelete(1)).status).toBe('not_found')
      expect((await repo.softDelete(2)).status).toBe('already_deleted')
      expect((await repo.softDelete(3)).status).toBe('deleted')
      expect(updateMock).toHaveBeenCalledWith({ deleteAt: true })
    })
  })

  describe('PasswordHandler, UuidHandler y responder', () => {
    it('PasswordHandler hashea, compara y retorna false ante null sin crashear', async () => {
      const hashed = await PasswordHandler.hash('Secret123!')
      expect(await PasswordHandler.compare('Secret123!', hashed)).toBe(true)
      expect(await PasswordHandler.compare('Wrong', hashed)).toBe(false)
      expect(await PasswordHandler.compare('Secret123!', null)).toBe(false)
    })

    it('UuidHandler genera y valida UUIDs v4', () => {
      const id = UuidHandler.generate()
      expect(UuidHandler.isValid(id)).toBe(true)
      expect(UuidHandler.isValid('no-es-uuid')).toBe(false)
      expect(UuidHandler.isValid(null)).toBe(false)
    })

    it('responder envía status y JSON de forma consistente', () => {
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
      }
      responder(res, 200, { ok: true })
      expect(res.status).toHaveBeenCalledWith(200)
      expect(res.json).toHaveBeenCalledWith({ ok: true })
    })
  })
})

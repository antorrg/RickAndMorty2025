import { describe, it, expect, vi } from 'vitest'
import BaseRepository from '../../src/shared/repositories/BaseRepository.js'
import PasswordHandler from '../../src/shared/utils/passwordHandler.js'
import UuidHandler from '../../src/shared/utils/uuidHandler.js'
import MiddlewareHandler from '../../src/shared/middlewares/MiddlewareHandler.js'

describe('BaseRepository, PasswordHandler, UuidHandler y MiddlewareHandler', () => {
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

  describe('PasswordHandler & UuidHandler', () => {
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
  })

  describe('MiddlewareHandler', () => {
    it('validateFieldsWithItems llama a next solo una vez si falta un campo en un item', () => {
      const mw = MiddlewareHandler.validateFieldsWithItems(
        [{ name: 'userID', type: 'string' }],
        [{ name: 'id', type: 'string' }, { name: 'quantity', type: 'int' }],
        'items'
      )

      const req = {
        body: {
          userID: 'u-1',
          items: [{ id: 'g-1' }] // falta quantity
        }
      }
      const next = vi.fn()

      mw(req, {}, next)

      expect(next).toHaveBeenCalledTimes(1)
      expect(next.mock.calls[0][0]).toBeInstanceOf(Error)
      expect(next.mock.calls[0][0].status).toBe(400)
    })

    it('middUuid valida UUIDs en req.params usando UuidHandler', () => {
      const mw = MiddlewareHandler.middUuid('id')
      const nextBad = vi.fn()
      mw({ params: { id: 'invalid' } }, {}, nextBad)
      expect(nextBad.mock.calls[0][0]).toBeInstanceOf(Error)

      const nextOk = vi.fn()
      mw({ params: { id: UuidHandler.generate() } }, {}, nextOk)
      expect(nextOk).toHaveBeenCalledWith()
    })
  })
})

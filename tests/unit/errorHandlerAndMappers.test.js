import { describe, it, expect, vi } from 'vitest'
import eh from '../../src/shared/utils/errorHandler.js'
import { sanitizeUser } from '../../src/features/users/users.mapper.js'
import {
  mapVideogameDetail,
  mapVideogamePublicListItem,
  mapVideogameCartItem
} from '../../src/features/videogames/videogames.mapper.js'
import { emptyFavoritesResponse } from '../../src/features/favorites/favorites.mapper.js'

describe('errorHandler y feature mappers', () => {
  describe('errorHandler', () => {
    it('throwError lanza Error con status', () => {
      expect(() => eh.throwError('No encontrado', 404)).toThrow('No encontrado')
      try {
        eh.throwError('Prohibido', 403)
      } catch (err) {
        expect(err.status).toBe(403)
      }
    })

    it('validJson responde 400 ante SyntaxError de JSON y propaga otros errores con next(err)', () => {
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      }
      const next = vi.fn()

      const syntaxErr = new SyntaxError('Unexpected token')
      syntaxErr.status = 400
      syntaxErr.body = '{bad'

      eh.validJson(syntaxErr, {}, res, next)
      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid JSON format' })
      expect(next).not.toHaveBeenCalled()

      const otherErr = new Error('Otro error')
      eh.validJson(otherErr, {}, res, next)
      expect(next).toHaveBeenCalledWith(otherErr)
    })

    it('catchController reenvía rechazos async a next', async () => {
      const boom = new Error('Async failure')
      const wrapped = eh.catchController(async () => {
        throw boom
      })
      const next = vi.fn()
      await wrapped({}, {}, next)
      expect(next).toHaveBeenCalledWith(boom)
    })
  })

  describe('mappers de features', () => {
    it('sanitizeUser elimina password de objetos planos y de instancias Sequelize', () => {
      const plain = sanitizeUser({ id: '1', email: 'a@b.com', password: 'hash', role: 1 })
      expect(plain.password).toBeUndefined()
      expect(plain.email).toBe('a@b.com')

      const fakeInstance = {
        get: () => ({ id: '2', email: 'b@b.com', password: 'hash2', role: 0 })
      }
      const cleanInstance = sanitizeUser(fakeInstance)
      expect(cleanInstance.password).toBeUndefined()
      expect(cleanInstance.id).toBe('2')
    })

    it('mapVideogameDetail normaliza Genres y Platforms y omite campos innecesarios', () => {
      const mapped = mapVideogameDetail({
        id: 'g-1',
        name: 'Zelda',
        description: 'Desc',
        image: 'img.png',
        released: '2023-05-12',
        price: 59.99,
        physicalGame: true,
        stock: 10,
        enable: true,
        Genres: [{ name: 'Action' }, { name: 'Adventure' }],
        Platforms: ['Switch']
      })

      expect(mapped).toEqual({
        id: 'g-1',
        name: 'Zelda',
        description: 'Desc',
        image: 'img.png',
        released: '2023-05-12',
        price: 59.99,
        Genres: ['Action', 'Adventure'],
        Platforms: ['Switch']
      })
    })

    it('mapVideogamePublicListItem y mapVideogameCartItem exponen solo los campos requeridos', () => {
      const listItem = mapVideogamePublicListItem({
        id: 'g-1',
        name: 'Zelda',
        image: 'img.png',
        price: 59.99,
        physicalGame: false,
        Genres: ['Action'],
        Platforms: ['Switch']
      })
      expect(listItem).toEqual({
        id: 'g-1',
        name: 'Zelda',
        image: 'img.png',
        price: 59.99,
        physicalGame: false,
        Platforms: ['Switch']
      })

      const cartItem = mapVideogameCartItem({
        id: 'g-1',
        name: 'Zelda',
        image: 'img.png',
        price: 59.99,
        physicalGame: false,
        description: 'extra',
        stock: 10
      })
      expect(cartItem).toEqual({
        id: 'g-1',
        name: 'Zelda',
        image: 'img.png',
        price: 59.99,
        physicalGame: false
      })
    })

    it('emptyFavoritesResponse devuelve estructura por defecto', () => {
      const res = emptyFavoritesResponse()
      expect(Array.isArray(res)).toBe(true)
      expect(res[0].id).toBe(9999)
    })
  })
})

import crypto from 'node:crypto'
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import pkg from 'jsonwebtoken'
import env from '../../src/config/envConfig.js'
import server from '../../src/server.js'
import {
  User,
  Genre,
  Platform,
  Videogame,
  PurchaseOrder,
  PurchaseOrderItems,
  Cart,
  Rating,
  sequelize
} from '../../src/config/database.js'
import PasswordHandler from '../../src/shared/utils/passwordHandler.js'
import Auth from '../../src/shared/auth/Auth.js'
import { mercadoPagoService } from '../../src/shared/dependencies.js'
import { createTestClient } from '../helpers/httpClient.js'

const { sign } = pkg

const ADMIN_UUID = '11111111-1111-4111-8111-111111111111'
const USER_UUID = '22222222-2222-4222-8222-222222222222'
const OTHER_UUID = '33333333-3333-4333-8333-333333333333'
const GAME_UUID = '44444444-4444-4444-8444-444444444444'

describe('API HTTP Integration Tests (nueva arquitectura features + shared)', () => {
  let client
  let originalSecret
  let originalMpToken
  let originalMpPort
  let originalFront
  let originalWebhookSecret
  let adminToken
  let userToken

  beforeAll(async () => {
    originalSecret = env.SecretKey
    originalMpToken = env.MpAccesToken
    originalMpPort = env.MpPort
    originalFront = env.UrlFront
    originalWebhookSecret = env.MpWebhookSecret

    env.SecretKey = 'integration-test-secret'
    env.MpAccesToken = 'TEST-ACCESS-TOKEN'
    env.MpPort = 'https://api.example.com'
    env.UrlFront = 'https://front.example.com'
    env.MpWebhookSecret = ''

    adminToken = Auth.generateToken({ id: ADMIN_UUID, email: 'admin@test.com', role: 0 })
    userToken = Auth.generateToken({ id: USER_UUID, email: 'user@test.com', role: 1 })

    client = await createTestClient(server)
  })

  afterAll(async () => {
    await client.close()
    env.SecretKey = originalSecret
    env.MpAccesToken = originalMpToken
    env.MpPort = originalMpPort
    env.UrlFront = originalFront
    env.MpWebhookSecret = originalWebhookSecret
  })

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Middleware global y vistas públicas (incluyendo sequelize.query)', () => {
    it('responde 400 con JSON válido cuando el body tiene JSON malformado', async () => {
      const res = await client.request('POST', '/user', { rawBody: '{invalid-json' })
      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: 'Invalid JSON format' })
    })

    it('responde en rutas de estado de pago (/success, /failure, /pending)', async () => {
      const s = await client.request('GET', '/success')
      const f = await client.request('GET', '/failure')
      const p = await client.request('GET', '/pending')
      expect(s.status).toBe(200)
      expect(s.body).toBe('success')
      expect(f.body).toBe('failure')
      expect(p.body).toBe('pending')
    })

    it('GET /genres y GET /platforms devuelven catálogos', async () => {
      vi.spyOn(Genre, 'findAll').mockResolvedValue([{ id: 1, name: 'Action' }])
      vi.spyOn(Platform, 'findAll').mockResolvedValue([{ id: 1, name: 'PC' }])

      const g = await client.request('GET', '/genres')
      const p = await client.request('GET', '/platforms')

      expect(g.status).toBe(200)
      expect(g.body).toEqual([{ id: 1, name: 'Action' }])
      expect(p.status).toBe(200)
      expect(p.body).toEqual([{ id: 1, name: 'PC' }])
    })

    it('GET /videogames usa sequelize.query para vista pública paginada sin hidratar modelos ni campos extra', async () => {
      const querySpy = vi.spyOn(sequelize, 'query')
        .mockResolvedValueOnce([{ total: 1 }])
        .mockResolvedValueOnce([
          {
            id: 'vg-1',
            name: 'Zelda',
            image: 'zelda.png',
            price: 59.99,
            physicalGame: true,
            Platforms: ['Switch']
          }
        ])

      const res = await client.request(
        'GET',
        '/videogames?page=0&size=5&platforms=Switch&genres=Action&minPrice=10&maxPrice=70&name=Zelda&order=DESC_P'
      )

      expect(res.status).toBe(200)
      expect(querySpy).toHaveBeenCalledTimes(2)
      expect(res.body.videogames).toHaveLength(1)
      expect(res.body.videogames[0]).toEqual({
        id: 'vg-1',
        name: 'Zelda',
        image: 'zelda.png',
        price: 59.99,
        physicalGame: true,
        Platforms: ['Switch']
      })
      expect(res.body.PaginationData.totalItems).toBe(1)
    })

    it('GET /games/:id consulta vista pública por SQL, valida UUIDv4 y adjunta ratings', async () => {
      const badId = await client.request('GET', '/games/not-a-uuid')
      expect(badId.status).toBe(400)
      expect(badId.body).toHaveProperty('error')

      vi.spyOn(sequelize, 'query').mockResolvedValueOnce([
        {
          id: GAME_UUID,
          name: 'Zelda',
          description: 'Classic',
          image: 'zelda.png',
          released: '2023-05-12',
          price: 59.99,
          Genres: ['Action'],
          Platforms: ['Switch']
        }
      ])
      vi.spyOn(Rating, 'findOne').mockResolvedValue({ get: () => 4.5 })
      vi.spyOn(Rating, 'findAll')
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
      vi.spyOn(Rating, 'count').mockResolvedValue(0)

      const res = await client.request('GET', `/games/${GAME_UUID}`)

      expect(res.status).toBe(200)
      expect(res.body.name).toBe('Zelda')
      expect(res.body.Genres).toEqual(['Action'])
      expect(res.body.stock).toBeUndefined()
      expect(res.body.rated.avgScore).toBe(4.5)
    })

    it('GET /games (admin) exige rol admin y acepta filtros de plataforma, género, precio, nombre y orden', async () => {
      const noTokenRes = await client.request('GET', '/games')
      expect(noTokenRes.status).toBe(401)

      const userRes = await client.request('GET', '/games', {
        headers: { authorization: `Bearer ${userToken}` }
      })
      expect(userRes.status).toBe(403)

      vi.spyOn(Videogame, 'findAll').mockResolvedValue([
        { get: () => ({ name: 'Zelda' }) }
      ])
      vi.spyOn(Videogame, 'findAndCountAll').mockResolvedValue({
        count: 1,
        rows: [
          {
            get: () => ({ id: 'g-1', name: 'Zelda', price: 50, stock: 5, physicalGame: true, enable: true }),
            Genres: [{ name: 'Action' }],
            Platforms: [{ name: 'PC' }]
          }
        ]
      })

      const res = await client.request(
        'GET',
        '/games?page=0&size=5&platforms=PC&genres=Action&minPrice=10&maxPrice=60&name=Zelda&order=ASC_P',
        { headers: { authorization: `Bearer ${adminToken}` } }
      )

      expect(res.status).toBe(200)
      expect(res.body.videogames).toHaveLength(1)
      expect(res.body.videogames[0].Genres).toEqual(['Action'])
      expect(res.body.videogames[0].stock).toBe(5)
      expect(res.body.PaginationData.totalItems).toBe(1)
    })
  })

  describe('Auth, RBAC y sanitización de usuarios', () => {
    it('bloquea rutas admin con 401 sin token y 403 para usuario regular', async () => {
      const noToken = await client.request('POST', '/games', { body: { name: 'X' } })
      expect(noToken.status).toBe(401)

      const userPostGame = await client.request('POST', '/games', {
        headers: { authorization: `Bearer ${userToken}` },
        body: { name: 'X' }
      })
      expect(userPostGame.status).toBe(403)

      const userGetUsers = await client.request('GET', '/user', {
        headers: { authorization: `Bearer ${userToken}` }
      })
      expect(userGetUsers.status).toBe(403)

      const userDeleteUser = await client.request('DELETE', `/user/${OTHER_UUID}`, {
        headers: { authorization: `Bearer ${userToken}` }
      })
      expect(userDeleteUser.status).toBe(403)
      expect(userDeleteUser.body).toHaveProperty('error')

      const badUuidRes = await client.request('GET', '/user/no-es-uuid', {
        headers: { authorization: `Bearer ${userToken}` }
      })
      expect(badUuidRes.status).toBe(400)
      expect(badUuidRes.body).toHaveProperty('error')
    })

    it('POST /user registra usuario con password sin exponer el hash en la respuesta', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue(null)
      vi.spyOn(User, 'create').mockImplementation(async (data) => ({
        get: () => ({ id: 'new-u-1', ...data, role: 1, enable: true })
      }))

      const res = await client.request('POST', '/user', {
        body: { email: 'nuevo@test.com', password: 'Password123!' }
      })

      expect(res.status).toBe(201)
      expect(res.body.token).toBeTypeOf('string')
      expect(res.body.result.isCreate).toBe(true)
      expect(res.body.result.user.email).toBe('nuevo@test.com')
      expect(res.body.result.user.password).toBeUndefined()
    })

    it('POST /user/login maneja credenciales válidas, inválidas y cuentas Auth0 sin password', async () => {
      const hashedPassword = await PasswordHandler.hash('CorrectPass1!')

      vi.spyOn(User, 'findOne').mockResolvedValueOnce({
        id: 'u-auth0',
        email: 'auth0@test.com',
        password: null,
        enable: true,
        role: 1
      })
      const auth0Res = await client.request('POST', '/user/login', {
        body: { email: 'auth0@test.com', password: 'any' }
      })
      expect(auth0Res.status).toBe(401)

      vi.spyOn(User, 'findOne').mockResolvedValueOnce({
        id: 'u-valid',
        email: 'valid@test.com',
        password: hashedPassword,
        enable: true,
        role: 1,
        get: () => ({
          id: 'u-valid',
          email: 'valid@test.com',
          password: hashedPassword,
          enable: true,
          role: 1
        })
      })
      const okRes = await client.request('POST', '/user/login', {
        body: { email: 'valid@test.com', password: 'CorrectPass1!' }
      })
      expect(okRes.status).toBe(201)
      expect(okRes.body.token).toBeTypeOf('string')
      expect(okRes.body.result.user.password).toBeUndefined()

      const setCookie = okRes.headers.get('set-cookie') || ''
      expect(setCookie).toContain('gw_session=')
      expect(setCookie).toContain('HttpOnly')
      expect(setCookie).toContain('SameSite=Lax')

      const cookiePair = setCookie.split(';')[0]
      vi.spyOn(User, 'findByPk').mockResolvedValueOnce({
        id: 'u-valid',
        email: 'valid@test.com',
        role: 1,
        enable: true,
        deleteAt: false
      })

      const meRes = await client.request('GET', '/user/me', {
        headers: { cookie: cookiePair }
      })
      expect(meRes.status).toBe(200)
      expect(meRes.body.user.email).toBe('valid@test.com')

      const logoutRes = await client.request('POST', '/user/logout')
      expect(logoutRes.status).toBe(200)
      expect(logoutRes.headers.get('set-cookie') || '').toContain('gw_session=;')
    })

    it('POST /user/auth0 verifica idToken JWKS, crea/loguea usuario y setea cookie HttpOnly', async () => {
      const originalDomain = env.Auth0Domain
      const originalClientId = env.Auth0ClientId
      env.Auth0Domain = 'example.us.auth0.com'
      env.Auth0ClientId = 'client-test-id'
      Auth.clearJwksCache()

      try {
        const missingRes = await client.request('POST', '/user/auth0', { body: {} })
        expect(missingRes.status).toBe(400)
        expect(missingRes.body).toHaveProperty('error')

        const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
        const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'int-kid-1', use: 'sig', alg: 'RS256' }

        const idToken = sign(
          {
            sub: 'google-oauth2|42',
            email: 'oauth@test.com',
            nickname: 'oauthnick',
            given_name: 'OAuth User',
            picture: 'https://img.example.com/u.png'
          },
          privateKey,
          {
            algorithm: 'RS256',
            keyid: 'int-kid-1',
            issuer: 'https://example.us.auth0.com/',
            audience: 'client-test-id',
            expiresIn: '1h'
          }
        )

        const realFetch = globalThis.fetch
        vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
          if (String(url).includes('.well-known/jwks.json')) {
            return { ok: true, json: async () => ({ keys: [publicJwk] }) }
          }
          return realFetch(url, opts)
        })

        vi.spyOn(User, 'findOne').mockResolvedValueOnce(null)
        vi.spyOn(User, 'findOrCreate').mockResolvedValueOnce([
          {
            id: OTHER_UUID,
            email: 'oauth@test.com',
            role: 1,
            enable: true,
            sub: 'google-oauth2|42',
            get: () => ({
              id: OTHER_UUID,
              email: 'oauth@test.com',
              role: 1,
              enable: true,
              sub: 'google-oauth2|42',
              password: null
            })
          },
          true
        ])

        const auth0Res = await client.request('POST', '/user/auth0', {
          body: { idToken }
        })

        expect(auth0Res.status).toBe(201)
        expect(auth0Res.body.result.user.email).toBe('oauth@test.com')
        expect(auth0Res.body.result.user.password).toBeUndefined()
        expect(auth0Res.headers.get('set-cookie') || '').toContain('gw_session=')
      } finally {
        env.Auth0Domain = originalDomain
        env.Auth0ClientId = originalClientId
        Auth.clearJwksCache()
      }
    })

    it('PUT /user/:id impide editar otros usuarios y evita escalada de privilegios', async () => {
      vi.spyOn(User, 'findOne').mockResolvedValue(null)

      const otherEdit = await client.request('PUT', `/user/${OTHER_UUID}`, {
        headers: { authorization: `Bearer ${userToken}` },
        body: { nickname: 'hacker' }
      })
      expect(otherEdit.status).toBe(403)

      const updateMock = vi.fn().mockResolvedValue(undefined)
      vi.spyOn(User, 'findByPk').mockResolvedValue({
        id: USER_UUID,
        email: 'user@test.com',
        password: 'hashed-secret',
        nickname: 'old',
        role: 1,
        enable: true,
        update: updateMock,
        get: () => ({
          id: USER_UUID,
          email: 'user@test.com',
          password: 'hashed-secret',
          nickname: 'nuevoNick',
          role: 1,
          enable: true
        })
      })

      const selfEdit = await client.request('PUT', `/user/${USER_UUID}`, {
        headers: { authorization: `Bearer ${userToken}` },
        body: { nickname: 'nuevoNick', role: 0, enable: false }
      })

      expect(selfEdit.status).toBe(200)
      expect(updateMock).toHaveBeenCalledWith({ nickname: 'nuevoNick' })
      expect(selfEdit.body.password).toBeUndefined()
    })

    it('GET /user permite acceso a admin y devuelve paginado', async () => {
      vi.spyOn(User, 'findAndCountAll').mockResolvedValue({
        count: 1,
        rows: [{ id: 'u-1', email: 'client@test.com', role: 1 }]
      })

      const res = await client.request('GET', '/user?page=0&size=10', {
        headers: { authorization: `Bearer ${adminToken}` }
      })

      expect(res.status).toBe(200)
      expect(res.body.users).toHaveLength(1)
      expect(res.body.PaginationData.totalItems).toBe(1)
    })
  })

  describe('Payments y Webhook de Mercado Pago', () => {
    it('POST /createParchuseOrder rechaza con 400 si no hay items', async () => {
      const res = await client.request('POST', '/createParchuseOrder', {
        headers: { authorization: `Bearer ${userToken}` },
        body: { userID: 'user-uuid-1', userEmail: 'user@test.com', items: [] }
      })
      expect(res.status).toBe(400)
    })

    it('GET /getParchuseOrder, /getOrdersByUserId y /getRatedPendingItemsByUserId requieren sesión y validan parámetros', async () => {
      const noAuthOrder = await client.request('GET', '/getParchuseOrder')
      expect(noAuthOrder.status).toBe(401)

      const noAuthOrders = await client.request('GET', '/getOrdersByUserId?userID=user-uuid-1')
      expect(noAuthOrders.status).toBe(401)

      const noAuthPending = await client.request('GET', '/getRatedPendingItemsByUserId?userID=user-uuid-1')
      expect(noAuthPending.status).toBe(401)

      const res = await client.request('GET', '/getParchuseOrder', {
        headers: { authorization: `Bearer ${userToken}` }
      })
      expect(res.status).toBe(400)
    })

    it('POST /createParchuseOrder crea orden y preferencia MP con notification_url correcta', async () => {
      vi.spyOn(PurchaseOrder, 'create').mockResolvedValue({ id: 42 })
      vi.spyOn(PurchaseOrderItems, 'findAll').mockResolvedValue([])
      vi.spyOn(PurchaseOrderItems, 'bulkCreate').mockResolvedValue([{ id: 1 }])
      vi.spyOn(PurchaseOrder, 'update').mockResolvedValue([1, [{ id: 42, preferenceId: 'pref-123' }]])

      const createPrefSpy = vi.spyOn(mercadoPagoService, 'createPreference').mockResolvedValue({
        id: 'pref-123',
        init_point: 'https://mercadopago.com/checkout/pref-123'
      })

      const res = await client.request('POST', '/createParchuseOrder', {
        headers: { authorization: `Bearer ${userToken}` },
        body: {
          userID: 'user-uuid-1',
          userEmail: 'user@test.com',
          items: [
            { id: 'game-1', title: 'Zelda', quantity: '2', unit_price: '35', currency_id: 'USD' }
          ]
        }
      })

      expect(res.status).toBe(201)
      expect(res.body.body.id).toBe('pref-123')
      expect(createPrefSpy).toHaveBeenCalledOnce()

      const passedBody = createPrefSpy.mock.calls[0][0]
      expect(passedBody.notification_url).toBe('https://api.example.com/paymentResultwebhook')
      expect(passedBody.auto_return).toBe('approved')
      expect(passedBody.items[0].quantity).toBe(2)
      expect(passedBody.items[0].unit_price).toBe(35)
    })

    it('POST /paymentResultwebhook actualiza orden y limpia carrito en pago approved', async () => {
      vi.spyOn(mercadoPagoService, 'getPaymentById').mockResolvedValue({
        id: 99999,
        status: 'approved',
        status_detail: 'accredited',
        external_reference: '42-_user@test.com-_user-uuid-1',
        additional_info: {
          items: [{ title: 'Zelda', quantity: 2, unit_price: 35 }]
        }
      })
      const orderUpdateSpy = vi.spyOn(PurchaseOrder, 'update').mockResolvedValue([1, [{ id: 42 }]])
      const itemsUpdateSpy = vi.spyOn(PurchaseOrderItems, 'update').mockResolvedValue([1, [{ id: 1 }]])
      const cartDestroySpy = vi.spyOn(Cart, 'destroy').mockResolvedValue(1)
      vi.spyOn(Cart, 'bulkCreate').mockResolvedValue([])

      const res = await client.request(
        'POST',
        '/paymentResultwebhook?type=payment&data.id=99999'
      )

      expect(res.status).toBe(201)
      expect(orderUpdateSpy).toHaveBeenCalledOnce()
      expect(itemsUpdateSpy).toHaveBeenCalledOnce()
      expect(cartDestroySpy).toHaveBeenCalledWith({ where: { userId: 'user-uuid-1' } })
    })
  })
})

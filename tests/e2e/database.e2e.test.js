import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import server from '../../src/server.js'
import { startUp, closeDatabase, sequelize } from '../../src/config/database.js'
import { createTestClient } from '../helpers/httpClient.js'

let dbAvailable = false
try {
  await sequelize.authenticate()
  dbAvailable = true
} catch {
  dbAvailable = false
}

describe.skipIf(!dbAvailable)('E2E con PostgreSQL real (vgametest)', () => {
  let client

  beforeAll(async () => {
    await startUp(true, true)
    client = await createTestClient(server)
  })

  afterAll(async () => {
    if (client) await client.close()
    await closeDatabase()
  })

  it('registra un usuario, inicia sesión y consulta su detalle sin exponer password', async () => {
    const register = await client.request('POST', '/user', {
      body: { email: 'e2e@test.com', password: 'Password123!' }
    })

    expect(register.status).toBe(201)
    expect(register.body.token).toBeTypeOf('string')
    expect(register.body.result.user.password).toBeUndefined()

    const userId = register.body.result.user.id

    const login = await client.request('POST', '/user/login', {
      body: { email: 'e2e@test.com', password: 'Password123!' }
    })

    expect(login.status).toBe(201)
    expect(login.body.token).toBeTypeOf('string')
    expect(login.body.result.user.password).toBeUndefined()

    const detail = await client.request('GET', `/user/${userId}`, {
      headers: { authorization: `Bearer ${login.body.token}` }
    })

    expect(detail.status).toBe(200)
    expect(detail.body.email).toBe('e2e@test.com')
    expect(detail.body.password).toBeUndefined()
  })
})

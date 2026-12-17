import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import env from '../../src/config/envConfig.js'
import { User } from '../../src/config/database.js'
import Auth from '../../src/shared/auth/Auth.js'

describe('Auth superuser guards (shared/auth/Auth.js)', () => {
  let originalEnvUser

  beforeEach(() => {
    originalEnvUser = env.User
    env.User = 'admin1@test.com, admin2@test.com'
  })

  afterEach(() => {
    env.User = originalEnvUser
    vi.restoreAllMocks()
  })

  it('bloquea el borrado de ambos superusuarios delegando 403 a next', async () => {
    vi.spyOn(User, 'findOne').mockImplementation(async ({ where }) => {
      if (where.email === 'admin1@test.com') return { id: 'su-id-1' }
      if (where.email === 'admin2@test.com') return { id: 'su-id-2' }
      return null
    })

    const next1 = vi.fn()
    await Auth.preventSuperUserDelete({ params: { id: 'su-id-1' } }, {}, next1)
    expect(next1.mock.calls[0][0].status).toBe(403)

    const next2 = vi.fn()
    await Auth.preventSuperUserDelete({ params: { id: 'su-id-2' } }, {}, next2)
    expect(next2.mock.calls[0][0].status).toBe(403)

    const nextRegular = vi.fn()
    await Auth.preventSuperUserDelete({ params: { id: 'regular-user-id' } }, {}, nextRegular)
    expect(nextRegular).toHaveBeenCalledWith()
  })

  it('bloquea cambio de password a superusuarios pero permite otros campos sin crashear si findOne devuelve null', async () => {
    vi.spyOn(User, 'findOne').mockImplementation(async ({ where }) => {
      if (where.email === 'admin2@test.com') return { id: 'su-id-2' }
      return null
    })

    const nextBlocked = vi.fn()
    await Auth.preventSuperUserPasswordChange({ params: { id: 'su-id-2' }, body: { password: 'new' } }, {}, nextBlocked)
    expect(nextBlocked.mock.calls[0][0].status).toBe(403)

    const nextAllowed = vi.fn()
    await Auth.preventSuperUserPasswordChange({ params: { id: 'su-id-2' }, body: { nickname: 'newNick' } }, {}, nextAllowed)
    expect(nextAllowed).toHaveBeenCalledWith()
  })
})

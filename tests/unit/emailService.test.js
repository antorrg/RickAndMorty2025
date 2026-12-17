import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import env from '../../src/config/envConfig.js'
import {
  sendEmail,
  sendWelcomeEmail,
  sendPurchaseResultEmail
} from '../../src/shared/providers/emailService.js'

describe('emailService (Brevo HTTP en shared/providers)', () => {
  let originalStatus
  let originalApiKey
  let originalMailFrom
  let originalFetch

  beforeEach(() => {
    originalStatus = env.Status
    originalApiKey = env.BrevoApiKey
    originalMailFrom = env.MailFrom
    originalFetch = globalThis.fetch
  })

  afterEach(() => {
    env.Status = originalStatus
    env.BrevoApiKey = originalApiKey
    env.MailFrom = originalMailFrom
    globalThis.fetch = originalFetch
    vi.restoreAllMocks()
  })

  it('omite el envío en entorno test', async () => {
    env.Status = 'test'
    const res = await sendEmail({ to: 'a@b.com', subject: 'Hola', html: '<p>Hola</p>' })
    expect(res).toEqual({ sent: false, skipped: true, reason: 'test_environment' })
  })

  it('omite el envío si faltan BREVO_API_KEY o MAIL_FROM', async () => {
    env.Status = 'production'
    env.BrevoApiKey = ''
    env.MailFrom = ''
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const res = await sendEmail({ to: 'a@b.com', subject: 'Hola', html: '<p>Hola</p>' })
    expect(res).toEqual({ sent: false, skipped: true, reason: 'missing_config' })
  })

  it('envía correo vía Brevo REST API v3 con payload correcto', async () => {
    env.Status = 'production'
    env.BrevoApiKey = 'xkeysib-test-123'
    env.MailFrom = 'noreply@gameworld.dev'

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: '<msg-ok-1>' })
    })
    globalThis.fetch = fetchMock

    const res = await sendWelcomeEmail('cliente@test.com')

    expect(res).toEqual({ sent: true, messageId: '<msg-ok-1>' })
    expect(fetchMock).toHaveBeenCalledOnce()

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(options.method).toBe('POST')
    expect(options.headers['api-key']).toBe('xkeysib-test-123')

    const body = JSON.parse(options.body)
    expect(body.sender.email).toBe('noreply@gameworld.dev')
    expect(body.to).toEqual([{ email: 'cliente@test.com' }])
    expect(body.subject).toContain('Bienvenido')
  })

  it('sendPurchaseResultEmail construye el total correctamente y maneja fallos sin lanzar excepción', async () => {
    env.Status = 'production'
    env.BrevoApiKey = 'xkeysib-test-123'
    env.MailFrom = 'noreply@gameworld.dev'

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: '<msg-purchase-1>' })
    })
    globalThis.fetch = fetchMock

    const okRes = await sendPurchaseResultEmail('cliente@test.com', 'approved', [
      { title: 'Hollow Knight', quantity: '2', unit_price: '15' }
    ])
    expect(okRes.sent).toBe(true)

    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.htmlContent).toContain('COMPRA EXITOSA')
    expect(body.htmlContent).toContain('Hollow Knight x 2 und - $30 USD')
    expect(body.htmlContent).toContain('Total: $30 USD')

    vi.spyOn(console, 'error').mockImplementation(() => {})
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => 'Invalid API key'
    })

    const failRes = await sendPurchaseResultEmail('cliente@test.com', 'rejected', [])
    expect(failRes.sent).toBe(false)
    expect(failRes.error).toContain('Brevo API error (401)')
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import crypto from 'node:crypto'
import env from '../../src/config/envConfig.js'
import {
  createPreference,
  getPaymentById,
  validateWebhookSignature
} from '../../src/shared/providers/mercadoPagoService.js'

describe('mercadoPagoService (shared/providers)', () => {
  let originalToken
  let originalWebhookSecret

  beforeEach(() => {
    originalToken = env.MpAccesToken
    originalWebhookSecret = env.MpWebhookSecret
  })

  afterEach(() => {
    env.MpAccesToken = originalToken
    env.MpWebhookSecret = originalWebhookSecret
    vi.restoreAllMocks()
  })

  describe('validateWebhookSignature', () => {
    it('permite pasar con advertencia si MERCADOPAGO_WEBHOOK_SECRET no está definido', () => {
      env.MpWebhookSecret = ''
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      expect(validateWebhookSignature({ xSignature: undefined, xRequestId: undefined, dataId: '1' })).toBe(true)
      expect(warnSpy).toHaveBeenCalled()
    })

    it('valida correctamente una firma HMAC-SHA256 auténtica', () => {
      env.MpWebhookSecret = 'mp-webhook-secret-test'
      const ts = Math.floor(Date.now() / 1000).toString()
      const dataId = '998877'
      const reqId = 'req-xyz-123'
      const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`
      const v1 = crypto.createHmac('sha256', env.MpWebhookSecret).update(manifest).digest('hex')

      expect(validateWebhookSignature({
        xSignature: `ts=${ts},v1=${v1}`,
        xRequestId: reqId,
        dataId
      })).toBe(true)
    })

    it('lanza error 401 si la firma es inválida o falta el header', () => {
      env.MpWebhookSecret = 'mp-webhook-secret-test'
      vi.spyOn(console, 'warn').mockImplementation(() => {})

      let caught
      try {
        validateWebhookSignature({
          xSignature: 'ts=1700000000,v1=hash-falso',
          xRequestId: 'req-1',
          dataId: '123'
        })
      } catch (err) {
        caught = err
      }

      expect(caught).toBeDefined()
      expect(caught.status).toBe(401)
    })
  })

  describe('errores de configuración del cliente', () => {
    it('lanza 503 en createPreference y getPaymentById si falta MERCADOPAGO_ACCESS_TOKEN', async () => {
      env.MpAccesToken = ''
      await expect(createPreference({ items: [] })).rejects.toMatchObject({ status: 503 })
      await expect(getPaymentById('123')).rejects.toMatchObject({ status: 503 })
    })
  })
})

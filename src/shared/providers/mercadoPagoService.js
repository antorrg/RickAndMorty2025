import {
  MercadoPagoConfig,
  Preference,
  Payment,
  WebhookSignatureValidator,
  InvalidWebhookSignatureError
} from 'mercadopago'
import env from '../../config/envConfig.js'
import eh from '../utils/errorHandler.js'

let cachedClient = null

const getClient = () => {
  if (!env.MpAccesToken) {
    eh.throwError('MERCADOPAGO_ACCESS_TOKEN no está configurado', 503)
  }
  if (!cachedClient) {
    cachedClient = new MercadoPagoConfig({ accessToken: env.MpAccesToken })
  }
  return cachedClient
}

const createPreference = async (preferenceBody) => {
  const client = getClient()
  const preference = new Preference(client)
  const result = await preference.create({ body: preferenceBody })
  if (!result || !result.id) {
    eh.throwError('No se pudo crear la preferencia de Mercado Pago', 502)
  }
  return result
}

const getPaymentById = async (paymentId) => {
  const client = getClient()
  const payment = new Payment(client)
  return payment.get({ id: paymentId })
}

const validateWebhookSignature = ({ xSignature, xRequestId, dataId }) => {
  if (!env.MpWebhookSecret) {
    console.warn('MERCADOPAGO_WEBHOOK_SECRET no está configurado; omitiendo validación de firma del webhook.')
    return true
  }

  try {
    WebhookSignatureValidator.validate({
      xSignature,
      xRequestId,
      dataId,
      secret: env.MpWebhookSecret
    })
    return true
  } catch (error) {
    if (error instanceof InvalidWebhookSignatureError) {
      console.warn('Firma de webhook de Mercado Pago inválida:', error.reason, error.requestId)
      eh.throwError('Firma de webhook inválida', 401)
    }
    throw error
  }
}

export {
  createPreference,
  getPaymentById,
  validateWebhookSignature
}

export default {
  createPreference,
  getPaymentById,
  validateWebhookSignature
}

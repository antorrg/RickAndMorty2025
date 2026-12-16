import env from '../../config/envConfig.js'
import welcomeEmailTemplate from './templates/welcomeEmail.js'
import purchaseEmailTemplate from './templates/purchaseEmail.js'

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email'
const DEFAULT_TIMEOUT_MS = 10000

const sendEmail = async ({ to, subject, html }) => {
  if (!to) {
    return { sent: false, skipped: true, reason: 'missing_recipient' }
  }

  if (env.Status === 'test') {
    return { sent: false, skipped: true, reason: 'test_environment' }
  }

  const apiKey = env.BrevoApiKey
  const senderEmail = env.MailFrom || env.UserMail
  const senderName = env.MailFromName || 'GameWorld'

  if (!apiKey || !senderEmail) {
    console.warn('Email service no configurado (faltan BREVO_API_KEY o MAIL_FROM). Correo omitido para:', to)
    return { sent: false, skipped: true, reason: 'missing_config' }
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail
      },
      to: [{ email: to }],
      subject,
      htmlContent: html
    }),
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS)
  })

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    const error = new Error(`Brevo API error (${response.status}): ${errorBody}`)
    error.status = response.status
    throw error
  }

  const data = await response.json().catch(() => ({}))
  return { sent: true, messageId: data.messageId || null }
}

const sendWelcomeEmail = async (userEmail) => {
  try {
    return await sendEmail({
      to: userEmail,
      subject: 'GameWorld - ¡Bienvenido!',
      html: welcomeEmailTemplate
    })
  } catch (error) {
    console.error('Error al enviar el correo de bienvenida:', error.message)
    return { sent: false, error: error.message }
  }
}

const sendPurchaseResultEmail = async (userEmail, result, items = []) => {
  let subjectResult = 'Estado de compra.'
  let titleContent = '<h1 style="color: #6b1f54">ACTUALIZACIÓN DE COMPRA</h1>'
  let auxMessage = '<h2>Tu pedido fue actualizado.</h2>'

  switch (result) {
    case 'approved':
      subjectResult = 'Pago Aprobado.'
      titleContent = '<h1 style="color: #02AC66">COMPRA EXITOSA</h1>'
      auxMessage = '<h2>¡Gracias por tu compra!</h2>'
      break
    case 'in_process':
    case 'pending':
      subjectResult = 'Pago Pendiente.'
      titleContent = '<h1 style="color: #E36B2C">COMPRA PENDIENTE</h1>'
      auxMessage = '<h2>¡Estamos validando tu compra!</h2>'
      break
    case 'rejected':
      subjectResult = 'Pago Fallido.'
      titleContent = '<h1 style="color: #EF280F">COMPRA FALLIDA</h1>'
      auxMessage = '<h2>¡Puedes hacer tu compra de nuevo!</h2>'
      break
  }

  let itemsAndTotalString = ''
  let auxTotal = 0
  const safeItems = Array.isArray(items) ? items : []
  for (let i = 0; i < safeItems.length; i++) {
    const unitPrice = Number(safeItems[i].unit_price) || 0
    const quantity = Number(safeItems[i].quantity) || 0
    const title = safeItems[i].title || 'Producto'
    itemsAndTotalString += `<h1>${title} x ${quantity} und - $${unitPrice * quantity} USD</h1>`
    auxTotal += unitPrice * quantity
  }
  itemsAndTotalString += `<h1>Total: $${auxTotal} USD</h1>`

  const completeContent = purchaseEmailTemplate
    .replace('<h1>*title*</h1>', titleContent)
    .replace('<h1>*items*</h1>', itemsAndTotalString)
    .replace('<h2>*auxMessage*</h2>', auxMessage)

  try {
    return await sendEmail({
      to: userEmail,
      subject: 'GameWorld - ' + subjectResult,
      html: completeContent
    })
  } catch (error) {
    console.error('Error al enviar el correo de compra:', error.message)
    return { sent: false, error: error.message }
  }
}

export {
  sendEmail,
  sendWelcomeEmail,
  sendPurchaseResultEmail
}

export default {
  sendEmail,
  sendWelcomeEmail,
  sendPurchaseResultEmail
}

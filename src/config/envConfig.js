import dotenv from 'dotenv'

const ENV_FILE = {
  production: '.env',
  development: '.env.development',
  test: '.env.test'
}

const status = process.env.NODE_ENV || 'development'
const envFile = ENV_FILE[status]

dotenv.config({
  path: envFile,
  override: status !== 'production'
})

const {
  PORT,
  DATABASE_URL,
  SECRET_KEY,
  USER_NODEMAILER,
  PASS_NODEMAILER,
  BREVO_API_KEY,
  MAIL_FROM,
  MAIL_FROM_NAME,
  MERCADOPAGO_ACCESS_TOKEN,
  MERCADOPAGO_WEBHOOK_SECRET,
  PORT_MP,
  FRONT,
  SUDO_AUTH,
  USER,
  PASS,
  IMG,
  EMPTYIMG
} = process.env

export default {
  Port: PORT || 3001,
  Status: status,
  ConnectDb: DATABASE_URL,
  SecretKey: SECRET_KEY,
  UserMail: USER_NODEMAILER,
  PassMail: PASS_NODEMAILER,
  BrevoApiKey: BREVO_API_KEY,
  MailFrom: MAIL_FROM || USER_NODEMAILER,
  MailFromName: MAIL_FROM_NAME || 'GameWorld',
  MpAccesToken: MERCADOPAGO_ACCESS_TOKEN,
  MpWebhookSecret: MERCADOPAGO_WEBHOOK_SECRET,
  MpPort: PORT_MP,
  UrlFront: FRONT,
  SuperUser: SUDO_AUTH,
  User: USER,
  Pass: PASS,
  Image: IMG,
  EmptyImg: EMPTYIMG
}

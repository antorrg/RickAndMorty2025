import express from 'express'
import morgan from 'morgan'
import cors from 'cors'
import helmet from 'helmet'
import env from './config/envConfig.js'
import mainRouter from './router.js'
import eh from './shared/utils/errorHandler.js'
import { responder } from './shared/utils/responder.js'

const server = express()

if (env.Status === 'development') {
  server.use(morgan('dev'))
} else if (env.Status === 'production') {
  server.use(morgan('short'))
}

const getAllowedOrigins = () => {
  const configured = env.UrlFront
    ? env.UrlFront.split(',').map((o) => o.trim()).filter(Boolean)
    : []
  return [
    ...configured,
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173'
  ].map((o) => o.replace(/\/$/, ''))
}

server.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true)
    const normalized = origin.replace(/\/$/, '')
    if (getAllowedOrigins().includes(normalized)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
  credentials: true
}))
server.use(helmet())

server.use(express.json())
server.use(eh.validJson)

server.use(mainRouter)

server.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || 500
  const message = err.message || 'Error del servidor'
  console.error(err)
  console.error('stack de error: ', err.stack)
  return responder(res, status, { error: message })
})

export default server

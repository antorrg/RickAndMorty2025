import express from 'express'
import morgan from 'morgan'
import cors from 'cors'
import helmet from 'helmet'
import env from './config/envConfig.js'
import mainRouter from './router.js'
import eh from './shared/utils/errorHandler.js'

const server = express()

if (env.Status === 'development') {
  server.use(morgan('dev'))
} else if (env.Status === 'production') {
  server.use(morgan('short'))
}

server.use(cors())
server.use(helmet())

server.use(express.json())
server.use(eh.validJson)

server.use(mainRouter)

server.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || 500
  const message = err.message || 'Error del servidor'
  console.error(err)
  console.error('stack de error: ', err.stack)
  res.status(status).json(message)
})

export default server

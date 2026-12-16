import env from '../../config/envConfig.js'
import { User } from '../../config/database.js'
import PasswordHandler from '../utils/passwordHandler.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const getSuperUserEmails = () => {
  const envUser = env.User
  if (!envUser) {
    return []
  }
  return envUser.split(',').map((e) => e.trim()).filter(Boolean)
}

const getUserIdByEmail = async (email) => {
  return User.findOne({
    where: { email },
    attributes: ['id', 'password']
  })
}

const validUserCreate = async (req, res, next) => {
  const { email, password, sub, idToken } = req.body

  if (idToken) {
    return next()
  }

  if (!email) {
    return res.status(400).json({ error: 'missing email' })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'invalid email format' })
  }
  if (!password && !sub) {
    return res.status(400).json({ error: 'missing password or sub' })
  }
  if (password) {
    req.body.password = await PasswordHandler.hash(password)
  }

  return next()
}

const validUserLog = (req, res, next) => {
  const { email, password } = req.body
  if (!email) {
    return res.status(400).json({ error: 'missing email' })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'invalid email format' })
  }
  if (!password) {
    return res.status(400).json({ error: 'missing password' })
  }
  return next()
}

const validUserSu = (req, res, next) => {
  const providedToken = req.headers['x-access-token']
  if (!env.SuperUser || !providedToken) {
    return res.status(401).json({ error: 'Acceso no autorizado.' })
  }
  if (providedToken !== env.SuperUser) {
    return res.status(403).json({ error: 'Acceso no autorizado.' })
  }
  return next()
}

const verifyUsPas = async (req, res, next) => {
  const adminEmails = getSuperUserEmails()
  try {
    const id = req.params.id
    const { password } = req.body
    for (const adminEmail of adminEmails) {
      const user = await getUserIdByEmail(adminEmail)
      if (user && id === user.id && password) {
        return res.status(403).json({ error: ' Acción no permitida.' })
      }
    }
    return next()
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor.' })
  }
}

const verifyDoNotDel = async (req, res, next) => {
  const adminEmails = getSuperUserEmails()
  try {
    const id = req.params.id
    for (const adminEmail of adminEmails) {
      const user = await getUserIdByEmail(adminEmail)
      if (user && id === user.id) {
        return res.status(403).json({ error: ' Acción no permitida.' })
      }
    }
    return next()
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor.' })
  }
}

export {
  getSuperUserEmails,
  getUserIdByEmail,
  validUserCreate,
  validUserLog,
  validUserSu,
  verifyUsPas,
  verifyDoNotDel
}

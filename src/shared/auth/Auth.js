import pkg from 'jsonwebtoken'
import env from '../../config/envConfig.js'
import { User } from '../../config/database.js'
import eh from '../utils/errorHandler.js'
import { getCookieName, getCookieOptions, parseCookies } from './helpers/cookieUtils.js'
import { verifyAuth0IdToken, clearJwksCache } from './helpers/auth0Verifier.js'

const { sign, verify } = pkg

const extractTokenFromRequest = (req) => {
  const cookies = parseCookies(req.headers?.cookie)
  const cookieToken = cookies[getCookieName()]
  if (cookieToken) return cookieToken

  let headerToken = req.headers?.['x-access-token'] || req.headers?.authorization
  if (!headerToken) return null

  if (headerToken.startsWith('Bearer ')) {
    headerToken = headerToken.slice(7)
  }

  return headerToken
}

const findUserIdByEmail = async (email) => {
  return User.findOne({
    where: { email },
    attributes: ['id', 'password'],
    raw: true
  })
}

export class Auth {
  static parseCookies = parseCookies
  static verifyAuth0IdToken = verifyAuth0IdToken
  static clearJwksCache = clearJwksCache

  static generateToken = (user, expiresIn = '5h') => {
    return sign(
      { userId: user.id, email: user.email, role: user.role },
      env.SecretKey,
      { expiresIn }
    )
  }

  static setCookie = (res, token) => {
    if (typeof res?.cookie === 'function') {
      res.cookie(getCookieName(), token, getCookieOptions())
    }
  }

  static clearCookie = (res) => {
    if (typeof res?.clearCookie === 'function') {
      const { maxAge, ...clearOpts } = getCookieOptions()
      res.clearCookie(getCookieName(), clearOpts)
    }
  }

  static verifyToken = (req, res, next) => {
    const token = extractTokenFromRequest(req)

    if (!token) {
      return next(eh.middError('Acceso no autorizado. Token no proporcionado.', 401))
    }

    verify(token, env.SecretKey, (err, decoded) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return next(eh.middError('Token expirado.', 401))
        }
        return next(eh.middError('Token inválido.', 401))
      }

      req.user = decoded
      const userId = decoded.userId ?? decoded.id
      const userRole = decoded.role
      req.userInfo = { userId, userRole }

      return next()
    })
  }

  static checkRole = (allowedRoles) => {
    return (req, res, next) => {
      if (!req.userInfo) {
        return next(eh.middError('Unauthorized access', 401))
      }

      const { userRole } = req.userInfo

      if (allowedRoles.includes(userRole)) {
        return next()
      }

      return next(eh.middError('Unauthorized access', 403))
    }
  }

  static verifyAuth0Token = eh.catchController(async (req, res, next) => {
    const { idToken } = req.body
    const verified = await verifyAuth0IdToken(idToken)
    req.auth0User = verified
    return next()
  })

  static getSuperUserEmails = () => {
    const envUser = env.User
    if (!envUser) {
      return []
    }
    return envUser.split(',').map((e) => e.trim()).filter(Boolean)
  }

  static preventSuperUserPasswordChange = eh.catchController(async (req, res, next) => {
    const { password } = req.body || {}
    if (!password) return next()

    const adminEmails = Auth.getSuperUserEmails()
    const id = req.params.id
    for (const adminEmail of adminEmails) {
      const user = await findUserIdByEmail(adminEmail)
      if (user && id === user.id) {
        return next(eh.middError('Accion no permitida', 403))
      }
    }
    return next()
  })

  static preventSuperUserDelete = eh.catchController(async (req, res, next) => {
    const adminEmails = Auth.getSuperUserEmails()
    const id = req.params.id
    for (const adminEmail of adminEmails) {
      const user = await findUserIdByEmail(adminEmail)
      if (user && id === user.id) {
        return next(eh.middError('Accion no permitida', 403))
      }
    }
    return next()
  })
}

export default Auth

import pkg from 'jsonwebtoken'
import env from '../../config/envConfig.js'

const { sign, verify } = pkg

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000

const getCookieName = () => env.CookieName || 'gw_session'

const getCookieOptions = () => {
  const isProd = env.Status === 'production'
  const sameSite = env.CookieSameSite || 'lax'
  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none',
    sameSite,
    path: '/',
    maxAge: FIVE_HOURS_MS
  }
}

const parseCookies = (cookieHeader = '') => {
  if (!cookieHeader || typeof cookieHeader !== 'string') return {}
  return cookieHeader.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=')
    if (idx === -1) return acc
    const key = part.slice(0, idx).trim()
    const rawVal = part.slice(idx + 1).trim()
    if (!key) return acc
    try {
      acc[key] = decodeURIComponent(rawVal)
    } catch {
      acc[key] = rawVal
    }
    return acc
  }, {})
}

const setAuthCookie = (res, token) => {
  if (typeof res?.cookie === 'function') {
    res.cookie(getCookieName(), token, getCookieOptions())
  }
}

const clearAuthCookie = (res) => {
  if (typeof res?.clearCookie === 'function') {
    const { maxAge, ...clearOpts } = getCookieOptions()
    res.clearCookie(getCookieName(), clearOpts)
  }
}

const generateToken = (user, expiresIn = '5h') => {
  return sign(
    { userId: user.id, email: user.email, role: user.role },
    env.SecretKey,
    { expiresIn }
  )
}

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

const verifyToken = (req, res, next) => {
  const token = extractTokenFromRequest(req)

  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado. Token no proporcionado.' })
  }

  verify(token, env.SecretKey, (err, decoded) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expirado.' })
      }
      return res.status(401).json({ error: 'Token inválido.' })
    }

    req.user = decoded
    const userId = decoded.userId ?? decoded.id
    const userRole = decoded.role
    req.userInfo = { userId, userRole }

    return next()
  })
}

export {
  generateToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
  parseCookies
}

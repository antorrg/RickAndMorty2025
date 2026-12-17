import env from '../../../config/envConfig.js'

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

export {
  getCookieName,
  getCookieOptions,
  parseCookies
}

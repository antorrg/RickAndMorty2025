import pkg from 'jsonwebtoken'
import env from '../../config/envConfig.js'

const { sign, verify } = pkg

const generateToken = (user, expiresIn = '5h') => {
  return sign(
    { userId: user.id, email: user.email, role: user.role },
    env.SecretKey,
    { expiresIn }
  )
}

const verifyToken = (req, res, next) => {
  let token = req.headers['x-access-token'] || req.headers.authorization

  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado. Token no proporcionado.' })
  }

  if (token.startsWith('Bearer ')) {
    token = token.slice(7)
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
  verifyToken
}

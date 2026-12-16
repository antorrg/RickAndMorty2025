const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.userInfo) {
      return res.status(401).json({ error: 'Unauthorized access' })
    }

    const { userRole } = req.userInfo

    if (allowedRoles.includes(userRole)) {
      return next()
    }

    return res.status(403).json({ error: 'Unauthorized access' })
  }
}

export default checkRole

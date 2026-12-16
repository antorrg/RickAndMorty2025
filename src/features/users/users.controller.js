import env from '../../config/envConfig.js'
import eh from '../../shared/utils/errorHandler.js'
import {
  setAuthCookie,
  clearAuthCookie,
  verifyAuth0IdToken
} from '../../shared/auth/index.js'

class UsersController {
  constructor (usersService) {
    this.usersService = usersService
  }

  register = eh.catchController(async (req, res) => {
    const {
      idToken,
      email,
      password,
      nickname,
      given_name: givenName,
      picture,
      sub
    } = req.body

    if (idToken) {
      const verified = await verifyAuth0IdToken(idToken)
      const send = await this.usersService.registerOrLoginWithAuth0({
        email: verified.email,
        password: null,
        nickname: verified.nickname || nickname || '',
        given_name: verified.given_name || givenName || '',
        picture: verified.picture || picture || null,
        sub: verified.sub
      })
      setAuthCookie(res, send.token)
      return res.status(201).json(send)
    }

    if (email && sub && !password) {
      if (env.Auth0Domain && env.Auth0ClientId) {
        eh.throwError('Se requiere idToken de Auth0 verificado', 401)
      }
      const send = await this.usersService.registerOrLoginWithAuth0({
        email,
        password,
        nickname,
        given_name: givenName,
        picture,
        sub
      })
      setAuthCookie(res, send.token)
      return res.status(201).json(send)
    }

    if (email && password) {
      const send = await this.usersService.registerWithPassword({ email, password })
      setAuthCookie(res, send.token)
      return res.status(201).json(send)
    }

    eh.throwError('missing password or sub', 400)
  })

  login = eh.catchController(async (req, res) => {
    const { email, password } = req.body
    const send = await this.usersService.loginWithPassword({ email, password })
    setAuthCookie(res, send.token)
    res.status(201).json(send)
  })

  me = eh.catchController(async (req, res) => {
    const user = await this.usersService.getUserById(req.userInfo.userId)
    res.status(200).json({ user })
  })

  logout = eh.catchController(async (req, res) => {
    clearAuthCookie(res)
    res.status(200).json({ message: 'Sesión cerrada.' })
  })

  getPaginated = eh.catchController(async (req, res) => {
    const { page = 0, size = 20 } = req.query
    const response = await this.usersService.getPaginatedUsers(page, size)
    res.status(200).json(response)
  })

  getById = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.getUserById(id)
    res.status(200).json(response)
  })

  getAllSuper = eh.catchController(async (req, res) => {
    const response = await this.usersService.getAllUsers()
    res.status(200).json(response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.updateUser(id, req.body, req.userInfo)
    res.status(200).json(response)
  })

  updateSuper = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.updateSuperUser(id, req.body)
    res.status(200).json(response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.deleteUser(id)
    res.status(200).json(response)
  })
}

export default UsersController

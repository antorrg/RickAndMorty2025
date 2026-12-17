import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'
import Auth from '../../shared/auth/Auth.js'

class UsersController {
  constructor (usersService) {
    this.usersService = usersService
  }

  register = eh.catchController(async (req, res) => {
    const send = await this.usersService.registerWithPassword(req.body)
    Auth.setCookie(res, send.token)
    return responder(res, 201, send)
  })

  login = eh.catchController(async (req, res) => {
    const send = await this.usersService.loginWithPassword(req.body)
    Auth.setCookie(res, send.token)
    return responder(res, 201, send)
  })

  auth0Login = eh.catchController(async (req, res) => {
    const send = await this.usersService.registerOrLoginWithAuth0(req.auth0User)
    Auth.setCookie(res, send.token)
    return responder(res, 201, send)
  })

  me = eh.catchController(async (req, res) => {
    const user = await this.usersService.getUserById(req.userInfo.userId)
    return responder(res, 200, { user })
  })

  logout = eh.catchController(async (req, res) => {
    Auth.clearCookie(res)
    return responder(res, 200, { message: 'Sesión cerrada.' })
  })

  getPaginated = eh.catchController(async (req, res) => {
    const { page, size } = req.context.query
    const response = await this.usersService.getPaginatedUsers(page, size)
    return responder(res, 200, response)
  })

  getById = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.getUserById(id)
    return responder(res, 200, response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.updateUser(id, req.body, req.userInfo)
    return responder(res, 200, response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.usersService.deleteUser(id)
    return responder(res, 200, response)
  })
}

export default UsersController

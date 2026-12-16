import eh from '../../shared/utils/errorHandler.js'

class UsersController {
  constructor (usersService) {
    this.usersService = usersService
  }

  register = eh.catchController(async (req, res) => {
    const { email, password, nickname, given_name: givenName, picture, sub } = req.body
    if (email && sub && !password) {
      const send = await this.usersService.registerOrLoginWithAuth0({
        email,
        password,
        nickname,
        given_name: givenName,
        picture,
        sub
      })
      return res.status(201).json(send)
    }
    if (email && password) {
      const send = await this.usersService.registerWithPassword({ email, password })
      return res.status(201).json(send)
    }
    eh.throwError('missing password or sub', 400)
  })

  login = eh.catchController(async (req, res) => {
    const { email, password } = req.body
    const send = await this.usersService.loginWithPassword({ email, password })
    res.status(201).json(send)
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

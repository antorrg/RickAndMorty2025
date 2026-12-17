import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { usersService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import UsersController from './UsersController.js'
import * as sch from './users.schemas.js'

const usersRouter = Router()
const controller = new UsersController(usersService)

usersRouter.get(
  '/user',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.validateQuery(sch.paginationQuery),
  controller.getPaginated
)

usersRouter.get(
  '/user/me',
  Auth.verifyToken,
  controller.me
)

usersRouter.get(
  '/user/:id',
  Auth.verifyToken,
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  controller.getById
)

usersRouter.post(
  '/user',
  Validator.validateBody(sch.register),
  Validator.validateRegex(Validator.ValidReg.EMAIL, 'email', 'Invalid email format'),
  controller.register
)

usersRouter.post(
  '/user/login',
  Validator.validateBody(sch.login),
  Validator.validateRegex(Validator.ValidReg.EMAIL, 'email', 'Invalid email format'),
  controller.login
)

usersRouter.post(
  '/user/auth0',
  Validator.validateBody(sch.auth0),
  Auth.verifyAuth0Token,
  controller.auth0Login
)

usersRouter.post(
  '/user/logout',
  controller.logout
)

usersRouter.put(
  '/user/:id',
  Auth.verifyToken,
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  Validator.validateBody(sch.update),
  Auth.preventSuperUserPasswordChange,
  controller.update
)

usersRouter.delete(
  '/user/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  Auth.preventSuperUserDelete,
  controller.remove
)

export default usersRouter

import { Router } from 'express'
import { usersService } from '../../shared/dependencies.js'
import {
  verifyToken,
  checkRole,
  validUserCreate,
  validUserLog,
  validUserSu,
  verifyUsPas,
  verifyDoNotDel
} from '../../shared/auth/index.js'
import UsersController from './users.controller.js'

const usersRouter = Router()
const controller = new UsersController(usersService)

usersRouter.get('/user', verifyToken, checkRole([0, 2]), controller.getPaginated)
usersRouter.get('/user/me', verifyToken, controller.me)
usersRouter.get('/user/:id', verifyToken, controller.getById)
usersRouter.post('/user', validUserCreate, controller.register)
usersRouter.post('/user/login', validUserLog, controller.login)
usersRouter.post('/user/logout', controller.logout)
usersRouter.put('/user/:id', verifyToken, verifyUsPas, controller.update)
usersRouter.delete('/user/:id', verifyToken, checkRole([0, 2]), verifyDoNotDel, controller.remove)

usersRouter.get('/usersu', validUserSu, controller.getAllSuper)
usersRouter.put('/usersu/:id', validUserSu, controller.updateSuper)

export default usersRouter

import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { videogamesService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import VideogamesController from './VideogamesController.js'
import * as sch from './videogames.schemas.js'

const videogamesRouter = Router()
const controller = new VideogamesController(videogamesService)

videogamesRouter.get(
  '/games',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.validateQuery(sch.listQuery),
  controller.getAdminList
)

videogamesRouter.get(
  '/games/:id',
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  controller.getDetail
)

videogamesRouter.get(
  '/videogames',
  Validator.validateQuery(sch.listQuery),
  controller.getPublicList
)

videogamesRouter.post(
  '/videogamesByIds',
  Validator.validateBody(sch.byIds),
  controller.getByIds
)

videogamesRouter.post(
  '/games',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.validateBody(sch.createGame),
  controller.create
)

videogamesRouter.put(
  '/games/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  Validator.validateBody(sch.updateGame),
  controller.update
)

videogamesRouter.delete(
  '/games/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.UUIDv4),
  controller.remove
)

export default videogamesRouter

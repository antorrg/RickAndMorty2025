import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { platformsService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import PlatformsController from './PlatformsController.js'
import * as sch from './platforms.schemas.js'

const platformRouter = Router()
const controller = new PlatformsController(platformsService)

platformRouter.get('/platforms', controller.getAll)

platformRouter.post(
  '/platform',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.validateBody(sch.nameBody),
  controller.create
)

platformRouter.put(
  '/platform/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.INT),
  Validator.validateBody(sch.nameBody),
  controller.update
)

platformRouter.delete(
  '/platforms/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.INT),
  controller.remove
)

export default platformRouter

import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { genresService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import GenresController from './GenresController.js'
import * as sch from './genres.schemas.js'

const genresRouter = Router()
const controller = new GenresController(genresService)

genresRouter.get('/genres', controller.getAll)

genresRouter.post(
  '/genre',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.validateBody(sch.nameBody),
  controller.create
)

genresRouter.put(
  '/genre/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.INT),
  Validator.validateBody(sch.nameBody),
  controller.update
)

genresRouter.delete(
  '/genres/:id',
  Auth.verifyToken,
  Auth.checkRole([0, 2]),
  Validator.paramId('id', Validator.ValidReg.INT),
  controller.remove
)

export default genresRouter

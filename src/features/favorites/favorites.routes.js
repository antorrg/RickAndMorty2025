import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { favoritesService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import FavoritesController from './FavoritesController.js'
import * as sch from './favorites.schemas.js'

const favRouter = Router()
const controller = new FavoritesController(favoritesService)

favRouter.post(
  '/favorite',
  Auth.verifyToken,
  Validator.validateBody(sch.createFavorite),
  controller.addFavorite
)

favRouter.get(
  '/favorite',
  Auth.verifyToken,
  controller.getFavorites
)

favRouter.delete(
  '/favorite/:id',
  Auth.verifyToken,
  Validator.paramId('id', Validator.ValidReg.INT),
  controller.deleteFavorite
)

export default favRouter

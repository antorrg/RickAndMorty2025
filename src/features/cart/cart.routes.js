import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { cartService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import CartController from './CartController.js'
import * as sch from './cart.schemas.js'

const cartRouter = Router()
const controller = new CartController(cartService)

cartRouter.get(
  '/getUserShoppingCart/:userID',
  Validator.paramId('userID', Validator.ValidReg.UUIDv4),
  controller.getUserCart
)

cartRouter.post(
  '/createShoppingCart',
  Auth.verifyToken,
  Validator.validateBody(sch.replaceCart),
  controller.replaceUserCart
)

export default cartRouter

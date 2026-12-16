import { Router } from 'express'
import { cartService } from '../../shared/dependencies.js'
import { verifyToken } from '../../shared/auth/index.js'
import CartController from './cart.controller.js'

const cartRouter = Router()
const controller = new CartController(cartService)

cartRouter.get('/getUserShoppingCart/:userID', controller.getUserCart)
cartRouter.post('/createShoppingCart', verifyToken, controller.replaceUserCart)

export default cartRouter

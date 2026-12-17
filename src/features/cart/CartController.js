import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'

class CartController {
  constructor (cartService) {
    this.cartService = cartService
  }

  getUserCart = eh.catchController(async (req, res) => {
    const { userID } = req.params
    const response = await this.cartService.getUserCart(userID)
    return responder(res, 200, response)
  })

  replaceUserCart = eh.catchController(async (req, res) => {
    const { userID, cartItems } = req.body
    const response = await this.cartService.replaceUserCart(userID, cartItems)
    return responder(res, 200, response)
  })
}

export default CartController

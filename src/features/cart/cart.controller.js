import eh from '../../shared/utils/errorHandler.js'

class CartController {
  constructor (cartService) {
    this.cartService = cartService
  }

  getUserCart = eh.catchController(async (req, res) => {
    const { userID } = req.params
    const response = await this.cartService.getUserCart(userID)
    res.status(200).json(response)
  })

  replaceUserCart = eh.catchController(async (req, res) => {
    const { userID, cartItems } = req.body
    const response = await this.cartService.replaceUserCart(userID, cartItems)
    res.status(200).json(response)
  })
}

export default CartController

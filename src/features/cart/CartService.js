class CartService {
  constructor (cartRepository) {
    this.cartRepository = cartRepository
  }

  async getUserCart (userId) {
    return this.cartRepository.findByUserId(userId)
  }

  async replaceUserCart (userId, cartItems = []) {
    const normalizedItems = cartItems.map((obj) => ({
      userId,
      gameId: obj.gameId ?? obj.id,
      quantity: obj.quantity
    }))
    return this.cartRepository.replaceUserCart(userId, normalizedItems)
  }
}

export default CartService

class CartRepository {
  constructor (baseRepository) {
    this.baseRepo = baseRepository
  }

  async findByUserId (userId) {
    const rows = await this.baseRepo.findAll({
      where: { userId }
    })
    return rows.map((obj) => ({
      id: obj.gameId,
      quantity: obj.quantity
    }))
  }

  async replaceUserCart (userId, cartItems) {
    await this.baseRepo.destroy({ userId })
    const created = await this.baseRepo.bulkCreate(cartItems)
    return created.map((obj) => ({
      id: obj.gameId,
      quantity: obj.quantity
    }))
  }
}

export default CartRepository

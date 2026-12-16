import { Op, Sequelize } from 'sequelize'
import { mapRatingUserDisplay } from './payments.mapper.js'

class PaymentsRepository {
  constructor ({ orderRepo, orderItemsRepo, ratingRepo, userRepo }) {
    this.orderRepo = orderRepo
    this.orderItemsRepo = orderItemsRepo
    this.ratingRepo = ratingRepo
    this.userRepo = userRepo
  }

  async createOrder (userId) {
    return this.orderRepo.create({
      userId,
      status: 'waiting'
    })
  }

  async findRatedItemsHistory (userId, itemIds) {
    return this.orderItemsRepo.findAll({
      where: {
        itemId: itemIds,
        userId,
        isRated: true
      }
    })
  }

  async bulkCreateOrderItems (items) {
    return this.orderItemsRepo.bulkCreate(items)
  }

  async updateOrderPreferenceId (orderId, preferenceId) {
    return this.orderRepo.update(
      { preferenceId },
      { id: orderId },
      { returning: true }
    )
  }

  async updateOrderStatus (orderId, status, statusDetail, transactionId) {
    return this.orderRepo.update(
      { status, statusDetail, transactionId },
      { id: orderId },
      { returning: true }
    )
  }

  async updateOrderItemsStatus (orderId, status) {
    return this.orderItemsRepo.update(
      { status },
      { orderId },
      { returning: true }
    )
  }

  async findOrderById (orderId) {
    return this.orderRepo.findOne({ id: orderId })
  }

  async findOrderItemsByOrderId (orderId, attributes) {
    const options = { where: { orderId } }
    if (attributes) options.attributes = attributes
    return this.orderItemsRepo.findAll(options)
  }

  async findPaginatedOrdersByUser (userId, page, size, status) {
    const filters = {
      userId,
      status: status || { [Op.ne]: 'waiting' }
    }

    return this.orderRepo.findAndCountAll({
      where: filters,
      limit: size,
      offset: page * size,
      distinct: true
    })
  }

  async findPaginatedPendingRatingsByUser (userId, page, size) {
    return this.orderItemsRepo.findAndCountAll({
      where: {
        userId,
        isRated: false,
        status: 'approved'
      },
      limit: size,
      offset: page * size,
      distinct: true
    })
  }

  async createRating ({ itemId, comment, score, userId }) {
    return this.ratingRepo.create({
      itemId,
      comment,
      score,
      userId
    })
  }

  async markItemsAsRated (userId, itemId) {
    return this.orderItemsRepo.update(
      { isRated: true },
      { itemId, userId, isRated: false },
      { returning: true }
    )
  }

  async getRatingSummaryByItemId (itemId) {
    const avgRatedItem = await this.ratingRepo.findOne(
      { itemId },
      { attributes: [[Sequelize.fn('AVG', Sequelize.col('score')), 'avgScore']] }
    )

    const ratedItemData = await this.ratingRepo.findAll({
      where: { itemId },
      attributes: [
        'score',
        [Sequelize.fn('COUNT', Sequelize.col('score')), 'count']
      ],
      group: ['score']
    })

    const registerCounter = await this.ratingRepo.count({
      where: { itemId }
    })

    const arrayScorePercentajes = ratedItemData.map((aux) => {
      const auxCount = +aux.get('count')
      return {
        score: aux.get('score'),
        count: auxCount,
        percent: registerCounter > 0 ? (auxCount / registerCounter) * 100 : 0
      }
    })

    const lastTenRatings = await this.ratingRepo.findAll({
      where: { itemId },
      limit: 10,
      order: [['createdAt', 'DESC']]
    })

    const userIdArray = lastTenRatings.map((r) => r.userId)
    const usersData = userIdArray.length > 0
      ? await this.userRepo.findAll({ where: { id: userIdArray } })
      : []

    const auxLastTenRatings = lastTenRatings.map((rating) => {
      const userData = usersData.find((u) => u.id === rating.userId)
      return mapRatingUserDisplay(rating, userData)
    })

    const scorePercentajes = []
    for (let i = 5; i >= 1; i--) {
      const found = arrayScorePercentajes.find((star) => star.score === i)
      scorePercentajes.push(found || { score: i, count: 0, percent: 0 })
    }

    return {
      avgScore: +(avgRatedItem?.get('avgScore') ?? 0),
      scorePercentajes,
      lastTenRatings: auxLastTenRatings
    }
  }
}

export default PaymentsRepository

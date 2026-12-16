import env from '../../config/envConfig.js'
import eh from '../../shared/utils/errorHandler.js'
import { buildPaymentsPagination } from './payments.mapper.js'

class PaymentsService {
  constructor ({
    paymentsRepository,
    videogamesRepository,
    cartService,
    mercadoPagoService,
    emailService
  }) {
    this.paymentsRepository = paymentsRepository
    this.videogamesRepository = videogamesRepository
    this.cartService = cartService
    this.mercadoPagoService = mercadoPagoService
    this.emailService = emailService
  }

  async createPurchaseOrder ({ userID, userEmail, items }) {
    if (!items || items.length === 0) {
      eh.throwError('No items attached', 400)
    }

    const order = await this.paymentsRepository.createOrder(userID)
    if (!order) {
      eh.throwError('Order_not_created', 500)
    }

    const itemIds = items.map((item) => item.id)
    const itemsHistory = await this.paymentsRepository.findRatedItemsHistory(userID, itemIds)

    const bulkItems = items.map((item) => ({
      itemId: item.id,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      currencyId: item.currency_id,
      orderId: order.id,
      userId: userID,
      isRated: itemsHistory.some((hist) => hist.itemId === item.id),
      status: 'waiting'
    }))

    const createdItems = await this.paymentsRepository.bulkCreateOrderItems(bulkItems)
    if (!createdItems) {
      eh.throwError('Items_not_created', 500)
    }

    const normalizedItems = items.map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price)
    }))

    const frontUrl = env.UrlFront ? env.UrlFront.replace(/\/$/, '') : ''
    const mpBaseUrl = env.MpPort ? env.MpPort.replace(/\/$/, '') : ''

    const preferenceBody = {
      items: normalizedItems,
      external_reference: `${order.id}-_${userEmail}-_${userID}`
    }

    if (frontUrl) {
      preferenceBody.back_urls = {
        success: `${frontUrl}/checkout/Succesfull`,
        failure: `${frontUrl}/checkout/Failure`,
        pending: `${frontUrl}/checkout/Pending`
      }
      if (frontUrl.startsWith('https://')) {
        preferenceBody.auto_return = 'approved'
      }
    }

    if (mpBaseUrl) {
      preferenceBody.notification_url = `${mpBaseUrl}/paymentResultwebhook`
    }

    const mpPreference = await this.mercadoPagoService.createPreference(preferenceBody)
    const [numUpdatedRows] = await this.paymentsRepository.updateOrderPreferenceId(order.id, mpPreference.id)

    if (numUpdatedRows === 0) {
      eh.throwError('Order_not_update', 400)
    }

    return { body: mpPreference }
  }

  async handlePaymentWebhook ({ type, dataId, xSignature, xRequestId }) {
    if (type === 'payment' && dataId) {
      this.mercadoPagoService.validateWebhookSignature({
        xSignature,
        xRequestId,
        dataId
      })

      const paymentData = await this.mercadoPagoService.getPaymentById(dataId)
      if (!paymentData || !paymentData.external_reference) {
        eh.throwError('Pago sin external_reference', 400)
      }

      const [rawOrderId, userEmail, userId] = paymentData.external_reference.split('-_')
      const orderId = parseInt(rawOrderId, 10)

      const [numUpdatedOrder] = await this.paymentsRepository.updateOrderStatus(
        orderId,
        paymentData.status,
        paymentData.status_detail,
        String(paymentData.id)
      )
      if (numUpdatedOrder === 0) {
        eh.throwError('orden no encontrado', 404)
      }

      const [numUpdatedItems] = await this.paymentsRepository.updateOrderItemsStatus(
        orderId,
        paymentData.status
      )
      if (numUpdatedItems === 0) {
        eh.throwError('items no encontrados', 404)
      }

      if (paymentData.status === 'approved' && userId) {
        await this.cartService.replaceUserCart(userId, [])
      }

      if (userEmail) {
        await this.emailService.sendPurchaseResultEmail(
          userEmail,
          paymentData.status,
          paymentData.additional_info?.items || []
        )
      }
    }

    return { result: 'Resultado del pago' }
  }

  async getPurchaseOrderByReference (externalReference) {
    if (!externalReference || typeof externalReference !== 'string') {
      eh.throwError('Missing external_reference parameter', 400)
    }

    const [rawOrderId] = externalReference.split('-_')
    const orderId = parseInt(rawOrderId, 10)
    if (Number.isNaN(orderId)) {
      eh.throwError('Invalid external_reference format', 400)
    }

    const orderData = await this.paymentsRepository.findOrderById(orderId)
    if (!orderData) {
      eh.throwError('No_order_exists', 404)
    }

    const orderItems = await this.paymentsRepository.findOrderItemsByOrderId(orderId)
    let totalCost = 0
    const ids = orderItems.map((item) => {
      totalCost += item.quantity * item.unitPrice
      return item.itemId
    })

    const videogamesByIds = await this.videogamesRepository.findPublicByIdsView(ids)
    const videogamesData = videogamesByIds.map((item) => {
      const auxObj = orderItems.find((obj) => obj.itemId === item.id)
      return {
        ...item,
        quantity: auxObj.quantity,
        unitPrice: auxObj.unitPrice,
        currencyId: auxObj.currencyId
      }
    })

    orderData.totalCost = totalCost
    return { orderData, videogamesData }
  }

  async getOrdersByUserId (userID, page = 0, size = 5, status) {
    const parsedPage = Number(page)
    const parsedSize = Number(size)

    const { count, rows } = await this.paymentsRepository.findPaginatedOrdersByUser(
      userID,
      parsedPage,
      parsedSize,
      status
    )

    const ordersData = []
    if (count) {
      for (const orderRow of rows) {
        const orderItems = await this.paymentsRepository.findOrderItemsByOrderId(
          orderRow.id,
          ['itemId', 'quantity', 'unitPrice', 'currencyId']
        )

        let totalCost = 0
        const ids = []
        orderItems.forEach((el) => {
          ids.push(el.itemId)
          totalCost += el.quantity * el.unitPrice
        })

        const videogamesByIds = await this.videogamesRepository.findPublicByIdsView(ids, { includeDetails: true })
        ordersData.push({
          ...orderRow.get(),
          items: videogamesByIds.map((item) => {
            const auxObj = orderItems.find((obj) => obj.itemId === item.id)
            return {
              ...item,
              quantity: auxObj.quantity,
              unitPrice: auxObj.unitPrice,
              currencyId: auxObj.currencyId
            }
          }),
          totalCost
        })
      }
    }

    return {
      ordersData,
      PaginationData: buildPaymentsPagination(count, parsedPage, parsedSize)
    }
  }

  async getRatedPendingItemsByUserId (userID, page = 0, size = 5) {
    const parsedPage = +page
    const parsedSize = +size

    const { count, rows } = await this.paymentsRepository.findPaginatedPendingRatingsByUser(
      userID,
      parsedPage,
      parsedSize
    )

    let ratedPendingItems = []
    if (count) {
      const ids = rows.map((item) => item.itemId)
      const videogamesByIds = await this.videogamesRepository.findPublicByIdsView(ids, { includeDetails: true })
      ratedPendingItems = videogamesByIds.map((item) => {
        const auxObj = rows.find((obj) => obj.itemId === item.id)
        return {
          ...item,
          quantity: auxObj.quantity,
          unitPrice: auxObj.unitPrice,
          currencyId: auxObj.currencyId
        }
      })
    }

    return {
      ratedPendingItems,
      PaginationData: buildPaymentsPagination(count, parsedPage, parsedSize)
    }
  }

  async getRatedByItemId (itemID) {
    return this.paymentsRepository.getRatingSummaryByItemId(itemID)
  }

  async createUserRating ({ userID, itemID, comment, score }) {
    const ratedData = await this.paymentsRepository.createRating({
      itemId: itemID,
      comment,
      score,
      userId: userID
    })

    if (!ratedData) {
      eh.throwError('Rated_not_created', 500)
    }

    const [numUpdatedItems] = await this.paymentsRepository.markItemsAsRated(userID, itemID)
    if (numUpdatedItems === 0) {
      eh.throwError('items no encontrados', 404)
    }

    return ratedData
  }
}

export default PaymentsService

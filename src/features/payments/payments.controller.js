import eh from '../../shared/utils/errorHandler.js'

class PaymentsController {
  constructor (paymentsService) {
    this.paymentsService = paymentsService
  }

  getOrdersByUserId = eh.catchController(async (req, res) => {
    const { userID, page = 0, size = 5, status } = req.query
    const ordersData = await this.paymentsService.getOrdersByUserId(userID, page, size, status)
    res.status(201).json(ordersData)
  })

  getPurchaseOrder = eh.catchController(async (req, res) => {
    const { external_reference: externalReference } = req.query
    const orderData = await this.paymentsService.getPurchaseOrderByReference(externalReference)
    res.status(201).json(orderData)
  })

  getRatedByItemId = eh.catchController(async (req, res) => {
    const { itemID } = req.params
    const response = await this.paymentsService.getRatedByItemId(itemID)
    res.status(200).json(response)
  })

  getRatedPendingItemsByUserId = eh.catchController(async (req, res) => {
    const { userID, page = 0, size = 5 } = req.query
    const ratedPendingItems = await this.paymentsService.getRatedPendingItemsByUserId(userID, page, size)
    res.status(201).json(ratedPendingItems)
  })

  createPurchaseOrder = eh.catchController(async (req, res) => {
    const response = await this.paymentsService.createPurchaseOrder(req.body)
    res.status(201).json(response)
  })

  paymentWebhook = eh.catchController(async (req, res) => {
    const type = req.query.type || req.body?.type || req.query.topic || req.body?.topic
    const dataId = req.query['data.id'] || req.body?.data?.id || req.query.id
    const response = await this.paymentsService.handlePaymentWebhook({
      type,
      dataId,
      xSignature: req.headers['x-signature'],
      xRequestId: req.headers['x-request-id']
    })
    res.status(201).json(response)
  })

  createUserRating = eh.catchController(async (req, res) => {
    const ratedData = await this.paymentsService.createUserRating(req.body)
    res.status(201).json(ratedData)
  })
}

export default PaymentsController

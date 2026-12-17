import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'

class PaymentsController {
  constructor (paymentsService) {
    this.paymentsService = paymentsService
  }

  getOrdersByUserId = eh.catchController(async (req, res) => {
    const { userID, page, size, status } = req.context.query
    const ordersData = await this.paymentsService.getOrdersByUserId(userID, page, size, status)
    return responder(res, 200, ordersData)
  })

  getPurchaseOrder = eh.catchController(async (req, res) => {
    const { external_reference: externalReference } = req.context.query
    const orderData = await this.paymentsService.getPurchaseOrderByReference(externalReference)
    return responder(res, 200, orderData)
  })

  getRatedByItemId = eh.catchController(async (req, res) => {
    const { itemID } = req.params
    const response = await this.paymentsService.getRatedByItemId(itemID)
    return responder(res, 200, response)
  })

  getRatedPendingItemsByUserId = eh.catchController(async (req, res) => {
    const { userID, page, size } = req.context.query
    const ratedPendingItems = await this.paymentsService.getRatedPendingItemsByUserId(userID, page, size)
    return responder(res, 200, ratedPendingItems)
  })

  createPurchaseOrder = eh.catchController(async (req, res) => {
    const response = await this.paymentsService.createPurchaseOrder(req.body)
    return responder(res, 201, response)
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
    return responder(res, 201, response)
  })

  createUserRating = eh.catchController(async (req, res) => {
    const ratedData = await this.paymentsService.createUserRating(req.body)
    return responder(res, 201, ratedData)
  })
}

export default PaymentsController

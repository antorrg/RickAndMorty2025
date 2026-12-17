import { Router } from 'express'
import { Validator } from 'req-valid-express'
import { paymentsService } from '../../shared/dependencies.js'
import Auth from '../../shared/auth/Auth.js'
import PaymentsController from './PaymentsController.js'
import * as sch from './payments.schemas.js'

const paymentsRouter = Router()
const controller = new PaymentsController(paymentsService)

paymentsRouter.get(
  '/getParchuseOrder',
  Auth.verifyToken,
  Validator.validateQuery(sch.purchaseOrderQuery),
  controller.getPurchaseOrder
)

paymentsRouter.get('/success', (req, res) => res.send('success'))
paymentsRouter.get('/failure', (req, res) => res.send('failure'))
paymentsRouter.get('/pending', (req, res) => res.send('pending'))

paymentsRouter.get(
  '/getOrdersByUserId',
  Auth.verifyToken,
  Validator.validateQuery(sch.ordersByUserQuery),
  controller.getOrdersByUserId
)

paymentsRouter.get(
  '/getRatedPendingItemsByUserId',
  Auth.verifyToken,
  Validator.validateQuery(sch.ratedPendingQuery),
  controller.getRatedPendingItemsByUserId
)

paymentsRouter.get(
  '/getRatedByItemId/:itemID',
  Validator.paramId('itemID', Validator.ValidReg.UUIDv4),
  controller.getRatedByItemId
)

paymentsRouter.post(
  '/paymentResultwebhook',
  controller.paymentWebhook
)

paymentsRouter.post(
  '/createParchuseOrder',
  Auth.verifyToken,
  Validator.validateBody(sch.createPurchaseOrder),
  Validator.validateRegex(Validator.ValidReg.EMAIL, 'userEmail', 'Invalid email format'),
  controller.createPurchaseOrder
)

paymentsRouter.post(
  '/postUserRated',
  Auth.verifyToken,
  Validator.validateBody(sch.createUserRating),
  controller.createUserRating
)

export default paymentsRouter

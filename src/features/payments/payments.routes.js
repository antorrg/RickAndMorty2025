import { Router } from 'express'
import { paymentsService } from '../../shared/dependencies.js'
import { verifyToken } from '../../shared/auth/index.js'
import PaymentsController from './payments.controller.js'

const paymentsRouter = Router()
const controller = new PaymentsController(paymentsService)

paymentsRouter.get('/getParchuseOrder', verifyToken, controller.getPurchaseOrder)
paymentsRouter.get('/success', (req, res) => res.send('success'))
paymentsRouter.get('/failure', (req, res) => res.send('failure'))
paymentsRouter.get('/pending', (req, res) => res.send('pending'))
paymentsRouter.get('/getOrdersByUserId', verifyToken, controller.getOrdersByUserId)
paymentsRouter.get('/getRatedPendingItemsByUserId', verifyToken, controller.getRatedPendingItemsByUserId)
paymentsRouter.get('/getRatedByItemId/:itemID', controller.getRatedByItemId)
paymentsRouter.post('/paymentResultwebhook', controller.paymentWebhook)
paymentsRouter.post('/createParchuseOrder', verifyToken, controller.createPurchaseOrder)
paymentsRouter.post('/postUserRated', verifyToken, controller.createUserRating)

export default paymentsRouter

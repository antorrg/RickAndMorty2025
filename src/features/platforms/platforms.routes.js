import { Router } from 'express'
import { platformsService } from '../../shared/dependencies.js'
import { verifyToken, checkRole } from '../../shared/auth/index.js'
import PlatformsController from './platforms.controller.js'

const platformRouter = Router()
const controller = new PlatformsController(platformsService)

platformRouter.get('/platforms', controller.getAll)
platformRouter.post('/platform', verifyToken, checkRole([0, 2]), controller.create)
platformRouter.put('/platform/:id', verifyToken, checkRole([0, 2]), controller.update)
platformRouter.delete('/platforms/:id', verifyToken, checkRole([0, 2]), controller.remove)

export default platformRouter

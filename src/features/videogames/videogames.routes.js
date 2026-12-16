import { Router } from 'express'
import { videogamesService } from '../../shared/dependencies.js'
import { verifyToken, checkRole } from '../../shared/auth/index.js'
import VideogamesController from './videogames.controller.js'

const videogamesRouter = Router()
const controller = new VideogamesController(videogamesService)

videogamesRouter.get('/games', verifyToken, checkRole([0, 2]), controller.getAdminList)
videogamesRouter.get('/games/:id', controller.getDetail)
videogamesRouter.get('/videogames', controller.getPublicList)
videogamesRouter.post('/videogamesByIds', controller.getByIds)
videogamesRouter.post('/games', verifyToken, checkRole([0, 2]), controller.create)
videogamesRouter.put('/games/:id', verifyToken, checkRole([0, 2]), controller.update)
videogamesRouter.delete('/games/:id', verifyToken, checkRole([0, 2]), controller.remove)

export default videogamesRouter

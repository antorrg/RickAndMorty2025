import { Router } from 'express'
import { genresService } from '../../shared/dependencies.js'
import { verifyToken, checkRole } from '../../shared/auth/index.js'
import GenresController from './genres.controller.js'

const genresRouter = Router()
const controller = new GenresController(genresService)

genresRouter.get('/genres', controller.getAll)
genresRouter.post('/genre', verifyToken, checkRole([0, 2]), controller.create)
genresRouter.put('/genre/:id', verifyToken, checkRole([0, 2]), controller.update)
genresRouter.delete('/genres/:id', verifyToken, checkRole([0, 2]), controller.remove)

export default genresRouter

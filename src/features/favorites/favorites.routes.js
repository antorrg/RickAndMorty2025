import { Router } from 'express'
import { favoritesService } from '../../shared/dependencies.js'
import { verifyToken } from '../../shared/auth/index.js'
import FavoritesController from './favorites.controller.js'

const favRouter = Router()
const controller = new FavoritesController(favoritesService)

favRouter.post('/favorite', verifyToken, controller.addFavorite)
favRouter.get('/favorite', verifyToken, controller.getFavorites)
favRouter.delete('/favorite/:id', verifyToken, controller.deleteFavorite)

export default favRouter

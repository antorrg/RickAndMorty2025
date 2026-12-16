import { Router } from 'express'
import videogamesRouter from './features/videogames/videogames.routes.js'
import genresRouter from './features/genres/genres.routes.js'
import platformRouter from './features/platforms/platforms.routes.js'
import usersRouter from './features/users/users.routes.js'
import paymentsRouter from './features/payments/payments.routes.js'
import cartRouter from './features/cart/cart.routes.js'
import favRouter from './features/favorites/favorites.routes.js'

const mainRouter = Router()

mainRouter.use(videogamesRouter)
mainRouter.use(genresRouter)
mainRouter.use(platformRouter)
mainRouter.use(usersRouter)
mainRouter.use(paymentsRouter)
mainRouter.use(cartRouter)
mainRouter.use(favRouter)

export default mainRouter

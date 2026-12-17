import * as db from '../config/database.js'
import BaseRepository from './repositories/BaseRepository.js'
import mercadoPagoService from './providers/mercadoPagoService.js'
import emailService from './providers/emailService.js'
import GenresRepository from '../features/genres/GenresRepository.js'
import GenresService from '../features/genres/GenresService.js'
import PlatformsRepository from '../features/platforms/PlatformsRepository.js'
import PlatformsService from '../features/platforms/PlatformsService.js'
import FavoritesRepository from '../features/favorites/FavoritesRepository.js'
import FavoritesService from '../features/favorites/FavoritesService.js'
import CartRepository from '../features/cart/CartRepository.js'
import CartService from '../features/cart/CartService.js'
import UsersRepository from '../features/users/UsersRepository.js'
import UsersService from '../features/users/UsersService.js'
import VideogamesRepository from '../features/videogames/VideogamesRepository.js'
import VideogamesService from '../features/videogames/VideogamesService.js'
import PaymentsRepository from '../features/payments/PaymentsRepository.js'
import PaymentsService from '../features/payments/PaymentsService.js'

// Repositorios base ORM (composición)
const genreBaseRepo = new BaseRepository(db.Genre)
const platformBaseRepo = new BaseRepository(db.Platform)
const favoriteBaseRepo = new BaseRepository(db.Favorite)
const userBaseRepo = new BaseRepository(db.User)
const cartBaseRepo = new BaseRepository(db.Cart)
const videogameBaseRepo = new BaseRepository(db.Videogame)
const orderBaseRepo = new BaseRepository(db.PurchaseOrder)
const orderItemsBaseRepo = new BaseRepository(db.PurchaseOrderItems)
const ratingBaseRepo = new BaseRepository(db.Rating)

// Features: Repositories + Services
const genresRepository = new GenresRepository(genreBaseRepo)
const genresService = new GenresService(genresRepository)

const platformsRepository = new PlatformsRepository(platformBaseRepo)
const platformsService = new PlatformsService(platformsRepository)

const favoritesRepository = new FavoritesRepository(favoriteBaseRepo, userBaseRepo)
const favoritesService = new FavoritesService(favoritesRepository)

const cartRepository = new CartRepository(cartBaseRepo)
const cartService = new CartService(cartRepository)

const usersRepository = new UsersRepository(userBaseRepo)
const usersService = new UsersService(usersRepository, emailService)

const videogamesRepository = new VideogamesRepository(videogameBaseRepo)

const paymentsRepository = new PaymentsRepository({
  orderRepo: orderBaseRepo,
  orderItemsRepo: orderItemsBaseRepo,
  ratingRepo: ratingBaseRepo,
  userRepo: userBaseRepo
})

const paymentsService = new PaymentsService({
  paymentsRepository,
  videogamesRepository,
  cartService,
  mercadoPagoService,
  emailService
})

const videogamesService = new VideogamesService(
  videogamesRepository,
  (itemId) => paymentsService.getRatedByItemId(itemId)
)

export {
  mercadoPagoService,
  emailService,
  genresRepository,
  genresService,
  platformsRepository,
  platformsService,
  favoritesRepository,
  favoritesService,
  cartRepository,
  cartService,
  usersRepository,
  usersService,
  videogamesRepository,
  videogamesService,
  paymentsRepository,
  paymentsService
}

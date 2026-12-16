import {
  Genre,
  Platform,
  Favorite,
  User,
  Cart,
  Videogame,
  PurchaseOrder,
  PurchaseOrderItems,
  Rating
} from '../config/database.js'
import BaseRepository from './repositories/BaseRepository.js'
import mercadoPagoService from './providers/mercadoPagoService.js'
import emailService from './providers/emailService.js'

import GenresRepository from '../features/genres/genres.repository.js'
import GenresService from '../features/genres/genres.service.js'
import PlatformsRepository from '../features/platforms/platforms.repository.js'
import PlatformsService from '../features/platforms/platforms.service.js'
import FavoritesRepository from '../features/favorites/favorites.repository.js'
import FavoritesService from '../features/favorites/favorites.service.js'
import CartRepository from '../features/cart/cart.repository.js'
import CartService from '../features/cart/cart.service.js'
import UsersRepository from '../features/users/users.repository.js'
import UsersService from '../features/users/users.service.js'
import VideogamesRepository from '../features/videogames/videogames.repository.js'
import VideogamesService from '../features/videogames/videogames.service.js'
import PaymentsRepository from '../features/payments/payments.repository.js'
import PaymentsService from '../features/payments/payments.service.js'

// Repositorios base ORM (composición)
const genreBaseRepo = new BaseRepository(Genre)
const platformBaseRepo = new BaseRepository(Platform)
const favoriteBaseRepo = new BaseRepository(Favorite)
const userBaseRepo = new BaseRepository(User)
const cartBaseRepo = new BaseRepository(Cart)
const videogameBaseRepo = new BaseRepository(Videogame)
const orderBaseRepo = new BaseRepository(PurchaseOrder)
const orderItemsBaseRepo = new BaseRepository(PurchaseOrderItems)
const ratingBaseRepo = new BaseRepository(Rating)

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

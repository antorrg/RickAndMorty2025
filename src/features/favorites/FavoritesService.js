import eh from '../../shared/utils/errorHandler.js'
import { emptyFavoritesResponse } from './favorites.mapper.js'

class FavoritesService {
  constructor (favoritesRepository) {
    this.favoritesRepository = favoritesRepository
  }

  async addFavorite (userId, { id, name, gender, status, species, image }) {
    const user = await this.favoritesRepository.findUserById(userId)
    if (!user) {
      eh.throwError('Usuario no encontrado.', 404)
    }

    const existingFav = await this.favoritesRepository.findFavoriteById(id)
    if (existingFav) {
      const userHasFavorite = await user.hasFavorite(existingFav)
      if (userHasFavorite) {
        eh.throwError('1 Usted ya tiene ese favorito', 400)
      }
      return user.addFavorite(existingFav)
    }

    const newFav = await this.favoritesRepository.createFavorite({
      id,
      name,
      gender: gender || 'unknown',
      status: status || 'unknown',
      species: species || 'unknown',
      image
    })
    await user.addFavorite(newFav)
    return newFav
  }

  async getFavorites (userId) {
    const user = await this.favoritesRepository.findUserWithFavorites(userId)
    if (!user) {
      eh.throwError('Usuario no encontrado.', 404)
    }

    const favorites = user.Favorites
    if (!favorites || favorites.length === 0) {
      return emptyFavoritesResponse()
    }
    return favorites
  }

  async deleteFavorite (id, userId) {
    const user = await this.favoritesRepository.findUserById(userId)
    if (!user) {
      eh.throwError('Usuario no hallado', 404)
    }

    const favorite = await this.favoritesRepository.findFavoriteById(id)
    if (!favorite) {
      eh.throwError('Favorito no hallado', 404)
    }

    await user.removeFavorite(favorite)
    return id
  }
}

export default FavoritesService

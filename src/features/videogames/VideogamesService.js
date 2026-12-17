import eh from '../../shared/utils/errorHandler.js'
import { buildVideogamesPagination } from './videogames.mapper.js'

class VideogamesService {
  constructor (videogamesRepository, getRatingsByItemId) {
    this.videogamesRepository = videogamesRepository
    this.getRatingsByItemId = getRatingsByItemId
  }

  async getPublicPaginated (query) {
    const { page, size } = query
    const { count, rows } = await this.videogamesRepository.findPublicPaginatedView(query)

    return {
      videogames: rows,
      PaginationData: buildVideogamesPagination(count, page, size)
    }
  }

  async getAdminPaginated (query) {
    const { page, size } = query
    const { count, rows, nombres } = await this.videogamesRepository.findAdminPaginated(query)

    return {
      videogames: rows,
      nombres,
      PaginationData: buildVideogamesPagination(count, page, size)
    }
  }

  async getPublicDetail (id) {
    const game = await this.videogamesRepository.findPublicDetailView(id)
    if (!game) {
      eh.throwError('Videogame not found', 404)
    }

    if (typeof this.getRatingsByItemId === 'function') {
      game.rated = await this.getRatingsByItemId(id)
    }

    return game
  }

  async getByIds (ids) {
    return this.videogamesRepository.findPublicByIdsView(ids)
  }

  async createGame ({ name, description, image, released, genres, platforms, price, physicalGame, stock }) {
    const [newGame, isCreate] = await this.videogamesRepository.findOrCreateByName(name, {
      description,
      image,
      released,
      price,
      physicalGame,
      stock
    })

    if (isCreate) {
      if (genres?.length) await newGame.addGenres(genres)
      if (platforms?.length) await newGame.addPlatforms(platforms)
    }

    return { isCreate, game: newGame }
  }

  async updateGame (id, newData) {
    const videogame = await this.videogamesRepository.findById(id)
    if (!videogame) {
      eh.throwError('Videojuego no encontrado', 404)
    }

    const parsedData = {}
    if (newData.name !== undefined) parsedData.name = newData.name
    if (newData.description !== undefined) parsedData.description = newData.description
    if (newData.image !== undefined) parsedData.image = newData.image
    if (newData.released !== undefined) parsedData.released = new Date(newData.released)
    if (newData.physicalGame !== undefined) parsedData.physicalGame = newData.physicalGame
    if (newData.enable !== undefined) parsedData.enable = newData.enable
    if (newData.price !== undefined) parsedData.price = newData.price
    if (newData.stock !== undefined) parsedData.stock = newData.stock

    await videogame.update(parsedData)

    if (newData.platforms !== undefined) {
      await videogame.setPlatforms(newData.platforms)
    }

    if (newData.genres !== undefined) {
      await videogame.setGenres(newData.genres)
    }

    return videogame
  }

  async deleteGame (id) {
    const { status } = await this.videogamesRepository.softDelete(id)
    if (status === 'deleted') return { message: 'Videojuego eliminado.' }
    if (status === 'already_deleted') return { message: 'El videojuego ya esta eliminado.' }
    return { message: 'Videojuego no encontrado.' }
  }
}

export default VideogamesService

import eh from '../../shared/utils/errorHandler.js'
import { buildVideogamesPagination } from './videogames.mapper.js'

class VideogamesService {
  constructor (videogamesRepository, getRatingsByItemId) {
    this.videogamesRepository = videogamesRepository
    this.getRatingsByItemId = getRatingsByItemId
  }

  async getPublicPaginated (query = {}) {
    const page = +(query.page ?? 0)
    const size = +(query.size ?? 5)
    const { count, rows } = await this.videogamesRepository.findPublicPaginatedView({
      ...query,
      page,
      size
    })

    return {
      videogames: rows,
      PaginationData: buildVideogamesPagination(count, page, size)
    }
  }

  async getAdminPaginated (query = {}) {
    const page = +(query.page ?? 0)
    const size = +(query.size ?? 5)
    const { count, rows, nombres } = await this.videogamesRepository.findAdminPaginated({
      ...query,
      page,
      size
    })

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
      if (genres) await newGame.addGenres(genres)
      if (platforms) await newGame.addPlatforms(platforms)
    }

    return { isCreate, game: newGame }
  }

  async updateGame (id, newData) {
    const videogame = await this.videogamesRepository.findById(id)
    if (!videogame) {
      return { error: 'Videojuego no encontrado' }
    }

    const parsedData = {}
    if (newData.name !== undefined) parsedData.name = newData.name
    if (newData.description !== undefined) parsedData.description = newData.description
    if (newData.image !== undefined) parsedData.image = newData.image
    if (newData.released !== undefined) parsedData.released = new Date(newData.released)
    if (newData.physicalGame !== undefined) parsedData.physicalGame = Boolean(newData.physicalGame)
    if (newData.enable !== undefined) parsedData.enable = Boolean(newData.enable)

    if (newData.price !== undefined) {
      const price = parseFloat(newData.price)
      if (isNaN(price)) return { error: 'Uno de los campos numéricos no es válido' }
      parsedData.price = price
    }

    if (newData.stock !== undefined) {
      const stock = parseInt(newData.stock, 10)
      if (isNaN(stock)) return { error: 'Uno de los campos numéricos no es válido' }
      parsedData.stock = stock
    }

    await videogame.update(parsedData)

    if (newData.platforms) {
      await videogame.setPlatforms(newData.platforms)
    }

    if (newData.genres) {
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

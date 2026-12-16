import eh from '../../shared/utils/errorHandler.js'

class GenresService {
  constructor (genresRepository) {
    this.genresRepository = genresRepository
  }

  async getAll () {
    return this.genresRepository.findAllActive()
  }

  async create (name) {
    const existingGenre = await this.genresRepository.findActiveByNameInsensitive(name)
    if (existingGenre) {
      eh.throwError('Este género ya existe', 409)
    }

    const [genre, isCreate] = await this.genresRepository.findOrCreateByName(name)
    return { isCreate, genre }
  }

  async update (id, name) {
    const genre = await this.genresRepository.findById(id)
    if (!genre) {
      return { message: 'Genero no encontrado.' }
    }
    await genre.update({ name })
    return { message: 'Genero actualizado exitosamente.' }
  }

  async remove (id) {
    const { status } = await this.genresRepository.softDelete(id)
    if (status === 'deleted') return { message: 'Genero eliminado.' }
    if (status === 'already_deleted') return { message: 'El genero ya está eliminado.' }
    return { message: 'Genero no encontrado.' }
  }
}

export default GenresService

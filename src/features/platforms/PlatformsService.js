import eh from '../../shared/utils/errorHandler.js'

class PlatformsService {
  constructor (platformsRepository) {
    this.platformsRepository = platformsRepository
  }

  async getAll () {
    return this.platformsRepository.findAllActive()
  }

  async create (name) {
    const existingPlatform = await this.platformsRepository.findActiveByName(name)
    if (existingPlatform) {
      eh.throwError('Esta plataforma ya existe', 409)
    }

    const [platform, isCreate] = await this.platformsRepository.findOrCreateByName(name)
    return { isCreate, game: platform }
  }

  async update (id, name) {
    const platform = await this.platformsRepository.findById(id)
    if (!platform) {
      return { message: 'PLataforma no encontrada.' }
    }
    await platform.update({ name })
    return { message: 'Plataforma actualizada exitosamente.' }
  }

  async remove (id) {
    const { status } = await this.platformsRepository.softDelete(id)
    if (status === 'deleted') return { message: 'Plataforma eliminada.' }
    if (status === 'already_deleted') return { message: 'La plataforma ya esta eliminada.' }
    return { message: 'Plataforma no encontrada.' }
  }
}

export default PlatformsService

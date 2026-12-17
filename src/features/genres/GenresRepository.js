import { Op } from 'sequelize'

class GenresRepository {
  constructor (baseRepository) {
    this.baseRepo = baseRepository
  }

  async findAllActive () {
    return this.baseRepo.findAll({
      where: { deleteAt: false },
      order: [['name', 'ASC']]
    })
  }

  async findActiveByNameInsensitive (name) {
    return this.baseRepo.findOne({
      name: { [Op.iLike]: name },
      deleteAt: false,
      raw: true
    })
  }

  async findById (id) {
    return this.baseRepo.findByPk(id)
  }

  async findOrCreateByName (name) {
    return this.baseRepo.findOrCreate({ name })
  }

  async softDelete (id) {
    return this.baseRepo.softDelete(id)
  }
}

export default GenresRepository

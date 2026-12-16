import { Op } from 'sequelize'
import { sanitizeUser } from './users.mapper.js'

class UsersRepository {
  constructor (baseRepository, mapper = sanitizeUser) {
    this.baseRepo = baseRepository
    this.mapper = mapper
  }

  async findActiveByEmail (email) {
    return this.baseRepo.findOne({ email, deleteAt: false })
  }

  async findById (id) {
    return this.baseRepo.findByPk(id)
  }

  async findPublicById (id) {
    return this.baseRepo.findByPk(id, {
      attributes: { exclude: ['password'] }
    })
  }

  async findAllPublic () {
    return this.baseRepo.findAll({
      attributes: { exclude: ['password'] }
    })
  }

  async findPaginatedExcludingEmails (excludedEmails, page, size) {
    const whereClause = { deleteAt: false }
    if (excludedEmails.length > 0) {
      whereClause.email = { [Op.notIn]: excludedEmails }
    }

    return this.baseRepo.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      limit: size,
      offset: page * size
    })
  }

  async create (data) {
    return this.baseRepo.create(data)
  }

  async findOrCreateActive (email, defaults) {
    return this.baseRepo.findOrCreate({ email, deleteAt: false }, defaults)
  }

  async softDelete (id) {
    return this.baseRepo.softDelete(id)
  }

  toPublic (user) {
    return this.mapper(user)
  }
}

export default UsersRepository

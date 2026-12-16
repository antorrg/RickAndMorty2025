class BaseRepository {
  constructor (model) {
    this.model = model
  }

  async findByPk (id, options = {}) {
    return this.model.findByPk(id, options)
  }

  async findOne (where, options = {}) {
    return this.model.findOne({ where, ...options })
  }

  async findAll (options = {}) {
    return this.model.findAll(options)
  }

  async findAndCountAll (options = {}) {
    return this.model.findAndCountAll(options)
  }

  async count (options = {}) {
    return this.model.count(options)
  }

  async create (data, options = {}) {
    return this.model.create(data, options)
  }

  async findOrCreate (where, defaults = {}, options = {}) {
    return this.model.findOrCreate({ where, defaults, ...options })
  }

  async bulkCreate (records, options = {}) {
    return this.model.bulkCreate(records, options)
  }

  async update (data, where, options = {}) {
    return this.model.update(data, { where, ...options })
  }

  async destroy (where, options = {}) {
    return this.model.destroy({ where, ...options })
  }

  async softDelete (id) {
    const record = await this.model.findByPk(id)
    if (!record) return { status: 'not_found', record: null }
    if (record.deleteAt) return { status: 'already_deleted', record }
    await record.update({ deleteAt: true })
    return { status: 'deleted', record }
  }
}

export default BaseRepository

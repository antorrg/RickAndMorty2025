import eh from '../../shared/utils/errorHandler.js'

class GenresController {
  constructor (genresService) {
    this.genresService = genresService
  }

  getAll = eh.catchController(async (req, res) => {
    const response = await this.genresService.getAll()
    res.status(200).json(response)
  })

  create = eh.catchController(async (req, res) => {
    const { name } = req.body
    const response = await this.genresService.create(name)
    res.status(201).json(response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const { name } = req.body
    const response = await this.genresService.update(id, name)
    res.status(200).json(response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.genresService.remove(id)
    res.status(200).json(response)
  })
}

export default GenresController

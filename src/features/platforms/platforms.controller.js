import eh from '../../shared/utils/errorHandler.js'

class PlatformsController {
  constructor (platformsService) {
    this.platformsService = platformsService
  }

  getAll = eh.catchController(async (req, res) => {
    const response = await this.platformsService.getAll()
    res.status(200).json(response)
  })

  create = eh.catchController(async (req, res) => {
    const { name } = req.body
    const response = await this.platformsService.create(name)
    res.status(201).json(response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const { name } = req.body
    const response = await this.platformsService.update(id, name)
    res.status(200).json(response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.platformsService.remove(id)
    res.status(200).json(response)
  })
}

export default PlatformsController

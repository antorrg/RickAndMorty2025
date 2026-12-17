import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'

class PlatformsController {
  constructor (platformsService) {
    this.platformsService = platformsService
  }

  getAll = eh.catchController(async (req, res) => {
    const response = await this.platformsService.getAll()
    return responder(res, 200, response)
  })

  create = eh.catchController(async (req, res) => {
    const { name } = req.body
    const response = await this.platformsService.create(name)
    return responder(res, 201, response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const { name } = req.body
    const response = await this.platformsService.update(id, name)
    return responder(res, 200, response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.platformsService.remove(id)
    return responder(res, 200, response)
  })
}

export default PlatformsController

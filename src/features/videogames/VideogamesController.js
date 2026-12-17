import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'

class VideogamesController {
  constructor (videogamesService) {
    this.videogamesService = videogamesService
  }

  getAdminList = eh.catchController(async (req, res) => {
    const videogamesData = await this.videogamesService.getAdminPaginated(req.context.query)
    return responder(res, 200, videogamesData)
  })

  getPublicList = eh.catchController(async (req, res) => {
    const videogamesData = await this.videogamesService.getPublicPaginated(req.context.query)
    return responder(res, 200, videogamesData)
  })

  getDetail = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.getPublicDetail(id)
    return responder(res, 200, response)
  })

  getByIds = eh.catchController(async (req, res) => {
    const { ids } = req.body
    const videogamesData = await this.videogamesService.getByIds(ids)
    return responder(res, 200, videogamesData)
  })

  create = eh.catchController(async (req, res) => {
    const response = await this.videogamesService.createGame(req.body)
    return responder(res, 201, response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.updateGame(id, req.body)
    return responder(res, 200, response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.deleteGame(id)
    return responder(res, 200, response)
  })
}

export default VideogamesController

import eh from '../../shared/utils/errorHandler.js'

class VideogamesController {
  constructor (videogamesService) {
    this.videogamesService = videogamesService
  }

  getAdminList = eh.catchController(async (req, res) => {
    const videogamesData = await this.videogamesService.getAdminPaginated(req.query)
    res.status(200).json(videogamesData)
  })

  getPublicList = eh.catchController(async (req, res) => {
    const videogamesData = await this.videogamesService.getPublicPaginated(req.query)
    res.status(200).json(videogamesData)
  })

  getDetail = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.getPublicDetail(id)
    res.status(200).json(response)
  })

  getByIds = eh.catchController(async (req, res) => {
    const { ids } = req.body
    const videogamesData = await this.videogamesService.getByIds(ids)
    res.status(200).json(videogamesData)
  })

  create = eh.catchController(async (req, res) => {
    const response = await this.videogamesService.createGame(req.body)
    res.status(201).json(response)
  })

  update = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.updateGame(id, req.body)
    res.status(200).json(response)
  })

  remove = eh.catchController(async (req, res) => {
    const { id } = req.params
    const response = await this.videogamesService.deleteGame(id)
    res.status(200).json(response)
  })
}

export default VideogamesController

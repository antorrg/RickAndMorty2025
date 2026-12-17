import eh from '../../shared/utils/errorHandler.js'
import { responder } from '../../shared/utils/responder.js'

class FavoritesController {
  constructor (favoritesService) {
    this.favoritesService = favoritesService
  }

  addFavorite = eh.catchController(async (req, res) => {
    const { userId } = req.userInfo
    const resp = await this.favoritesService.addFavorite(userId, req.body)
    return responder(res, 201, resp)
  })

  getFavorites = eh.catchController(async (req, res) => {
    const { userId } = req.userInfo
    const response = await this.favoritesService.getFavorites(userId)
    return responder(res, 200, response)
  })

  deleteFavorite = eh.catchController(async (req, res) => {
    const { userId } = req.userInfo
    const { id } = req.params
    const del = await this.favoritesService.deleteFavorite(id, userId)
    return responder(res, 200, del)
  })
}

export default FavoritesController

import eh from '../../shared/utils/errorHandler.js'

class FavoritesController {
  constructor (favoritesService) {
    this.favoritesService = favoritesService
  }

  addFavorite = eh.catchController(async (req, res) => {
    const userId = req.user.userId
    const resp = await this.favoritesService.addFavorite(userId, req.body)
    res.status(201).json(resp)
  })

  getFavorites = eh.catchController(async (req, res) => {
    const userId = req.user.userId
    const response = await this.favoritesService.getFavorites(userId)
    res.status(200).json(response)
  })

  deleteFavorite = eh.catchController(async (req, res) => {
    const userId = req.user.userId
    const { id } = req.params
    const del = await this.favoritesService.deleteFavorite(id, userId)
    res.status(200).json(del)
  })
}

export default FavoritesController

class FavoritesRepository {
  constructor (favoriteBaseRepo, userBaseRepo) {
    this.favoriteRepo = favoriteBaseRepo
    this.userRepo = userBaseRepo
  }

  async findUserById (userId) {
    return this.userRepo.findByPk(userId)
  }

  async findUserWithFavorites (userId) {
    return this.userRepo.findByPk(userId, {
      include: [
        {
          model: this.favoriteRepo.model,
          attributes: ['id', 'name', 'gender', 'status', 'species', 'image'],
          through: { attributes: [] }
        }
      ]
    })
  }

  async findFavoriteById (id) {
    return this.favoriteRepo.findByPk(id)
  }

  async createFavorite (data) {
    return this.favoriteRepo.create(data)
  }
}

export default FavoritesRepository

import { infoVideoGame } from '../../../Data/indexData.js'
import { Videogame } from '../database.js'

const vgBulk = async () => {
  for (let i = 0; i < infoVideoGame.length; i++) {
    const game = infoVideoGame[i]

    try {
      const [newGame, created] = await Videogame.findOrCreate({
        where: { name: game.name, deleteAt: false },
        defaults: {
          description: game.description,
          image: game.image,
          released: game.released,
          price: game.price,
          physicalGame: game.physicalGame,
          stock: game.stock
        }
      })

      if (created) {
        await newGame.addGenres(game.genres)
        await newGame.addPlatforms(game.platforms)
      }

      console.log(`Successfully: ${game.name}`)
    } catch (error) {
      console.error(`Error when posting the game ${game.name}: ${error.message}`)
    }
  }
}

export default vgBulk

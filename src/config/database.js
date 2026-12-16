import { Sequelize } from 'sequelize'
import models from '../models/index.js'
import env from './envConfig.js'

const sequelize = new Sequelize(env.ConnectDb, {
  logging: false,
  native: false
})

Object.values(models).forEach((model) => model(sequelize))

const {
  Videogame,
  Genre,
  Platform,
  User,
  PurchaseOrder,
  PurchaseOrderItems,
  Rating,
  Cart,
  Favorite
} = sequelize.models

Videogame.belongsToMany(Genre, { through: 'videogame_genre' })
Genre.belongsToMany(Videogame, { through: 'videogame_genre' })

Videogame.belongsToMany(Platform, { through: 'videogame_platform' })
Platform.belongsToMany(Videogame, { through: 'videogame_platform' })

User.belongsToMany(Favorite, { through: 'user_fav' })
Favorite.belongsToMany(User, { through: 'user_fav' })

async function startUp (syncing = false, forced = false) {
  try {
    await sequelize.authenticate()
    console.log('Database authenticated successfully 🆗')
    if ((env.Status === 'development' || env.Status === 'test') && syncing === true) {
      await sequelize.sync({ force: forced })
      console.log(`Database synced successfully with force: ${forced}`)
    }
  } catch (error) {
    console.error('Error in connection DB ❌', error)
    throw error
  }
}

async function closeDatabase () {
  await sequelize.close()
}

export {
  Videogame,
  Genre,
  Platform,
  User,
  PurchaseOrder,
  PurchaseOrderItems,
  Rating,
  Cart,
  Favorite,
  startUp,
  closeDatabase,
  sequelize
}

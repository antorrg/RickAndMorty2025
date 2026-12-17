import dataBulk from './dataBulk.js'
import { Genre, Platform, Videogame } from '../database.js'
import { genresData, platformsData } from '../../../Data/indexData.js'
import vgBulk from './vgBulk.js'

const fillTables = async () => {
  await dataBulk(Genre, genresData)
  await dataBulk(Platform, platformsData)
  const existDatas = await Videogame.findAll()
  if (existDatas.length === 0) {
    await vgBulk()
    console.log('Videogame table filled successfully!')
  } else {
    console.log('The Videogame table already contains data.')
  }
}

export default fillTables

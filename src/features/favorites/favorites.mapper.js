import env from '../../config/envConfig.js'

const emptyFavoritesResponse = () => {
  return [{
    id: 9999,
    name: 'No hay favoritos aun',
    gender: 'Nada por aqui',
    status: 'No hay favoritos aun',
    species: 'Aca menos',
    image: `${env.EmptyImg || ''}`
  }]
}

export { emptyFavoritesResponse }

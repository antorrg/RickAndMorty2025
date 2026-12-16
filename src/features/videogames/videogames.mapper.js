const normalizeStringArray = (items) => {
  if (!Array.isArray(items)) return []
  return items
    .map((item) => (typeof item === 'string' ? item : item?.name))
    .filter(Boolean)
}

const mapVideogamePublicListItem = (row) => {
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row
  const platforms = normalizeStringArray(row.Platforms ?? plain.Platforms ?? plain.platforms)

  return {
    id: plain.id,
    name: plain.name,
    image: plain.image,
    price: plain.price,
    physicalGame: plain.physicalGame,
    Platforms: platforms
  }
}

const mapVideogameCartItem = (row) => {
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row

  return {
    id: plain.id,
    name: plain.name,
    image: plain.image,
    price: plain.price,
    physicalGame: plain.physicalGame
  }
}

const mapVideogameOrderItem = (row) => {
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row
  const genres = normalizeStringArray(row.Genres ?? plain.Genres ?? plain.genres)
  const platforms = normalizeStringArray(row.Platforms ?? plain.Platforms ?? plain.platforms)

  return {
    id: plain.id,
    name: plain.name,
    description: plain.description,
    image: plain.image,
    price: plain.price,
    physicalGame: plain.physicalGame,
    Genres: genres,
    Platforms: platforms
  }
}

const mapVideogameDetail = (row) => {
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row
  const genres = normalizeStringArray(row.Genres ?? plain.Genres ?? plain.genres)
  const platforms = normalizeStringArray(row.Platforms ?? plain.Platforms ?? plain.platforms)

  return {
    id: plain.id,
    name: plain.name,
    description: plain.description,
    image: plain.image,
    released: plain.released,
    price: plain.price,
    Genres: genres,
    Platforms: platforms
  }
}

const mapVideogameAdminListItem = (row) => {
  const plain = typeof row.get === 'function' ? row.get({ plain: true }) : row
  const genres = normalizeStringArray(row.Genres ?? plain.Genres ?? plain.genres)
  const platforms = normalizeStringArray(row.Platforms ?? plain.Platforms ?? plain.platforms)

  return {
    id: plain.id,
    name: plain.name,
    description: plain.description,
    image: plain.image,
    released: plain.released,
    price: plain.price,
    physicalGame: plain.physicalGame,
    stock: plain.stock,
    enable: plain.enable,
    Genres: genres,
    Platforms: platforms
  }
}

const buildVideogamesPagination = (count, page, size) => {
  const auxTotalPages = Math.ceil(count / size)
  const auxPrevPage = page - 1 >= 0 ? page - 1 : -1
  const auxNextPage = page + 1 < auxTotalPages ? page + 1 : -1

  return {
    totalItems: count,
    limit: size,
    totalPages: auxTotalPages,
    currentPage: page,
    hasPrevPage: page - 1 >= 0,
    hasNextPage: page + 1 < auxTotalPages,
    prevPage: auxPrevPage,
    nextPage: auxNextPage
  }
}

export {
  mapVideogamePublicListItem,
  mapVideogameCartItem,
  mapVideogameOrderItem,
  mapVideogameDetail,
  mapVideogameAdminListItem,
  buildVideogamesPagination
}

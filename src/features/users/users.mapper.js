const sanitizeUser = (user) => {
  if (!user) return user
  const data = typeof user.get === 'function' ? user.get({ plain: true }) : { ...user }
  delete data.password
  return data
}

const buildUsersPagination = (count, page, size) => {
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
  sanitizeUser,
  buildUsersPagination
}

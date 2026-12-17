const buildPaymentsPagination = (count, page, size) => {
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

const mapRatingUserDisplay = (ratingRow, userRow) => {
  const plain = typeof ratingRow.get === 'function' ? ratingRow.get() : ratingRow
  const userData = userRow?.dataValues ?? userRow

  let nickname = 'Usuario'
  if (userData) {
    if (userData.nickname && userData.nickname !== '') {
      nickname = userData.nickname
    } else if (userData.given_name && userData.given_name !== '') {
      nickname = userData.given_name
    } else if (userData.email) {
      nickname = userData.email.split('@')[0]
    }
  }

  return {
    ...plain,
    picture: userData?.picture ?? null,
    nickname
  }
}

export {
  buildPaymentsPagination,
  mapRatingUserDisplay
}

export const createFavorite = {
  id: {
    type: 'int'
  },
  name: {
    type: 'string',
    sanitize: { trim: true }
  },
  gender: {
    type: 'string',
    default: 'unknown',
    sanitize: { trim: true }
  },
  status: {
    type: 'string',
    default: 'unknown',
    sanitize: { trim: true }
  },
  species: {
    type: 'string',
    default: 'unknown',
    sanitize: { trim: true }
  },
  image: {
    type: 'string',
    sanitize: { trim: true }
  }
}

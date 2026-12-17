export const listQuery = {
  page: {
    type: 'int',
    default: 0
  },
  size: {
    type: 'int',
    default: 5
  },
  platforms: {
    type: 'string',
    default: ''
  },
  genres: {
    type: 'string',
    default: ''
  },
  minPrice: {
    type: 'float',
    default: undefined
  },
  maxPrice: {
    type: 'float',
    default: undefined
  },
  order: {
    type: 'string',
    default: 'none'
  },
  name: {
    type: 'string',
    default: '',
    sanitize: { trim: true }
  }
}

export const byIds = {
  ids: ['string']
}

export const createGame = {
  name: {
    type: 'string',
    sanitize: { trim: true }
  },
  description: {
    type: 'string',
    default: '',
    sanitize: { trim: true }
  },
  image: {
    type: 'string',
    sanitize: { trim: true }
  },
  released: {
    type: 'string',
    sanitize: { trim: true }
  },
  price: {
    type: 'float'
  },
  physicalGame: {
    type: 'boolean',
    default: false
  },
  stock: {
    type: 'int',
    default: 0
  },
  genres: {
    type: 'array',
    default: []
  },
  platforms: {
    type: 'array',
    default: []
  }
}

export const updateGame = {
  name: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  description: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  image: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  released: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  price: {
    type: 'float',
    default: undefined
  },
  physicalGame: {
    type: 'boolean',
    default: undefined
  },
  stock: {
    type: 'int',
    default: undefined
  },
  enable: {
    type: 'boolean',
    default: undefined
  },
  genres: {
    type: 'array',
    default: undefined
  },
  platforms: {
    type: 'array',
    default: undefined
  }
}

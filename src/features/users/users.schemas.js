export const register = {
  email: {
    type: 'string',
    sanitize: {
      trim: true,
      lowercase: true
    }
  },
  password: {
    type: 'string',
    sanitize: {
      trim: true
    }
  }
}

export const login = {
  email: {
    type: 'string',
    sanitize: {
      trim: true,
      lowercase: true
    }
  },
  password: {
    type: 'string',
    sanitize: {
      trim: true
    }
  }
}

export const auth0 = {
  idToken: {
    type: 'string',
    sanitize: {
      trim: true
    }
  }
}

export const paginationQuery = {
  page: {
    type: 'int',
    default: 0
  },
  size: {
    type: 'int',
    default: 20
  }
}

export const update = {
  given_name: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  nickname: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  picture: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  country: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  password: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  },
  role: {
    type: 'int',
    default: undefined
  },
  enable: {
    type: 'boolean',
    default: undefined
  }
}

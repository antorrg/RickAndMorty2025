export const purchaseOrderQuery = {
  external_reference: {
    type: 'string',
    sanitize: { trim: true }
  },
  payment_id: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  }
}

export const ordersByUserQuery = {
  userID: {
    type: 'string',
    sanitize: { trim: true }
  },
  page: {
    type: 'int',
    default: 0
  },
  size: {
    type: 'int',
    default: 5
  },
  status: {
    type: 'string',
    default: undefined,
    sanitize: { trim: true }
  }
}

export const ratedPendingQuery = {
  userID: {
    type: 'string',
    sanitize: { trim: true }
  },
  page: {
    type: 'int',
    default: 0
  },
  size: {
    type: 'int',
    default: 5
  }
}

export const createPurchaseOrder = {
  userID: {
    type: 'string',
    sanitize: { trim: true }
  },
  userEmail: {
    type: 'string',
    sanitize: { trim: true, lowercase: true }
  },
  items: [
    {
      id: {
        type: 'string',
        sanitize: { trim: true }
      },
      title: {
        type: 'string',
        sanitize: { trim: true }
      },
      unit_price: {
        type: 'float'
      },
      quantity: {
        type: 'int'
      },
      currency_id: {
        type: 'string',
        default: 'USD'
      },
      picture_url: {
        type: 'string',
        default: undefined
      }
    }
  ]
}

export const createUserRating = {
  userID: {
    type: 'string',
    sanitize: { trim: true }
  },
  itemID: {
    type: 'string',
    sanitize: { trim: true }
  },
  comment: {
    type: 'string',
    sanitize: { trim: true }
  },
  score: {
    type: 'int'
  }
}

export const replaceCart = {
  userID: {
    type: 'string',
    sanitize: { trim: true }
  },
  cartItems: [
    {
      id: {
        type: 'string',
        default: undefined
      },
      gameId: {
        type: 'string',
        default: undefined
      },
      quantity: {
        type: 'int'
      }
    }
  ]
}

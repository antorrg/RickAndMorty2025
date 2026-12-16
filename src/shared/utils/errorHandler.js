export default {
  catchController: (controller) => {
    return (req, res, next) => {
      return controller(req, res, next).catch(next)
    }
  },

  throwError: (message, status = 500) => {
    const error = new Error(message)
    error.status = status
    throw error
  },

  middError: (message, status = 500) => {
    const error = new Error(message)
    error.status = status
    return error
  },

  validJson: (err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON format' })
    }
    return next(err)
  }
}

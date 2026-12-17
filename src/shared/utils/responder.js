export const responder = (res, status, data) => {
  return res.status(status).json(data)
}

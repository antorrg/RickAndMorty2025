import http from 'node:http'

export const createTestClient = async (app) => {
  const httpServer = http.createServer(app)

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject)
    httpServer.listen(0, '127.0.0.1', resolve)
  })

  const { port } = httpServer.address()
  const baseUrl = `http://127.0.0.1:${port}`

  const request = async (method, path, { headers = {}, body, rawBody } = {}) => {
    const reqHeaders = { ...headers }
    let payload

    if (rawBody !== undefined) {
      payload = rawBody
      if (!reqHeaders['content-type']) {
        reqHeaders['content-type'] = 'application/json'
      }
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      if (!reqHeaders['content-type']) {
        reqHeaders['content-type'] = 'application/json'
      }
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: reqHeaders,
      body: payload
    })

    const contentType = res.headers.get('content-type') || ''
    const data = contentType.includes('application/json')
      ? await res.json()
      : await res.text()

    return { status: res.status, headers: res.headers, body: data }
  }

  const close = () =>
    new Promise((resolve, reject) => {
      httpServer.close((err) => (err ? reject(err) : resolve()))
    })

  return { request, close }
}

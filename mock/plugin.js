import { handleApi } from './api.js'

export function mockApiPlugin() {
  const middleware = (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/')) {
      next()
      return
    }
    handleApi(req, res).catch((error) => {
      const payload = JSON.stringify({ error: 'server_error', message: error.message })
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(payload)
    })
  }

  return {
    name: 'local-mock-api',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

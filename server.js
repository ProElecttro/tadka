import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomBytes, createHash } from 'node:crypto'
import { extname, resolve, sep } from 'node:path'
import { openStore } from './store.js'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 5173)
const store = openStore()
const root = resolve('dist')
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2'}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (path.startsWith('/api/')) return api(req, res, path)
  if (dev) return vite.middlewares(req, res)
  const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
  if (file.startsWith(root + sep) && mime[extname(file)]) {
    try {
      const data = await readFile(file)
      res.setHeader('Content-Type', mime[extname(file)])
      return res.end(data)
    } catch {}
  }
  res.writeHead(404).end('Not found')
})

async function api(req, res, path) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  const send = (status, data) => res.writeHead(status).end(JSON.stringify(data))
  try {
    if (path === '/api/kitchen') {
      if (!store.isKitchen(req.headers.authorization?.replace(/^Bearer /,''))) return send(403, {error:'Access expired. Run npm run kitchen to get a new link.'})
      if (req.method === 'GET') return send(200, store.list())
    }
    let token = req.headers.cookie?.match(/(?:^|; *)tadka=([a-f0-9]{64})(?:;|$)/)?.[1]
    if (!token) {
      token = randomBytes(32).toString('hex')
      res.setHeader('Set-Cookie', 'tadka=' + token + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000')
    }
    const owner = createHash('sha256').update(token).digest('hex')
    if (path === '/api/orders' && req.method === 'GET') return send(200, store.list(owner))
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json') ||
      (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) {
      return send(403, {error:'Invalid request.'})
    }
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 32768) return send(413, {error:'Order too large.'})
    }
    const body = JSON.parse(raw)
    if (path === '/api/kitchen') {
      if (typeof body.status !== 'string' || typeof body.id !== 'string') throw Error('Invalid order.')
      store.advance(body.id, body.status)
      return send(200, store.list())
    }
    if (path === '/api/orders') return send(201, store.place(owner, body))
    if (path === '/api/cancel') {
      store.cancel(owner, body.id)
      return send(200, store.list(owner))
    }
    return send(404, {error:'Unknown route.'})
  } catch (err) {
    const message = err.constructor === Error && !err.code ? err.message : 'Could not process your order. Check your details.'
    return send(400, {error: message})
  }
}

const vite = dev && await (await import('vite')).createServer({server: {middlewareMode: true, hmr: {server}}})
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Tadka running at http://localhost:' + port))

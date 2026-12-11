// Serve the packaged website on localhost without npm dependencies.
import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../docs/', import.meta.url))
const files = new Map()
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const file = resolve(entry.parentPath, entry.name)
  files.set('/' + relative(root, file).split(sep).join('/'), file)
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.gz': 'application/gzip',
  '.webmanifest': 'application/manifest+json',
}
const port = Number(process.env.PORT || 3000)
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file || !['HEAD', 'GET'].includes(req.method)) return res.writeHead(404).end()
  try {
    const data = await readFile(file)
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    res.end(req.method === 'GET' ? data : undefined)
  } catch {
    res.writeHead(500).end('Unable to load asset')
  }
}).listen(port, '127.0.0.1', () => console.log('KhaataGuard is ready at http://127.0.0.1:' + port))

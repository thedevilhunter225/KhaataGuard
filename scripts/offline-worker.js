// The build inserts VERSION and ASSETS. Only the listed public resources can
// enter this cache. User images, requests to other sites and ledger data cannot.
const prefix = 'khaataguard:' + self.registration.scope + ':'
const cacheName = prefix + VERSION
const absolute = (path) => new URL(path, self.registration.scope).href
const staticFiles = new Set(ASSETS.map(absolute))

self.addEventListener('install', (event) => {
  // Defer the OCR engine and language data until someone checks a receipt.
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(ASSETS.filter((path) => !path.startsWith('ocr/')).map(absolute))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.hash = ''
  const key = url.href === self.registration.scope ? absolute('index.html') : url.href
  if (!staticFiles.has(key)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      const cached = await cache.match(key)
      if (cached) return cached
      const response = await fetch(event.request)
      if (response.ok && response.status === 200 && !response.redirected) {
        try {
          await cache.put(key, response.clone())
        } catch {
          /* Can still serve this request. */
        }
      }
      return response
    })(),
  )
})

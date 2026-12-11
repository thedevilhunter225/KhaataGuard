const VERSION = "3e9704c2dc679273"
const ASSETS = ["assets/index-2drI_f7r.js","assets/index-BM1XJxyX.css","assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","assets/manrope-greek-wght-normal-DYTlBpHj.woff2","assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","assets/noto-sans-arabic-arabic-wght-normal-BhzieyvS.woff2","assets/noto-sans-arabic-latin-ext-wght-normal-CIz31GGw.woff2","assets/noto-sans-arabic-latin-wght-normal-BQEJrIpl.woff2","assets/noto-sans-arabic-math-wght-normal-pS2d8anF.woff2","assets/noto-sans-arabic-symbols-wght-normal-BJ6p-EzA.woff2","assets/receipt-S-eseork.js","audio/credit.mp3","audio/high.mp3","audio/low.mp3","audio/payment.mp3","audio/review.mp3","icon-192.png","icon-512.png","index.html","ocr/eng.traineddata.gz","ocr/tesseract-core-lstm.wasm.js","ocr/tesseract-core-simd-lstm.wasm.js","ocr/worker.min.js","samples/alert.png","samples/standard.png","shield.svg","shop.svg","site.webmanifest"]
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

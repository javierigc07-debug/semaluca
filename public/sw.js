// Service worker de Semaluca: permite instalar la app y usarla sin conexión.
// Las páginas van primero a la red (para recibir versiones nuevas) y, sin
// conexión, se sirven desde la caché. El resto de archivos se sirven desde la
// caché y se actualizan en segundo plano.
const CACHE = 'semaluca-v1'
const SHELL = [
  '/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
  // Fotos de los modelos: cargan al hacer scroll, así que se guardan desde el inicio
  '/modelos/cte05-cerrado.webp', '/modelos/cte05-abierto.webp', '/modelos/dga3.webp',
  '/modelos/int-sp.webp', '/modelos/npb-54.webp', '/modelos/pmb-3312.webp'
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  // Los vídeos se piden por rangos; se dejan pasar sin caché
  if (request.headers.has('range')) return

  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin
  if (!sameOrigin && !FONT_HOSTS.includes(url.hostname)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put('/', copy))
          return response
        })
        .catch(() => caches.match('/'))
    )
    return
  }

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      const network = fetch(request)
        .then(response => {
          if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})

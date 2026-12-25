// Lets Tracero open without a connection. Only the app's own files are kept
// here; what the user sees in them is handled by the app.
const CACHE = 'tracero-app-v1'
const SHELL = '/index.html'
const MAX_FILES = 160

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('tracero-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  )
})

const isAppFile = (url) =>
  url.origin === self.location.origin && /^\/(assets|fonts)\/|\.(png|svg|webmanifest)$/.test(url.pathname)

const keep = async (request, response) => {
  // A missing file is answered with the page itself; that must not be kept as a script
  const isPage = (response.headers.get('content-type') || '').includes('text/html')
  if (!response.ok || isPage) return
  const cache = await caches.open(CACHE)
  await cache.put(request, response)
  const files = await cache.keys()
  // Oldest first, so files from past releases go before current ones
  const extra = files.filter((r) => new URL(r.url).pathname !== SHELL).slice(0, Math.max(files.length - MAX_FILES, 0))
  await Promise.all(extra.map((r) => cache.delete(r)))
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Text shared from another app arrives in the address. It's read on the device,
  // so the page comes from the kept copy and the address never leaves the phone
  if (request.mode === 'navigate' && url.searchParams.has('shared')) {
    event.respondWith(caches.match(SHELL).then((page) => page || fetch(SHELL)))
    return
  }

  // Pages: always the newest when online, so a release shows up right away
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(SHELL, copy)))
          }
          return response
        })
        .catch(() => caches.match(SHELL).then((page) => page || Response.error()))
    )
    return
  }

  // Files in /assets have their version in the name, so a kept copy is never stale
  if (isAppFile(url)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            event.waitUntil(keep(request, response.clone()))
            return response
          })
      )
    )
  }
})

// Files loaded before this worker took over, sent by the page on the first visit
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'keep-files') return
  event.waitUntil(
    Promise.all(
      event.data.urls
        .filter((url) => isAppFile(new URL(url)))
        .map(async (url) => {
          if (!(await caches.match(url))) await fetch(url).then((response) => keep(url, response)).catch(() => {})
        })
    )
  )
})

// The service worker: keeps the app itself on the device, so it opens at once and without the internet.
// vite.config.ts writes the build's version and files in here. Data (/api) never goes through it:
// saved copies of the data are made in src/services/savedCopies.ts.

const VERSION = '__VERSION__'
const FILES = __FILES__
const PAGE = '/index.html'
const APP = `mit-app-${VERSION}`
const FONTS = 'mit-fonts'
const FONT_CSS = '__FONT_CSS__'
const SLOW_MS = 3000

const isPage = (res) => (res.headers.get('content-type') ?? '').includes('text/html')

/** The host answers an unknown address with the page itself, so what a file really is has to be checked. */
async function store(cache, url) {
  // A hashed file is the same in every version that has it.
  const known = url.startsWith('/assets/') && (await caches.match(url, { ignoreVary: true }))
  const res = known || (await fetch(url, { cache: url.startsWith('/assets/') ? 'default' : 'reload' }))
  if (!res.ok || isPage(res) !== (url === PAGE)) throw new Error(`Yuklab bo‘lmadi: ${url}`)
  await cache.put(url, res)
}

async function storeFonts() {
  const cache = await caches.open(FONTS)
  const css = await fetch(FONT_CSS)
  if (!css.ok) return
  await cache.put(FONT_CSS, css.clone())
  const urls = new Set((await css.text()).match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))
  await Promise.all(
    [...urls].map(async (url) => {
      if (!(await cache.match(url, { ignoreVary: true }))) await cache.add(url)
    }),
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP).then((cache) => Promise.all([PAGE, ...FILES].map((url) => store(cache, url)))),
  )
  event.waitUntil(storeFonts().catch(() => {}))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('mit-app-') && n !== APP).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'version') event.ports[0].postMessage(VERSION)
  if (event.data === 'activate') self.skipWaiting()
})

/** The newest page when the network answers in time, otherwise the one kept here. */
async function openPage(request) {
  const cache = await caches.open(APP)
  const kept = await cache.match(PAGE, { ignoreVary: true })
  const fresh = fetch(request)
  if (!kept) return fresh
  try {
    const late = new Promise((resolve) => setTimeout(resolve, SLOW_MS))
    const res = await Promise.race([fresh, late])
    if (res?.ok) return res
  } catch {
    // No network: the kept page opens
  }
  fresh.catch(() => {})
  return kept
}

async function keptOrNetwork(request) {
  const cache = await caches.open(APP)
  return (await cache.match(request, { ignoreVary: true })) ?? fetch(request)
}

async function openFont(request) {
  const cache = await caches.open(FONTS)
  const kept = await cache.match(request.url, { ignoreVary: true })
  return kept ?? fetch(request)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(openFont(request))
    return
  }
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') event.respondWith(openPage(request))
  else if (url.pathname.startsWith('/assets/') || FILES.includes(url.pathname)) event.respondWith(keptOrNetwork(request))
})

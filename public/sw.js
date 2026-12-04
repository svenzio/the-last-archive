const CACHE_NAME = 'the-last-archive-v5'
const CORE_ASSETS = [
  './',
  './index.html',
  './favicon.svg',
  './manifest.webmanifest',
  './audio/cinematic-drone.mp3',
  './audio/typing-glitch.mp3',
  './audio/time-warp.mp3',
  './audio/holo-open.mp3',
  './audio/footstep.mp3',
  './audio/heartbeat-riser.mp3',
  './audio/cinema-braam.mp3',
  './audio/solar-swell.mp3',
  './audio/glass-shatter.mp3',
  './audio/awakening-chime.mp3',
  './audio/bed-sheets-rustle.mp3',
  './audio/alarm-2046.mp3',
  './audio/shock-tinnitus.mp3',
  './audio/faint-thud.mp3',
  './audio/rewind-2006.mp3',
  './audio/lofi-2006-room.mp3',
  './audio/city-2046-ambience.mp3',
  './audio/voice-wakeup.mp3',
  './audio/voice-shock-2046.mp3',
  './audio/voice-faint.mp3',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset).catch(() => {}))),
      )
      .catch(() => {}),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // Ignore les endpoints internes Vite HMR en développement et les origines tierces
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/@') ||
    url.pathname.includes('__vite')
  ) {
    return
  }

  // Stratégie Cache-First dédiée aux fichiers audio MP3 pour lecture instantanée 100 % hors-ligne
  const isAudioAsset = url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')
  if (isAudioAsset) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((response) => {
              if (response && response.ok && response.type === 'basic') {
                const copy = response.clone()
                caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
              }
              return response
            })
            .catch(() => new Response(null, { status: 404 })),
      ),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached || caches.match('./index.html'))

      return cached || networkFetch
    }),
  )
})

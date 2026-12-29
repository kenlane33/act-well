// Pages come from the network first, so a new version shows up at once. Built files have a hash in
// their name and never change, so they come from the cache first. Everything keeps working offline.
const CACHE = 'act-well-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(clients.claim()))
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  const keep = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))) } return res }
  e.respondWith(u.pathname.includes('/assets/')
    ? caches.match(r).then(hit => hit || fetch(r).then(keep))
    : fetch(r).then(keep).catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || Response.error())))
})

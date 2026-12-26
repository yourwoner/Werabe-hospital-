// keeps the site working without internet after the first visit
const CACHE = "wayfinder-v18";  // change to v2, v3... after you replace audio files
const FILES = ["./", "index.html", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
const KEYS = ["straight","right","left","up","down","arrived","wrong","onroute","notfound"];

self.addEventListener("install", e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES);
  // audio is optional: a missing clip must not stop the install
  await Promise.allSettled(KEYS.flatMap(k => ["webm","m4a","mp3"].map(x => cache.add("audio/" + k + "." + x))));
  self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
  await clients.claim();
})()));

// answer from the saved copy first, then refresh it when there is internet
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, {ignoreSearch:true});
    const fresh = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  })());
});

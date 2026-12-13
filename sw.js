// Network first, cache as fallback, so the app works offline after the first visit.
// Bump CACHE when the file list changes.
const CACHE = "ccna-lab-v1";
const FILES = [
  "./",
  "index.html",
  "css/style.css",
  "js/util.js",
  "js/glossary.js",
  "js/scene.js",
  "js/packet.js",
  "js/stp.js",
  "js/subnet.js",
  "data/questions.js",
  "js/drill.js",
  "js/lessons.js",
  "js/flashcards.js",
  "js/exam.js",
  "js/plan.js",
  "js/cli.js",
  "js/main.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
];

self.addEventListener("install", (e) => {
  // Add files one by one so a single failed request doesn't skip the rest.
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});

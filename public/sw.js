// Service worker: makes the site work offline after the first visit.
//
// - App shell (pages, CSS, JS, icons) is saved when the worker installs.
// - Same-site files: show the saved copy straight away (fast on slow networks),
//   and refresh it in the background for next time ("stale-while-revalidate").
// - /api/... (Ask Cikgu, Library): always needs the network; never cached.
// - Libraries from a CDN (added in later steps, e.g. TensorFlow.js): cached after first use.
//
// When you change any shell file, bump VERSION so phones fetch the new files.

const VERSION = "v17";
const SHELL_CACHE = `ck-shell-${VERSION}`;
const CDN_CACHE = "ck-cdn"; // kept across versions: libraries are big and rarely change
const MODEL_CACHE = "ck-models"; // AI model files (public/models/), saved on first use, kept across versions

// Clean URLs ("/labs", not "/labs.html"): Vercel's cleanUrls redirects *.html,
// and a redirected response can't be used for a page navigation.
const SHELL = [
  "/",
  "/labs",
  "/library",
  "/telegram",
  "/css/style.css",
  "/js/i18n.js",
  "/js/nav.js",
  "/js/home.js",
  "/js/progress.js",
  "/js/theme.js",
  "/js/labs.js",
  "/js/pendulum-physics.js",
  "/js/pendulum-sim.js",
  "/js/sound-lab.js",
  "/js/sound-signal.js",
  "/js/sound-tube.js",
  "/js/spam-lab.js",
  "/js/spam-filter.js",
  "/js/api.js",
  "/js/ask-cikgu.js",
  "/js/ml-lab.js",
  "/js/ml-helpers.js",
  "/js/library.js",
  "/js/lib-helpers.js",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/img/telegram-qr.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    // cache: "reload" skips the browser's HTTP cache, so a new version never saves an old file.
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  // Delete shell caches from older versions.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith("ck-shell-") && k !== SHELL_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/local-blob/")) return; // network only
    if (url.pathname.startsWith("/models/")) return event.respondWith(cacheFirst(request, MODEL_CACHE));
    event.respondWith(staleWhileRevalidate(event));
  } else if (url.protocol === "https:") {
    event.respondWith(cacheFirst(request, CDN_CACHE));
  }
});

async function staleWhileRevalidate(event) {
  const request = event.request;
  const cache = await caches.open(SHELL_CACHE);
  // ignoreSearch: "/labs?x=1" can still use the saved "/labs".
  const cached = await cache.match(request, { ignoreSearch: true });
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok && !response.redirected) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  event.waitUntil(fresh); // keep the worker alive until the background refresh finishes
  if (cached) return cached;
  const response = await fresh;
  if (response) return response;
  // Offline and never saved: for a page, fall back to Home.
  if (request.mode === "navigate") return (await cache.match("/")) || Response.error();
  return Response.error();
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

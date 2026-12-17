const CACHE_NAME = "pathology-trainer-catalog-v32-medzachet-1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./rk1.html",
  "./rk2.html",
  "./rk3.html",
  "./css/catalog.css",
  "./css/mint-tokens.css",
  "./css/mint-catalog.css",
  "./css/mint-extension.css",
  "./css/microbiology-rk4-cases.css",
  "./js/mint-theme.js",
  "./js/mint-progress.js",
  "./assets/mint/icons.svg",
  "./assets/mint/microscope.svg",
  "./assets/mint/microbe.svg",
  "./assets/mint/rack.svg",
  "./assets/mint/study.svg",
  "./assets/mint/pages.svg",
  "./assets/mint/vial.svg",
  "./assets/mint/capsules.svg",
  "./assets/mint/stats.svg",
  "./assets/mint/cell-pattern.svg",
  "./css/app.css",
  "./css/design-system.css",
  "./css/unified.css",
  "./js/material-search.js",
  "./js/catalog.js",
  "./js/microbiology-rk1.js",
  "./js/microbiology-rk4-cases.js",
  "./js/microbiology-culture-media.js",
  "./data/microbiology-rk1.js",
  "./data/microbiology-rk4.json",
  "./data/microbiology-rk4-drugs.json",
  "./data/microbiology-rk4-cases.json",
  "./data/microbiology-culture-media.v1.json",
  "./js/app.js",
  "./js/pwa.js",
  "./data/questions.js",
  "./data/rk2-questions.js",
  "./data/rk3-questions.js",
  "./assets/c-diphtheriae-micrograph.jpg",
  "./assets/coming-soon-coder-cartoon.png",
  "./assets/coming-soon-comic-cartoon.png",
  "./assets/coming-soon-textbooks-cartoon.png",
  "./manifest.webmanifest",
  "./assets/mint/brand/logo-light.svg",
  "./assets/mint/brand/logo-dark.svg",
  "./assets/mint/brand/mark-light.svg",
  "./assets/mint/brand/mark-dark.svg",
  "./assets/mint/brand/favicon.svg",
  "./assets/mint/brand/favicon.ico",
  "./assets/mint/brand/favicon-32.png",
  "./assets/mint/brand/apple-touch-icon.png",
  "./assets/mint/brand/icon-192.png",
  "./assets/mint/brand/icon-512.png",
  "./assets/mint/brand/maskable-192.png",
  "./assets/mint/brand/maskable-512.png",
  "./robots.txt"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && /^pathology-trainer-catalog-v\d+(?:-|$)/.test(key)).map(key => caches.delete(key))))
  );
  self.clients.claim();
});

function isLiveResource(request, url) {
  if (request.mode === "navigate") return true;
  if (/\/data\/microbiology-rk4(?:-drugs|-cases)?\.json$/.test(url.pathname)) return true;
  return [".js", ".css", ".webmanifest", ".html"].some(ext => url.pathname.endsWith(ext));
}

async function networkFirst(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response && response.status === 200) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreSearch: request.mode === "navigate" });
    if (cached) return cached;
    if (request.mode === "navigate") return caches.match("./index.html");
    throw new Error("offline");
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.status === 200 && response.type !== "opaque") {
    const copy = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
  }
  return response;
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(isLiveResource(event.request, url) ? networkFirst(event.request) : cacheFirst(event.request));
});

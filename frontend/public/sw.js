// Studify service worker.
// 1) Makes Studify installable and fast: app files are cached, and an offline page shows when there is no connection.
// 2) Shows chat alerts while the site is closed, and opens Connect when one is tapped.
// Bump VERSION to force every device to drop its old cache.
const VERSION = "studify-v1"; // the build rewrites this with a hash of the built files
const BUILD_ASSETS = []; // the build fills this with every built JS/CSS file so the whole app works offline after the first visit
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const MAX_RUNTIME_ENTRIES = 80;

const url = (path) => new URL(path, self.registration.scope).href;
const OFFLINE_URL = url("offline.html");
const INDEX_URL = url("./");
const PRECACHE = [OFFLINE_URL, url("manifest.webmanifest"), url("favicon.svg"), url("studify-logo.svg"), url("icons/icon-192.png"), url("icons/icon-512.png")];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => Promise.all([...PRECACHE, ...BUILD_ASSETS.map((f) => url(f))].map((u) => cache.add(u).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("studify-") && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

// Page loads: always try the network first so users get the newest version; fall back to the saved app, then the offline page.
async function handleNavigation(request) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(INDEX_URL, response.clone());
    }
    return response;
  } catch (error) {
    return (await caches.match(INDEX_URL)) || (await caches.match(OFFLINE_URL)) || Response.error();
  }
}

// Built files have a hash in their name, so they never change: serve from cache, fetch once.
async function cacheFirst(request) {
  // ignoreVary: some hosts send "Vary: Origin", which would make a saved file miss for module requests that carry an Origin header
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && request.url.startsWith(self.registration.scope)) {
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
    trim(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
  }
  return response;
}

// Icons, images, fonts: show the saved copy immediately and refresh it in the background.
async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request, { ignoreVary: true });
  const network = fetch(request)
    .then((response) => { if (response.ok) { cache.put(request, response.clone()); trim(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES); } return response; })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const target = new URL(request.url);
  if (target.origin !== self.location.origin) return; // API (Render), Supabase, fonts CDN etc. always go straight to the network
  const path = target.pathname;
  if (path.includes("/api/") || path.includes("/media/") || path.includes("/videos/") || path.endsWith("/sw.js")) return;

  if (request.mode === "navigate") { event.respondWith(handleNavigation(request)); return; }
  if (path.includes("/assets/")) { event.respondWith(cacheFirst(request)); return; }
  if (/\.(?:png|jpe?g|webp|gif|svg|ico|woff2?|webmanifest)$/i.test(path)) event.respondWith(staleWhileRevalidate(request));
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { /* plain text push */ }
  event.waitUntil(self.registration.showNotification(data.title || "Studify", {
    body: data.body || "You have a new message",
    tag: data.tag || "studify-chat",
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    data: { url: data.url || "connect" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "connect", self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const client of list) {
      if (client.url.startsWith(self.registration.scope) && "focus" in client) { client.navigate(target); return client.focus(); }
    }
    return self.clients.openWindow(target);
  }));
});

// Shroot service worker: makes the app installable and quick to open again.
//  - Shroot's own files: network first (you always get the latest version), cached copy when offline.
//  - Pyodide, fonts and file readers: versioned URLs that never change, so cache first.
//  - Crossref and OpenAlex lookups: never cached, always live.
const VERSION = '__BUILD__';
const SHELL = 'shroot-shell-' + VERSION;
const LIBS = 'shroot-libs-v1';
const CORE = ['./', 'index.html', 'style.css', 'icons.js', 'strings.js', 'app.js', 'worker.js', 'privacy.html', 'manifest.json', 'icons/icon-192.png'];
const LIB_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('shroot-shell-') && k !== SHELL).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))));
  } else if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(LIBS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
  }
  // everything else (Crossref, OpenAlex, links) goes straight to the network
});

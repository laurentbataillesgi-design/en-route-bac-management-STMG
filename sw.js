// Fait fonctionner l'appli sans connexion.
// Stratégie : réseau d'abord pour les pages, scripts et données (toujours la dernière version quand on est connecté),
// copie locale si le téléphone est hors ligne. Les images des sujets restent en cache local.
// Changer VERSION à chaque mise à jour du contenu.
const VERSION = "revbac-1.8";
const FILES = ["./", "index.html", "styles.css", "app.js", "data/chapitres.js", "data/exercices.js", "data/bac.js", "data/premiere.js", "data/synapse.js", "data/lexique.js", "data/bacmap.js",
  "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => {
  // cache: "reload" contourne le cache HTTP du navigateur pour ne jamais garder une ancienne version
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f =>
    fetch(new Request(f, { cache: "reload" })).then(r => { if (r.ok) return c.put(f, r); })))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "revbac-img").map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.url.indexOf("/bac/img/") !== -1) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open("revbac-img").then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req.url.split("?")[0].split("#")[0], copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./"))));
});

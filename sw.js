// Met l'appli en cache pour qu'elle fonctionne sans connexion.
// Changer VERSION à chaque mise à jour du contenu.
const VERSION = "revbac-1.6";
const FILES = ["./", "index.html", "styles.css", "app.js", "data/chapitres.js", "data/exercices.js", "data/bac.js", "data/premiere.js", "data/synapse.js", "data/lexique.js", "data/bacmap.js",
  "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "revbac-img").map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Les images des sujets sont gardées au fil de la consultation (et via « Garder ce sujet hors ligne »).
  const img = e.request.url.indexOf("/bac/img/") !== -1;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (img && res.ok) { const copy = res.clone(); caches.open("revbac-img").then(c => c.put(e.request, copy)); }
    return res;
  })));
});

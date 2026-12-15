// Met l'appli en cache pour qu'elle fonctionne sans connexion.
// Changer VERSION à chaque mise à jour du contenu.
const VERSION = "revbac-1.2";
const FILES = ["./", "index.html", "styles.css", "app.js", "data/chapitres.js", "data/exercices.js", "data/bac.js", "data/premiere.js", "data/synapse.js",
  "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

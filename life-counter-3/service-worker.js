// A CADA PUBLICAÇÃO, aumente este número (v5, v6...). É isso que faz o aviso de atualização aparecer.
const CACHE_NAME = "life-counter-v10";
const RUNTIME = "life-counter-runtime-v1";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./favicon.ico",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-192.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => {
        if (key !== CACHE_NAME && key !== RUNTIME) return caches.delete(key);
      }))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Busca do Scryfall: sempre pela rede
  if (url.hostname === "api.scryfall.com") return;

  // Fontes e artes das cartas: guarda depois da primeira vez (funciona offline)
  if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com" ||
    url.hostname === "cards.scryfall.io"
  ) {
    event.respondWith(
      caches.open(RUNTIME).then(cache =>
        cache.match(req).then(hit =>
          hit || fetch(req).then(res => {
            if (res.ok || res.type === "opaque") cache.put(req, res.clone());
            return res;
          })
        )
      )
    );
    return;
  }

  // Arquivos do app: tenta a rede (pega atualizações), cai no cache se offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: "no-cache" }) // ignora o cache do navegador: sempre confere se há versão nova
        .then(res => {
          if (res.ok) caches.open(CACHE_NAME).then(c => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match("./index.html")))
    );
  }
});
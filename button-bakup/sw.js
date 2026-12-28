"use strict";
/* Service Worker: guarda o jogo inteiro para funcionar offline.
   Ao alterar qualquer arquivo, aumente o número em CACHE. */
const CACHE = "futebol-botao-v9";
const FILES = [
  "./",
  "css/base.css",
  "css/match.css",
  "css/menus.css",
  "icons/favicon-32.png",
  "icons/favicon.ico",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png",
  "img/comps/arg.png",
  "img/comps/bra.png",
  "img/comps/bra_a.png",
  "img/comps/bra_b.png",
  "img/comps/ca.png",
  "img/comps/cdb.png",
  "img/comps/eng.png",
  "img/comps/esp.png",
  "img/comps/eur.png",
  "img/comps/euro.png",
  "img/comps/fra.png",
  "img/comps/ger.png",
  "img/comps/globe.png",
  "img/comps/ita.png",
  "img/comps/lib.png",
  "img/comps/sam.png",
  "img/comps/sula.png",
  "img/comps/ucl.png",
  "img/comps/uel.png",
  "img/comps/wc.png",
  "index.html",
  "js/ai.js",
  "js/audio.js",
  "js/champ.js",
  "js/config.js",
  "js/data/competitions.js",
  "js/data/myteams.js",
  "js/ui/create.js",
  "js/ui/career.js",
  "img/comps/bra_c.png",
  "img/comps/mwc.png",
  "js/data/teams.js",
  "js/main.js",
  "js/online.js",
  "js/ui/kit.js",
  "js/match.js",
  "js/physics.js",
  "js/render.js",
  "js/ui/bracket.js",
  "js/ui/champ.js",
  "js/ui/core.js",
  "js/ui/match.js",
  "js/ui/picker.js",
  "js/utils.js",
  "manifest.webmanifest"
];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("futebol-botao-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
/* Rede primeiro (atualizações aparecem na hora); sem internet ou com rede lenta, usa a cópia guardada. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === "navigate" ? caches.match("index.html") : undefined));
  const network = fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(hit => hit || network);
  e.respondWith(Promise.race([network, slow]).catch(() => saved().then(hit => hit || Response.error())));
});

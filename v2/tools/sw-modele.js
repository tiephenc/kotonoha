// KOTONOHA 2.0 · service worker (généré par v2/tools/publication.mjs : version et liste des fichiers publiés).
// - Un cache par version publiée (« k2v2-<commit> ») : code, styles, catalogue et données vérifiées par empreinte forment un tout
//   cohérent ; une nouvelle version est installée à côté, puis activée seulement quand l'apprenant l'accepte (message « activer »)
//   ou à la prochaine ouverture. Préfixe distinct de la V1 (« kotonoha- »), dont le nettoyage ne touche donc pas ces caches.
// - Ambiances sonores et tranches de polices : mises en cache à la première utilisation (« k2v2-sons », « k2v2-polices »),
//   gardées d'une version à l'autre.
// - Seules les requêtes GET de la portée de l'application sont servies : comptes, synchronisation et services distants passent
//   toujours par le réseau. Les données de l'apprenant (IndexedDB) ne sont jamais concernées.
const VERSION = '__VERSION__';
const CACHE = `k2v2-${VERSION}`;
const SONS = 'k2v2-sons';
const POLICES = 'k2v2-polices';
const FICHIERS = __FICHIERS__;
const POLICES_TEXTE = __POLICES_TEXTE__;
const REPLI = __REPLI__;
const PORTEE = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(new URL(f, PORTEE).href, { cache: 'reload' })))),
    // police du texte : seulement les tranches absentes (le cache des polices est gardé d'une version à l'autre)
    caches.open(POLICES).then(async (c) => { const manquantes = []; for (const f of POLICES_TEXTE) if (!(await c.match(new URL(f, PORTEE).href))) manquantes.push(new URL(f, PORTEE).href); await c.addAll(manquantes); }),
  ]));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('k2v2-') && k !== CACHE && k !== SONS && k !== POLICES).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data?.type === 'activer') self.skipWaiting(); });

const mettreEnCache = (nom, req, res) => { if (res.ok && res.type === 'basic') { const copie = res.clone(); caches.open(nom).then((c) => c.put(req, copie)); } return res; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(PORTEE)) return;
  const chemin = req.url.slice(PORTEE.length).split(/[?#]/)[0];
  if (chemin === 'VERSION.json' || chemin === 'sw.js') return; // toujours le réseau
  const durable = chemin.startsWith('sons/') ? SONS : chemin.startsWith('polices/') && chemin.endsWith('.woff2') ? POLICES : null;
  if (durable) {
    e.respondWith(caches.open(durable).then((c) => c.match(req)).then((hit) => hit || fetch(req).then((res) => mettreEnCache(durable, req, res)))
      .catch(() => (REPLI[chemin] ? caches.open(POLICES).then((c) => c.match(new URL(REPLI[chemin], PORTEE).href)).then((r) => r || Response.error()) : Response.error())));
    return;
  }
  // navigation : la coquille de cette version (« ./ » et « ./index.html » sont la même page)
  const cle = req.mode === 'navigate' && (chemin === '' || chemin === 'index.html') ? new URL('index.html', PORTEE).href : req;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(cle, { ignoreSearch: true }))
    .then((hit) => hit || fetch(req).then((res) => mettreEnCache(CACHE, req, res)))
    .catch(() => (req.mode === 'navigate'
      ? new Response('<!doctype html><meta charset="utf-8"><title>KOTONOHA</title><p>KOTONOHA n’est pas encore disponible hors ligne sur cet appareil : ouvrez-le une fois avec une connexion.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : Response.error())));
});

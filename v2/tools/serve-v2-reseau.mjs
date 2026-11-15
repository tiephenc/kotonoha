// KOTONOHA 2 · serveur de TEST sur le réseau local, pour un appareil réel (P-26, option b). Il ne
// sert QUE `v2/diagnostic.html` et `v2/src/` : ni la V1, ni `docs/`, ni les tests, ni les outils (R-30).
// Lecture seule, GET et HEAD seulement, hôte vérifié. À lancer à la main, le temps d'un essai, puis Ctrl+C.
//   node v2/tools/serve-v2-reseau.mjs <adresse IP du PC sur le réseau local> [port, 8767 par défaut]
// Limite : la V2 exige un contexte sécurisé (WebCrypto, Web Locks, stockage persistant). En HTTP sur le
// réseau local, le navigateur de l'appareil doit traiter cette origine comme sûre (Chrome pour Android :
// chrome://flags/#unsafely-treat-insecure-origin-as-secure). Sans cela, la page l'affiche et s'arrête.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isIPv4 } from 'node:net';

const v2 = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
const host = process.argv[2], port = Number(process.argv[3] || 8767);
if (!isIPv4(host) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) { console.error('adresse IPv4 privée du réseau local exigée (10.x, 172.16–31.x, 192.168.x)'); process.exit(2); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const ALLOW = /^\/v2\/(diagnostic\.html|src\/(core|app|infra|ui)\/[a-z0-9-]+\.(js|css))$/;

createServer(async (req, res) => {
  if (req.headers.host !== `${host}:${port}`) { res.writeHead(421).end('Hôte refusé'); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end('Méthode refusée'); return; }
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!ALLOW.test(p)) { res.writeHead(403).end('Interdit'); return; }
    const file = normalize(join(v2, p.slice('/v2/'.length)));
    if (!file.startsWith(v2 + sep)) { res.writeHead(403).end('Interdit'); return; }
    if (!(await stat(file)).isFile()) { res.writeHead(404).end('Introuvable'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, host, () => console.log(`KOTONOHA 2 (essai) : http://${host}:${port}/v2/diagnostic.html — Ctrl+C pour arrêter`));

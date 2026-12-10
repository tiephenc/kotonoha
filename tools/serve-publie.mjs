// Serveur statique d'un dossier PUBLIÉ (construit par tools/publication.mjs), pour les tests hors ligne.
//   node tools/serve-publie.mjs <dossier> <port>      ou      import { servirDossier } from './serve-publie.mjs'
// 127.0.0.1 seulement, lecture seule, jamais de cache HTTP (le service worker est la seule couche de cache testée).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8',
};

/** @returns {Promise<import('node:http').Server>} serveur à l'écoute sur 127.0.0.1:<port> */
export function servirDossier(dossier, port) {
  const racine = resolve(dossier);
  const serveur = createServer(async (req, res) => {
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) { res.writeHead(421).end('Hôte refusé'); return; }
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = normalize(join(racine, p));
      if (!f.startsWith(racine + sep)) { res.writeHead(403).end('Interdit'); return; }
      if (!(await stat(f)).isFile()) { res.writeHead(404).end('Introuvable'); return; }
      res.writeHead(200, { 'Content-Type': TYPES[extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : await readFile(f));
    } catch { res.writeHead(404).end('Introuvable'); }
  });
  return new Promise((ok, ko) => { serveur.once('error', ko); serveur.listen(port, '127.0.0.1', () => ok(serveur)); });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [dossier, port] = process.argv.slice(2);
  if (!dossier || !port) throw new Error('usage : node tools/serve-publie.mjs <dossier> <port>');
  await servirDossier(dossier, Number(port));
  console.log(`KOTONOHA publié : http://127.0.0.1:${port}/`);
}

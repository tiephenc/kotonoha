// PH-1 · revue de sécurité côté client : insertion HTML, CSP, import de sauvegarde (taille, JSON malformé, éléments inattendus).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { verifyBackup, BACKUP_FORMAT, BACKUP_MAX_BYTES } from '../../src/infra/backup.js';

const v2 = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

test('aucune insertion HTML ni évaluation de code dans v2/src (innerHTML, outerHTML, insertAdjacentHTML, document.write, eval, new Function)', () => {
  const motifs = /\.innerHTML\s*[+]?=|\.outerHTML\s*=|insertAdjacentHTML\s*\(|document\.write\s*\(|\beval\s*\(|new\s+Function\s*\(|\.srcdoc\s*=/;
  const bad = walk(join(v2, 'src')).filter((f) => /\.js$/.test(f)).flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l]).filter(([, , l]) => motifs.test(l.replace(/\/\/.*$/, '')))).map(([f, i]) => `${f}:${i}`);
  assert.deepEqual(bad, []);
});

test('chaque page HTML de v2 déclare une CSP sans unsafe-inline ni unsafe-eval, avec object-src none et base-uri none', () => {
  for (const p of ['index.html', 'diagnostic.html', 'focus.html']) {
    const t = readFileSync(join(v2, p), 'utf8');
    const m = t.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(m, `${p} : CSP absente`);
    assert.ok(!/unsafe-(inline|eval)/.test(m[1]), `${p} : unsafe-*`);
    assert.match(m[1], /object-src 'none'/); assert.match(m[1], /base-uri 'none'/); assert.match(m[1], /default-src 'self'/);
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(t), `${p} : script en ligne`);
    assert.ok(!/\son[a-z]+\s*=/i.test(t), `${p} : gestionnaire d'événement en ligne`);
  }
});

test('index.html : connect-src limité à l’origine et aux trois hôtes Firebase ; service worker seulement dans le dossier publié, confiné à sa portée', () => {
  const t = readFileSync(join(v2, 'index.html'), 'utf8');
  assert.match(t, /connect-src 'self' https:\/\/firestore\.googleapis\.com https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com;/);
  // les prises du shadowing (enregistreur.js) se relisent depuis une adresse blob: ; sans media-src, default-src 'self' les bloque
  assert.match(t, /media-src 'self' blob:;/);
  // dépôt : aucun sw.js, hors ligne désactivé ; un seul point d'enregistrement, gardé par l'interrupteur
  assert.ok(!existsSync(join(v2, 'sw.js')));
  assert.match(readFileSync(join(v2, 'src/app/hors-ligne-config.js'), 'utf8'), /export const HORS_LIGNE_ACTIF = false;/);
  const enregistrent = walk(join(v2, 'src')).filter((f) => /serviceWorker\.register/.test(readFileSync(f, 'utf8'))).map((f) => f.replace(/\\/g, '/').split('/src/').pop());
  assert.deepEqual(enregistrent, ['app/hors-ligne.js']);
  assert.match(readFileSync(join(v2, 'src/app/hors-ligne.js'), 'utf8'), /if \(!HORS_LIGNE_ACTIF/);
  // modèle publié : GET de sa portée seulement (comptes et services distants jamais en cache) ; caches « k2v2- » (la V1 purge
  // « kotonoha- ») ; suppression limitée à ses propres caches ; activation d'une nouvelle version seulement à la demande
  const sw = readFileSync(join(v2, 'tools/sw-modele.js'), 'utf8');
  assert.ok(sw.includes("if (req.method !== 'GET' || !req.url.startsWith(PORTEE)) return;"));
  assert.ok(sw.includes('const CACHE = `k2v2-${VERSION}`;'));
  assert.ok(!/['`]kotonoha-/.test(sw));
  assert.ok(sw.includes("k.startsWith('k2v2-') && k !== CACHE && k !== SONS"));
  assert.equal((sw.match(/skipWaiting\(\)/g) || []).length, 1);
  assert.ok(sw.includes("if (e.data?.type === 'activer') self.skipWaiting();"));
});

const hdr = { format: BACKUP_FORMAT, version: 1, createdAt: 1, account: null, dev: 'dev:x', schema: 1, rules: 1, catalog: null, kind: 'complete' };
const enveloppe = (o) => JSON.stringify({ header: hdr, parts: {}, ops: [], objs: [], aliases: [], ...o });

test('sauvegarde : fichier trop gros refusé avant analyse (code trop-gros) ; la limite exacte n’est pas refusée pour sa taille', async () => {
  assert.equal(BACKUP_MAX_BYTES, 100_000_000);
  const r = await verifyBackup('x'.repeat(BACKUP_MAX_BYTES + 1));
  assert.equal(r.ok, false); assert.equal(r.code, 'trop-gros');
  assert.notEqual((await verifyBackup(' '.repeat(BACKUP_MAX_BYTES))).code, 'trop-gros');
});

test('sauvegarde : JSON malformé, tronqué, vide, ou de mauvais type : refus net, jamais d’exception', async () => {
  for (const t of ['', '{"header":{"form', 'null', '5', '[]', '"x"', '{"header":[]}', '{"__proto__":{"x":1},"header":{"format":"kotonoha2-sauvegarde"}}']) {
    const r = await verifyBackup(t); assert.equal(r.ok, false, t); assert.ok(['illisible', 'format', 'schema-newer'].includes(r.code), `${t} → ${r.code}`);
  }
});

test('sauvegarde : éléments inattendus (null, nombres, tableaux, imbrication de 3 000 niveaux) : refus, jamais d’exception ni de dépassement de pile', async () => {
  const profond = JSON.parse('{"a":'.repeat(3000) + '1' + '}'.repeat(3000));
  for (const o of [{ ops: [null] }, { ops: [1] }, { ops: [[]] }, { ops: [{ op: null }] }, { objs: [null] }, { objs: [1] }, { aliases: [null] }, { parts: null }, { parts: 'x' }, { ops: [profond] }]) {
    const r = await verifyBackup(enveloppe(o)); assert.equal(r.ok, false, JSON.stringify(o).slice(0, 40));
  }
});

test('sauvegarde : champs en trop dans l’en-tête ou l’enveloppe sans effet sur un fichier invalide ; version future refusée', async () => {
  assert.equal((await verifyBackup(JSON.stringify({ header: { ...hdr, version: 99 }, parts: {}, ops: [], objs: [], aliases: [] }))).code, 'schema-newer');
  assert.equal((await verifyBackup(enveloppe({ extra: { evil: 1 } }))).ok, false);
});

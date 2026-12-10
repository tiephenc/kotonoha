// Lecture de la base extraite (infra/import/lecture-anki.js, sql.js du site) et cycle de vie du Worker d'import
// (infra/import/import.js) : un Worker neuf par import, toujours terminé, P1 contrôlé avant tout Worker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chargerScripts, chargerSqlJs, baseAnki, zipBlob, zstd, ZSTD, sqlite } from '../lib/anki-synthetique.mjs';
import { importerPaquet, ImportAnkiError, P1, P2 } from '../../src/infra/import/import.js';

const { KZip, KAnki } = chargerScripts();
const SQL = await chargerSqlJs();
const sansZstd = { skip: ZSTD ? false : 'zlib.zstdCompressSync absent', timeout: 20_000 };
const T = { timeout: 10_000 }; // un Worker jamais terminé ou une promesse jamais tranchée échoue au lieu de bloquer

test('lecture : notes, cartes, GUID distincts et empreinte d’une base extraite d’un paquet anki21b', sansZstd, async () => {
  const db = baseAnki(SQL, { notes: 300, prefixe: 'n' }), factice = baseAnki(SQL, { notes: 1, ver: 11, prefixe: 'factice' });
  const x = await KZip.extract(zipBlob([{ nom: 'collection.anki2', data: factice, methode: 0 }, { nom: 'collection.anki21b', data: zstd(db), methode: 0 }]), { p1: P1, p2: P2 });
  const r = await KAnki.resumer(SQL, x.octets);
  assert.equal(r.ver, 18); assert.equal(r.notes, 300); assert.equal(r.cartes, 300); assert.equal(r.guidsDistincts, 300);
  assert.match(r.empreinteGuids, /^[0-9a-f]{64}$/);
  const r2 = await KAnki.resumer(SQL, factice);
  assert.equal(r2.notes, 1); assert.notEqual(r2.empreinteGuids, r.empreinteGuids, 'la base factice n’est pas celle lue');
});
test('échec pendant l’import : base qui n’est pas du SQLite, ou SQLite sans les tables Anki → base-invalide', T, async () => {
  await assert.rejects(KAnki.resumer(SQL, sqlite(8192)), (e) => e.code === 'base-invalide');
  const vide = new SQL.Database(); vide.run('CREATE TABLE t (x)'); const o = vide.export(); vide.close();
  await assert.rejects(KAnki.resumer(SQL, o), (e) => e.code === 'base-invalide');
});
test('lecture seule : la base fournie n’est pas modifiée', T, async () => {
  const db = baseAnki(SQL, { notes: 20 }), copie = Uint8Array.from(db);
  await KAnki.resumer(SQL, db);
  assert.deepEqual(db, copie);
});

// ——— Worker factice : seul le cycle de vie est testé ici (le vrai Worker l'est dans le navigateur) ———
function fabrique(comportement) {
  const crees = [];
  const creerWorker = (url) => {
    const w = { url: String(url), termine: 0, recu: null, onmessage: null, onerror: null,
      terminate() { this.termine++; }, postMessage(m) { this.recu = m; queueMicrotask(() => comportement(this, m)); } };
    crees.push(w); return w;
  };
  return { crees, creerWorker };
}
const blob = (n = 100) => new Blob([new Uint8Array(n)]);

test('un Worker NEUF par import, terminé après réussite et après échec', T, async () => {
  const f = fabrique((w) => w.onmessage({ data: { type: 'progression', octets: 5 } }) || w.onmessage({ data: { type: 'fin', ok: true, resultat: { notes: 3 } } }));
  const vus = [];
  assert.deepEqual(await importerPaquet(blob(), { creerWorker: f.creerWorker, onProgress: (p) => vus.push(p.octets) }), { notes: 3 });
  assert.deepEqual(await importerPaquet(blob(), { creerWorker: f.creerWorker }), { notes: 3 });
  assert.equal(f.crees.length, 2); assert.notEqual(f.crees[0], f.crees[1]);
  assert.deepEqual(f.crees.map((w) => w.termine), [1, 1]); assert.deepEqual(vus, [5]);
  assert.match(f.crees[0].url, /import-worker\.js$/); assert.deepEqual(Object.keys(f.crees[0].recu), ['file', 'p1', 'p2', 'mode']); assert.equal(f.crees[0].recu.mode, 'resume'); // mode par défaut : résumé seul
  const g = fabrique((w) => w.onmessage({ data: { type: 'fin', ok: false, etape: 'import', code: 'base-invalide', message: 'x' } }));
  await assert.rejects(importerPaquet(blob(), { creerWorker: g.creerWorker }), (e) => e instanceof ImportAnkiError && e.code === 'base-invalide' && e.etape === 'import');
  assert.equal(g.crees[0].termine, 1);
});
test('plantage du Worker (mémoire épuisée…) : rejet net, Worker terminé', T, async () => {
  const f = fabrique((w) => w.onerror({ message: 'out of memory', preventDefault() {} }));
  await assert.rejects(importerPaquet(blob(), { creerWorker: f.creerWorker }), (e) => e.code === 'worker');
  assert.equal(f.crees[0].termine, 1);
});
test('annulation : Worker terminé immédiatement, aucun résultat tardif accepté', T, async () => {
  const ctl = new AbortController(); let tard = null;
  const f = fabrique((w) => { tard = w; });
  const p = importerPaquet(blob(), { creerWorker: f.creerWorker, signal: ctl.signal });
  await new Promise((r) => setTimeout(r, 5));
  ctl.abort();
  await assert.rejects(p, (e) => e.code === 'annule');
  assert.equal(f.crees[0].termine, 1);
  tard.onmessage({ data: { type: 'fin', ok: true, resultat: {} } }); // ignoré
  assert.equal(f.crees[0].termine, 1);
  const avant = new AbortController(); avant.abort();
  await assert.rejects(importerPaquet(blob(), { creerWorker: f.creerWorker, signal: avant.signal }), (e) => e.code === 'annule');
  assert.equal(f.crees.length, 1, 'aucun Worker pour un import déjà annulé');
});
test('P1 : fichier au-delà de P1 refusé AVANT la création du Worker et sans lecture', T, async () => {
  const f = fabrique(() => assert.fail('jamais appelé')); let lu = false;
  const gros = { size: P1 + 1, slice() { lu = true; throw new Error('lu'); } };
  await assert.rejects(importerPaquet(gros, { creerWorker: f.creerWorker }), (e) => e.code === 'P1' && e.etape === 'controle');
  assert.equal(f.crees.length, 0); assert.equal(lu, false);
  const juste = fabrique((w) => w.onmessage({ data: { type: 'fin', ok: true, resultat: { ok: 1 } } }));
  assert.deepEqual(await importerPaquet({ size: P1, slice() {} }, { creerWorker: juste.creerWorker }), { ok: 1 });
  await assert.rejects(importerPaquet(null, { creerWorker: f.creerWorker }), (e) => e.code === 'fichier');
});

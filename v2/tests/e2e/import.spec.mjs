// KOTONOHA 2 · tests navigateur de l'import Anki (infra/import) : vrai Worker, vraie décompression (fzstd en flux,
// DecompressionStream), vrai sql.js du site. Paquets SYNTHÉTIQUES fabriqués par le test (aucune donnée réelle), plus,
// si KOTONOHA_APKG_COPIES est défini, les copies vérifiées des paquets réels (hors dépôt, jamais les originaux).
import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync, existsSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chargerSqlJs, baseAnki, zip, zstd, sqlite, trameRle, ecrireApkgDeTaille } from '../lib/anki-synthetique.mjs';

const M = '/v2/src/';
const P1 = 256_000_000, P2 = 150_000_000;
const REF = JSON.parse(readFileSync(new URL('../unit/reference/import-anki-copies.json', import.meta.url), 'utf8'));
const COPIES = process.env.KOTONOHA_APKG_COPIES;
let F = null;

test.beforeAll(async ({}, info) => {
  const d = join(info.project.outputDir, '..', 'paquets-import-synthetiques'); mkdirSync(d, { recursive: true });
  const SQL = await chargerSqlJs();
  const base = baseAnki(SQL, { notes: 1000, prefixe: 'synth' }), factice = baseAnki(SQL, { notes: 1, ver: 11, prefixe: 'factice' });
  const w = (nom, fab) => { const p = join(d, nom); if (!existsSync(p)) writeFileSync(p, fab()); return p; };
  const bon = zstd(base), abime = bon.subarray(0, bon.length - 100); // trame zstd tronquée : échec certain pendant la décompression
  F = {
    anki21b: w('anki21b.apkg', () => zip([{ nom: 'collection.anki2', data: factice, methode: 0 }, { nom: 'collection.anki21b', data: bon, methode: 0 }, { nom: 'media', data: Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0x20, 0, 1, 0, 0]), methode: 0 }])),
    anki2: w('anki2-seul.apkg', () => zip([{ nom: 'collection.anki2', data: baseAnki(SQL, { notes: 7, ver: 11, prefixe: 'ancien' }) }])),
    bombeZstd: w('bombe-zstd.apkg', () => zip([{ nom: 'collection.anki21b', data: trameRle({ blocs: 1300 }) }])),
    fenetre: w('fenetre-zstd.apkg', () => zip([{ nom: 'collection.anki21b', data: trameRle({ blocs: 2, fenetre: (20 << 3) | 7 }) }])), // fenêtre annoncée de 2 013 265 920 octets
    bombeDeflate: w('bombe-deflate.apkg', () => zip([{ nom: 'collection.anki21', data: Buffer.alloc(160 * 1e6), annonce: 1000 }])),
    tronque: w('tronque.apkg', () => zip([{ nom: 'collection.anki21b', data: bon, methode: 0 }]).subarray(0, 3000)),
    invalide: w('invalide.apkg', () => Buffer.from('ceci n’est pas une archive')),
    zstdAbime: w('zstd-abime.apkg', () => zip([{ nom: 'collection.anki2', data: factice }, { nom: 'collection.anki21b', data: abime, methode: 0 }])),
    pasSqlite: w('pas-sqlite.apkg', () => zip([{ nom: 'collection.anki21b', data: zstd(sqlite(300_000)), methode: 0 }])),
    lent: w('lent.apkg', () => zip([{ nom: 'collection.anki21b', data: trameRle({ blocs: 1000 }) }])), // 131 Mo de zéros, sous P2
  };
  const taille = (nom, n) => { const p = join(d, nom); if (!existsSync(p) || statSync(p).size !== n) ecrireApkgDeTaille(p, n, baseAnki(SQL, { notes: 50, prefixe: 'p1' })); return p; };
  F.justeP1 = taille('juste-p1.apkg', P1); F.audelaP1 = taille('au-dela-p1.apkg', P1 + 1);
});

const PORT = process.env.KX_PORT || '8766'; // un autre port seulement pour un lancement parallèle (config non suivie)
const LOCAL = new RegExp(`^(http://127\.0\.0\.1:${PORT}/|blob:|data:)`);
let externes = [];
test.afterEach(() => { expect(externes, 'aucune requête hors du serveur local').toEqual([]); });
async function ready(page) {
  // Aucun service distant. Sous WebKit (Windows), l'interception des requêtes (page.route) casse la lecture des
  // fichiers choisis (« The I/O read operation failed ») : les requêtes y sont seulement observées, puis vérifiées.
  externes = []; page.on('request', (r) => { if (!LOCAL.test(r.url())) externes.push(r.url()); });
  if (page.context().browser()?.browserType().name() !== 'webkit') await page.route((u) => !LOCAL.test(u.toString()), (r) => r.abort());
  await page.addInitScript(() => {
    const W = window.Worker; window.__workers = [];
    window.Worker = class extends W {
      constructor(u, o) { super(u, o); const rec = { url: String(u), termine: false }; window.__workers.push(rec); const t = this.terminate.bind(this); this.terminate = () => { rec.termine = true; t(); }; }
    };
  });
  const errors = []; page.on('pageerror', (x) => errors.push(x.message));
  await page.goto('/v2/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'essai-import'; i.hidden = true; document.body.append(i); });
  return errors;
}
async function importer(page, fichier, o = {}) {
  await page.setInputFiles('#essai-import', fichier);
  return page.evaluate(async ([M, o]) => {
    const { importerPaquet } = await import(M + 'infra/import/import.js');
    const f = document.getElementById('essai-import').files[0], ctl = new AbortController();
    const t = performance.now();
    try {
      const r = await importerPaquet(f, { signal: ctl.signal, onProgress: o.annulerAuPremier ? () => ctl.abort() : undefined });
      return { ok: true, r, ms: Math.round(performance.now() - t), workers: window.__workers.map((w) => ({ ...w })) };
    } catch (e) { return { ok: false, code: e.code, etape: e.etape, message: e.message, workers: window.__workers.map((w) => ({ ...w })) }; }
  }, [M, o]);
}
const etatStockage = (page) => page.evaluate(async () => {
  const opfs = async () => { try { const d = await navigator.storage.getDirectory(); const n = []; for await (const k of d.keys()) n.push(k); return n.sort(); } catch (e) { return 'indisponible'; } };
  return {
    idb: indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name).sort() : 'indisponible',
    caches: self.caches ? (await caches.keys()).sort() : 'indisponible', opfs: await opfs(),
    local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort(),
  };
});

test('réussite : base anki21b décompressée en flux dans un Worker neuf, base factice ignorée, Worker terminé', async ({ page }) => {
  const errors = await ready(page);
  const x = await importer(page, F.anki21b);
  expect(x.ok, x.message).toBe(true);
  expect(x.r).toMatchObject({ entree: 'collection.anki21b', compression: 'zstd', factice: true, ignorees: ['collection.anki2'], ver: 18, notes: 1000, cartes: 1000, guidsDistincts: 1000 });
  expect(x.r.baseDecompressee).toBeGreaterThan(x.r.baseCompressee); expect(x.r.capacite).toBeLessThanOrEqual(P2);
  expect(x.workers).toHaveLength(1); expect(x.workers[0]).toMatchObject({ termine: true }); expect(x.workers[0].url).toMatch(/import-worker\.js$/);
  const y = await importer(page, F.anki2);
  expect(y.r).toMatchObject({ entree: 'collection.anki2', factice: false, notes: 7 });
  expect(y.workers).toHaveLength(2); expect(y.workers.every((w) => w.termine)).toBe(true);
  expect(errors).toEqual([]);
});

test('P1 : fichier d’exactement 256 000 000 octets importé ; un octet de plus refusé avant tout Worker et dans le Worker', async ({ page }) => {
  await ready(page);
  const ok = await importer(page, F.justeP1);
  expect(ok.ok, ok.message).toBe(true); expect(ok.r).toMatchObject({ entree: 'collection.anki21', octetsFichier: 256_000_000, notes: 50 });
  const ko = await importer(page, F.audelaP1);
  expect(ko).toMatchObject({ ok: false, code: 'P1', etape: 'controle' });
  expect(ko.workers).toHaveLength(1);
  // Contrôle du Worker lui-même (défense en profondeur) : P1 sur file.size, avant toute lecture.
  const w = await page.evaluate(([P1, P2]) => new Promise((ok) => {
    const f = document.getElementById('essai-import').files[0], wk = new Worker('/v2/src/infra/import/import-worker.js');
    wk.onmessage = (e) => { if (e.data.type === 'fin') { wk.terminate(); ok({ taille: f.size, ...e.data }); } };
    wk.postMessage({ file: f, p1: P1, p2: P2 });
  }), [P1, P2]);
  expect(w).toMatchObject({ taille: 256_000_001, ok: false, code: 'P1', etape: 'extraction' });
});

test('P2 : bombes de décompression zstd (blocs RLE) et deflate (taille annoncée mensongère), fenêtre zstd de 2 Go : arrêtées, Worker terminé', async ({ page }) => {
  await ready(page);
  for (const f of [F.bombeZstd, F.bombeDeflate]) {
    const x = await importer(page, f);
    expect(x).toMatchObject({ ok: false, code: 'P2', etape: 'extraction' }); expect(x.message).toContain('150 Mo');
    expect(x.workers.at(-1).termine).toBe(true);
  }
  const f = await importer(page, F.fenetre); // fzstd seul allouerait 2 Go avant le premier octet
  expect(f).toMatchObject({ ok: false, code: 'P2', etape: 'extraction' }); expect(f.message).toContain('fenêtre');
});

test('archive invalide ou tronquée, échec pendant l’extraction, échec pendant l’import : codes nets, aucun repli sur la base factice', async ({ page }) => {
  await ready(page);
  expect(await importer(page, F.invalide)).toMatchObject({ ok: false, code: 'zip-invalide', etape: 'extraction' });
  expect(await importer(page, F.tronque)).toMatchObject({ ok: false, code: 'zip-invalide', etape: 'extraction' });
  expect(await importer(page, F.zstdAbime)).toMatchObject({ ok: false, code: 'decompression', etape: 'extraction' });
  const x = await importer(page, F.pasSqlite);
  expect(x).toMatchObject({ ok: false, code: 'base-invalide', etape: 'import' });
  expect(x.workers).toHaveLength(4); expect(x.workers.every((w) => w.termine)).toBe(true);
});

test('annulation pendant la décompression, nettoyage après erreur, données existantes préservées, rien de persistant', async ({ page }) => {
  await ready(page);
  const a = `essai-${Math.random().toString(36).slice(2, 10)}`;
  const avant = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: a });
    for (let i = 0; i < 12; i++) await j.record('answer', `kc:item:${i % 3}`, { ok: i % 2 > 0 });
    const o = { n: j.ops.length, hash: j.hash }; j.close(); return o;
  }, [M, a]);
  const s0 = await etatStockage(page);
  const x = await importer(page, F.lent, { annulerAuPremier: true });
  expect(x).toMatchObject({ ok: false, code: 'annule' }); expect(x.workers.at(-1).termine).toBe(true);
  for (const f of [F.bombeZstd, F.zstdAbime, F.pasSqlite, F.audelaP1]) expect((await importer(page, f)).ok).toBe(false);
  const s1 = await etatStockage(page);
  expect(s1).toEqual(s0);
  const apres = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: a }); const o = { n: j.ops.length, hash: j.hash }; j.close(); return o;
  }, [M, a]);
  expect(apres).toEqual(avant);
  const ws = await page.evaluate(() => window.__workers.map((w) => w.termine));
  expect(ws.length).toBe(4); expect(ws.every(Boolean)).toBe(true); // P1 dépassé : aucun Worker créé
});

test('import réel des copies vérifiées : Core 2k/6k et Kanjis N1 à N5 (deux exports), 11 041 GUID', async ({ page }, info) => {
  test.skip(!COPIES || !existsSync(join(COPIES, '01', 'paquet.apkg')), 'KOTONOHA_APKG_COPIES non défini (copies hors dépôt)');
  test.setTimeout(600_000);
  await ready(page);
  const mesures = [];
  for (const c of REF.copies) {
    const x = await importer(page, join(COPIES, c.copie, 'paquet.apkg'));
    expect(x.ok, `${c.copie} : ${x.message}`).toBe(true);
    expect(x.r).toMatchObject({ entree: 'collection.anki21b', factice: true, ignorees: ['collection.anki2'], octetsFichier: c.octets, baseCompressee: c.baseCompressee, baseDecompressee: c.baseDecompressee, ver: c.ver, notes: c.notes, cartes: c.cartes, guidsDistincts: c.guidsDistincts, empreinteGuids: c.sha256Guids });
    mesures.push({ copie: c.copie, ms: x.ms, msExtraction: x.r.msExtraction, capacite: x.r.capacite, copies: x.r.copies, memoireApresExtraction: x.r.memoireApresExtraction, memoireApresImport: x.r.memoireApresImport });
  }
  const ws = await page.evaluate(() => window.__workers.map((w) => w.termine));
  expect(ws).toHaveLength(12); expect(ws.every(Boolean)).toBe(true);
  expect(REF.copies.reduce((s, c) => s + (c.groupe === 'A' ? c.guidsDistincts : 0), 0)).toBe(11_041);
  console.log(`MESURE ${info.project.name} ${JSON.stringify(mesures)}`);
});

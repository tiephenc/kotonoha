// KOTONOHA 2 · MOD-11 dans le navigateur, sur une vraie IndexedDB, avec le SERVEUR FACTICE côté Node
// (relié à la page par `exposeFunction`, il survit au rechargement). Vérifie le contrat de file du
// magasin IndexedDB (pendingIds, ackLot, listMeta) et la reprise après un vrai rechargement.
// SIMULATION du fournisseur : ne valide pas PH-2.
import { test, expect } from '@playwright/test';
import { fakeServer } from '../lib/serveur-factice.mjs';

const M = '/v2/src/';
const ORIGIN = `http://127.0.0.1:${process.env.KX_PORT || '8766'}`;
async function ready(page) {
  await page.route((u) => !u.toString().startsWith(ORIGIN + '/'), (r) => r.abort());
  await page.goto('/v2/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
/** Relie la page au serveur factice : chaque méthode du port distant passe par Node. */
async function bridge(page, server, uid) {
  const { remote } = server.login(uid);
  await page.exposeFunction('kxRemote', async (method, args) => { try { return { v: await remote[method](...args) }; } catch (e) { return { e: { code: e.code, message: e.message } }; } });
}
/** Dans la page : ouvre un « appareil » (base IndexedDB propre) et son service de synchronisation. */
async function openDevice(page, db) {
  await page.evaluate(async ([M, db]) => {
    const { openIdbStore } = await import(M + 'infra/store-idb.js');
    const { openJournal } = await import(M + 'app/journal.js');
    const { createSync } = await import(M + 'infra/sync.js');
    const call = (m) => async (...a) => { const r = await window.kxRemote(m, a); if (r.e) throw Object.assign(new Error(r.e.message), { code: r.e.code }); return r.v; };
    const remote = Object.fromEntries(['createLot', 'getLot', 'listLots', 'listLotIds', 'createObj', 'getObj'].map((m) => [m, call(m)]));
    const store = await openIdbStore(db);
    window.__j = await openJournal({ store });
    window.__s = createSync({ journal: window.__j, remote });
  }, [M, db]);
}
const uniq = () => Math.random().toString(36).slice(2, 10);

test('deux appareils (deux bases IndexedDB) hors ligne puis reconnectés : mêmes opérations, même empreinte, file vide', async ({ page, context }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  const p2 = await context.newPage();
  await bridge(page, server, uid); await bridge(p2, server, uid);
  await ready(page); await ready(p2);
  await openDevice(page, `kotonoha2-u-sync-${uid}-a`); await openDevice(p2, `kotonoha2-u-sync-${uid}-b`);
  for (const p of [page, p2]) await p.evaluate(() => window.__s.cycle());
  server.faults.offline = true;
  await page.evaluate(async () => { for (let i = 0; i < 8; i++) await window.__j.record('answer', `kc:item:${i % 3}`, { ok: i % 2 === 0 }); await window.__j.revise(window.__j.newDocId(), 'texte de l’appareil A : 日本語'); });
  await p2.evaluate(async () => { for (let i = 0; i < 5; i++) await window.__j.record('pref', 'theme', { v: i % 2 ? 'jour' : 'nuit' }); });
  expect(await page.evaluate(async () => (await window.__s.cycle()).state)).toBe('hors-ligne');
  server.faults.offline = false;
  for (const p of [page, p2, page]) await p.evaluate(() => window.__s.cycle());
  const st = (p) => p.evaluate(async () => ({ ids: window.__j.ops.map((o) => o.op).sort().join(), hash: window.__j.hash, pending: (await window.__j.store.pendingIds()).length, objs: (await window.__j.objects()).length, state: window.__s.state, label: await window.__s.label() }));
  const a = await st(page), b = await st(p2);
  expect(a.ids).toBe(b.ids); expect(a.hash).toBe(b.hash);
  expect(a.ids.split(',').length).toBe(14);
  expect([a.pending, b.pending, a.objs, b.objs]).toEqual([0, 0, 1, 1]);
  expect([a.state, b.state, a.label]).toEqual(['a-jour', 'a-jour', 'Synchronisé']);
});

test('lot figé, puis VRAI rechargement de la page : le même lot est envoyé, rien n’est perdu ni doublé', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`, db = `kotonoha2-u-sync-${uid}-r`;
  await bridge(page, server, uid);
  await ready(page); await openDevice(page, db);
  await page.evaluate(() => window.__s.cycle());
  await page.evaluate(async () => { for (let i = 0; i < 4; i++) await window.__j.record('answer', `kc:item:${i}`, { ok: true }); });
  server.faults.failWrites = 1;
  expect(await page.evaluate(async () => (await window.__s.cycle()).state)).toBe('hors-ligne');
  const frozen = await page.evaluate(async () => (await window.__j.store.listMeta('lot:')).filter((r) => r.status === 'fige').map((r) => ({ id: r.id, sha: r.sha256 })));
  expect(frozen.length).toBe(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await openDevice(page, db);
  const after = await page.evaluate(async () => { const r = await window.__s.cycle(); return { state: r.state, n: window.__j.ops.length, pending: (await window.__j.store.pendingIds()).length }; });
  expect(after).toEqual({ state: 'a-jour', n: 4, pending: 0 });
  const lots = [...server.admin.lots(uid).values()];
  expect(lots.map((l) => [l.id, l.sha256])).toEqual([[frozen[0].id, frozen[0].sha]]);
});

test('ANO-014 : effacé avant la première synchronisation, annulé, puis synchronisé ; l’autre appareil reçoit le document ET son texte, y compris après un vrai rechargement', async ({ page, context }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  const p2 = await context.newPage();
  await bridge(page, server, uid); await bridge(p2, server, uid);
  await ready(page); await ready(p2);
  const dbB = `kotonoha2-u-ano014-${uid}-b`;
  await openDevice(page, `kotonoha2-u-ano014-${uid}-a`); await openDevice(p2, dbB);
  const { doc, id, subject } = await page.evaluate(async () => {
    const doc = window.__j.newDocId();
    const { obj } = await window.__j.revise(doc, 'texte effacé puis gardé : 準備');
    const { op } = await window.__j.erase([obj.id]);
    return { doc, id: obj.id, subject: op.subject };
  });
  for (const p of [page, p2]) await p.evaluate(() => window.__s.cycle());
  expect(server.admin.objs(uid).has(id), 'E2 : jamais envoyé avant l’annulation').toBe(false);
  expect(await p2.evaluate((d) => window.__j.view.docs[d].heads, doc)).toEqual([]);
  await page.evaluate((s) => window.__j.cancelErase(s), subject);
  for (const p of [page, p2]) await p.evaluate(() => window.__s.cycle());
  expect(server.admin.objs(uid).has(id), 'envoyé après l’annulation').toBe(true);
  const vue = (p) => p.evaluate(async ([d, id]) => ({ heads: window.__j.view.docs[d].heads, obj: JSON.stringify((await window.__j.objects()).find((o) => o.id === id) || null), hash: window.__j.hash }), [doc, id]);
  const a = await vue(page), b = await vue(p2);
  expect(b.heads).toEqual([id]); expect(b.obj).toBe(a.obj); expect(b.obj).not.toBe('null'); expect(b.hash).toBe(a.hash);
  await p2.reload(); await expect(p2.locator('html')).toHaveAttribute('data-pret', '1');
  await openDevice(p2, dbB);
  const b2 = await vue(p2);
  expect(b2).toEqual(b);
});

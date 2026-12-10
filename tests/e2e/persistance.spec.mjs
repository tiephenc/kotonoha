// KOTONOHA · tests navigateur de PH-1, sur une vraie base IndexedDB : T-STO-01, T-STO-02, T-SYNC-17,
// T-MT-01, persistance après rechargement, T-BAK-01, isolation V1 (partie de T-MIG-07), T-SYNC-14
// (moteur du navigateur), écran de diagnostic (axe-core).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { runConvergence } from '../lib/convergence.mjs';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive, viewHash, deriveFrom } from '../../src/core/derive.js';

const M = '/src/';
const errorsOf = (page) => { const e = []; page.on('pageerror', (x) => e.push(x.message)); page.on('console', (m) => { if (m.type() === 'error') e.push(m.text()); }); return e; };
async function ready(page) {
  await page.route((u) => !u.toString().startsWith(`http://127.0.0.1:${process.env.KX_PORT || '8766'}/`), (r) => r.abort()); // aucun service distant
  await page.goto('/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
const acct = () => `essai-${Math.random().toString(36).slice(2, 10)}`;

test('diagnostic : chargement sans erreur, état réel affiché, accessibilité (axe WCAG 2 A/AA)', async ({ page }) => {
  const errors = errorsOf(page);
  await ready(page);
  await expect(page.locator('#etat')).toContainText('kotonoha2-local');
  await page.click('#b-reponse');
  await expect(page.locator('#message')).toHaveText('Réponse d’essai enregistrée.');
  await page.click('#b-texte');
  await expect(page.locator('#etat')).toContainText('Documents');
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('persistance réelle : les opérations survivent au rechargement ; même empreinte', async ({ page }) => {
  await ready(page);
  const a = acct();
  const h1 = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: a });
    for (let i = 0; i < 25; i++) await j.record('answer', `kc:item:${i % 4}`, { ok: i % 3 > 0 });
    await j.revise(j.newDocId(), 'Texte personnel : 日本語の作文');
    const h = j.hash; j.close(); return h;
  }, [M, a]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const r = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: a });
    const o = { n: j.ops.length, hash: j.hash, objs: (await j.objects()).length, pending: await j.pendingCount(), textInOps: JSON.stringify(j.ops).includes('日本語') };
    j.close(); return o;
  }, [M, a]);
  expect(r).toEqual({ n: 26, hash: h1, objs: 1, pending: 26, textInOps: false });
});

test('T-STO-01 et T-SYNC-17 : écriture refusée par IndexedDB, signalée, journal intact, tampon, reprise', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: a });
    await j.record('answer', 'kc:item:1', { ok: true });
    // Refus d'écriture simulé au niveau d'IndexedDB (quota) : la cause est simulée, le chemin d'erreur est réel.
    const P = IDBObjectStore.prototype, add = P.add;
    P.add = function () { throw new DOMException('quota simulé', 'QuotaExceededError'); };
    const events = []; j.on((e) => events.push(e.type));
    const r1 = await j.record('answer', 'kc:item:2', { ok: true });
    const blocked = !j.canStartActivity(), buf = j.status.buffer, code = j.status.lastError?.code, exp = JSON.parse(j.exportBuffer()).ops.length;
    P.add = add;
    // Le magasin réel ne contient que la première opération
    const { openIdbStore, dbName } = await import(M + 'infra/store-idb.js');
    const s2 = await openIdbStore(dbName(a)); const stored = (await s2.allOps()).length; s2.close();
    const retried = await j.retry();
    const o = { saved: r1.saved, blocked, buf, code, exp, stored, events, retried, after: j.ops.length, bufAfter: j.status.buffer, can: j.canStartActivity() };
    j.close(); return o;
  }, [M, acct()]);
  expect(r.saved).toBe(false); expect(r.blocked).toBe(true); expect(r.buf).toBe(1); expect(r.exp).toBe(1);
  expect(r.stored).toBe(1); expect(r.events).toContain('write-failed'); expect(r.code).toBeTruthy();
  expect(r.retried).toBe(true); expect(r.after).toBe(2); expect(r.bufAfter).toBe(0); expect(r.can).toBe(true);
});

test('T-STO-02 : base effacée entre deux sessions (éviction simulée) : détectée, restauration proposée', async ({ page }) => {
  await ready(page);
  const a = acct();
  const r = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const { dbName } = await import(M + 'infra/store-idb.js');
    let j = await openLocal({ account: a });
    for (let i = 0; i < 3; i++) await j.record('pref', 'theme', { v: `v${i}` });
    j.close();
    await new Promise((res, rej) => { const q = indexedDB.deleteDatabase(dbName(a)); q.onsuccess = res; q.onerror = rej; });
    j = await openLocal({ account: a });
    const first = j.evicted;
    // m11 : une écriture après l'éviction ne fait pas disparaître l'alerte au rechargement
    await j.record('pref', 'theme', { v: 'nuit' }); j.close();
    j = await openLocal({ account: a });
    const second = j.evicted;
    j.ackEviction(); j.close();
    j = await openLocal({ account: a });
    const third = j.evicted; j.close();
    return { first, second, third };
  }, [M, a]);
  expect(r.first).toMatchObject({ expected: 3, found: 0 });
  expect(r.second).toMatchObject({ expected: 3, found: 1 });
  expect(r.third).toBeNull();
});

test('T-MT-01 : deux onglets ; une montée de schéma dans l’un fait passer l’autre en lecture seule', async ({ page, context }) => {
  await ready(page);
  const a = acct();
  await page.evaluate(async ([M, a]) => { const { openLocal } = await import(M + 'app/open.js'); window.__j = await openLocal({ account: a }); await window.__j.record('answer', 'kc:item:1', { ok: true }); }, [M, a]);
  const p2 = await context.newPage(); await ready(p2);
  // Écriture dans l'onglet 2 : l'onglet 1 la voit (BroadcastChannel puis relecture du magasin)
  await p2.evaluate(async ([M, a]) => { const { openLocal } = await import(M + 'app/open.js'); const j = await openLocal({ account: a }); await j.record('answer', 'kc:item:2', { ok: false }); j.close(); }, [M, a]);
  await expect.poll(() => page.evaluate(() => window.__j.ops.length)).toBe(2);
  // Montée de version dans l'onglet 2
  const v2 = await p2.evaluate(async ([M, a]) => { const { openLocal } = await import(M + 'app/open.js'); const j = await openLocal({ account: a, version: 2 }); const r = await j.record('pref', 'theme', { v: 'nuit' }); const n = j.ops.length; j.close(); return { saved: r.saved, n }; }, [M, a]);
  expect(v2).toEqual({ saved: true, n: 3 });
  const r = await page.evaluate(async () => { const j = window.__j; let code = null; try { await j.record('answer', 'kc:item:3', { ok: true }); } catch (e) { code = e.code; } return { ro: j.status.readOnly, code }; });
  expect(r).toEqual({ ro: 'version', code: 'read-only' });
  // L'écran de diagnostic de l'onglet 1 propose de recharger
  await page.reload().catch(() => {});
  // ANO-013 : laisser le rechargement aboutir et fermer le second onglet avant la fin du test. Sinon, la
  // fermeture du contexte par Playwright peut entrer en course avec la restauration de session de Firefox
  // (« _maybeDontRestoreTabs »). Rien ne change dans ce que le test vérifie.
  await page.waitForLoadState('load').catch(() => {});
  await p2.close();
});

test('T-BAK-01 (navigateur) : sauvegarde vérifiée, relue, base effacée, restaurée par union dans le même compte, même état', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async ([M, a, b]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const B = await import(M + 'infra/backup.js');
    const src = await openLocal({ account: a });
    for (let i = 0; i < 30; i++) await src.record('answer', `kc:item:${i % 6}`, { ok: i % 2 === 0, ms: 1000 + i });
    const d = src.newDocId(), r0 = await src.revise(d, 'premier texte'); await src.revise(d, 'second texte', r0.obj.id);
    await src.restart();
    const { text } = await B.backupJournal(src, Date.now());
    const v = await B.verifyBackup(text);
    const { dbName } = await import(M + 'infra/store-idb.js');
    const h0 = src.hash; src.close();
    await new Promise((res, rej) => { const q = indexedDB.deleteDatabase(dbName(a)); q.onsuccess = res; q.onerror = rej; });
    const dst = await openLocal({ account: a });
    const evicted = !!dst.evicted;
    const other = await openLocal({ account: b });
    const refused = (await B.planRestore(other, text)).code; other.close();
    const plan = await B.planRestore(dst, text);
    const rep = await B.applyRestore(dst, plan, Date.now());
    const { derive, viewHash } = await import(M + 'core/derive.js');
    const same = (await viewHash(derive(dst.ops.filter((o) => o.type !== 'restore')).view)) === h0;
    dst.ackEviction();
    const o = { ok: v.ok, evicted, refused, rep: rep.ok, same, objs: (await dst.objects()).length, pre: (await dst.store.listBackups()).length };
    dst.close(); return o;
  }, [M, acct(), acct()]);
  expect(r).toEqual({ ok: true, evicted: true, refused: 'autre-compte', rep: true, same: true, objs: 2, pre: 1 });
});

test('isolation V1 (partie de T-MIG-07) : aucune base ni clé de la première version créée ou écrite', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async (M) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = await openLocal({ account: 'isolation' }); await j.record('pref', 'theme', { v: 'jour' }); j.close();
    const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : null;
    return { dbs, keys: Object.keys(localStorage) };
  }, M);
  if (r.dbs) expect(r.dbs.every((n) => n.startsWith('kotonoha2-'))).toBe(true);
  expect(r.keys.every((k) => k.startsWith('kotonoha2.'))).toBe(true);
});

test('T-SYNC-14 (moteur du navigateur) : mêmes opérations, même empreinte que sous Node ; propriété sur 8 graines', async ({ page }) => {
  await ready(page);
  // 1. Comparaison entre moteurs : un journal produit sous Node est dérivé dans le navigateur.
  const node = await runConvergence({ openJournal, memoryStore, derive, viewHash, deriveFrom }, 424242, 150);
  expect(node.ok).toBe(true);
  const browserHash = await page.evaluate(async ([M, all]) => { const { derive, viewHash } = await import(M + 'core/derive.js'); return viewHash(derive(all).view); }, [M, node.ops]);
  expect(browserHash).toBe(node.hash);
  // 2. La propriété elle-même, exécutée par le moteur du navigateur.
  const res = await page.evaluate(async ([M, src]) => {
    const deps = { ...(await import(M + 'app/journal.js')), ...(await import(M + 'infra/store-memory.js')), ...(await import(M + 'core/derive.js')) };
    const run = new Function(`return (${src})`)();
    const out = [];
    for (const seed of [11, 2026, 31337, 4096, 777, 1914, 8, 65535]) out.push(await run(deps, seed, 110));
    return out.map((x) => ({ ok: x.ok, seed: x.seed, why: x.why }));
  }, [M, runConvergence.toString()]);
  expect(res.filter((x) => !x.ok)).toEqual([]);
});

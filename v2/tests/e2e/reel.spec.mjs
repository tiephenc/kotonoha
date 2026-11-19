// KOTONOHA 2 · tests navigateur au plus près du réel : deux onglets réels et fermeture réelle d'un
// onglet avec un tampon (C-13), verrou Web Locks réel entre sauvegardes automatiques (m8).
// Limites constatées (14/11/2026, Chromium 156) : le quota d'IndexedDB ne peut pas être réduit
// (`Storage.overrideQuotaForOrigin` sans effet, en contexte isolé comme en profil persistant) ; un
// dépassement de quota réel n'est donc pas provoqué et T-STO-01 reste simulé. L'éviction réelle par le
// navigateur ne se provoque pas non plus : T-STO-02 reste simulé.
import { test, expect } from '@playwright/test';

const M = '/v2/src/';
const ORIGIN = `http://127.0.0.1:${process.env.KX_PORT || '8766'}`;
async function ready(page) {
  await page.route((u) => !u.toString().startsWith(ORIGIN + '/'), (r) => r.abort());
  await page.goto('/v2/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
const acct = () => `reel-${Math.random().toString(36).slice(2, 10)}`;

test('C-13 : onglet réellement fermé avec un tampon ; tampon repris et enregistré par l’autre onglet', async ({ page, context, browserName }, info) => {
  await ready(page);
  const a = acct();
  const p2 = await context.newPage(); await ready(p2);
  await p2.evaluate(async ([M, a]) => { const { openLocal } = await import(M + 'app/open.js'); window.__j = await openLocal({ account: a }); }, [M, a]);
  const before = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const j = window.__j = await openLocal({ account: a });
    await j.record('pref', 'theme', { v: 'jour' });
    // Seule la cause de l'échec est injectée : le magasin refuse l'écriture (quota réel non réglable).
    j.store.appendOps = () => Promise.reject(Object.assign(new Error('écriture refusée (injectée)'), { code: 'injecte' }));
    const r = await j.revise(j.newDocId(), 'texte écrit juste avant de fermer l’onglet');
    return { saved: r.saved, buffer: j.status.buffer, objs: j.status.bufferObjs };
  }, [M, a]);
  expect(before).toEqual({ saved: false, buffer: 1, objs: 1 });
  await expect.poll(() => p2.evaluate(() => window.__j.ops.length)).toBe(1);
  // Activation utilisateur réelle (exigée par les navigateurs pour l'avertissement), puis fermeture réelle.
  await page.locator('h1').click();
  let dialog = null;
  page.on('dialog', async (d) => { dialog = d.type(); await d.accept(); });
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => p2.evaluate(async () => (await window.__j.store.allOps()).length), { timeout: 15_000 }).toBe(2);
  const after = await p2.evaluate(async () => ({ objs: (await window.__j.store.allObjs()).length, docs: Object.keys(window.__j.view.docs).length }));
  expect(after).toEqual({ objs: 1, docs: 1 });
  info.annotations.push({ type: 'avertissement', description: `boîte « beforeunload » : ${dialog ?? 'non affichée'} (${browserName})` });
  if (browserName === 'chromium') expect(dialog).toBe('beforeunload');
});

test('m8 : trois sauvegardes automatiques simultanées sous verrou Web Locks réel ; aucun maillon en double', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async ([M, a]) => {
    const { openLocal } = await import(M + 'app/open.js');
    const B = await import(M + 'infra/backup.js');
    const j = await openLocal({ account: a });
    for (let i = 0; i < 20; i++) await j.record('answer', `kc:item:${i % 4}`, { ok: i % 2 === 0 });
    const t = Date.now();
    const res = await Promise.all([B.autoBackup(j, t), B.autoBackup(j, t + 1), B.autoBackup(j, t + 2)]);
    const links = B.chainOf(await j.store.listBackups());
    const inLinks = links.flatMap((l) => l.ops.map((o) => o.op));
    const o = { locks: !!navigator.locks, checks: res.every((x) => x.check.ok), total: inLinks.length, distinct: new Set(inLinks).size, journal: j.ops.length };
    j.close(); return o;
  }, [M, acct()]);
  expect(r).toEqual({ locks: true, checks: true, total: r.journal, distinct: r.journal, journal: 20 });
});

test('m8 : deux onglets réels lancent la sauvegarde automatique en même temps ; chaîne unique et vérifiée', async ({ page, context }) => {
  await ready(page);
  const a = acct();
  const p2 = await context.newPage(); await ready(p2);
  const setup = async (p) => p.evaluate(async ([M, a]) => { const { openLocal } = await import(M + 'app/open.js'); window.__B = await import(M + 'infra/backup.js'); window.__j = await openLocal({ account: a }); }, [M, a]);
  await setup(page); await setup(p2);
  await page.evaluate(async () => { for (let i = 0; i < 15; i++) await window.__j.record('answer', `kc:item:${i % 3}`, { ok: true }); });
  await expect.poll(() => p2.evaluate(() => window.__j.ops.length)).toBe(15);
  const go = (p) => p.evaluate(async () => { const r = await window.__B.autoBackup(window.__j, Date.now()); return r.check.ok; });
  const [x, y] = await Promise.all([go(page), go(p2)]);
  const r = await page.evaluate(async () => { const links = window.__B.chainOf(await window.__j.store.listBackups()); const ids = links.flatMap((l) => l.ops.map((o) => o.op)); return { n: links.length, total: ids.length, distinct: new Set(ids).size, check: (await window.__B.verifyChain(links)).ok }; });
  expect(x && y).toBe(true);
  // Deux maillons du même jour : la rotation fusionne le plus ancien dans le plus récent.
  expect(r).toEqual({ n: 1, total: 15, distinct: 15, check: true });
});

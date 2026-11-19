// KOTONOHA 2 · suppression des données de l'appareil après la suppression du compte (08 §19.11), dans le navigateur :
// VRAIE IndexedDB et vrai `localStorage`, deux onglets qui gardent la base ouverte. Aucun service distant.
import { test, expect } from '@playwright/test';

const M = '/v2/src/';
const uniq = () => Math.random().toString(36).slice(2, 10);

async function ready(page, baseURL) {
  await page.route((u) => !u.toString().startsWith(baseURL + '/'), (r) => r.abort());
  await page.goto('/v2/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
const ouvrir = (page, account) => page.evaluate(async ([M, account]) => {
  const { openLocal } = await import(M + 'app/open.js');
  window.__j = await openLocal({ account });
  window.__suppr = (await import(M + 'infra/suppression-compte.js')).supprimerDonneesLocales;
  return window.__j.ops.length;
}, [M, account]);
const bases = (page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n.startsWith('kotonoha2-')).sort());

test('la base du compte et son pointeur disparaissent, même gardés ouverts par un autre onglet ; les autres bases restent', async ({ page, context, baseURL }) => {
  const mien = `sup${uniq()}`, autre = `aut${uniq()}`;
  await ready(page, baseURL);
  await ouvrir(page, mien);
  await page.evaluate(async () => { await window.__j.revise(window.__j.newDocId(), 'texte du compte à supprimer'); });
  const page2 = await context.newPage();
  await ready(page2, baseURL);
  await ouvrir(page2, mien); // même base, second onglet : connexion ouverte
  await ouvrir(page2, autre);
  await page2.evaluate(async () => { await window.__j.revise(window.__j.newDocId(), 'texte d’un autre compte'); });
  await ouvrir(page2, null); // base sans compte
  const [dbMien, dbAutre, dbLocal] = [`kotonoha2-u-${mien}`, `kotonoha2-u-${autre}`, 'kotonoha2-local'];
  expect(await bases(page)).toEqual(expect.arrayContaining([dbMien, dbAutre, dbLocal]));
  const pointeur = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('kotonoha2.pointeur') || '{}')).sort());
  expect(await pointeur()).toEqual(expect.arrayContaining([dbMien, dbAutre]));
  await page.evaluate(() => localStorage.setItem('kotonoha.v1.temoin', 'intact'));

  const r = await page.evaluate(async (a) => { const j = window.__j; return window.__suppr({ account: a, closeJournal: () => j.close() }); }, mien);
  expect(r).toMatchObject({ base: dbMien, supprimee: true, pointeur: true });

  const reste = await bases(page);
  expect(reste).not.toContain(dbMien);
  expect(reste).toEqual(expect.arrayContaining([dbAutre, dbLocal]));
  expect(await pointeur()).not.toContain(dbMien);
  expect(await pointeur()).toContain(dbAutre);
  expect(await page.evaluate(() => localStorage.getItem('kotonoha.v1.temoin'))).toBe('intact');
  // le second onglet, qui tenait la base du compte, n'a pas bloqué la suppression : sa connexion a été fermée
  const autreOnglet = await page2.evaluate(async (m) => (await indexedDB.databases()).some((d) => d.name === m), dbMien);
  expect(autreOnglet).toBe(false);
  // rouvrir le même compte donne une base vide : rien n'a survécu
  expect(await ouvrir(page, mien)).toBe(0);
});

test('refus sans compte : la base sans compte n’est jamais supprimée', async ({ page, baseURL }) => {
  await ready(page, baseURL);
  await ouvrir(page, null);
  const code = await page.evaluate(async () => { try { await window.__suppr({ account: null }); return null; } catch (e) { return e.code; } });
  expect(code).toBe('compte-requis');
  expect(await bases(page)).toContain('kotonoha2-local');
});

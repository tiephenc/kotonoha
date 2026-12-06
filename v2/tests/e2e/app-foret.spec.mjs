// La forêt (Apprendre) : carte mentale des seules leçons terminées. Vide au départ ; un rameau par leçon terminée ; fils entre
// leçons qui partagent kanji ou mots ; fiche de la leçon touchée avec ses liens expliqués et une série pour se tester ;
// synthèse en liste ; axe jour et nuit ; 320 px sans défilement horizontal.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES || '';
const N5 = [211, 212, 213, 214, 215, 216], N4 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
async function terminer(page, numeros) {
  await page.evaluate(async (ns) => { const { journal } = await window.kxApp; for (const n of ns) await journal.record('pref', `etude.l${n}`, { v: true }); }, numeros);
}

test('forêt vide : une invitation, l’onglet dans Apprendre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/foret');
  await expect(page.locator('h1')).toHaveText('La forêt');
  await expect(page.locator('.sous-nav a[aria-current="page"]')).toHaveText('La forêt');
  await expect(page.locator('.foret-vide')).toContainText('pas encore d’arbre');
  await expect(page.locator('.foret-vide').getByRole('link', { name: 'Aller au parcours' })).toHaveAttribute('href', '#/parcours');
  expect(erreurs).toEqual([]);
});

test('forêt : un rameau par leçon terminée, fils, fiche reliée et série pour se tester', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await terminer(page, [...N5, ...N4]);
  if (CAPTURES) await page.setViewportSize({ width: 1920, height: 1080 });
  await ouvrir(page, {}, '#/foret');
  await expect(page.locator('.f-noeud')).toHaveCount(16);
  await expect(page.locator('.foret-bilan')).toContainText('16 leçons terminées');
  await expect(page.locator('.f-niveau')).toHaveText(['N5 · 6 / 15', 'N4 · 10 / 55']);
  expect(await page.locator('.f-lien').count()).toBeGreaterThan(0);
  // Liens de sens et d’usage de la table relue, entre leçons terminées seulement (212-216, 213-1, 213-3, 214-5, 211-5, 1-3, 2-10, 216-10)
  await expect.poll(() => page.locator('.f-sens').count()).toBeGreaterThanOrEqual(5);
  await expect(page.locator('#foret-fiche')).toContainText('Touchez un rameau');
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-1920.png`, fullPage: true });
  await page.locator('.f-noeud[data-n="212"]').click();
  const fiche = page.locator('#foret-fiche');
  await expect(fiche.locator('h2')).toHaveText(/^Leçon N5-2 · /);
  await expect(fiche.locator('h2')).toBeFocused();
  await expect(page.locator('.f-noeud[data-n="212"]')).toHaveAttribute('aria-current', 'true');
  expect(page.url()).toMatch(/#\/foret\/212$/);
  await expect(fiche).toContainText('Grammaire');
  await expect(fiche).toContainText('Liens de sens et d’usage');
  await expect(fiche.locator('.foret-liens-sens li', { hasText: 'Leçon N5-6' })).toContainText('Prolongement');
  await expect(fiche).toContainText('Kanji et mots en commun');
  await expect(fiche).not.toContainText('null');
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-1920-fiche.png` });
  // Un lien de la fiche change la leçon choisie sans quitter la forêt
  const liens = fiche.locator('.foret-liens-sens a');
  if (await liens.count()) {
    const cible = await liens.first().getAttribute('href');
    await liens.first().click();
    expect(page.url().endsWith(cible)).toBe(true);
    await expect(page.locator(`.f-noeud[aria-current="true"]`)).toHaveCount(1);
  }
  await fiche.getByRole('button', { name: 'Me tester sur cette leçon' }).click();
  await expect(fiche.locator('.foret-test')).toContainText('Me tester');
  // Adresse directe d'une leçon : la fiche est ouverte
  await ouvrir(page, {}, '#/foret/3');
  await expect(page.locator('#foret-fiche h2')).toHaveText(/^Leçon 3 · /);
  expect(erreurs).toEqual([]);
});

test('synthèse : la même forêt en liste, niveau, module, leçon', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await terminer(page, [...N5, ...N4]);
  await ouvrir(page, {}, '#/foret/synthese');
  await expect(page.locator('.foret-formes a[aria-current="page"]')).toContainText('Synthèse');
  await expect(page.locator('.foret-lecon')).toHaveCount(16);
  await expect(page.locator('.foret-niveau h2').first()).toContainText('Niveau N5');
  await page.locator('.foret-lecon summary').first().click();
  await expect(page.locator('.foret-lecon').first()).toContainText('Grammaire');
  await expect(page.locator('.foret-synthese')).not.toContainText('null');
  expect(erreurs).toEqual([]);
});

test('forêt : axe de jour et de nuit, 320 px sans défilement horizontal', async ({ page }) => {
  test.setTimeout(150_000);
  await ouvrir(page, {}, '#/');
  await terminer(page, [...N5, ...N4]);
  for (const theme of ['jour', 'nuit']) {
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    for (const h of ['#/foret/212', '#/foret/synthese']) {
      await page.goto('about:blank');
      await ouvrir(page, {}, h);
      if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
      await expect(page.locator('.vue-foret')).toBeVisible();
      await page.waitForTimeout(400);
      expect(await axe(page), `${theme} ${h}`).toEqual([]);
    }
    if (CAPTURES && theme === 'nuit') { await page.setViewportSize({ width: 1920, height: 1080 }); await ouvrir(page, {}, '#/foret/212'); await page.screenshot({ path: `${CAPTURES}/foret-nuit.png` }); await page.setViewportSize({ width: 1280, height: 720 }); }
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await ouvrir(page, {}, '#/foret');
  await expect(page.locator('.f-noeud').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-320.png`, fullPage: true });
});

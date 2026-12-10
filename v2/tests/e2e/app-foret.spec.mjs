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

test('forêt : zoom en trois distances, fiche dessinée de près, clavier et glisser', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await terminer(page, [...N5, ...N4]);
  if (CAPTURES) await page.setViewportSize({ width: 1920, height: 1080 });
  await ouvrir(page, {}, '#/foret');
  const svg = page.locator('.f-svg');
  // De loin : tout est visible, sans panneau ni fiche dessinée
  await expect(svg).toHaveAttribute('data-zoom', 'loin');
  await expect(page.locator('.f-panneau').first()).toBeHidden();
  await expect(page.locator('.f-noeud[data-n="212"] .f-carte')).toBeHidden();
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-loin.png` });
  // Zoom avant aux boutons : mi-distance (panneaux des modules, types des liens), puis de près
  const plus = page.getByRole('button', { name: 'Zoom avant' });
  for (let i = 0; i < 8 && (await svg.getAttribute('data-zoom')) === 'loin'; i++) { await plus.click(); await page.waitForTimeout(380); }
  await expect(svg).toHaveAttribute('data-zoom', 'moyen');
  await expect(page.locator('.f-panneau').first()).toBeAttached();
  expect(await page.locator('.f-panneau').first().evaluate((e) => getComputedStyle(e).display)).not.toBe('none');
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-moyen.png` });
  // Atteindre une leçon au clavier la ramène dans le champ ; l'activer la centre, de près : sa fiche dessinée (titre,
  // grammaire) est visible
  await page.locator('.f-noeud[data-n="212"]').focus();
  await expect.poll(() => page.locator('.f-noeud[data-n="212"] .f-zone').evaluate((e) => { const r = e.getBoundingClientRect(), c = e.closest('.f-cadre').getBoundingClientRect(); return r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom; })).toBe(true);
  await page.keyboard.press('Enter');
  await expect(svg).toHaveAttribute('data-zoom', 'pres');
  const carte = page.locator('.f-noeud[data-n="212"] .f-carte');
  await expect(carte).toBeVisible();
  await expect(carte).toContainText('Leçon N5-2');
  await expect(page.locator('.f-noeud[data-n="212"]')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#foret-fiche h2')).toHaveText(/^Leçon N5-2 · /);
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/foret-pres.png` });
  // Glisser déplace la vue sans choisir de leçon
  const avant = await svg.getAttribute('viewBox');
  await page.locator('.f-cadre').scrollIntoViewIfNeeded(); // la fiche a pu prendre l'écran (téléphone)
  const b = await page.locator('.f-cadre').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 160, b.y + b.height / 2 - 40, { steps: 8 });
  await page.mouse.up();
  expect(await svg.getAttribute('viewBox')).not.toBe(avant);
  await expect(page.locator('.f-noeud[data-n="212"]')).toHaveAttribute('aria-current', 'true');
  // Clavier : 0 pour tout voir, + pour zoomer
  await page.locator('.f-cadre').focus();
  await page.keyboard.press('0');
  await expect(svg).toHaveAttribute('data-zoom', 'loin');
  await page.getByRole('button', { name: 'Tout voir' }).click();
  await expect(svg).toHaveAttribute('data-zoom', 'loin');
  // Molette : zoom avant, immédiat (des crans rapprochés s'additionnent)
  await page.locator('.f-cadre').scrollIntoViewIfNeeded();
  const b2 = await page.locator('.f-cadre').boundingBox();
  await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2);
  for (let i = 0; i < 20 && (await svg.getAttribute('data-zoom')) === 'loin'; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(120); }
  await expect(svg).not.toHaveAttribute('data-zoom', 'loin');
  // Adresse directe : la leçon est déjà au centre, de près
  await ouvrir(page, {}, '#/foret/3');
  await expect(page.locator('.f-svg')).toHaveAttribute('data-zoom', 'pres');
  await expect(page.locator('.f-noeud[data-n="3"] .f-carte')).toBeVisible();
  if (CAPTURES) {
    await page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: 'nuit' }); });
    await ouvrir(page, {}, '#/foret/212');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${CAPTURES}/foret-pres-nuit.png` });
  }
  expect(erreurs).toEqual([]);
});

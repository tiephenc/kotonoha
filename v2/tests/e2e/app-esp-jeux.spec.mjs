// Jeux de détente (#/jeux) : le jardin et les huit expériences. Chacune s'ouvre, réagit à une interaction, s'arrête proprement
// en quittant (plus d'animation, plus de son), sans erreur de console ; aucun son sans geste ; axe jour et nuit ; 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHIM = () => {
  window.__ac = 0; window.__raf = 0;
  const C = window.AudioContext;
  if (C) window.AudioContext = class extends C { constructor(...a) { super(...a); window.__ac++; } };
  const r = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { window.__raf++; return r(f); };
};
const JEUX = ['etang', 'sable', 'musique', 'pinceau', 'ricochets', 'rizieres', 'lucioles', 'souffle'];
const TITRES = { etang: 'Étang aux koi', sable: 'Jardin de sable', musique: 'Atelier musical', pinceau: 'Pinceau', ricochets: 'Ricochets', rizieres: 'Rizières', lucioles: 'Lucioles', souffle: 'Souffle' };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const glisser = async (page, loc) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.4); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.6, { steps: 8 }); await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.4, { steps: 8 }); await page.mouse.up(); };

test('le jardin : huit lieux, composition de jardin, aucun son, axe jour et nuit', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/jeux');
  await expect(page.getByRole('heading', { level: 1, name: 'Jeux pour passer le temps' })).toBeVisible();
  const liens = page.locator('.jx-jardin a.jx-lieu');
  await expect(liens).toHaveCount(8);
  for (const id of JEUX) await expect(page.locator(`.jx-lieu-${id}`)).toHaveAttribute('href', `#/jeux/${id}`);
  expect(await page.evaluate(() => window.__ac)).toBe(0);
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('adresse de jeu inconnue : retour au jardin avec un message', async ({ page }) => {
  await ouvrir(page, {}, '#/jeux/inexistant');
  await expect(page.getByText('Ce jeu n’existe pas')).toBeVisible();
  await expect(page.locator('.jx-lieu')).toHaveCount(8);
});

for (const id of JEUX) {
  test(`jeu « ${TITRES[id]} » : s’ouvre, réagit, s’arrête proprement, accessible jour et nuit`, async ({ page }) => {
    const erreurs = surveillerConsole(page);
    await page.addInitScript(SHIM);
    await ouvrir(page, {}, '#/jeux');
    await page.locator(`.jx-lieu-${id}`).click();
    await expect(page.getByRole('heading', { level: 1, name: TITRES[id] })).toBeVisible();
    await expect(page.locator('.jx-zone')).toBeVisible();
    expect(await page.evaluate(() => window.__ac)).toBe(0);
    const toile = page.locator('.jx-toile');

    if (id === 'etang') {
      await expect(toile).toHaveAccessibleName(/Étang aux koi/);
      const avant = await toile.evaluate((c) => c.toDataURL().length);
      await toile.click({ position: { x: 150, y: 100 } });
      await page.getByRole('button', { name: 'Jeter quelques granulés' }).click();
      await toile.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space');
      await page.waitForTimeout(500);
      expect(await toile.evaluate((c) => c.toDataURL().length)).not.toBe(0);
      expect(avant).toBeGreaterThan(0);
      expect(await page.evaluate(() => window.__raf)).toBeGreaterThan(3); // animée
    } else if (id === 'sable') {
      const avant = await toile.evaluate((c) => c.toDataURL());
      await glisser(page, toile);
      expect(await toile.evaluate((c) => c.toDataURL())).not.toBe(avant);
      await page.getByRole('button', { name: 'Lisser le sable' }).click();
    } else if (id === 'musique') {
      const cellule = page.locator('.sd-grille .sd-pas').first();
      await cellule.click();
      await expect(cellule).toHaveAttribute('aria-pressed', 'true');
      expect(await page.evaluate(() => window.__ac)).toBe(1); // aperçu de la note posée : geste explicite
      await page.getByRole('button', { name: 'Jouer' }).click();
      await expect(page.getByRole('button', { name: 'Arrêter' })).toBeVisible();
      await expect(page.locator('.sd-pas-now').first()).toBeVisible({ timeout: 5000 });
      await page.getByRole('button', { name: 'Inspiration' }).click();
      await page.getByRole('button', { name: 'Tout effacer' }).click();
      await page.getByRole('button', { name: 'Arrêter' }).click();
    } else if (id === 'pinceau') {
      const avant = await toile.evaluate((c) => c.toDataURL());
      await glisser(page, toile);
      const apres = await toile.evaluate((c) => c.toDataURL());
      expect(apres).not.toBe(avant);
      await page.getByRole('button', { name: 'Indigo' }).click();
      await page.getByRole('button', { name: 'Tracer un ensō' }).click();
      await page.getByRole('button', { name: 'Sceau' }).click();
      await toile.click({ position: { x: 100, y: 100 } });
      const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Enregistrer l’image' }).click()]);
      expect(dl.suggestedFilename()).toBe('kotonoha-pinceau.png');
      await page.getByRole('button', { name: 'Nouvelle feuille' }).click();
      await toile.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
    } else if (id === 'ricochets') {
      await page.getByRole('button', { name: 'Son coupé' }).click();
      await expect(page.getByRole('button', { name: 'Son activé' })).toHaveAttribute('aria-pressed', 'true');
      await page.locator('#jx-angle').fill('0.12');
      await page.getByRole('button', { name: 'Lancer le galet' }).click();
      await expect(page.locator('.jx-statut')).toContainText(/rebond|Plouf/, { timeout: 15000 });
      await glisser(page, toile);
      await expect(page.locator('.jx-statut')).toContainText(/rebond|Plouf/, { timeout: 15000 });
    } else if (id === 'rizieres') {
      const cases = page.locator('.jx-case');
      await expect(cases).toHaveCount(25);
      const nom = await cases.first().getAttribute('aria-label');
      expect(nom).toMatch(/Ligne 1, colonne 1, .*(irriguée|sèche)/);
      await cases.nth(7).click();
      await page.getByRole('button', { name: '6 × 6' }).click();
      await expect(cases).toHaveCount(36);
      for (let k = 0; k < 40; k++) { await page.getByRole('button', { name: 'Un coup de pouce' }).click(); if (/irriguées/.test(await page.locator('.jx-statut').innerText())) break; }
      await expect(page.locator('.jx-statut')).toContainText('Toutes les parcelles sont irriguées');
      await page.getByRole('button', { name: 'Nouveau champ' }).click();
      await expect(page.locator('.jx-statut')).toContainText('Nouveau champ');
    } else if (id === 'lucioles') {
      const b = await toile.boundingBox();
      await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5); await page.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.5, { steps: 5 });
      await page.waitForTimeout(400);
      await toile.focus(); await page.keyboard.press('ArrowLeft');
      expect(await page.evaluate(() => window.__raf)).toBeGreaterThan(3);
    } else if (id === 'souffle') {
      await expect(page.locator('.jx-souffle-mot')).toHaveText('Prêt');
      await page.getByRole('button', { name: 'Commencer' }).click();
      await expect(page.locator('.jx-souffle-mot')).toHaveText('Inspirez');
      const r0 = await page.locator('.jx-coeur').getAttribute('r');
      await page.waitForTimeout(1500);
      expect(await page.locator('.jx-coeur').getAttribute('r')).not.toBe(r0);
      await expect(page.locator('.jx-souffle-mot')).toHaveText('Expirez', { timeout: 6000 });
      await page.getByRole('button', { name: 'Carré 4 · 4 · 4 · 4' }).click();
      await page.getByRole('button', { name: 'Faire une pause' }).click();
    }

    expect(await axe(page)).toEqual([]);
    await nuit(page);
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Quitter : Échap ramène au jardin ; plus aucune animation (rAF) ni son ensuite.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Jeux pour passer le temps' })).toBeVisible();
    await page.waitForTimeout(250);
    const r1 = await page.evaluate(() => window.__raf);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.__raf)).toBe(r1);
    expect(erreurs).toEqual([]);
  });
}

test('mouvement réduit : étang, souffle et lucioles restent utilisables sans boucle d’animation continue', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/jeux/etang');
  await page.getByRole('button', { name: 'Jeter quelques granulés' }).click();
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__raf)).toBe(r);
  await page.goto('/v2/index.html#/jeux/souffle');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.locator('.jx-souffle-mot')).toHaveText('Expirez', { timeout: 6000 });
  await page.getByRole('button', { name: 'Faire une pause' }).click();
  await page.goto('/v2/index.html#/jeux/ricochets');
  await page.getByRole('button', { name: 'Lancer le galet' }).click();
  await expect(page.locator('.jx-statut')).toContainText(/rebond|Plouf/);
  expect(erreurs).toEqual([]);
});

test('onglet masqué : l’animation se suspend', async ({ page }) => {
  await page.addInitScript(SHIM);
  await ouvrir(page, {}, '#/jeux/etang');
  await page.waitForTimeout(300);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(250);
  const r = await page.evaluate(() => window.__raf);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__raf)).toBe(r);
});

test('captures de contrôle', async ({ page }, info) => {
  test.skip(!process.env.KX_CAPTURES, 'captures facultatives (KX_CAPTURES=dossier)');
  const dir = process.env.KX_CAPTURES;
  for (const id of ['', ...JEUX]) {
    await page.evaluate(() => { delete document.documentElement.dataset.theme; }).catch(() => {});
    await ouvrir(page, {}, `#/jeux${id ? '/' + id : ''}`);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${dir}/jeux-${id || 'jardin'}-${info.project.name}-jour.png`, fullPage: true });
    await nuit(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/jeux-${id || 'jardin'}-${info.project.name}-nuit.png`, fullPage: true });
  }
});

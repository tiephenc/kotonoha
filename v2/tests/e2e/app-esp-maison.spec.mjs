// LA MAISON et les échoppes du voyage : monnaie dérivée de l'XP, achat à Tokyo, objet rangé dans la maison, avatar, lectures,
// persistance après rechargement, axe de jour et de nuit, 320 px sans défilement horizontal.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES || '';
/** Termine les leçons 1 à n du cursus (XP de leçon, donc des pièces). */
const terminer = (page, n) => page.evaluate(async (n) => { const { journal } = await window.kxApp; for (let i = 1; i <= n; i++) await journal.record('pref', `etude.l${i}`, { v: true }); }, n);
const recharger = async (page, hash) => { await page.goto('/v2/index.html' + hash); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); };
const solde = async (zone) => Number((await zone.locator('.mon-bourse .mon-n').textContent()).replace(/\D/g, ''));
const prefs = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return Object.fromEntries(Object.entries(journal.view.prefs).filter(([k]) => /^(boutique|maison)\./.test(k)).map(([k, v]) => [k, v.v])); });

test('maison : pièce, coins, objets fournis, avatar qui change et persiste', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maison');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('La maison');
  await expect(page.locator('canvas.mai-toile')).toBeVisible();
  await expect(page.locator('.mai-coin')).toHaveCount(7);
  await expect(page.locator('.mai-coin[aria-current="page"]')).toHaveText('Garde-robe');
  // objets fournis : kimono de lin, trois coiffures, chat ; le reste s'achète en voyage
  await expect(page.getByRole('radio', { name: 'Kimono de lin' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Chat roux de la maison' })).toBeChecked();
  await expect(page.locator('.mai-a-trouver').first()).toContainText('Happi (Tokyo)');
  await page.getByRole('radio', { name: 'Chignon' }).check();
  await expect(page.getByRole('radio', { name: 'Chignon' })).toBeFocused();
  await page.getByRole('radio', { name: 'Sans compagnon' }).check();
  await page.getByRole('radio', { name: 'Mate' }).check();
  await recharger(page, '#/maison');
  await expect(page.getByRole('radio', { name: 'Chignon' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Sans compagnon' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Mate' })).toBeChecked();
  expect(await prefs(page)).toEqual({ 'maison.avatar.coiffure': 'coiffure-chignon', 'maison.avatar.compagnon': 'aucun', 'maison.avatar.peau': 'f' });
  // les coins s'ouvrent par adresse
  await page.locator('.mai-coin[data-coin="etagere"]').click();
  await expect(page).toHaveURL(/#\/maison\/etagere$/);
  await expect(page.locator('.mai-titre')).toHaveText('Étagère aux souvenirs');
  await expect(page.locator('.mai-vide')).toContainText('L’étagère est encore vide');
  expect(erreurs).toEqual([]);
});

test('échoppe : acheter à Tokyo avec les pièces gagnées, retrouver l’objet dans la maison', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage/tokyo');
  const ech = page.locator('[data-echoppe="tokyo"]');
  await expect(ech.getByRole('heading', { name: 'L’échoppe de Tokyo' })).toBeVisible();
  const avant = await solde(ech);
  await terminer(page, 4);
  await recharger(page, '#/voyage/tokyo');
  const apres = await solde(ech);
  expect(apres).toBeGreaterThanOrEqual(avant + 30);
  const carte = ech.locator('[data-objet="manekineko"]');
  await expect(carte).toContainText('30');
  await carte.getByRole('button', { name: 'Acheter' }).click();
  await expect(carte.locator('.ech-possede')).toContainText('Dans votre maison');
  await expect(carte.locator('.ech-possede')).toBeFocused();
  expect(await solde(ech)).toBe(apres - 30);
  // un objet trop cher est annoncé, pas achetable
  const cher = ech.locator('.ech-acheter[disabled]');
  if (await cher.count()) await expect(cher.first()).toContainText('Il manque');
  await recharger(page, '#/maison/etagere');
  const souv = page.locator('.mai-souvenir', { hasText: 'Maneki-neko' });
  await expect(souv).toBeVisible();
  await souv.locator('summary').click();
  await expect(souv.locator('.mai-lecture')).toContainText('le chat qui invite');
  await expect(souv.locator('.mai-lecture [lang="ja"]').first()).toBeVisible();
  expect((await prefs(page))['boutique.manekineko']).toBe(30);
  // le coffre compte le trésor
  await page.locator('.mai-coin[data-coin="coffre"]').click();
  await expect(page.locator('.mai-panneau')).toContainText('1 trésor trouvé');
  if (CAPTURES) { await page.goto('/v2/index.html#/voyage/tokyo'); await page.waitForTimeout(300); await page.screenshot({ path: `${CAPTURES}/echoppe-tokyo.png`, fullPage: true }); }
});

test('maison : porter une tenue achetée, lire une fiche, regarder un carnet', async ({ page }) => {
  await ouvrir(page, {}, '#/voyage/tokyo');
  await terminer(page, 12);
  await recharger(page, '#/voyage/tokyo');
  const ech = page.locator('[data-echoppe="tokyo"]');
  for (const id of ['happi', 'fiche-train', 'recos-films', 'furin']) {
    await ech.locator(`[data-objet="${id}"]`).getByRole('button', { name: 'Acheter' }).click();
    await expect(ech.locator(`[data-objet="${id}"] .ech-possede`)).toBeVisible();
  }
  await recharger(page, '#/maison/garde-robe');
  await page.getByRole('radio', { name: 'Happi' }).check();
  await expect(page.getByRole('radio', { name: 'Happi' })).toBeChecked();
  await page.locator('.mai-coin[data-coin="decor"]').click();
  await page.getByRole('radio', { name: 'Fūrin' }).check();
  await expect(page.getByRole('radio', { name: 'Fūrin' })).toBeChecked();
  await page.locator('.mai-coin[data-coin="bibliotheque"]').click();
  const livre = page.locator('[data-livre="fiche-train"]');
  await livre.locator('summary').click();
  await expect(livre).toContainText('dernier train');
  await page.locator('.mai-coin[data-coin="cinema"]').click();
  await expect(page.locator('[data-carnet="recos-films"] .mai-reco')).toHaveCount(4);
  await expect(page.locator('[data-carnet="recos-films"]')).toContainText('Ozu Yasujirō');
  if (CAPTURES) { await page.setViewportSize({ width: 1440, height: 900 }); await page.locator('.mai-coin[data-coin="garde-robe"]').click(); await page.waitForTimeout(200); await page.screenshot({ path: `${CAPTURES}/maison-jour.png`, fullPage: true }); }
});

test('maison et échoppe : axe de jour et de nuit, 320 px sans défilement horizontal', async ({ page }) => {
  test.setTimeout(150_000);
  await ouvrir(page, {}, '#/');
  await terminer(page, 4);
  for (const theme of ['jour', 'nuit']) {
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    for (const h of ['#/maison', '#/maison/coffre', '#/voyage/tokyo']) {
      await page.goto('about:blank');
      await ouvrir(page, {}, h);
      if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
      await page.waitForTimeout(300);
      expect(await axe(page), `${theme} ${h}`).toEqual([]);
    }
    if (CAPTURES && theme === 'nuit') { await page.setViewportSize({ width: 1440, height: 900 }); await ouvrir(page, {}, '#/maison'); await page.screenshot({ path: `${CAPTURES}/maison-nuit.png`, fullPage: true }); await page.setViewportSize({ width: 1280, height: 720 }); }
  }
  await page.setViewportSize({ width: 320, height: 800 });
  for (const h of ['#/maison', '#/voyage/tokyo']) {
    await ouvrir(page, {}, h);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), h).toBeLessThanOrEqual(320);
  }
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/echoppe-320.png`, fullPage: true });
});

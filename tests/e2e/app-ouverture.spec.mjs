// OUVERTURE ANIMÉE (ouverture.js) « Le renard de 1984 » : porte « Toucher pour commencer » quand le son est actif (carton, point
// rouge en veille, image posée et arrêtée ; le geste lance image et musique), scène néon de 6,4 s, passable (bouton, Échap, clic), disparition d'elle-même, bouton « Couper le
// son », mouvement réduit, réglages par appareil (sans son : pas de porte), « Revoir l'ouverture » ; absente en navigation pilotée
// sans « ?ouverture ».
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const rideau = (page) => page.locator('.ouv');
const passer = (page) => page.getByRole('button', { name: 'Passer', exact: true });
const commencer = (page) => page.locator('.ouv-commencer');
// animations de la scène qui tournent (la porte les pose à l'arrêt ; le point en veille n'en fait pas partie)
const animationsScene = (page) => page.evaluate(() => document.getAnimations()
  .filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.ouv-svg') && !a.effect.target.matches('.ouv-veille')).length);

test('absente par défaut en navigation pilotée (tests)', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await expect(rideau(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ouverture', /.*/);
});

test('se joue au moins 5 s puis disparaît d’elle-même ; la page est prête dessous', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.goto('/index.html?ouverture#/');
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'porte');
  await expect(commencer(page)).toBeVisible();
  await expect(commencer(page)).toBeFocused();
  await expect(commencer(page)).toHaveAccessibleName(/(Toucher|Cliquer) pour commencer/);
  expect((await commencer(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); // la page se prépare pendant l'attente
  await expect(page.locator('.ouv-carton')).toHaveText('Et si KOTONOHA avait eu son générique en 1984…');
  await expect(page.locator('.ouv-veille')).toHaveCount(1);
  await page.waitForTimeout(700);
  expect(await animationsScene(page)).toBe(0); // rien ne joue avant le geste
  expect(await axe(page)).toEqual([]);
  await commencer(page).click();
  const debut = Date.now(); // chronomètre dès le geste
  await expect(commencer(page)).toHaveCount(0);
  await expect(page.locator('.ouv-carton, .ouv-veille')).toHaveCount(0);
  await expect(page.locator('.ouv-lettre')).toHaveCount(8);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.ouv')).length)).toBeGreaterThan(20);
  for (const b of await page.locator('.ouv-btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(1200); // boutons entièrement apparus
  expect(await axe(page)).toEqual([]);
  await expect(rideau(page)).toHaveCount(0, { timeout: 10_000 });
  expect(Date.now() - debut).toBeGreaterThanOrEqual(5000);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('kotonoha2.ouverture-vue'))).toBe('1');
  expect(erreurs).toEqual([]);
});

test('son : le toucher lance la musique, le bouton la coupe (réglage mémorisé)', async ({ page }) => {
  await ouvrir(page, null, '?ouverture#/');
  const btn = page.locator('.ouv-btn-son');
  await expect(btn).toBeHidden(); // pendant la porte
  await page.keyboard.press('Enter'); // le clavier vaut un toucher
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'son');
  await expect(btn).toHaveText('Couper le son');
  await btn.click();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-son'))).toBe('non');
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('passable : « Passer » et Échap dès la porte ; clic n’importe où pendant l’image', async ({ page }) => {
  await ouvrir(page, null, '?ouverture#/');
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await expect(commencer(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await page.mouse.click(200, 200); // hors du bouton : commence aussi
  await expect(commencer(page)).toHaveCount(0);
  expect(await animationsScene(page)).toBeGreaterThan(20);
  await page.mouse.click(200, 200); // puis passe
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('sans le son : pas de porte, l’image part seule', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await page.evaluate(() => localStorage.setItem('kotonoha2.ouverture-son', 'non'));
  await page.goto('/index.html?ouverture#/');
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette');
  await expect(commencer(page)).toHaveCount(0);
  expect(await animationsScene(page)).toBeGreaterThan(20);
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('mouvement réduit : version brève, scène fixe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, null, '?ouverture#/');
  await expect(rideau(page)).toHaveClass(/ouv-reduite/);
  await commencer(page).click();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.ouv-svg g')).length)).toBe(0);
  const debut = Date.now();
  await expect(rideau(page)).toHaveCount(0, { timeout: 4000 });
  expect(Date.now() - debut).toBeLessThan(2500);
});

test('Réglages : ouverture et son désactivables par appareil, « Revoir l’ouverture »', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  const sw = page.getByRole('switch', { name: 'Ouverture animée au lancement' });
  const swSon = page.getByRole('switch', { name: 'Son de l’ouverture' });
  await expect(sw).toBeChecked();
  await expect(swSon).toBeChecked();
  await sw.click();
  await expect(sw).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture'))).toBe('non');
  await swSon.click();
  await expect(swSon).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture-son'))).toBe('non');
  await page.getByRole('button', { name: 'Revoir l’ouverture' }).click();
  await expect(rideau(page)).toBeVisible();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette'); // son désactivé : aucune tentative
  await passer(page).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await sw.click();
  await swSon.click();
  await expect(sw).toBeChecked();
  await expect(swSon).toBeChecked();
  expect(await page.evaluate(() => [localStorage.getItem('kotonoha2.ouverture'), localStorage.getItem('kotonoha2.ouverture-son')])).toEqual([null, null]);
});

// OUVERTURE ANIMÉE (ouverture.js) : rideau noir et logo néon, passable (bouton, Échap, clic), disparition d'elle-même, mouvement
// réduit, réglage par appareil, « Revoir l'ouverture » avec le son ; absente en navigation pilotée sans « ?ouverture ».
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const rideau = (page) => page.locator('.ouv');

test('absente par défaut en navigation pilotée (tests)', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await expect(rideau(page)).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ouverture', /.*/);
});

test('se joue puis disparaît d’elle-même ; la page est prête dessous', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '?ouverture#/');
  await expect(rideau(page)).toBeVisible();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'muette');
  await expect(page.locator('.ouv-lettre')).toHaveCount(8);
  await expect(page.locator('.ouv-anneau')).toHaveCount(4);
  await expect(page.getByRole('button', { name: '♪ Avec le son' })).toBeVisible();
  for (const b of await page.locator('.ouv-btn').all()) {
    const r = await b.boundingBox();
    expect(r.height).toBeGreaterThanOrEqual(44);
  }
  await page.waitForTimeout(1200); // boutons entièrement apparus
  expect(await axe(page)).toEqual([]);
  await expect(rideau(page)).toHaveCount(0, { timeout: 6000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // une seule fois par session d'onglet
  expect(await page.evaluate(() => sessionStorage.getItem('kotonoha2.ouverture-vue'))).toBe('1');
  expect(erreurs).toEqual([]);
});

test('passable : bouton, Échap, clic', async ({ page }) => {
  await ouvrir(page, null, '?ouverture#/');
  await page.getByRole('button', { name: 'Passer', exact: true }).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await expect(rideau(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await page.reload();
  await expect(rideau(page)).toBeVisible();
  await page.mouse.click(200, 200);
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
});

test('mouvement réduit : version brève, logo fixe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, null, '?ouverture#/');
  await expect(rideau(page)).toHaveClass(/ouv-reduite/);
  const debut = Date.now();
  await expect(rideau(page)).toHaveCount(0, { timeout: 4000 });
  expect(Date.now() - debut).toBeLessThan(2500);
});

test('Réglages : désactivation par appareil et « Revoir l’ouverture » avec le son', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  const sw = page.getByRole('switch', { name: 'Ouverture animée au lancement' });
  await expect(sw).toBeChecked();
  await sw.click();
  await expect(sw).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture'))).toBe('non');
  await page.getByRole('button', { name: 'Revoir l’ouverture' }).click();
  await expect(rideau(page)).toHaveAttribute('data-ouverture', 'son');
  await expect(page.getByRole('button', { name: '♪ Avec le son' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Passer', exact: true }).click();
  await expect(rideau(page)).toHaveCount(0, { timeout: 1500 });
  await sw.click();
  await expect(sw).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('kotonoha2.ouverture'))).toBeNull();
});

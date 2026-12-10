// HISTOIRE DU JAPON : sommaire, chapitre, renvoi vers un point discuté, navigation, chapitre inconnu, axe, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('histoire : sommaire puis chapitre, renvoi vers un point discuté, chapitre suivant', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
  await expect(page.locator('.hi-lien')).toHaveCount(32);
  await expect(page.locator('.hi-legende').first()).toContainText('◇');
  await page.locator('.hi-lien', { hasText: 'Kamakura, le premier gouvernement guerrier' }).click();
  await expect(page).toHaveURL(/#\/histoire\/kamakura$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kamakura, le premier gouvernement guerrier');
  await expect(page).toHaveTitle(/Histoire · KOTONOHA$/);
  await expect(page.locator('.hi-vocab ruby').first()).toBeVisible();
  await expect(page.locator('.hi-ecouter').first()).toHaveAccessibleName('Écouter ばくふ');
  await page.locator('.hi-renvoi').first().click();
  await expect(page.locator('#hi-note-1')).toBeFocused();
  await page.locator('.hi-suite a[rel="next"]').click();
  await expect(page).toHaveURL(/#\/histoire\/mongols$/);
  expect(erreurs).toEqual([]);
});

test('histoire : chapitre inconnu', async ({ page }) => {
  await ouvrir(page, {}, '#/histoire/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chapitre introuvable');
});

for (const theme of ['jour', 'nuit']) {
  test(`histoire : axe sans violation (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    await ouvrir(page, {}, '#/histoire/guerre');
    const nuit = () => page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await nuit();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await page.goto('#/histoire'.replace(/^/, page.url().split('#')[0]));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
    await nuit();
    expect(await axe(page)).toEqual([]);
    expect(await sansDefilementHorizontal(page)).toBe(true);
  });
}

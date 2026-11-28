// Lot L1 (données) : point de restauration automatique créé après une étude, restaurable avec confirmation ;
// rappel d'export à l'accueil, levé par le téléchargement d'une sauvegarde.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('étude, point automatique dans les Réglages, restauration confirmée ; rappel d’export levé après téléchargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/');
  await expect(page.locator('#acc-rappel-export')).toBeEmpty(); // rien à protéger encore
  await page.goto('/v2/index.html#/lecon/211');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('.barre-lecon .prog-valeur')).toContainText('1 sur 6');
  // réouverture de l'application (rechargement) : le point du jour est créé au démarrage
  await page.evaluate(() => { location.hash = '#/'; });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-rappel-export')).toContainText('enregistré sur cet appareil seulement');
  await page.locator('#acc-rappel-export').getByRole('link', { name: 'Faire une sauvegarde' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible();
  const points = page.locator('#reg-points li');
  await expect(points).toHaveCount(1, { timeout: 10_000 });
  await expect(points.first()).toContainText(/opérations/);
  await expect(page.locator('#reg-dernier-export')).toContainText('Aucune sauvegarde n’a encore été téléchargée');
  // restauration d'un point : aperçu, rien à ajouter (tout est déjà là), confirmation explicite
  await points.first().getByRole('button', { name: /^Restaurer le point du / }).click();
  await expect(page.getByRole('heading', { name: 'Confirmer la restauration' })).toBeFocused();
  await expect(page.locator('.apercu-restauration')).toContainText('0 opérations à ajouter');
  await page.getByRole('button', { name: 'Ajouter ces données' }).click();
  await expect(page.locator('#reg-sauv-etat')).toContainText('Restauration faite');
  // téléchargement : la date est notée et le rappel disparaît de l'accueil
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Créer une sauvegarde' }).click();
  expect((await dl).suggestedFilename()).toMatch(/^kotonoha2-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.locator('#reg-dernier-export')).toContainText('Dernière sauvegarde téléchargée sur cet appareil');
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await page.goto('/v2/index.html#/');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-rappel-export')).toBeEmpty();
  // la progression n'a pas bougé
  await page.goto('/v2/index.html#/lecon/211');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.barre-lecon .prog-valeur')).toContainText('1 sur 6');
  expect(erreurs).toEqual([]);
});

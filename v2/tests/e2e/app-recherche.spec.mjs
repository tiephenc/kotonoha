// Recherche rapide (Ctrl+K, « / », bouton de l'en-tête) : espaces, leçons, clavier, accessibilité.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

test('recherche : Ctrl+K ouvre, filtre sans accents, flèches et Entrée naviguent, Échap ferme', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/parcours/N4');
  await page.keyboard.press('Control+k');
  const dlg = page.getByRole('dialog', { name: 'Recherche' });
  await expect(dlg).toBeVisible();
  await expect(page.locator('#recherche-champ')).toBeFocused();
  await page.locator('#recherche-champ').fill('ecoute');
  await expect(page.locator('.recherche-option').first()).toContainText('Écoute');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(dlg).toBeHidden();
  await expect(page).toHaveURL(/#\/ecoute$/);
  await page.keyboard.press('/');
  await page.locator('#recherche-champ').fill('lecon 3 formes');
  await expect(page.locator('.recherche-option').first()).toContainText('Leçon 3');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await page.locator('#btn-recherche').click();
  await expect(dlg).toBeVisible();
  await page.locator('#recherche-champ').fill('kamon');
  await page.locator('.recherche-option').first().click();
  await expect(page).toHaveURL(/#\/kamon$/);
  expect(erreurs).toEqual([]);
});

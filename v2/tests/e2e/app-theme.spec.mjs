// Thème nuit sélectionnable et mémorisé : choix dans Réglages, enregistré dans le journal (donc sauvegardé), appliqué
// avant le premier rendu au démarrage suivant, mode « appareil » qui suit prefers-color-scheme. Les contrastes du thème
// nuit sont audités vue par vue dans app-a11y-perf.spec.mjs.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole, axe } from '../lib/app-aide.mjs';

const theme = (page) => page.locator('html').getAttribute('data-theme');

test('Réglages : thème « selon l’heure » par défaut ; nuit choisi, appliqué, gardé après rechargement et présent dans le journal ; retour au jour', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.clock.setFixedTime(new Date(2026, 11, 5, 12, 0, 0)); // midi
  await ouvrir(page, null, '#/reglages');
  expect(await theme(page)).toBeNull(); // défaut : selon l'heure, donc jour à midi
  await expect(page.getByRole('radio', { name: 'Selon l’heure (nuit de 19 h à 7 h)' })).toBeChecked();
  await page.getByRole('radio', { name: 'Nuit (fond sombre)' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
  const fond = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(fond).not.toBe('rgb(236, 226, 203)');
  expect(await axe(page)).toEqual([]);
  // démarrage suivant : appliqué dès le script de tête, avant l'ouverture du journal
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { window.__themeTot = document.documentElement.getAttribute('data-theme'); }); });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await page.evaluate(() => window.__themeTot)).toBe('nuit');
  expect(await theme(page)).toBe('nuit');
  await expect(page.getByRole('radio', { name: 'Nuit (fond sombre)' })).toBeChecked();
  // la référence est le journal : sans le double local, le thème revient à l'ouverture du journal
  await page.evaluate(() => localStorage.removeItem('kotonoha2.theme'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await page.evaluate(() => window.__themeTot)).toBeNull();
  expect(await theme(page)).toBe('nuit');
  await page.getByRole('radio', { name: 'Jour (papier clair)' }).check();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
  expect(erreurs).toEqual([]);
});

test('thème « selon l’appareil » : suit le réglage clair ou sombre du système, y compris quand il change', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('radio', { name: 'Selon le réglage de l’appareil' }).check();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
});

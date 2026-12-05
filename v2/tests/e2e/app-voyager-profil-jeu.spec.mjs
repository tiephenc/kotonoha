// Voyage et Profil ludifiés : bandeau de jeu (étapes atteintes ; trophées obtenus), compte des souvenirs ; axe jour et nuit.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

test('voyage : bandeau de jeu et souvenirs collectés', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/voyage');
  const b = page.locator('.vue-voyage .jeu-bandeau');
  await expect(b).toContainText('Étapes atteintes');
  await expect(b).toContainText(/\d+ \/ 14/);
  await expect(b).toContainText('points de voyage');
  await expect(b).toContainText('Prochain trophée');
  await expect(page.locator('.vy-titre', { hasText: 'Souvenirs du voyage' })).toContainText(/\d+ sur 14/);
  expect(erreurs).toEqual([]);
});

test('voyage ludifié : axe de jour et de nuit', async ({ page }) => {
  test.setTimeout(120_000);
  for (const theme of ['jour', 'nuit']) {
    await page.goto('about:blank');
    await ouvrir(page, {}, '#/voyage');
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
    await expect(page.locator('.vue-voyage .jeu-bandeau')).toBeVisible();
    await page.waitForTimeout(600);
    expect(await axe(page), theme).toEqual([]);
  }
});

test('profil : bandeau de jeu avec les trophées obtenus ; axe de jour et de nuit', async ({ page }) => {
  test.setTimeout(120_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/profil');
  const b = page.locator('.vue-profil .jeu-bandeau');
  await expect(b).toContainText('Trophées obtenus');
  await expect(b).toContainText(/\d+ \/ \d+/);
  // pleine largeur : le bandeau couvre les deux colonnes de la grille du Profil
  const [lb, lv] = await Promise.all([b.evaluate((e) => e.getBoundingClientRect().width), page.locator('.vue-profil').evaluate((e) => e.getBoundingClientRect().width)]);
  expect(lb).toBeGreaterThan(lv - 2);
  for (const theme of ['jour', 'nuit']) {
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
    await page.waitForTimeout(600);
    expect(await axe(page), theme).toEqual([]);
  }
  expect(erreurs).toEqual([]);
});

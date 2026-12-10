// Espace Pratiquer à la première version, ludifié : bandeau de jeu sur les six rubriques (ce qui a été fait, jamais l'arriéré) ; carte
// « Prochaine étape » à un seul bouton principal (Écoute, Carnet d'erreurs) ; un seul examen en bouton principal ; axe jour et nuit ; 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const RUBRIQUES = ['#/revision', '#/ecoute', '#/atelier', '#/examens', '#/erreurs', '#/fiches'];

test('bandeau de jeu et prochaine étape sur les rubriques de Pratiquer', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const attendus = { '#/revision': 'Revu aujourd’hui', '#/ecoute': 'Écoutes travaillées', '#/atelier': 'Textes écrits', '#/examens': 'Niveaux essayés', '#/erreurs': 'Juste aujourd’hui', '#/fiches': 'Fiches mûres' };
  for (const [r, t] of Object.entries(attendus)) {
    await ouvrir(page, {}, r);
    await expect(page.locator('.jeu-bandeau'), r).toContainText(t);
    await expect(page.locator('.jeu-bandeau'), r).toContainText('Prochain trophée');
  }
  // Révisions : jamais de compteur d'arriéré dans le bandeau
  await ouvrir(page, {}, '#/revision');
  await expect(page.locator('.jeu-bandeau')).not.toContainText(/retard|à réviser/);
  // Écoute : prochaine étape avec un bouton « Écouter »
  await ouvrir(page, {}, '#/ecoute');
  await expect(page.locator('.etape-suivante')).toContainText('À écouter ensuite');
  await page.locator('.etape-suivante').getByRole('link', { name: 'Écouter', exact: true }).click();
  await expect(page).toHaveURL(/#\/ecoute\/[a-z0-9-]+$/);
  // Examens : un seul examen en bouton principal, celui du niveau en cours
  await ouvrir(page, {}, '#/examens');
  await expect(page.locator('.ex-tableau .btn-principal')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});

test('rubriques de Pratiquer : axe de jour et de nuit, aucun défilement horizontal à 320 px', async ({ page }) => {
  test.setTimeout(180_000);
  for (const theme of ['jour', 'nuit']) {
    for (const r of RUBRIQUES) {
      await page.goto('about:blank');
      await ouvrir(page, {}, r);
      await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
      if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
      await expect(page.locator('.jeu-bandeau')).toBeVisible();
      await page.waitForTimeout(400);
      expect(await axe(page), `${theme} ${r}`).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 320, height: 800 });
  for (const r of RUBRIQUES) {
    await ouvrir(page, {}, r);
    await expect(page.locator('.jeu-bandeau')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), r).toBe(true);
  }
});

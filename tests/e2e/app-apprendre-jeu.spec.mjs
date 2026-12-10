// Espace Apprendre à la première version, ludifié : bandeau de jeu (niveau et XP, série, avancement, prochain trophée) sur les cinq rubriques ;
// carte « Prochaine étape » à un seul bouton principal (Parcours, Kana, Lire) ; jauges de niveau ; accessibilité jour et nuit ; 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const RUBRIQUES = ['#/parcours', '#/kana', '#/vocab', '#/kanji', '#/lire'];

test('bandeau de jeu et prochaine étape sur les rubriques d’Apprendre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/parcours/N4');
  const bandeau = page.locator('.jeu-bandeau');
  await expect(bandeau).toContainText('Niveau 1');
  await expect(bandeau).toContainText('Prochain trophée');
  await expect(bandeau).toContainText('leçons terminées, tous niveaux');
  const etape = page.locator('.etape-suivante');
  await expect(etape).toContainText('Prochaine étape');
  await expect(etape.getByRole('heading', { level: 2 })).toContainText('Leçon 1');
  // les niveaux gardent leur nom ; la jauge et le compte ne changent pas le texte du lien
  await expect(page.locator('nav.niveaux a[aria-current="page"]')).toHaveText('Niveau N4');
  await expect(page.locator('nav.niveaux a[aria-current="page"]')).toHaveAttribute('data-compte', /^0 \/ \d+$/);
  await etape.getByRole('link', { name: 'Commencer' }).click();
  await expect(page).toHaveURL(/#\/lecon\/1$/);

  await ouvrir(page, {}, '#/kana');
  await expect(page.locator('.jeu-bandeau')).toContainText('groupe');
  await expect(page.locator('.etape-suivante h2')).toContainText('Groupe 1');
  await page.locator('.etape-suivante').getByRole('link', { name: 'Commencer' }).click();
  await expect(page).toHaveURL(/#\/kana\/g01$/);

  await ouvrir(page, {}, '#/lire');
  await expect(page.locator('.jeu-bandeau')).toContainText('Lectures');
  await expect(page.locator('.etape-suivante')).toContainText('Prochain texte');
  await page.locator('.etape-suivante').getByRole('link', { name: 'Lire ce texte' }).click();
  await expect(page).toHaveURL(/#\/lire\/lecon\/\d+$/);

  for (const r of ['#/vocab', '#/kanji']) {
    await ouvrir(page, {}, r);
    await expect(page.locator('.jeu-bandeau')).toContainText('maîtrisés');
  }
  expect(erreurs).toEqual([]);
});

test('rubriques d’Apprendre : axe de jour et de nuit, aucun défilement horizontal à 320 px', async ({ page }) => {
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

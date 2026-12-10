// Accueil (Aujourd'hui) ludifié : jauge de la séance (temps fait face à la durée visée, jamais de retard), état des étapes
// (« À faire maintenant » sur l'étape au bouton principal), prochain trophée dans la carte des quêtes ; axe jour et nuit ; 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

test('accueil : jauge de la séance, état des étapes, prochain trophée', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  const jauge = page.locator('#acc-seance-jauge');
  await expect(jauge).toContainText('Temps d’étude aujourd’hui');
  await expect(jauge).toContainText(/0\s\/\s15\smin/);
  await expect(jauge).not.toContainText(/retard/);
  // Une seule étape « à faire maintenant », celle qui porte le bouton principal
  await expect(page.locator('#acc-jour-revision')).toContainText('Rien à revoir pour l’instant');
  await expect(page.locator('.jour-etape-etat.maintenant')).toHaveCount(1);
  await expect(page.locator('#acc-jour-lecon .jour-etape-etat')).toHaveText('À faire maintenant');
  await expect(page.locator('.jour-etapes .btn-principal')).toHaveCount(1);
  // Prochain trophée dans la carte des quêtes
  await expect(page.locator('#acc-quetes .jeu-trophee-suivant')).toContainText('Prochain trophée');
  await expect(page.locator('#acc-quetes')).not.toContainText('null');
  expect(erreurs).toEqual([]);
});

test('accueil ludifié : axe de jour et de nuit, aucun défilement horizontal à 320 px', async ({ page }) => {
  test.setTimeout(120_000);
  for (const theme of ['jour', 'nuit']) {
    await page.goto('about:blank');
    await ouvrir(page, {}, '#/');
    await page.evaluate(async (t) => { const { journal } = await window.kxApp; await journal.record('pref', 'affichage.theme', { v: t }); }, theme);
    if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
    await expect(page.locator('#acc-seance-jauge')).toBeVisible();
    await page.waitForTimeout(400);
    expect(await axe(page), theme).toEqual([]);
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await ouvrir(page, {}, '#/');
  await expect(page.locator('#acc-seance-jauge')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('accueil : cadrage jusqu’au JLPT (sans repères, puis temps conseillé et séance réglée en un geste)', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  const carte = page.locator('#acc-cadrage');
  await expect(carte).toContainText('Choisissez un niveau visé et une date d’examen');
  await expect(carte.getByRole('link', { name: 'Choisir mon niveau et ma date' })).toHaveAttribute('href', '#/profil');
  // N3 dans environ sept mois : toutes les leçons N5 à N3 à faire, la séance de 15 min ne suffit pas
  const examen = await page.evaluate(() => { const d = new Date(Date.now() + 200 * 864e5); return d.toISOString().slice(0, 10); });
  await page.evaluate(async (iso) => { const { journal } = await window.kxApp; await journal.record('pref', 'profil.niveau', { v: 'n3' }); await journal.record('pref', 'profil.examen', { v: iso }); }, examen);
  await ouvrir(page, {}, '#/');
  await expect(carte).toContainText('Objectif N3');
  await expect(carte).toContainText(/Environ \d+\smin par jour d’étude/);
  await expect(carte).toContainText('Leçons N5-1 à N5-');
  await expect(carte).not.toContainText(/retard/);
  const bouton = carte.getByRole('button', { name: /Régler ma séance sur \d+\smin/ });
  await expect(bouton).toBeVisible();
  const cible = (await bouton.textContent()).match(/(\d+)/)[1];
  await bouton.click();
  await expect(page.locator('#acc-jour-duree')).toContainText(`sur les ${cible} visées`);
  await expect(carte).toContainText(`Votre séance de ${cible}`);
  expect(erreurs).toEqual([]);
});

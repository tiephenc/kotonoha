// Lot BD : test de fin d'unité, « Prolonger la leçon », carte du parcours (texte accessible, 320 px), furigana selon le niveau,
// scène pixel art de la salle lofi (jour/nuit), lanternes du Focus.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('test de fin d’unité : présenté comme un entraînement non noté, série de questions du catalogue, axe', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/1');
  const sec = page.locator('#s-test');
  await expect(sec.getByRole('heading', { level: 2, name: 'Test de fin d’unité' })).toBeVisible();
  await expect(sec).toContainText('Entraînement non noté');
  await expect(sec).toContainText('Objectif indicatif : 70 %');
  await sec.getByRole('button', { name: 'Commencer le test' }).click();
  await expect(sec.getByText(/Question 1 sur \d+/)).toBeVisible();
  await expect(sec.getByText(/Temps écoulé : /)).toBeAttached();
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('test de fin d’unité : contenu marqué vérifié (cas de test) = test noté, résumé par compétence, seuil, nouveau tirage', async ({ page }) => {
  await ouvrir(page, { verifie: 'quiz' }, '#/lecon/1');
  const sec = page.locator('#s-test');
  await expect(sec).not.toContainText('Entraînement non noté');
  await sec.getByRole('button', { name: 'Commencer le test' }).click();
  for (let guard = 0; guard < 20; guard++) {
    if (await sec.getByRole('heading', { name: 'Résultat du test' }).isVisible()) break;
    await sec.getByRole('radio').first().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await sec.getByRole('button', { name: /Question suivante|Voir le résumé/ }).click();
  }
  await expect(sec.getByRole('heading', { name: 'Résultat du test' })).toBeFocused();
  await expect(sec.getByRole('table', { name: 'Résultat par compétence' })).toBeVisible();
  await expect(sec.getByRole('row', { name: /Grammaire/ })).toBeVisible();
  await expect(sec.locator('.test-verdict')).toContainText(/Seuil de 70 % (non )?atteint\./);
  expect(await axe(page)).toEqual([]);
  await sec.getByRole('button', { name: 'Nouveau tirage' }).first().click();
  await expect(sec.getByText(/Question 1 sur \d+/)).toBeVisible();
});

test('prolonger la leçon : liens vers des espaces existants, sans verrou', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  const sec = page.locator('#s-prolonger');
  await expect(sec.getByRole('heading', { level: 2, name: 'Prolonger la leçon' })).toBeVisible();
  await expect(sec.getByRole('link', { name: /Carte de la leçon/ })).toHaveAttribute('href', '#/carte/1');
  expect(await sec.getByRole('link').count()).toBeGreaterThanOrEqual(3);
  await sec.getByRole('link', { name: /Carte de la leçon/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Carte de la leçon 1' })).toBeVisible();
});

test('carte du parcours : niveaux, modules, états lisibles, version texte, vue d’une leçon, 320 px, axe', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await ouvrir(page, null, '#/carte');
  await expect(page.getByRole('heading', { level: 1, name: 'Carte du parcours' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Niveau N4' })).toBeVisible();
  const premier = page.locator('.carte-noeud').first();
  await expect(premier).toHaveAttribute('aria-label', /Leçon N5-1 · .* : non commencée/);
  expect(await page.locator('.carte-noeud').count()).toBeGreaterThan(200);
  await page.locator('.carte-texte summary').click();
  await expect(page.locator('.carte-texte').getByRole('link', { name: /Leçon 1 · / }).first()).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await premier.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Carte de la leçon N5-1' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Prérequis et suite' })).toBeVisible();
  await expect(page.getByText('Avant : aucune (début du niveau N5).')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ouvrir la leçon N5-1' })).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
  await page.goto('/v2/index.html#/carte');   // l'ancienne adresse V1 « #carte » est aussi reconnue
  await page.goto('/v2/index.html#carte');
  await expect(page.getByRole('heading', { level: 1, name: 'Carte du parcours' })).toBeVisible();
});

test('furigana selon mon niveau : préférence du journal, masque les lectures des kanji étudiés seulement', async ({ page }) => {
  await ouvrir(page, {}, '#/lecon/1');
  const sw = page.getByRole('switch', { name: 'Afficher les furigana' });
  const niv = page.getByRole('checkbox', { name: /Selon mon niveau/ });
  await expect(sw).toBeChecked(); await expect(niv).not.toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'visible');
  await niv.check();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'niveau');
  expect(await page.evaluate(async () => (await window.kxApp).journal.view.prefs['affichage.furigana'].v)).toBe('niveau');
  // rien n'est étudié : aucune lecture masquée
  expect(await page.locator('ruby.kn').count()).toBe(0);
  // marquer la leçon comme étudiée : ses kanji passent en « connus » au prochain rendu
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  await expect(page.getByRole('button', { name: /Retirer la marque/ })).toBeVisible();
  await page.goto('/v2/index.html#/parcours'); await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'niveau');
  await expect.poll(() => page.locator('ruby.kn').count()).toBeGreaterThan(0);
  const visibles = await page.locator('ruby.kn rt').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
  expect(visibles).toBe(0);
  // l'interrupteur coupe tout, puis rétablit le mode « selon mon niveau »
  await sw.click();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'masque');
  await expect(niv).toBeDisabled();
  await sw.click();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'niveau');
  // persistance
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'niveau');
  expect(await axe(page)).toEqual([]);
});

test('salle lofi : maison en pixel art, jour puis nuit, saison des couleurs du site, sans son ni erreur', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Midi un jour de décembre : moment « jour » (thème selon l'heure), saison « hiver » (couleurs selon la date).
  await page.clock.setFixedTime(new Date(2026, 11, 5, 12, 0, 0));
  await ouvrir(page, null, '#/detente');
  const cv = page.locator('canvas.sd-pixel');
  await expect(cv).toBeVisible();
  await expect(cv).toHaveAttribute('aria-hidden', 'true');
  expect(await cv.evaluate((c) => [c.width, c.height])).toEqual([384, 216]);
  const ciel = () => cv.evaluate((c) => Array.from(c.getContext('2d').getImageData(10, 5, 1, 1).data));
  await expect(cv).toHaveAttribute('data-moment', 'jour');
  await expect(cv).toHaveAttribute('data-saison', 'hiver');
  const jour = await ciel();
  await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
  await expect(cv).toHaveAttribute('data-moment', 'nuit');
  await expect.poll(ciel).not.toEqual(jour);
  expect((await ciel())[2]).toBeLessThan(jour[2]);
  // La saison des couleurs du site change aussi la scène.
  await page.evaluate(() => { document.documentElement.dataset.saison = 'automne'; });
  await expect(cv).toHaveAttribute('data-saison', 'automne');
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('Focus : rangée de lanternes décorative à côté du renard, aucune allumée au repos', async ({ page }) => {
  await ouvrir(page, null, '#/focus');
  const l = page.locator('.focus-lanternes');
  await expect(l).toHaveAttribute('aria-hidden', 'true');
  await expect(l.locator('.focus-lanterne')).toHaveCount(5);
  await expect(l.locator('.focus-lanterne.allumee')).toHaveCount(0);
  await expect(page.locator('.focus-renard')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

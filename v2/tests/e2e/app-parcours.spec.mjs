// PH-4, écrans : parcours de bout en bout (accueil -> parcours -> leçon 1 -> section étudiée -> retour, état conservé après
// rechargement), clavier seul, axe-core sur chaque vue, mobile et ordinateur, aucune erreur de console.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('accueil, parcours, leçon 1, section étudiée, retour : l’état survit au rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page);
  await expect(page).toHaveTitle('Accueil · KOTONOHA');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('KOTONOHA');
  await expect(page.getByText('Vous n’avez pas encore commencé.')).toBeVisible();
  // accueil -> parcours
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Apprendre' }).click();
  // nouvel apprenant : le parcours ouvre le niveau de la leçon que l'accueil recommande (N5-1)
  await expect(page).toHaveTitle('Parcours N5 · KOTONOHA');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('link', { name: 'Niveau N4' }).click();
  await expect(page).toHaveTitle('Parcours N4 · KOTONOHA');
  await expect(page.getByRole('link', { name: /^Leçon \d+ ·/ })).toHaveCount(55);
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(11); // « Prochaine étape », 9 modules N4, « S’entraîner comme à l’examen »
  await expect(page.locator('.lecon-ligne[data-etat="non-commencee"]')).toHaveCount(55);
  // parcours -> leçon 1
  await page.getByRole('link', { name: /^Leçon 1 ·/ }).click();
  await expect(page).toHaveURL(/#\/lecon\/1$/);
  await expect(page).toHaveTitle('Leçon 1 · Les verbes et leurs groupes · KOTONOHA');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByText('Niveau estimé N4').first()).toBeVisible();
  await expect(page.locator('ruby').first()).toBeAttached();
  // sections dans l'ordre V1 : introduction, grammaire, exercices, vocabulaire, kanji, lecture, écoute
  await expect(page.locator('.section > h2')).toHaveText(['Introduction', 'Grammaire', 'Exercices', 'Vocabulaire', 'Kanji', 'Lecture', 'Écoute', 'Révision espacée', 'Test de fin d’unité', 'Prolonger la leçon']);
  await expect(page.getByRole('progressbar', { name: 'Sections étudiées' })).toHaveAttribute('aria-valuetext', 'Sections étudiées 0 sur 6');
  // une section étudiée : une opération pref, confirmée par une notification
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('#kds-toasts')).toContainText('Section « Introduction » marquée comme étudiée.');
  await expect(page.getByRole('progressbar', { name: 'Sections étudiées' })).toHaveAttribute('aria-valuetext', 'Sections étudiées 1 sur 6');
  // retour au parcours : état « en cours »
  await page.getByRole('link', { name: '← Parcours N4' }).click();
  await expect(page.locator('.lecon-ligne[data-etat="en-cours"]')).toHaveCount(1);
  await expect(page.locator('.lecon-ligne[data-etat="en-cours"]')).toContainText('en cours, 1 section sur 6');
  // rechargement : l'état vient du journal
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lecon-ligne[data-etat="en-cours"]')).toHaveCount(1);
  await page.goto('/v2/index.html#/');
  await expect(page.getByRole('link', { name: 'Reprendre la leçon 1' })).toBeVisible();
  // toute la leçon marquée : terminée
  await page.goto('/v2/index.html#/lecon/1');
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  await expect(page.locator('.etat-lecon')).toHaveText('Leçon terminée (marquée comme étudiée dans son ensemble). Révision espacée : à consolider.');
  await page.goto('/v2/index.html#/parcours');
  await expect(page.locator('.lecon-ligne[data-etat="terminee"]')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});

test('adresse inconnue : page introuvable, sans lien mort', async ({ page }) => {
  await ouvrir(page, null, '#/exercices');
  await expect(page.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible();
  await page.goto('/v2/index.html#/lecon/241');
  await expect(page.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible();
  const liens = await page.locator('a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(liens.sort()).toEqual(['#/', '#/', '#/parcours', '#/revision', '#/voyage', '#/maison', '#/profil', '#/focus', '#/quetes', '#contenu'].sort());
});

test('clavier seul : lien d’évitement, navigation, ouverture d’une leçon, case à cocher', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit : la tabulation saute les liens par défaut');
  await ouvrir(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#contenu')).toBeFocused();
  await page.goto('/v2/index.html#/parcours/N4');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const lien = page.getByRole('link', { name: /^Leçon 2 ·/ });
  await lien.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/lecon\/2$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const coche = page.getByRole('checkbox', { name: 'Section étudiée' }).first();
  await coche.focus();
  await page.keyboard.press('Space');
  await expect(coche).toBeChecked();
  await expect(page.getByRole('progressbar', { name: 'Sections étudiées' })).toHaveAttribute('aria-valuenow', '1');
});

test('axe-core WCAG 2.2 A/AA : accueil, parcours, leçon 1, leçon 6 (bilan), réglages, introuvable', async ({ page }) => {
  await ouvrir(page);
  for (const h of ['#/', '#/parcours', '#/lecon/1', '#/lecon/6', '#/lecon/52', '#/reglages', '#/nimporte-quoi']) {
    await page.goto('/v2/index.html' + h);
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    await expect(page.locator('h1')).toBeVisible();
    expect(await axe(page), h).toEqual([]);
  }
});

test('thème nuit : axe-core sans violation (accueil et leçon)', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nuit'));
  for (const h of ['#/', '#/lecon/1']) { await page.goto('/v2/index.html' + h); await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nuit')); expect(await axe(page), h).toEqual([]); }
});

test('aucune barre de défilement horizontale à 320 px et 390 px, sur toutes les vues', async ({ page }) => {
  await ouvrir(page);
  for (const largeur of [320, 390]) {
    await page.setViewportSize({ width: largeur, height: 800 });
    for (const h of ['#/', '#/parcours', '#/lecon/1', '#/lecon/3', '#/lecon/6', '#/lecon/53', '#/reglages']) {
      await page.goto('/v2/index.html' + h);
      await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
      expect(await sansDefilementHorizontal(page), `${largeur} px ${h}`).toBe(true);
    }
  }
});

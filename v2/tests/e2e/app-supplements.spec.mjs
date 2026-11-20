// Parcours N5 et N1 rédigés pour KOTONOHA 2.0 : accueil d'un débutant, parcours, leçon, exercices (étude personnelle par défaut),
// progression enregistrée et relue après rechargement, accessibilité.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('débutant : l’accueil propose la leçon N5-1, le parcours N5 liste 12 leçons en 3 modules', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/');
  const vue = page.locator('#vue');
  await expect(vue).toContainText('Cette version propose les niveaux N5 à N1');
  await expect(vue.locator('.reprise-titre')).toHaveText('Leçon N5-1 · Se présenter');
  await expect(page.getByRole('link', { name: 'Commencer la leçon N5-1' })).toHaveAttribute('href', '#/lecon/211');
  await expect(page.getByRole('progressbar', { name: 'Leçons terminées, niveau N5' })).toBeVisible();
  await page.getByRole('link', { name: 'le parcours N5', exact: true }).click();
  await expect(page).toHaveURL(/#\/parcours\/N5$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N5');
  await expect(page.locator('nav.niveaux a[aria-current="page"]')).toHaveText('Niveau N5');
  await expect(page.locator('.lecon-ligne')).toHaveCount(12);
  await expect(page.locator('.module h2')).toHaveText([/^Module N5-1 · Premiers pas/, /^Module N5-2 · Lieux, temps et choses/, /^Module N5-3 · Dire ce qu’on veut et ce qu’on fait/]);
  await expect(page.locator('.nom-lecon').last()).toHaveText('Leçon N5-12 · Demander et décrire une action en cours');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await axe(page);
  expect(erreurs).toEqual([]);
});

test('leçon N5-5 : contenu, mention de rédaction, série d’exercices, section étudiée conservée au rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/215');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leçon N5-5 · Dire l’heure et le moment');
  await expect(page.locator('.meta-lecon')).toContainText('Niveau estimé N5, choix éditorial');
  await expect(page.locator('.meta-lecon')).toContainText('Module N5-2');
  await expect(page.locator('[data-validation="redaction-v2"]').first()).toHaveText('rédigé pour KOTONOHA 2.0, contrôles automatiques de forme, sans relecture humaine');
  await expect(page.locator('#vue')).toContainText('四時 (よじ)');
  for (const t of ['Grammaire', 'Vocabulaire', 'Kanji', 'Lecture', 'Écoute']) await expect(page.getByRole('heading', { name: t, exact: true })).toBeVisible();

  const sec = page.locator('#s-quiz');
  await expect(sec).toContainText('Une série de 5 questions, sans note.');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= 5; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    await expect(sec.getByText('Niveau estimé, non certifié')).toBeVisible();
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = sec.locator('button.segment');
      for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
    } else await sec.getByRole('radio').first().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByText(/Bonne réponse\.|Ce n’est pas la bonne réponse/).first()).toBeVisible();
    await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec).toContainText('Résumé de la série');

  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  await page.goto('/v2/index.html#/parcours/N5');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lecon-ligne').nth(4)).toHaveAttribute('data-etat', 'en-cours');
  // la reprise de l'accueil suit le niveau commencé
  await page.goto('/v2/index.html#/');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.reprise-titre')).toHaveText('Leçon N5-1 · Se présenter');
  await expect(page.getByRole('heading', { name: 'Reprendre où vous en étiez' })).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('N1 : parcours en 3 modules, leçon N1-12, mention de rédaction, mobile sans débordement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/parcours/N1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N1');
  await expect(page.locator('nav.niveaux a')).toHaveText(['Niveau N5', 'Niveau N4', 'Niveau N3', 'Niveau N2', 'Niveau N1']);
  await expect(page.locator('.lecon-ligne')).toHaveCount(12);
  await expect(page.locator('.module h2').first()).toHaveText(/^Module N1-1 · Temps, limites et oppositions/);
  await expect(page.locator('.nom-lecon').first()).toHaveText('Leçon N1-1 · À peine… que');
  await page.locator('.nom-lecon').last().click();
  await expect(page).toHaveURL(/lecon\/234$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leçon N1-12 · But, évidence et dépendance');
  await expect(page.locator('.meta-lecon')).toContainText('Niveau estimé N1, choix éditorial');
  await expect(page.locator('.meta-lecon')).toContainText('Module N1-3');
  await expect(page.locator('[data-validation="redaction-v2"]').first()).toBeVisible();
  await expect(page.locator('#s-quiz')).toContainText('Une série de 5 questions, sans note.');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await axe(page);
  expect(erreurs).toEqual([]);
});

test('suppléments : la leçon 235 n’existe pas, la V1 garde sa numérotation', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/235');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
  await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Leçon 1 · /);
  await expect(page.locator('.meta-lecon')).toContainText('Module 1');
});

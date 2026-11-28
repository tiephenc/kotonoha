// Parcours N5 et N1 rédigés pour KOTONOHA 2.0 : accueil d'un débutant, parcours, leçon, exercices (étude personnelle par défaut),
// progression enregistrée et relue après rechargement, accessibilité.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('débutant : l’accueil propose la leçon N5-1, le parcours N5 liste 12 leçons et 3 bilans en 3 modules', async ({ page }) => {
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
  await expect(page.locator('.lecon-ligne')).toHaveCount(15);
  await expect(page.locator('.module h2')).toHaveText([/^Module N5-1 · Premiers pas/, /^Module N5-2 · Lieux, temps et choses/, /^Module N5-3 · Dire ce qu’on veut et ce qu’on fait/]);
  await expect(page.locator('.module').first().locator('.nom-lecon')).toHaveText([/^Leçon N5-1 · /, /^Leçon N5-2 · /, /^Leçon N5-3 · /, /^Leçon N5-4 · /, 'Leçon N5-B1 · Bilan : Premiers pas']);
  await expect(page.locator('.nom-lecon').nth(13)).toHaveText('Leçon N5-12 · Demander et décrire une action en cours');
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
  await expect(page.locator('.lecon-ligne').nth(5)).toHaveAttribute('data-etat', 'en-cours'); // rang 4 : bilan N5-B1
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
  await expect(page.locator('.lecon-ligne')).toHaveCount(15);
  await expect(page.locator('.module h2').first()).toHaveText(/^Module N1-1 · Temps, limites et oppositions/);
  await expect(page.locator('.nom-lecon').first()).toHaveText('Leçon N1-1 · À peine… que');
  await page.getByText('Leçon N1-12 · But, évidence et dépendance').click();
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

test('suppléments : la leçon 241 n’existe pas, la V1 garde sa numérotation', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/241');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page introuvable');
  await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Leçon 1 · /);
  await expect(page.locator('.meta-lecon')).toContainText('Module 1');
});

test('bilan N5-B2 : points à vérifier, test de module de 15 questions, manquées regroupées par leçon avec lien, mobile', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/236');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leçon N5-B2 · Bilan : Lieux, temps et choses');
  await expect(page.locator('.meta-lecon')).toContainText('Module N5-2');
  const bilan = page.locator('#s-bilan');
  await expect(bilan.getByRole('heading', { name: 'Points à vérifier' })).toBeVisible();
  await expect(bilan.locator('.conseils > li')).toHaveCount(4);
  await expect(bilan.locator('.bilan-unites > li > a')).toHaveText([/^Leçon N5-5 · /, /^Leçon N5-6 · /, /^Leçon N5-7 · /, /^Leçon N5-8 · /]);
  const sec = page.locator('#s-quiz');
  await expect(page.getByRole('heading', { name: 'Test de module' })).toBeVisible();
  await expect(sec).toContainText('Une série de 15 questions, sans note.');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= 15; i++) {
    await expect(sec.getByText(`Question ${i} sur 15`)).toBeVisible();
    // réponses volontairement quelconques : certaines seront fausses
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = sec.locator('button.segment');
      for (let k = (await segs.count()) - 1; k >= 0; k--) await segs.nth(k).click();
    } else await sec.getByRole('radio').last().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await sec.getByRole('button', { name: i < 15 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec).toContainText('Résumé de la série');
  await expect(sec.getByRole('heading', { name: 'À revoir, par leçon' })).toBeVisible();
  const aRevoir = sec.locator('.bilan-a-revoir > li');
  const n = await aRevoir.count();
  if (n) {
    await expect(aRevoir.first()).toContainText(/manquées? sur \d+/);
    const href = await aRevoir.first().locator('a').getAttribute('href');
    expect(['#/lecon/215', '#/lecon/216', '#/lecon/217', '#/lecon/218']).toContain(href);
  } else await expect(sec).toContainText('Aucune question manquée dans ce test.');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await axe(page);
  expect(erreurs).toEqual([]);
});

test('bilan N1-B3 : rattaché au module N1-3, après la leçon N1-12', async ({ page }) => {
  await ouvrir(page, null, '#/parcours/N1');
  const dernier = page.locator('.module').last().locator('.nom-lecon').last();
  await expect(dernier).toHaveText('Leçon N1-B3 · Bilan : Circonstance, cause, apparence et but');
  await dernier.click();
  await expect(page).toHaveURL(/lecon\/240$/);
  await expect(page.locator('#s-bilan .conseils > li')).toHaveCount(4);
  await expect(page.locator('#s-quiz')).toContainText('Une série de 15 questions, sans note.');
});

test('leçon N1-7 : « Ne pas confondre » et « Produire » dans la Grammaire, modèle masqué puis affiché, sections à cocher inchangées', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/229');
  const gram = page.locator('#s-grammar');
  await expect(gram.getByRole('heading', { level: 3, name: 'Ne pas confondre' })).toBeVisible();
  await expect(gram.getByRole('heading', { level: 3, name: 'Produire' })).toBeVisible();
  await expect(gram.locator('.prod-item')).toHaveCount(3);
  const premier = gram.locator('.prod-item').first();
  await expect(premier.locator('.prod-modele')).toBeHidden();
  await premier.locator('textarea').fill('このような不正には、怒りを禁じ得ない。');
  await premier.getByRole('button', { name: 'Comparer avec un modèle' }).click();
  await expect(premier.locator('.prod-modele')).toBeVisible();
  await expect(premier.getByRole('button', { name: 'Masquer le modèle' })).toHaveAttribute('aria-expanded', 'true');
  // aucune section nouvelle à cocher : l'état des leçons déjà terminées ne change pas
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' })).toHaveCount(6);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await axe(page);
  expect(erreurs).toEqual([]);
});

test('leçon N5-3 : trois consignes de production, pas de « Ne pas confondre »', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/213');
  const gram = page.locator('#s-grammar');
  await expect(gram.locator('.prod-item')).toHaveCount(3);
  await expect(gram.getByRole('heading', { name: 'Ne pas confondre' })).toHaveCount(0);
});

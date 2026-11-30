// Espace Lire (#/lire) : textes du parcours classés, lecture avec furigana et questions, textes personnels (ajout, persistance,
// modification, corbeille, restauration), dictionnaire et « mes mots », conflit simulé, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const TEXTE = '今日は友達と公園へ行きました。天気がとても良かったので、お弁当を食べました。\n\n夕方、家に帰ってから日本語の勉強をしました。';
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

async function ajouter(page, titre = '公園の一日', texte = TEXTE) {
  await page.goto('/v2/index.html#/lire/nouveau');
  await page.getByLabel('Titre', { exact: true }).fill(titre);
  await page.getByLabel('Source (facultatif)', { exact: true }).fill('Journal personnel');
  await page.getByLabel('Texte japonais').fill(texte);
  await page.getByRole('button', { name: 'Enregistrer le texte' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre);
}

test('accueil : textes du parcours classés par niveau, lien vers un texte, un seul h1', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/lire');
  await expect(page.getByRole('heading', { level: 1, name: 'Lire' })).toBeVisible();
  await expect(page.locator('.lire-niveau')).not.toHaveCount(0);
  await expect(page.locator('.lire-niveau-nom', { hasText: 'N4' })).toBeVisible();
  expect(await page.locator('.lire-lecon-lien').count()).toBeGreaterThanOrEqual(157);
  await expect(page.getByText('KOTONOHA ne récupère aucun article en ligne').first()).toBeVisible();
  await expect(page.locator('h1')).toHaveCount(1);
  await page.locator('a.lire-lecon-lien[href="#/lire/lecon/1"]').click();
  await expect(page).toHaveURL(/#\/lire\/lecon\/\d+/);
  expect(erreurs).toEqual([]);
});

test('texte du parcours : furigana commutables, question enregistrée dans le journal, « lu » conservé après rechargement', async ({ page }) => {
  await ouvrir(page, {}, '#/lire/lecon/1');
  await expect(page.locator('.lire-page ruby').first()).toBeVisible();
  const sw = page.getByRole('switch', { name: 'Furigana' });
  await expect(sw).toBeChecked();
  await sw.click();
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'masque');
  await expect(page.locator('.lire-page rt').first()).toBeHidden();
  // question 1 : bonne réponse = première option (V1)
  const q1 = page.locator('.lire-question').first();
  await q1.getByRole('radio').first().check();
  await q1.locator('xpath=ancestor::div[contains(@class,"lire-question-bloc")]').getByRole('button', { name: 'Vérifier' }).click();
  await expect(q1.getByText('Bonne réponse.')).toBeVisible();
  const sujets = await page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer').map((o) => o.subject));
  expect(sujets).toContain('kc:lire:l1:q1');
  await page.getByLabel(/J’ai lu ce texte/).check();
  await page.waitForTimeout(400);
  await page.goto('/v2/index.html#/lire');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('a[href="#/lire/lecon/1"]')).toContainText('lu');
  await page.goto('/v2/index.html#/lire/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-furigana', 'masque');
});

test('texte personnel : ajout, persistance, recherche, modification, corbeille, restauration', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/lire/nouveau');
  // validation : texte sans japonais refusé
  await page.getByLabel('Titre', { exact: true }).fill('Essai');
  await page.getByLabel('Texte japonais').fill('hello world');
  await page.getByRole('button', { name: 'Enregistrer le texte' }).click();
  await expect(page.getByText('ne contient pas de japonais')).toBeVisible();
  await ajouter(page);
  await expect(page.locator('.lire-page')).toContainText('友達');
  // rechargement : le texte est retrouvé dans la liste
  await page.waitForTimeout(400);
  await page.goto('/v2/index.html#/lire');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#lire-textes')).toContainText('公園の一日');
  // observations enregistrées
  await page.locator('#lire-textes a').first().click();
  await page.getByLabel(/Mon résumé/).fill('Une journée au parc.');
  await page.getByLabel(/Mes observations de lecture/).fill('ので = parce que');
  await page.getByRole('button', { name: /Enregistrer mon résumé/ }).click();
  await expect(page.locator('[id$="-obs-retour"]')).toHaveText('Enregistré.');
  // modification
  await page.getByRole('link', { name: 'Modifier le texte' }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Une journée au parc');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Une journée au parc');
  await expect(page.getByLabel(/Mon résumé/)).toHaveValue('Une journée au parc.');
  // corbeille puis restauration
  await page.getByRole('button', { name: 'Mettre à la corbeille' }).click();
  await expect(page).toHaveURL(/#\/lire$/);
  await expect(page.locator('#lire-textes')).not.toContainText('Une journée au parc');
  await page.getByRole('link', { name: /Corbeille/ }).click();
  await expect(page.locator('.lire-corbeille')).toContainText('Une journée au parc');
  await page.getByRole('button', { name: 'Restaurer' }).click();
  await page.goto('/v2/index.html#/lire');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#lire-textes')).toContainText('Une journée au parc');
  expect(erreurs).toEqual([]);
});

test('dictionnaire : mot touché, sens, « Retenir » écrit une note de mot, signalé dans le texte après rechargement', async ({ page }) => {
  await ouvrir(page, {}, '#/lire/nouveau');
  await ajouter(page);
  await page.getByRole('button', { name: 'Activer le dictionnaire' }).click();
  await expect(page.getByText('Dictionnaire actif')).toBeVisible({ timeout: 30000 });
  const mot = page.locator('.lire-para button.mot', { hasText: '友達' }).first();
  await mot.click();
  const fiche = page.locator('.lire-fiche');
  await expect(fiche).toBeVisible();
  await fiche.getByRole('button', { name: /Retenir ce sens/ }).first().click();
  await expect(page.locator('.lire-mots-liste li').first()).toContainText('友達');
  const notes = await page.evaluate(async () => (await (await window.kxApp).ctx.docs.lister('note')).map((d) => d.data));
  expect(notes.some((d) => d.genre === 'mot' && d.mot === '友達' && d.source.sorte === 'texte')).toBe(true);
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lire-mots-liste li').first()).toContainText('友達', { timeout: 30000 });
});

test('analyse du texte : niveau indicatif et vocabulaire repéré', async ({ page }) => {
  await ouvrir(page, {}, '#/lire/nouveau');
  await ajouter(page);
  await page.getByRole('button', { name: 'Analyser le texte' }).click();
  await expect(page.locator('.lire-chiffres')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.lire-chiffres')).toContainText('indicatif');
  expect(await page.locator('.lire-analyse-ligne').count()).toBeGreaterThan(3);
  await expect(page.locator('.lire-kanji li').first()).toBeVisible();
});

test('conflit simulé : deux versions montrées, choix explicite, rien n’est écrasé', async ({ page }) => {
  await ouvrir(page, {}, '#/lire/nouveau');
  await ajouter(page, 'Texte en conflit');
  const id = await page.evaluate(async () => { const { ctx, journal } = await window.kxApp; const d = (await ctx.docs.lister('texte'))[0];
    const contenu = (titre) => JSON.stringify({ f: 'kotonoha2-doc', v: 1, type: 'texte', data: { ...d.data, titre, texte: d.data.texte + '\n' + titre } });
    await journal.revise(d.id, contenu('Version A'), d.obj);
    await journal.revise(d.id, contenu('Version B'), d.obj);
    return d.id; });
  expect(id).toBeTruthy();
  await page.goto('/v2/index.html#/lire');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lire-badge')).toContainText('En conflit');
  await page.locator('.lire-feuillet-lien').first().click();
  await expect(page.getByRole('heading', { name: 'Ce texte existe en deux versions' })).toBeVisible();
  await expect(page.locator('.lire-version')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Garder la version 1' }).click();
  await expect(page.getByRole('heading', { name: 'Ce texte existe en deux versions' })).toHaveCount(0);
  const restants = await page.evaluate(async () => { const { ctx } = await window.kxApp; const d = (await ctx.docs.lister('texte'))[0]; return d.conflits.length; });
  expect(restants).toBe(0);
  // fusion à la main
  await page.evaluate(async () => { const { ctx, journal } = await window.kxApp; const d = (await ctx.docs.lister('texte'))[0];
    const contenu = (t) => JSON.stringify({ f: 'kotonoha2-doc', v: 1, type: 'texte', data: { ...d.data, notes: t } });
    await journal.revise(d.id, contenu('note C'), d.obj); await journal.revise(d.id, contenu('note D'), d.obj); });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.getByRole('link', { name: 'Fusionner à la main' }).click();
  await expect(page.getByRole('heading', { name: 'L’autre version, pour comparer' })).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('heading', { name: 'Ce texte existe en deux versions' })).toHaveCount(0);
});

for (const [nom, hash] of [['accueil', '#/lire'], ['texte du parcours', '#/lire/lecon/1'], ['ajout', '#/lire/nouveau'], ['corbeille', '#/lire/corbeille']]) {
  test(`accessibilité jour et nuit, 320 px sans défilement horizontal : ${nom}`, async ({ page }) => {
    await ouvrir(page, {}, hash);
    await page.locator('h1').first().waitFor();
    await page.waitForTimeout(300);
    expect(await axe(page)).toEqual([]);
    await nuit(page);
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.waitForTimeout(200);
    expect(await sansDefilementHorizontal(page)).toBe(true);
  });
}

test('lecture verticale (écran large) : bascule mémorisée', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'option réservée aux écrans larges');
  await ouvrir(page, {}, '#/lire/lecon/1');
  await page.getByRole('switch', { name: 'Lecture verticale' }).click();
  await expect(page.locator('.lire-page')).toHaveClass(/vertical/);
  expect(await page.locator('.lire-page').evaluate((e) => getComputedStyle(e).writingMode)).toBe('vertical-rl');
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lire-page')).toHaveClass(/vertical/);
});

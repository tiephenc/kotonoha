// Espace Atelier (#/atelier) : accueil (sujets par niveau, situations), rédaction (compteur, enregistrement, persistance après rechargement,
// vérifications de forme, comparaison avec des exemples des leçons, grille), historique, corbeille, conflit simulé, scène de conversation,
// absence de correction par IA, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const TEXTE = '朝、起きてから顔を洗いました。それから朝ご飯を食べたり、新聞を読んだりします。\n毎日、会社へ行きます。';
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const productions = (page) => page.evaluate(async () => (await (await window.kxApp).ctx.docs.lister('production')).map((d) => ({ id: d.id, data: d.data, conflits: d.conflits.length })));

test('accueil : sujets par niveau, situations de conversation, honnêteté sur la correction, un seul h1', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/atelier');
  await expect(page.getByRole('heading', { level: 1, name: 'Atelier' })).toBeVisible();
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByText('Aucune correction automatique').first()).toBeVisible();
  expect(await page.locator('.atelier-niveau').count()).toBeGreaterThanOrEqual(3);
  await page.locator('.atelier-niveau summary').nth(1).click();
  await page.locator('.atelier-niveau summary').nth(2).click();
  expect(await page.locator('a.atelier-sujet').count()).toBe(12);
  expect(await page.locator('a.atelier-scene').count()).toBe(6);
  expect(erreurs).toEqual([]);
});

test('rédaction : compteur, enregistrement, persistance après rechargement, vérifications, modèle, grille', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/atelier/ecrire/n4-journee');
  await expect(page.getByRole('heading', { level: 1, name: 'Ma journée type' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Points visés' })).toBeVisible();
  const zone = page.getByLabel('Votre texte, en japonais');
  await zone.fill(TEXTE);
  await expect(page.locator('#atelier-compteur')).toContainText('caractères');
  await expect(page.locator('#atelier-compteur')).toContainText('objectif 150 à 250');
  // vérifications de forme (aucune prétention de correction)
  await page.getByRole('button', { name: 'Vérifier la forme' }).click();
  await expect(page.locator('#atelier-verifs')).toContainText('Longueur');
  await expect(page.locator('#atelier-verifs')).toContainText('〜てから');
  await expect(page.locator('#atelier-verifs')).toContainText('ne corrigent ni la grammaire ni le sens');
  // grille d'auto-évaluation : cochée par l'apprenant
  await page.getByLabel('J’ai relu mes particules').check();
  // terminer et comparer
  await page.getByRole('button', { name: 'Terminer et comparer' }).click();
  await expect(page.getByRole('heading', { name: 'Comparer avec des modèles' })).toBeVisible();
  await expect(page.locator('.atelier-modele-point').first()).toContainText('〜てから');
  await expect(page.locator('.atelier-exemples li').first()).toBeVisible();
  await page.waitForTimeout(300);
  const avant = await productions(page);
  expect(avant).toHaveLength(1);
  expect(avant[0].data).toMatchObject({ sujet: 'n4-journee', etat: 'termine' });
  expect(avant[0].data.texte).toBe(TEXTE);
  expect(avant[0].data.grille.particules).toBe(true);
  // persistance : on recharge, on retrouve le texte et la case cochée ; l'historique du sujet le liste
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  // un texte terminé reste dans l'historique du sujet ; la feuille s'ouvre vierge pour un nouvel essai
  await expect(page.getByLabel('Votre texte, en japonais')).toHaveValue('');
  await expect(page.locator('.atelier-histo li a')).toHaveCount(1);
  await page.locator('.atelier-histo li a').click();
  await expect(page.getByLabel('Votre texte, en japonais')).toHaveValue(TEXTE);
  await expect(page.getByLabel('J’ai relu mes particules')).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Comparer avec des modèles' })).toBeVisible();
  // le hub la liste
  await page.goto('/v2/index.html#/atelier');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.atelier-production')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});

test('texte libre : brouillon automatique, corbeille, restauration ; aucun correcteur connecté', async ({ page }) => {
  await ouvrir(page, {}, '#/atelier/ecrire/libre');
  await page.getByLabel('Titre (facultatif)').fill('日記');
  await page.getByLabel('Votre texte, en japonais').fill('今日はいい天気でした。');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.locator('#atelier-brouillon')).toContainText('Enregistré');
  await expect(page.getByText('Aucun correcteur n’est connecté')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Demander une correction' })).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.correcteurExterne)).toBe('undefined');
  await page.getByRole('button', { name: 'Préparer une consigne à copier' }).click();
  await expect(page.getByLabel('Consigne à copier')).toHaveValue(/Tu es professeur de japonais/);
  await page.getByRole('button', { name: 'Mettre à la corbeille' }).click();
  await expect(page).toHaveURL(/#\/atelier$/);
  await expect(page.locator('.atelier-production')).toHaveCount(0);
  await page.locator('.atelier-corbeille summary').click();
  await page.getByRole('button', { name: 'Restaurer' }).click();
  await expect(page.locator('.atelier-production')).toHaveCount(1);
  await expect(page.locator('.atelier-production')).toContainText('日記');
});

test('écrire avec une leçon : les points de la leçon deviennent les points visés', async ({ page }) => {
  await ouvrir(page, {}, '#/atelier');
  await page.getByLabel('Numéro de leçon (1 à 210)').fill('3');
  await page.getByRole('button', { name: 'Écrire avec cette leçon' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Écrire avec la leçon 3' })).toBeVisible();
  expect(await page.locator('.atelier-points li').count()).toBeGreaterThan(0);
});

test('conflit simulé : deux versions montrées, choix explicite, rien n’est écrasé', async ({ page }) => {
  await ouvrir(page, {}, '#/atelier/ecrire/libre');
  await page.getByLabel('Votre texte, en japonais').fill('最初の版です。');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.locator('#atelier-brouillon')).toContainText('Enregistré');
  await page.evaluate(async () => { const { ctx, journal } = await window.kxApp; const d = (await ctx.docs.lister('production'))[0];
    const contenu = (texte) => JSON.stringify({ f: 'kotonoha2-doc', v: 1, type: 'production', data: { ...d.data, texte } });
    await journal.revise(d.id, contenu('版Aです。'), d.obj);
    await journal.revise(d.id, contenu('版Bです。'), d.obj); });
  await page.goto('/v2/index.html#/atelier');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.atelier-conflit-badge')).toContainText('En conflit');
  await page.locator('.atelier-production a').first().click();
  await expect(page.getByRole('heading', { name: 'Cette production existe en deux versions' })).toBeVisible();
  await expect(page.locator('.atelier-version')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Garder la version 1' }).click();
  await expect(page.getByRole('heading', { name: 'Cette production existe en deux versions' })).toHaveCount(0);
  const apres = await productions(page);
  expect(apres[0].conflits).toBe(0);
  expect(apres[0].data.texte).toMatch(/^版[AB]です。$/);
});

test('conversation : scène, répliques, comparaison avec les modèles, séance gardée après rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/atelier/scene/resto');
  await expect(page.getByRole('heading', { level: 1, name: 'Au restaurant' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Expressions utiles' })).toBeVisible();
  // voix : un état honnête (voix indisponible ou lecture possible), jamais une erreur
  await expect(page.locator('.scene-ecouter').first()).toBeVisible();
  // comparer sans rien écrire : message, pas d'erreur
  await page.getByRole('button', { name: 'Comparer avec les réponses modèles' }).click();
  await expect(page.getByText('Écrivez (ou dictez) votre réplique d’abord')).toBeVisible();
  await page.getByLabel('Votre réplique, en japonais').fill('二人です。');
  await page.getByRole('button', { name: 'Comparer avec les réponses modèles' }).click();
  await expect(page.locator('.scene-modele')).toHaveCount(3);
  await expect(page.locator('.scene-statut', { hasText: 'Naturel' }).first()).toBeVisible();
  await expect(page.locator('.scene-vous')).toContainText('二人です。');
  await page.getByRole('button', { name: 'Réplique suivante' }).click();
  await expect(page.getByText(/Réplique 2 sur/)).toBeVisible();
  // dictée : proposée si le navigateur la connaît, sinon dit clairement
  const dictee = await page.getByRole('button', { name: 'Dicter ma réplique' }).count();
  if (!dictee) await expect(page.getByText('La reconnaissance vocale n’est pas disponible')).toBeVisible();
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await page.locator('.scene-seances summary').first().click();
  await expect(page.locator('.scene-transcription').first()).toContainText('二人です。');
  const seances = await productions(page);
  expect(seances.filter((d) => d.data.genre === 'conversation')).toHaveLength(1);
  // une séance de conversation n'apparaît pas dans les rédactions de l'accueil
  await page.goto('/v2/index.html#/atelier');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.atelier-production')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('conversation : scène jouée jusqu’au bout', async ({ page }) => {
  await ouvrir(page, {}, '#/atelier/scene/notes');
  for (let k = 0; k < 8; k++) {
    await page.getByLabel('Votre réplique, en japonais').fill('いいよ。');
    await page.getByRole('button', { name: 'Comparer avec les réponses modèles' }).click();
    const suite = page.getByRole('button', { name: /Réplique suivante|Terminer la scène/ });
    const dernier = /Terminer/.test(await suite.textContent());
    await suite.click();
    if (dernier) break;
  }
  await expect(page.getByRole('heading', { name: 'Scène terminée' })).toBeVisible();
  const seances = (await productions(page)).filter((d) => d.data.genre === 'conversation');
  expect(seances).toHaveLength(1);
  expect(seances[0].data.etat).toBe('termine');
});

test('adresses inconnues : pas de page cassée', async ({ page }) => {
  await ouvrir(page, {}, '#/atelier/ecrire/nexiste-pas');
  await expect(page.getByText('Ce sujet n’existe pas.')).toBeVisible();
  await page.goto('/v2/index.html#/atelier/ecrire/unite-12');
  await expect(page.getByText('Cette leçon n’a pas de point de grammaire à viser')).toBeVisible();
  await page.goto('/v2/index.html#/atelier/scene/nexiste-pas');
  await expect(page.getByText('Cette situation n’existe pas.')).toBeVisible();
  await page.goto('/v2/index.html#/atelier/production/inconnue');
  await expect(page.getByText('Cette production n’existe pas')).toBeVisible();
});

for (const [nom, hash] of [['accueil', '#/atelier'], ['rédaction', '#/atelier/ecrire/n3-conseil'], ['texte libre', '#/atelier/ecrire/libre'], ['scène', '#/atelier/scene/entretien']]) {
  test(`accessibilité jour et nuit, 320 px sans défilement horizontal : ${nom}`, async ({ page }) => {
    await ouvrir(page, {}, hash);
    await page.locator('h1').first().waitFor();
    await page.waitForTimeout(400);
    expect(await axe(page)).toEqual([]);
    await nuit(page);
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.waitForTimeout(200);
    expect(await sansDefilementHorizontal(page)).toBe(true);
  });
}

test('comparaison avec les modèles : l’Atelier lit le catalogue corrigé (C-0111, leçon 145)', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const lus = [];
  page.on('request', (r) => { if (/catalogue-v1\/v1-(unites|grammaire|exemples|vocabulaire|kanji)\.json/.test(r.url())) lus.push(r.url()); });
  await ouvrir(page, {}, '#/atelier/ecrire/unite-145');
  await expect(page.getByRole('heading', { level: 1, name: 'Écrire avec la leçon 145' })).toBeVisible();
  await page.getByLabel('Votre texte, en japonais').fill('会いたいばかりに、三時間もかけて来ました。');
  await page.getByRole('button', { name: 'Terminer et comparer' }).click();
  await expect(page.getByRole('heading', { name: 'Comparer avec des modèles' })).toBeVisible();
  const modele = page.locator('#atelier-modele');
  // texte corrigé (C-0111), pas la traduction d'origine du corpus brut
  await expect(modele).toContainText('Rien que parce que j’avais envie de te voir, j’ai mis trois heures entières à venir.');
  await expect(modele).not.toContainText('Il est venu en mettant trois heures');
  // chaque fichier du corpus n'est lu qu'une fois (catalogue corrigé), pas de seconde lecture du JSON brut par l'Atelier
  expect(new Set(lus).size).toBe(lus.length);
  expect(erreurs).toEqual([]);
});

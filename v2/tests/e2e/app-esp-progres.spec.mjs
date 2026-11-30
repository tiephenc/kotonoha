// Espaces Progrès (#/progres) et Maîtrise (#/maitrise) : registre relié et étagère aux pierres de gué.
// Données semées par le journal (séances et réponses) ; rendu, calculs visibles, persistance après rechargement, axe jour et nuit,
// console, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: true }); };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

/** Sème deux séances (hier et il y a quatre jours) et des réponses : 6 réussies sur 8 questions du vocabulaire, via le journal. */
async function semer(page) {
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const { newId } = await import('/v2/src/core/ids.js');
    const t = Date.now();
    for (const [i, jours] of [[1, 1], [2, 4]]) await journal.record('session', newId('ku', 'ses', t - jours * 864e5 + i), { start: t - jours * 864e5, end: t - jours * 864e5 + 1800000, active: 1200000 });
    for (let i = 0; i < 8; i++) await enregistrerReponse(journal, { id: `vocab:essai${i}`, type: 'qcm' }, { ok: i < 6, ctx: 'pratique' });
  });
}

test('Progrès : registre, séances, évolution par semaine ; persistance ; axe jour et nuit ; console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/progres');
  await expect(page.getByRole('heading', { level: 1, name: 'Progrès' })).toBeVisible();
  await expect(page).toHaveTitle('Progrès · KOTONOHA');
  await expect(page.getByRole('heading', { level: 2, name: 'Vue d’ensemble' })).toBeVisible();
  await expect(page.getByText('Aucune séance enregistrée pour l’instant')).toBeVisible();
  await semer(page);
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/progres');
  await expect(page.getByRole('heading', { level: 2, name: 'Historique des séances' })).toBeVisible();
  await expect(page.locator('[aria-labelledby="pg-hist"] tbody tr')).toHaveCount(2);
  await expect(page.getByText('Réponses données')).toBeVisible();
  await expect(page.locator('.ens-grille dd', { hasText: 'dont 6 justes (75 %)' })).toBeVisible();
  for (const nom of ['Par niveau JLPT', 'Par compétence', 'Évolution, semaine par semaine', 'Mes jours d’étude', 'Prochaines étapes']) await expect(page.getByRole('heading', { level: 2, name: nom })).toBeVisible();
  // la même information que le graphique, en tableau
  await expect(page.getByRole('heading', { level: 3, name: 'Temps actif' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await capture(page, 'progres-jour');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'progres-nuit');
  expect(erreurs).toEqual([]);
});

test('Progrès : jamais de culpabilisation (aucun retard, aucune série perdue)', async ({ page }) => {
  await ouvrir(page, {}, '#/progres');
  await semer(page);
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/progres');
  await expect(page.getByRole('heading', { level: 2, name: 'Prochaines étapes' })).toBeVisible();
  const texte = (await page.locator('.vue-progres').innerText()).toLowerCase();
  for (const mot of ['en retard', 'retard accumulé', 'série perdue', 'vous avez échoué', 'paresse']) expect(texte).not.toContain(mot);
});

test('Maîtrise : quatre degrés avec règles écrites, lacunes, liens pour retravailler ; axe jour et nuit', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/maitrise');
  await expect(page.getByRole('heading', { level: 1, name: 'Maîtrise' })).toBeVisible();
  await expect(page).toHaveTitle('Maîtrise · KOTONOHA');
  await expect(page.getByRole('heading', { level: 2, name: 'Les quatre degrés' })).toBeVisible();
  for (const degre of ['Consulté', 'Étudié', 'Compris', 'Maîtrisé']) await expect(page.getByRole('heading', { level: 3, name: degre })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'L’étagère, leçon par leçon' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Lacunes à retravailler' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await capture(page, 'maitrise-jour');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'maitrise-nuit');
  expect(erreurs).toEqual([]);
});

test('Maîtrise : le vocabulaire et les kanji écrits par d’autres espaces sont lus, avec lien pour retravailler', async ({ page }) => {
  await ouvrir(page, {}, '#/maitrise');
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    for (let i = 0; i < 4; i++) await enregistrerReponse(journal, { id: 'vocab:jm01', type: 'qcm' }, { ok: i === 0, ctx: 'pratique' });
    for (let i = 0; i < 3; i++) await enregistrerReponse(journal, { id: 'kanji:u98df', type: 'qcm' }, { ok: false, ctx: 'pratique' });
  });
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/maitrise');
  await expect(page.getByRole('link', { name: 'Retravailler dans Kanji' })).toHaveAttribute('href', '#/kanji');
  await expect(page.getByRole('link', { name: 'Retravailler dans Vocabulaire' })).toHaveAttribute('href', '#/vocab');
  const kanji = page.locator('.vue-maitrise [lang="ja"]', { hasText: '食' });
  await expect(kanji.first()).toBeVisible();
});

test('téléphone 320 px : Progrès et Maîtrise sans défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [adresse, titre, nom] of [['#/progres', 'Progrès', 'progres'], ['#/maitrise', 'Maîtrise', 'maitrise']]) {
    await ouvrir(page, {}, adresse);
    await expect(page.getByRole('heading', { level: 1, name: titre })).toBeVisible();
    await expect(page.locator('.chargement')).toHaveCount(0);
    expect(await sansDefilementHorizontal(page)).toBe(true);
    expect(await axe(page)).toEqual([]);
    await capture(page, `${nom}-320`);
  }
});

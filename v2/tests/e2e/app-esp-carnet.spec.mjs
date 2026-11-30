// Espace Carnet (#/carnet) : le cahier relié. Notes personnelles (documents `note`) : création, modification, étiquettes, recherche,
// filtre par étiquette, corbeille et restauration, exports Markdown et JSON téléchargés, conflit entre deux appareils (deux versions,
// choix explicite). Persistance après rechargement, axe jour et nuit, console, 320 px.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: true }); };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

async function ecrire(page, { titre, texte, etiquettes, genre }) {
  await page.getByRole('button', { name: 'Nouvelle note' }).click();
  await page.getByLabel('Titre', { exact: true }).fill(titre);
  if (genre) await page.getByLabel('Sorte de note').selectOption({ label: genre });
  await page.getByLabel('Texte', { exact: true }).fill(texte);
  if (etiquettes) await page.locator('#cn-tags').fill(etiquettes);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.page-note', { hasText: titre })).toBeVisible();
}

test('rendu : cahier vide, outils, axe jour et nuit, console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/carnet');
  await expect(page.getByRole('heading', { level: 1, name: 'Carnet' })).toBeVisible();
  await expect(page).toHaveTitle('Carnet · KOTONOHA');
  await expect(page.getByText('Le carnet est vide pour l’instant')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exporter en Markdown' })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await capture(page, 'carnet-vide-jour');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('création, étiquettes, recherche, filtre, modification, corbeille, restauration, persistance', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/carnet');
  await ecrire(page, { titre: 'Particule は et が', texte: 'は pose le thème, が désigne le sujet nouveau.', etiquettes: 'grammaire, questions', genre: 'Nuance grammaticale' });
  await ecrire(page, { titre: 'Expression utile', texte: 'お疲れ様です : à la sortie du travail.', etiquettes: 'expressions' });
  await expect(page.locator('.page-note')).toHaveCount(2);
  await expect(page.locator('.page-note [lang="ja"], .page-note').first()).toBeVisible();
  await expect(page.locator('.cahier')).not.toContainText('null'); // aucune valeur vide écrite dans la page
  await capture(page, 'carnet-jour');
  // persistance : le document `note` survit au rechargement
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/carnet');
  await expect(page.locator('.page-note')).toHaveCount(2);
  await expect.poll(() => page.evaluate(async () => { const { ctx } = await window.kxApp; return (await ctx.docs.lister('note')).map((d) => d.data.titre).sort(); })).toEqual(['Expression utile', 'Particule は et が']);
  // recherche
  await page.getByLabel('Rechercher dans le carnet').fill('thème');
  await expect(page.locator('.page-note')).toHaveCount(1);
  await expect(page.locator('.page-note')).toContainText('Particule');
  await page.getByLabel('Rechercher dans le carnet').fill('introuvable-xyz');
  await expect(page.getByText('Aucune note ne correspond')).toBeVisible();
  await page.getByLabel('Rechercher dans le carnet').fill('');
  // filtre par étiquette
  await page.getByRole('list', { name: 'Filtrer par étiquette' }).getByRole('button', { name: /#expressions/ }).click();
  await expect(page.locator('.page-note')).toHaveCount(1);
  await expect(page.locator('.page-note')).toContainText('Expression utile');
  await page.getByRole('button', { name: 'Retirer le filtre' }).click();
  await expect(page.locator('.page-note')).toHaveCount(2);
  // modification
  await page.getByRole('button', { name: 'Modifier la note « Expression utile »' }).click();
  await page.getByLabel('Titre', { exact: true }).fill('Expression du soir');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.page-note', { hasText: 'Expression du soir' })).toBeVisible();
  // corbeille puis restauration
  await page.getByRole('button', { name: 'Mettre à la corbeille la note « Expression du soir »' }).click();
  await expect(page.locator('.page-note')).toHaveCount(1);
  await page.getByText('Corbeille (1)').click();
  await page.getByRole('button', { name: 'Restaurer la note « Expression du soir »' }).click();
  await expect(page.locator('.page-note')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'carnet-nuit');
  expect(erreurs).toEqual([]);
});

test('note vide refusée ; exports Markdown et JSON téléchargés', async ({ page }) => {
  await ouvrir(page, {}, '#/carnet');
  await page.getByRole('button', { name: 'Nouvelle note' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.page-note')).toHaveCount(0);
  await page.getByRole('button', { name: 'Annuler' }).click();
  await ecrire(page, { titre: 'Pour l’examen', texte: 'Relire les compteurs.', etiquettes: 'examen' });
  const [md] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter en Markdown' }).click()]);
  expect(md.suggestedFilename()).toBe('carnet-kotonoha.md');
  const texteMd = readFileSync(await md.path(), 'utf8');
  expect(texteMd).toContain('# Carnet KOTONOHA');
  expect(texteMd).toContain('Pour l’examen');
  expect(texteMd).toContain('Relire les compteurs.');
  const [js] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter en JSON' }).click()]);
  expect(js.suggestedFilename()).toBe('carnet-kotonoha.json');
  const json = JSON.parse(readFileSync(await js.path(), 'utf8'));
  expect(json.format).toBe('kotonoha2-carnet');
  expect(json.notes).toHaveLength(1);
});

test('conflit entre deux appareils : deux versions montrées, choix explicite (garder A, garder B, fusionner)', async ({ page }) => {
  await ouvrir(page, {}, '#/carnet');
  await page.evaluate(async () => {
    const { ctx } = await window.kxApp;
    const { id } = await ctx.docs.creer('note', { titre: 'Question', texte: 'Version initiale', genre: 'libre', etiquettes: [] });
    const d = await ctx.docs.lire(id);
    await ctx.docs.modifier(id, { titre: 'Question', texte: 'Texte écrit sur le téléphone', genre: 'libre', etiquettes: ['telephone'] }, { depuis: d.obj });
    await ctx.docs.modifier(id, { titre: 'Question', texte: 'Texte écrit sur l’ordinateur', genre: 'libre', etiquettes: ['ordinateur'] }, { depuis: d.obj });
  });
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/carnet');
  await expect(page.locator('.bandeau-conflit')).toContainText('deux versions');
  const conflit = page.getByRole('region', { name: /Conflit/ });
  await expect(conflit).toBeVisible();
  await expect(conflit).toContainText('Texte écrit sur le téléphone');
  await expect(conflit).toContainText('Texte écrit sur l’ordinateur');
  expect(await axe(page)).toEqual([]);
  await capture(page, 'carnet-conflit');
  await conflit.getByRole('button', { name: 'Garder les deux (fusionner)' }).click();
  await expect(page.getByRole('region', { name: /Conflit/ })).toHaveCount(0);
  await expect(page.locator('.bandeau-conflit')).toHaveCount(0);
  const note = page.locator('.page-note', { hasText: 'Question' });
  await expect(note).toContainText('Texte écrit sur le téléphone');
  await expect(note).toContainText('Texte écrit sur l’ordinateur');
  await expect(note.getByRole('button', { name: '#telephone' })).toBeVisible();
  await expect(note.getByRole('button', { name: '#ordinateur' })).toBeVisible();
});

test('téléphone 320 px : pas de défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await ouvrir(page, {}, '#/carnet');
  await expect(page.getByRole('heading', { level: 1, name: 'Carnet' })).toBeVisible();
  await ecrire(page, { titre: 'Note très longue pour vérifier le retour à la ligne sur petit écran', texte: 'ひらがなとカタカナ、漢字も含む長い文章をここに書いて、画面の幅を超えないことを確かめる。', etiquettes: 'long' });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'carnet-320');
});

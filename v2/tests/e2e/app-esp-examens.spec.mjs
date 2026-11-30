// Examens (#/examens) : une feuille par niveau, honnêteté sur ce que valent les épreuves, historique et courbe reconstitués du journal,
// liens vers les examens et le positionnement, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPT = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPT) { mkdirSync(CAPT, { recursive: true }); await page.screenshot({ path: `${CAPT}/${nom}.png`, fullPage: true }); } };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

test('page d’entrée : cinq niveaux, positionnement, texte honnête, aucune certification, axe jour et nuit, 320 px', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/examens');
  await expect(page.getByRole('heading', { level: 1, name: 'Examens' })).toBeVisible();
  await expect(page.locator('.ex-feuille')).toHaveCount(6);
  for (const n of ['N5', 'N4', 'N3', 'N2', 'N1']) await expect(page.getByRole('heading', { level: 2, name: `Niveau ${n}` })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ce que valent ces examens' })).toBeVisible();
  const texte = await page.locator('.ex-honnete').innerText();
  expect(texte).toMatch(/aucune certification/); expect(texte).toMatch(/estimé/);
  await expect(page.getByRole('link', { name: 'Faire le point' })).toHaveAttribute('href', '#/positionnement');
  await expect(page.getByText('Aucun résultat pour l’instant.').first()).toBeVisible();
  await capture(page, 'examens-jour');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  await capture(page, 'examens-nuit');
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await capture(page, 'examens-320');
  expect(erreurs).toEqual([]);
});

test('le lien d’un niveau ouvre l’examen d’entraînement correspondant', async ({ page }) => {
  await ouvrir(page, {}, '#/examens');
  await expect(page.locator('.ex-feuille').first()).toBeVisible();
  const lien = page.getByRole('link', { name: 'Passer l’examen d’entraînement N5' });
  if (await lien.count()) { await lien.click(); await expect(page).toHaveURL(/#\/examen\/N5$/); }
  else await expect(page.getByText(/étude personnelle/).first()).toBeVisible();
});

test('historique et courbe : deux séries longues sur N5 reconstituées depuis le journal, relues après rechargement', async ({ page }) => {
  await ouvrir(page, {}, '#/examens');
  await page.evaluate(async () => {
    const { ctx, journal } = await window.kxApp;
    const { questionsDuParcours } = await import('/v2/src/ui/app/revision-banque.js');
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const items = questionsDuParcours(ctx).filter((q) => q.niveau === 'N5').slice(0, 20);
    const vrai = Date.now, base = vrai.call(Date) - 3 * 3600_000;
    try {
      for (const [k, debut] of [[0, base], [1, base + 2 * 3600_000]]) {
        let i = 0;
        for (const it of items) { Date.now = () => debut + i * 5000; i++; await enregistrerReponse(journal, it, { ok: k === 1 ? i % 4 !== 0 : i % 2 === 0 }); }
      }
    } finally { Date.now = vrai; }
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const feuille = page.locator('.ex-feuille', { has: page.getByRole('heading', { name: 'Niveau N5' }) });
  await expect(feuille.locator('.ex-dernier')).toContainText('Dernier résultat');
  await expect(feuille.locator('svg.ex-courbe')).toBeVisible();
  await expect(feuille.locator('svg.ex-courbe')).toHaveAttribute('aria-label', /Résultats N5 dans le temps : \d+ ?%, \d+ ?%/);
  await expect(feuille.locator('table.ex-histo tbody tr')).toHaveCount(2);
  await capture(page, 'examens-historique');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
});

test('aucun texte parasite en tête de page (pas de « null »)', async ({ page }) => {
  await ouvrir(page, {}, '#/examens');
  await expect(page.locator('.ex-feuille').first()).toBeVisible();
  expect(await page.locator('.vue-examens').innerText()).not.toMatch(/\bnull\b|undefined/);
});

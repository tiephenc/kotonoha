// Ludification « visible, sans punition » : pastille de niveau de l'en-tête, quêtes du jour de l'accueil, page « Quêtes et
// trophées » (niveau, série, trophées de maîtrise conservés), tout dérivé du journal ; accessibilité jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

test('XP, niveau, quêtes du jour, série et trophées dérivés du journal', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await page.locator('#bv-plus-tard').click({ timeout: 5000 }).catch(() => {});
  const pastille = page.locator('#btn-jeu');
  await expect(pastille).toContainText('Niv. 1');
  await expect(page.locator('#acc-quetes')).toContainText('Quêtes du jour');
  await expect(page.locator('#acc-quetes .jeu-quete')).toHaveCount(3);
  await expect(page.locator('#acc-quetes')).toContainText('Aucune série en cours');

  // 20 réponses (dont 5 fausses) et 20 minutes actives aujourd'hui ; un trophée déjà obtenu par le passé.
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const { newId } = await import('/v2/src/core/ids.js');
    const t = Date.now();
    await journal.record('session', newId('ku', 'ses', t), { start: t - 1800000, end: t, active: 1200000 });
    for (let i = 0; i < 20; i++) await enregistrerReponse(journal, { id: `vocab:jeu${i}`, type: 'qcm' }, { ok: i >= 5, ctx: 'pratique' });
    await journal.record('pref', 'jeu.trophee.mots-50', { v: true });
  });
  await expect(pastille).toContainText('Niv. 3'); // 260 à 340 XP : 200 de réponses, deux ou trois quêtes (niveau 3 dès 250)
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/');
  const carte = page.locator('#acc-quetes');
  await expect(carte.locator('[data-quete="reponses"]')).toHaveClass(/finie/);
  await expect(carte.locator('[data-quete="minutes"]')).toHaveClass(/finie/);
  await expect(carte).toContainText('Série de 1 jour');
  await expect(pastille).toContainText('1');

  await pastille.click();
  await expect(page).toHaveURL(/#\/quetes$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Quêtes et trophées' })).toBeVisible();
  await expect(page.locator('.vue-quetes')).toContainText('Niveau 3');
  await expect(page.locator('.jeu-chiffres')).toContainText('Meilleure série');
  await expect(page.locator('.jeu-trophee')).toHaveCount(13);
  // Obtenu auparavant puis oublié (aucun mot consolidé aujourd'hui) : il reste acquis.
  await expect(page.locator('[data-trophee="mots-50"]')).toHaveClass(/obtenu/);
  await expect(page.locator('[data-trophee="lecon-1"]')).not.toHaveClass(/obtenu/);
  await expect(page.locator('[data-trophee="lecon-1"]')).toContainText('0 sur 1');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

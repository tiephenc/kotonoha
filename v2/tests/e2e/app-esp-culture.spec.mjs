// CULTURE : éphéméride (koyomi) du jour et de la semaine, jours fériés, sekki, sources, page détachable, axe jour/nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHOTS = process.env.KX_CAPTURES || '';
const capt = async (page, nom) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}.png`, fullPage: true }); };
// 20 mars 2026 : équinoxe de printemps (春分の日), un vendredi.
const FIXE = '2026-03-20T09:00:00+09:00';
const ouvrirCulture = async (page) => { await page.clock.setFixedTime(new Date(FIXE)); await ouvrir(page, {}, '#/culture'); };

test('culture : feuille du jour, semaine, saison, sources', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirCulture(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le Japon au fil de l’année');
  const f = page.locator('.cu-courante .cu-feuille');
  await expect(f).toHaveAttribute('data-jour', '2026-03-20');
  await expect(f).toHaveClass(/cu-rouge/);
  await expect(f).toContainText('春分');
  await expect(page.locator('.cu-jours li')).toHaveCount(7);
  await expect(page.locator('.cu-j-auj')).toContainText('aujourd’hui');
  await expect(page.locator('.cu-saison')).toContainText('春分');
  await expect(page.locator('.cu-sources a[href^="https://"]').first()).toBeVisible();
  await expect(page.locator('.cu-sources')).toContainText('mises à jour');
  await capt(page, 'culture-jour');
  expect(erreurs).toEqual([]);
});

test('culture : arracher la page montre le prochain évènement, puis revenir', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrirCulture(page);
  await expect(page.locator('.cu-page')).toContainText('Page 1 sur');
  await expect(page.locator('#cu-prec')).toBeDisabled();
  await page.locator('#cu-suiv').click();
  await expect(page.locator('.cu-page')).toContainText('Page 2 sur');
  const jour = await page.locator('.cu-courante .cu-feuille').getAttribute('data-jour');
  expect(jour > '2026-03-20').toBe(true);
  await expect(page.locator('.cu-courante .cu-evt-nom')).toBeVisible();
  await page.locator('#cu-prec').click();
  await expect(page.locator('.cu-courante .cu-feuille')).toHaveAttribute('data-jour', '2026-03-20');
});

test('culture : listes dépliables (année, 24 sekki)', async ({ page }) => {
  await ouvrirCulture(page);
  await page.getByText('Tout ce qui vient dans l’année').click();
  expect(await page.locator('.cu-annee li').count()).toBeGreaterThan(10);
  await page.getByText(/Les vingt-quatre périodes solaires/).click();
  await expect(page.locator('.cu-sekki-liste li')).toHaveCount(24);
  await expect(page.locator('.cu-sekki-cour')).toHaveCount(1);
});

test('culture : année hors plage annoncée honnêtement', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2100-06-01T09:00:00+09:00'));
  await ouvrir(page, {}, '#/culture');
  await expect(page.locator('.chapeau')).toContainText('hors de cette plage');
});

for (const theme of ['jour', 'nuit']) {
  test(`culture : axe sans violation (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    await ouvrirCulture(page);
    if (theme === 'nuit') await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    await page.getByText('Tout ce qui vient dans l’année').click();
    await page.getByText(/Les vingt-quatre périodes solaires/).click();
    expect(await axe(page)).toEqual([]);
    await capt(page, `culture-${theme}`);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/v2/index.html#/culture');
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await capt(page, `culture-320-${theme}`);
  });
}

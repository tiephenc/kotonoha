// KAMON : coffret de 24 emblèmes, obtention dérivée du journal, fiches (faits / traditions / légendes), licences, axe jour/nuit, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHOTS = process.env.KX_CAPTURES || '';
const capt = async (page, nom) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}.png`, fullPage: true }); };
const repondre = (page, n) => page.evaluate(async (n) => {
  const { journal } = await window.kxApp;
  const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
  for (let i = 0; i < n; i++) await enregistrerReponse(journal, { id: 'vocab:kamon-test-' + Date.now() + '-' + i }, { ok: true });
}, n);
const recharger = async (page, hash) => { await page.goto('/v2/index.html' + hash); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); };

test('kamon : 24 casiers, aucun obtenu au départ, conditions annoncées, licences mentionnées', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kamon');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Collection de kamon');
  await expect(page.locator('.km-casier')).toHaveCount(24);
  await expect(page.locator('.km-casier svg').first()).toBeVisible();
  await expect(page.locator('#km-nb')).toHaveText('0');
  await expect(page.locator('.km-avenir')).toHaveCount(24);
  await expect(page.locator('[data-kamon="tomoe"]')).toContainText('À venir');
  await expect(page.locator('.km-licence')).toContainText('CC BY-SA');
  await expect(page.locator('.km-legende')).toContainText('Légende');
  await capt(page, 'kamon-collection');
  expect(erreurs).toEqual([]);
});

test('kamon : l’obtention est dérivée du journal (réponses, leçon marquée) et persiste', async ({ page }) => {
  await ouvrir(page, {}, '#/kamon');
  await repondre(page, 100);
  await page.evaluate(async () => { const { journal } = await window.kxApp; const { marquerEtude } = await import('/v2/src/app/etude.js'); await marquerEtude(journal, 1, null, true); });
  await recharger(page, '#/kamon');
  await expect(page.locator('[data-kamon="tomoe"]')).toHaveClass(/km-obtenu/);
  await expect(page.locator('[data-kamon="katabami"]')).toHaveClass(/km-obtenu/);
  await expect(page.locator('#km-nb')).toHaveText('2');
  await expect(page.locator('[data-kamon="kaji"]')).toHaveClass(/km-avenir/);
  const stock = await page.evaluate(async () => { const { journal } = await window.kxApp; return [...new Set(journal.ops.map((o) => o.type))].sort(); });
  expect(stock).not.toContain('kamon');   // aucun compteur d'obtention stocké
});

test('kamon : fiche détaillée, sources, genres distingués, navigation, « nouveau » mémorisé', async ({ page }) => {
  await ouvrir(page, {}, '#/kamon');
  await repondre(page, 100);
  await recharger(page, '#/kamon/tomoe');
  const fiche = page.locator('.km-fiche');
  await expect(fiche.getByRole('heading', { level: 1 })).toContainText('巴');
  await expect(fiche).toHaveClass(/km-obtenu/);
  await expect(fiche.locator('.km-tag').first()).toBeVisible();
  await expect(fiche.locator('.km-sources a').first()).toHaveAttribute('href', /^https:\/\//);
  await expect(fiche.locator('.km-vitrine')).toContainText(/Commons|CC|domaine public|KOTONOHA/);
  await capt(page, 'kamon-fiche');
  await fiche.getByRole('link', { name: /Suivant/ }).click();
  await expect(page).toHaveURL(/#\/kamon\/hikiryo$/);
  await expect(page.locator('.km-fiche')).toHaveClass(/km-avenir/);
  await expect(page.locator('.km-statut-avenir')).toContainText('Enregistrer');
  await page.goto('/v2/index.html#/kamon/inconnu');
  await expect(page.locator('.km-casier')).toHaveCount(24);
  await page.goto('/v2/index.html#/kamon');
  await expect(page.locator('[data-kamon="tomoe"] .km-etat')).toHaveText('Obtenu');   // déjà vu : plus « nouveau »
});

test('kamon : dates d’origine facultatives (fonction pure)', async ({ page }) => {
  await ouvrir(page, {}, '#/kamon');
  const r = await page.evaluate(async () => {
    const m = await import('/v2/src/ui/app/espaces/voyage/kamon-regles.js');
    const base = [{ id: 'a', obtenu: true }, { id: 'b', obtenu: false }];
    return { sans: m.appliquerDatesOrigine(base, null), avec: m.appliquerDatesOrigine(base, [{ id: 'a', t: 1700000000000 }]) };
  });
  expect(r.sans).toEqual([{ id: 'a', obtenu: true }, { id: 'b', obtenu: false }]);
  expect(r.avec[1].obtenu).toBe(false);
});

for (const theme of ['jour', 'nuit']) {
  test(`kamon : axe sans violation (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    await ouvrir(page, {}, '#/kamon');
    await repondre(page, 120);
    await recharger(page, '#/kamon');
    if (theme === 'nuit') await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    await expect(page.locator('.km-casier')).toHaveCount(24);
    expect(await axe(page)).toEqual([]);
    await capt(page, `kamon-${theme}`);
    await page.goto('/v2/index.html#/kamon/tomoe');
    if (theme === 'nuit') await page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
    expect(await axe(page)).toEqual([]);
    await capt(page, `kamon-fiche-${theme}`);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/v2/index.html#/kamon');
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await capt(page, `kamon-320-${theme}`);
    await page.goto('/v2/index.html#/kamon/tomoe');
    expect(await sansDefilementHorizontal(page)).toBe(true);
  });
}

test('kamon : clavier (casier puis fiche)', async ({ page }) => {
  await ouvrir(page, {}, '#/kamon');
  await page.locator('[data-kamon="katabami"] a').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/kamon\/katabami$/);
  await expect(page.getByRole('link', { name: /Retour au coffret/ })).toBeVisible();
});

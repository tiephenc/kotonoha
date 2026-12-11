// HISTOIRE DU JAPON : illustration de chaque époque sur la carte des époques (image chargée, légende, crédit, axe, 320 px).
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const EPOQUES = ['prehistoire', 'yayoi', 'kofun', 'asuka', 'nara', 'heian', 'kamakura', 'muromachi', 'sengoku', 'edo', 'meiji', 'guerres', 'contemporain'];

test('histoire : l’image de chaque époque se charge, avec légende, auteur et source', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire/carte/prehistoire');
  for (const id of EPOQUES) {
    await page.goto(page.url().split('#')[0] + `#/histoire/carte/${id}`);
    const fig = page.locator('.hi-illustration');
    await expect(fig).toHaveCount(1);
    const img = fig.locator('img');
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0), { message: `image ${id}` }).toBe(true);
    expect(await img.getAttribute('alt')).toMatch(/\S{3,}/);
    await expect(img).toHaveAttribute('loading', 'lazy');
    await expect(img).toHaveAttribute('width', /^\d+$/);
    await expect(img).toHaveAttribute('height', /^\d+$/);
    const legende = fig.locator('figcaption');
    await expect(legende).toContainText('Source : Wikimedia Commons');
    const lien = legende.locator('a');
    expect(await lien.getAttribute('href')).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(await lien.getAttribute('rel')).toContain('noopener');
  }
  expect(erreurs).toEqual([]);
});

for (const theme of ['jour', 'nuit']) {
  test(`histoire : époque illustrée, axe sans violation (${theme}), 320 et 390 px sans défilement horizontal`, async ({ page }) => {
    await ouvrir(page, {}, '#/histoire/carte/edo');
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await expect(page.locator('.hi-illustration img')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    for (const largeur of [320, 390]) {
      await page.setViewportSize({ width: largeur, height: 760 });
      expect(await sansDefilementHorizontal(page)).toBe(true);
      const boite = await page.locator('.hi-illustration img').boundingBox();
      expect(boite.width).toBeLessThanOrEqual(largeur);
    }
  });
}

// Les chapitres (là où on lit l'histoire) montrent aussi l'image de leur époque, sous le titre ; « lire » (méthode) n'en a pas.
test('histoire : chaque chapitre d’une époque illustrée montre son image sous le titre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire');
  const { avec, sans } = await page.evaluate(async () => {
    const { CHAPITRES } = await import('/src/ui/app/espaces/histoire/donnees.js');
    const { EPOQUE_DU_CHAPITRE } = await import('/src/ui/app/espaces/histoire/epoques.js');
    const { IMAGES } = await import('/src/ui/app/espaces/histoire/images.js');
    const a = CHAPITRES.filter((c) => IMAGES[EPOQUE_DU_CHAPITRE[c.id]]).map((c) => c.id);
    return { avec: a, sans: CHAPITRES.map((c) => c.id).filter((id) => !a.includes(id)) };
  });
  expect(avec.length).toBeGreaterThan(25);
  for (const id of avec) {
    await page.goto(page.url().split('#')[0] + `#/histoire/${id}`);
    const fig = page.locator('.hi-tete-chap + .hi-illustration');
    await expect(fig, id).toHaveCount(1);
    const img = fig.locator('img');
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0), { message: `image du chapitre ${id}` }).toBe(true);
    await expect(fig.locator('figcaption a')).toHaveAttribute('href', /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
  for (const id of sans) {
    await page.goto(page.url().split('#')[0] + `#/histoire/${id}`);
    await expect(page.locator('.hi-tete-chap')).toHaveCount(1);
    await expect(page.locator('.hi-illustration')).toHaveCount(0);
  }
  expect(erreurs).toEqual([]);
});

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

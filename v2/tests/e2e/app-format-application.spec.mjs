// FORMAT APPLICATION : barre d'onglets en bas sur écran tactile (téléphone en paysage, tablette), barre basse en paysage, en-tête classique à la souris ; manifeste (raccourcis, icônes) et icônes servies.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const SHOTS = process.env.KX_CAPTURES || '';
const capt = async (page, nom) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${nom}.png` }); };
const barre = (page) => page.locator('.entete nav:not(.sous-nav)');
const boite = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { haut: r.top, hauteur: r.height, bas: r.bottom, fixe: getComputedStyle(e).position === 'fixed' }; });

test.describe('téléphone en paysage (tactile)', () => {
  test.use({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  test('onglets en barre basse, en-tête compact, aucun débordement', async ({ page }) => {
    await ouvrir(page, {}, '#/lecon/211');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const b = await boite(barre(page));
    expect(b.fixe).toBe(true);
    expect(b.hauteur).toBeLessThanOrEqual(50);
    expect(Math.round(b.bas)).toBe(412);
    const entete = await boite(page.locator('.entete'));
    expect(entete.hauteur).toBeLessThanOrEqual(130);
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await capt(page, 'app-paysage');
  });
});

test.describe('tablette tactile en portrait', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  test('onglets en barre basse sur une ligne, axe sans violation', async ({ page }) => {
    await ouvrir(page, {}, '#/');
    const b = await boite(barre(page));
    expect(b.fixe).toBe(true);
    expect(b.hauteur).toBeLessThanOrEqual(70);
    expect(Math.round(b.bas)).toBe(1180);
    expect(await sansDefilementHorizontal(page)).toBe(true);
    expect(await axe(page)).toEqual([]);
    await capt(page, 'app-tablette');
  });
});

test('à la souris, en-tête classique (onglets en haut, pas en barre fixe)', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'à la souris seulement');
  await page.setViewportSize({ width: 1280, height: 800 });
  await ouvrir(page, {}, '#/');
  expect((await boite(barre(page))).fixe).toBe(false);
});

test('fenêtre moyenne à la souris (1 024 px) : en-tête sur une seule ligne, sans débordement', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'à la souris seulement');
  await page.setViewportSize({ width: 1024, height: 700 });
  await ouvrir(page, {}, '#/parcours');
  expect((await boite(barre(page))).fixe).toBe(false);
  expect((await boite(page.locator('.entete-rangee'))).hauteur).toBeLessThanOrEqual(80);
  expect(await sansDefilementHorizontal(page)).toBe(true);
});

test('manifeste : raccourcis dans la portée, icônes servies en PNG', async ({ page, request }) => {
  await ouvrir(page, {}, '#/');
  const base = page.url().split('#')[0].replace(/index\.html$/, '');
  const m = await (await request.get(`${base}manifest.webmanifest`)).json();
  expect(m.shortcuts.map((s) => s.url)).toEqual(['./#/', './#/revision', './#/vocab', './#/histoire']);
  for (const i of [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)]) {
    const r = await request.get(base + i.src);
    expect(r.status(), i.src).toBe(200);
    expect(r.headers()['content-type']).toContain('image/png');
  }
  expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
});

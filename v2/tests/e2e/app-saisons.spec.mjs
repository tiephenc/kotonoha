// Palettes des saisons (automne, été, printemps, hiver) et classique : choix dans les Réglages (préférence du journal, reprise avant
// le premier rendu), et accessibilité axe-core (WCAG 2.2 AA) des pages principales dans chaque saison, de jour et de nuit.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const SAISONS = ['automne', 'ete', 'printemps', 'hiver'];
const PAGES = ['#/', '#/quetes', '#/fiches', '#/vocab', '#/parcours', '#/maitrise', '#/reglages'];
const regler = (page, sujet, v) => page.evaluate(async ([s, x]) => { const { journal } = await window.kxApp; await journal.record('pref', s, { v: x }); }, [sujet, v]);

test('choix de la saison dans les Réglages : appliqué, enregistré, repris au rechargement ; classique sans saison', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  // Le thème par défaut suit l'heure : midi, pour que les couleurs attendues soient celles du jour quelle que soit l'heure du test.
  await page.clock.setFixedTime(new Date(2026, 6, 15, 12, 0, 0));
  await ouvrir(page, {}, '#/reglages');
  const html = page.locator('html');
  // Par défaut : selon la date (décembre à février : hiver, etc.).
  await expect(page.locator('#reg-saison-auto')).toBeChecked();
  const attendue = await page.evaluate(() => { const m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? 'printemps' : m >= 6 && m <= 8 ? 'ete' : m >= 9 && m <= 11 ? 'automne' : 'hiver'; });
  await expect(html).toHaveAttribute('data-saison', attendue);
  await page.locator('label[for="reg-saison-ete"]').click();
  await expect(html).toHaveAttribute('data-saison', 'ete');
  await expect(page.locator('[role="status"]').filter({ hasText: 'Couleurs' }).first()).toBeAttached();
  await page.reload();
  await expect(html).toHaveAttribute('data-saison', 'ete'); // posé avant le premier rendu (theme-tot.js), puis confirmé par le journal
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#reg-saison-ete')).toBeChecked();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-action').trim())).toBe('#772F1A');
  await page.locator('label[for="reg-saison-classique"]').click();
  await expect(html).not.toHaveAttribute('data-saison', /.+/);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--garance-pan').trim())).toBe('#A3302A');
  // Thème par défaut : selon l'heure.
  await expect(html).toHaveAttribute('data-theme-pref', 'heure');
  expect(erreurs).toEqual([]);
});

for (const saison of SAISONS) {
  test(`accessibilité des pages principales, ${saison}, jour et nuit`, async ({ page }) => {
    test.setTimeout(240_000);
    await ouvrir(page, {}, '#/');
    await page.locator('#bv-plus-tard').click({ timeout: 5000 }).catch(() => {});
    await regler(page, 'affichage.saison', saison);
    for (const theme of ['jour', 'nuit']) {
      await regler(page, 'affichage.theme', theme);
      for (const p of PAGES) {
        await page.goto('about:blank');
        await ouvrir(page, {}, p);
        await expect(page.locator('html')).toHaveAttribute('data-saison', saison);
        if (theme === 'nuit') await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
        else await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
        await page.waitForTimeout(600);
        expect(await axe(page), `${saison} ${theme} ${p}`).toEqual([]);
      }
    }
  });
}

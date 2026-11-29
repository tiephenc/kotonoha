// À propos (#/apropos) : contenu, mentions légales, crédits et licences obligatoires, ancres, accessibilité.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('à propos : mentions, confidentialité, licences JMdict et KanjiVG, soutien, ancres', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/apropos');
  await expect(page.getByRole('heading', { level: 1, name: 'À propos de KOTONOHA' })).toBeVisible();
  const v = page.locator('.vue-apropos');
  await expect(v).toContainText('CC BY-SA 4.0');
  await expect(v).toContainText('KanjiVG');
  await expect(v).toContainText('CC BY-SA 3.0');
  await expect(v).toContainText('n’est affilié ni à la Japan Foundation');
  await expect(v.getByRole('link', { name: /Soutenir sur Ko-fi/ })).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('#sous-nav a[aria-current="page"]')).toHaveText('À propos');
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await page.evaluate(() => { location.hash = '#/apropos/mentions'; });
  await expect(page.getByRole('heading', { name: 'Mentions légales' })).toBeFocused();
  expect(erreurs).toEqual([]);
});

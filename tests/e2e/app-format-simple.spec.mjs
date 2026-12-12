// FORMAT SIMPLIFIÉ : au format application, l'apprenant choisit entre « simplifié » (quatre onglets, accueil centré sur la séance du
// jour) et « complet ». Le choix est une préférence du journal ; il survit au rechargement, se change dans les Réglages et n'agit
// jamais sur grand écran.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const ongletsVisibles = (page) => page.locator('#nav-principale li:not([hidden]) a');

test.describe('téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('choix proposé à l’accueil, format simplifié appliqué puis conservé', async ({ page }) => {
    await ouvrir(page, {}, '#/');
    const carte = page.locator('#acc-format');
    await expect(carte).toBeVisible();
    await expect(ongletsVisibles(page)).toHaveCount(6);
    await page.locator('#acc-format-simplifie').click();
    await expect(page.locator('html')).toHaveAttribute('data-format', 'simplifie');
    await expect(page.locator('.accueil-simple')).toBeVisible();
    await expect(page.locator('#acc-format')).toBeHidden();
    await expect(ongletsVisibles(page)).toHaveText(['Aujourd’hui', 'Apprendre', 'Pratiquer', 'Profil']);
    await expect(page.locator('.accueil-tete')).toHaveCount(0);
    await expect(page.locator('#acc-jour-lecon')).toBeVisible();
    await expect(page.locator('#sous-nav')).toBeHidden(); // une seule rubrique dans « Aujourd'hui »
    expect(await sansDefilementHorizontal(page)).toBe(true);
    expect(await axe(page)).toEqual([]);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    await expect(page.locator('html')).toHaveAttribute('data-format', 'simplifie');
    await expect(page.locator('#acc-format')).toBeHidden();
  });

  test('rubriques essentielles, retour au format complet dans les Réglages', async ({ page }) => {
    await ouvrir(page, {}, '#/reglages');
    await page.locator('label[for="reg-format-simplifie"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-format', 'simplifie');
    await expect(page.locator('#sous-nav a')).toHaveText(['Profil', 'Progrès', 'Réglages']);
    await page.goto('/index.html#/parcours');
    await expect(page.locator('#sous-nav a')).toHaveText(['Parcours', 'Fiches', 'Kana', 'Vocabulaire', 'Kanji', 'Lire']);
    // Un espace hors du format simplifié reste ouvert par son adresse.
    await page.goto('/index.html#/voyage');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goto('/index.html#/reglages');
    await page.locator('label[for="reg-format-complet"]').click();
    await expect(page.locator('html')).not.toHaveAttribute('data-format', /./);
    await expect(ongletsVisibles(page)).toHaveCount(6);
    await page.goto('/index.html#/');
    await expect(page.locator('.accueil-tete')).toBeVisible();
    await expect(page.locator('#acc-format')).toBeHidden(); // le choix « complet » est un choix fait
  });
});

test('grand écran à la souris : ni choix proposé, ni format simplifié', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'à la souris seulement');
  await page.setViewportSize({ width: 1280, height: 800 });
  await ouvrir(page, {}, '#/reglages');
  await page.locator('label[for="reg-format-simplifie"]').click();
  await page.waitForTimeout(400);
  await expect(page.locator('html')).not.toHaveAttribute('data-format', /./);
  await page.goto('/index.html#/');
  await expect(page.locator('.accueil-tete')).toBeVisible();
  await expect(page.locator('#acc-format')).toBeHidden();
  await expect(ongletsVisibles(page)).toHaveCount(6);
});

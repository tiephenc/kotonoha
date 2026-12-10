// HISTOIRE DU JAPON : sommaire, chapitre, renvoi vers un point discuté, navigation, chapitre inconnu, axe, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('histoire : sommaire puis chapitre, renvoi vers un point discuté, chapitre suivant', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
  await expect(page.locator('.hi-lien')).toHaveCount(32);
  await expect(page.locator('.hi-legende').first()).toContainText('◇');
  await page.locator('.hi-lien', { hasText: 'Kamakura, le premier gouvernement guerrier' }).click();
  await expect(page).toHaveURL(/#\/histoire\/kamakura$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kamakura, le premier gouvernement guerrier');
  await expect(page).toHaveTitle(/Histoire · KOTONOHA$/);
  await expect(page.locator('.hi-vocab ruby').first()).toBeVisible();
  await expect(page.locator('.hi-ecouter').first()).toHaveAccessibleName('Écouter ばくふ');
  await page.locator('.hi-renvoi').first().click();
  await expect(page.locator('#hi-note-1')).toBeFocused();
  await page.locator('.hi-suite a[rel="next"]').click();
  await expect(page).toHaveURL(/#\/histoire\/mongols$/);
  expect(erreurs).toEqual([]);
});

test('histoire : chapitre inconnu', async ({ page }) => {
  await ouvrir(page, {}, '#/histoire/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chapitre introuvable');
});

for (const theme of ['jour', 'nuit']) {
  test(`histoire : axe sans violation (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    await ouvrir(page, {}, '#/histoire/guerre');
    const nuit = () => page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await nuit();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await sansDefilementHorizontal(page)).toBe(true);
    await page.goto('#/histoire'.replace(/^/, page.url().split('#')[0]));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
    await nuit();
    expect(await axe(page)).toEqual([]);
    expect(await sansDefilementHorizontal(page)).toBe(true);
  });
}

test('histoire : portes du sommaire, chapitre relié à ses fiches et à la carte de son époque', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire');
  await expect(page.locator('.hi-porte')).toHaveCount(4);
  await page.locator('.hi-porte', { hasText: 'Personnages' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Personnages');
  await page.locator('.hi-fiche-lien', { hasText: 'Minamoto no Yoritomo' }).click();
  await expect(page).toHaveURL(/#\/histoire\/personnage\/minamoto-yoritomo$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minamoto no Yoritomo');
  await expect(page.locator('.hi-epoque ruby').first()).toBeVisible();
  await expect(page.locator('.hi-autour .hi-puce', { hasText: 'Kamakura' }).first()).toBeVisible();
  await page.goto(page.url().split('#')[0] + '#/histoire/kamakura');
  await expect(page.locator('.hi-autour')).toContainText('Minamoto no Yoritomo'); // lien réciproque
  await page.locator('.hi-vers-carte').click();
  await expect(page).toHaveURL(/#\/histoire\/carte\/kamakura$/);
  expect(erreurs).toEqual([]);
});

test('histoire : carte des époques — frise, flèches, choix d’un lieu, adresse partageable', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/histoire/carte/heian');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Carte des époques');
  await expect(page.locator('.hi-frise-ep[aria-pressed="true"]')).toContainText('Heian');
  await expect(page.locator('.hc-carte .hc-capitale')).toHaveCount(1);
  const n = await page.locator('.hi-lieu').count();
  expect(n).toBeGreaterThanOrEqual(3);
  expect(await page.locator('.hc-pastille').count()).toBe(n);
  await page.locator('.hi-lieu', { hasText: 'Kyōto' }).click();
  await expect(page.locator('.hi-detail h3')).toContainText('Kyōto');
  await expect(page).toHaveURL(/#\/histoire\/carte\/heian\/kyoto$/);
  await expect(page.locator('.hc-sel')).toHaveCount(1);
  await page.getByRole('button', { name: 'Époque suivante' }).click();
  await expect(page.locator('.hi-frise-ep[aria-pressed="true"]')).toContainText('Kamakura');
  await expect(page).toHaveURL(/#\/histoire\/carte\/kamakura$/);
  await page.locator('.hi-frise-ep', { hasText: 'Edo' }).click();
  await expect(page.locator('.hi-ep-titre')).toContainText('Edo');
  await page.locator('.hc-pastille').first().click(); // la carte elle-même est cliquable
  await expect(page.locator('.hi-detail .btn')).toBeVisible();
  await page.locator('.hi-detail .btn').click();
  await expect(page).toHaveURL(/#\/histoire\/lieu\//);
  await expect(page.locator('.hi-situer .hc-carte')).toBeVisible();
  await expect(page.locator('.hi-epoques-lieu dt').first()).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('histoire : fiche ou époque inconnue', async ({ page }) => {
  await ouvrir(page, {}, '#/histoire/personnage/inconnu');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fiche introuvable');
  await page.goto(page.url().split('#')[0] + '#/histoire/carte/inconnue');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Époque introuvable');
});

for (const theme of ['jour', 'nuit']) {
  test(`histoire : carte, fiches et index sans violation axe (${theme}), 320 px sans défilement horizontal`, async ({ page }) => {
    for (const h of ['#/histoire/carte/sengoku/osaka', '#/histoire/recit/inari', '#/histoire/lieu/itsukushima', '#/histoire/lieux']) {
      await ouvrir(page, {}, h);
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await axe(page), h).toEqual([]);
      await page.setViewportSize({ width: 320, height: 700 });
      expect(await sansDefilementHorizontal(page), h).toBe(true);
      await page.setViewportSize({ width: 1280, height: 800 });
    }
  });
}

test('leçon : « Prolonger la leçon » propose les fiches Histoire des lieux cités', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/3');
  const lien = page.locator('#s-prolonger [data-histoire="kyoto"] a');
  await expect(lien).toHaveAttribute('href', '#/histoire/lieu/kyoto');
  await expect(lien).toContainText('Histoire du Japon');
  await lien.click();
  await expect(page).toHaveURL(/#\/histoire\/lieu\/kyoto$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kyōto');
  expect(erreurs).toEqual([]);
});

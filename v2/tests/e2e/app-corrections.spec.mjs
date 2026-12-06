// Corrections de contenu autorisées (C-0001 à C-0020) : le texte corrigé est servi dans la leçon avec la mention « corrigé (C-00xx) », sans mention de contrôle.
import { test, expect } from '@playwright/test';
import { ouvrir, axe } from '../lib/app-aide.mjs';

test('leçon 58 : la réplique corrigée 「帰ったら渡そう」 est affichée', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/58');
  const ecoute = page.locator('#s-listen');
  await ecoute.getByText('Afficher la transcription').click();
  const transcription = ecoute.locator('.dialogue');
  await expect(transcription).toContainText('帰(かえ)ったら渡(わた)そうと思(おも)って');
  await expect(transcription).not.toContainText('帰(かえ)る際(さい)に渡');
  await expect(ecoute).toContainText('corrigé (C-0010)');
  await expect(ecoute).not.toContainText(/contrôle|relecture/);
  expect(await axe(page)).toEqual([]);
});

test('leçon 59 : l’exemple corrigé (C-0016) est servi', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/59');
  const ex = page.locator('#s-grammar li').filter({ hasText: "À partir de 18 h, il devient difficile d'obtenir la ligne." });
  await expect(ex).toHaveCount(1);
  await expect(ex).toContainText('corrigé (C-0016)');
  await expect(page.locator('#s-grammar')).not.toContainText('souvent saturées');
});

test('leçon 56 : la nuance corrigée (C-0009) est affichée', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/56');
  await expect(page.locator('#s-nuance')).toContainText('on préfère');
  await expect(page.locator('#s-nuance')).toContainText('corrigé (C-0009)');
});

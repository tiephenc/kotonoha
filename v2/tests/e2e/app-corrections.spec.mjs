// Corrections de contenu autorisées (C-0001 à C-0020) : le texte corrigé est servi dans la leçon, avec la mention « corrigé ».
import { test, expect } from '@playwright/test';
import { ouvrir, axe } from '../lib/app-aide.mjs';

test('leçon 58 : la réplique corrigée 「帰ったら渡そう」 est affichée avec la mention « corrigé (C-0010) »', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/58');
  const ecoute = page.locator('#s-listen');
  await ecoute.getByText('Afficher la transcription').click();
  const transcription = ecoute.locator('.dialogue');
  await expect(transcription).toContainText('帰(かえ)ったら渡(わた)そうと思(おも)って');
  await expect(transcription).not.toContainText('帰(かえ)る際(さい)に渡');
  await expect(ecoute).toContainText('corrigé (C-0010)');
  // lot N3-L1 servi : l'écoute corrigée est recontrôlée (apresCorrection), elle porte son contrôle et non « à recontrôler »
  await expect(ecoute).toContainText('contrôle par IA (AC-0, AC-1, AC-2, AC-3, AC-4), sans relecture humaine : conforme');
  await expect(ecoute).not.toContainText('à recontrôler après correction');
  expect(await axe(page)).toEqual([]);
});

test('leçon 59 : l’exemple corrigé (C-0016) porte la mention « corrigé » ; un exemple non corrigé ne la porte pas', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/59');
  const ex = page.locator('#s-grammar li').filter({ hasText: "À partir de 18 h, il devient difficile d'obtenir la ligne." });
  await expect(ex).toHaveCount(1);
  await expect(ex).toContainText('corrigé (C-0016)');
  await expect(page.locator('#s-grammar')).not.toContainText('souvent saturées');
});

test('leçon 56 : la nuance corrigée (C-0009) est affichée avec sa mention', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/56');
  await expect(page.locator('#s-nuance')).toContainText('on préfère');
  await expect(page.locator('#s-nuance')).toContainText('corrigé (C-0009)');
});

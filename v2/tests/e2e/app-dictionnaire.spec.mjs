// Lecture avec dictionnaire : activation sur demande, mots reconnus en boutons, fiche du sens (forme du dictionnaire,
// source, sens anglais signalé), clavier (Échap rend le focus), mémorisation, mention de licence, accessibilité ; absent
// des examens (les supports de question restent du texte simple).
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole, axe } from '../lib/app-aide.mjs';

const sectionLecture = (page) => page.locator('.section').filter({ has: page.getByRole('heading', { level: 2, name: 'Lecture', exact: true }) });

test('leçon 1 : dictionnaire activé, sens d’un mot conjugué, fermeture au clavier, mémorisé après rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/1');
  const sec = sectionLecture(page);
  await expect(sec.locator('button.mot')).toHaveCount(0); // rien n'est chargé avant la demande
  await sec.getByRole('button', { name: 'Activer le dictionnaire' }).click();
  await expect(sec.getByRole('status').filter({ hasText: 'Dictionnaire actif' })).toBeVisible();
  const n = await sec.locator('button.mot').count();
  expect(n).toBeGreaterThan(20);
  // texte inchangé : mêmes caractères, furigana compris
  const avant = await sec.locator('.lecture-texte').allInnerTexts();
  expect(avant.join('')).toContain('毎朝');
  // un verbe poli : forme du dictionnaire et sens français (vocabulaire des leçons)
  const mot = sec.locator('button.mot', { hasText: '帰' }).first();
  await mot.click();
  await expect(mot).toHaveAttribute('aria-expanded', 'true');
  const fiche = sec.getByRole('region', { name: 'Sens du mot' });
  await expect(fiche).toBeVisible();
  await expect(fiche).toContainText('forme du dictionnaire');
  await expect(fiche).toContainText('帰る');
  await expect(fiche).toContainText('rentrer');
  // un mot courant absent des leçons : sens anglais signalé comme tel, balisé lang="en"
  await sec.locator('button.mot', { hasText: '会社' }).first().click();
  await expect(fiche).toContainText('sens anglais');
  await expect(fiche.locator('[lang="en"]').first()).toBeVisible();
  await expect(sec.getByText('Sens anglais : JMdict', { exact: false })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // clavier : Échap ferme la fiche et rend le focus au mot
  const mot2 = sec.locator('button.mot', { hasText: '会社' }).first();
  await mot2.focus();
  await page.keyboard.press('Escape');
  await expect(fiche).toBeHidden();
  await expect(mot2).toBeFocused();
  await expect(mot2).toHaveAttribute('aria-expanded', 'false');
  // mémorisé : actif dès l'ouverture suivante
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(sectionLecture(page).locator('button.mot').first()).toBeVisible();
  await sectionLecture(page).getByRole('button', { name: 'Désactiver le dictionnaire' }).click();
  await expect(sectionLecture(page).locator('button.mot')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('furigana masqués : le dictionnaire fonctionne et les lectures restent masquées dans le texte', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('switch', { name: 'Afficher les furigana' }).click();
  await page.evaluate(() => { location.hash = '#/lecon/1'; });
  const sec = sectionLecture(page);
  await sec.getByRole('button', { name: 'Activer le dictionnaire' }).click();
  await expect(sec.locator('button.mot').first()).toBeVisible();
  const rt = sec.locator('.lecture-texte rt').first();
  await expect(rt).toBeHidden();
});

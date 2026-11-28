// Cycle de finalisation : défauts relevés par l'audit fonctionnel (valeur visible des barres, leçon marquée en bloc,
// onglets de niveau, « Parcours » qui suit le niveau commencé, message des révisions après une série).
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole } from '../lib/app-aide.mjs';

test('leçon N5-1 marquée en bloc : état explicite, barre et valeur visible concordantes ; accueil et parcours N5 affichent leur valeur', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/211');
  await expect(page.locator('.barre-lecon .prog-valeur')).toHaveText(/^Sections étudiées 0 sur 6$|0 sur 6/);
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('.barre-lecon .prog-valeur')).toContainText('1 sur 6');
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  await expect(page.locator('.barre-lecon')).toContainText('Leçon terminée (marquée comme étudiée dans son ensemble).');
  // navigation interne (vue construite hors du document) : la valeur visible est bien écrite
  await page.getByRole('link', { name: '← Parcours N5' }).click();
  await expect(page.locator('.prog-valeur').first()).toContainText(/\d+ sur 15/);
  await page.locator('.nom-lecon').first().click();
  await expect(page.locator('.barre-lecon .prog-valeur')).toContainText('1 sur 6');
  await page.goto('/v2/index.html#/');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.prog-valeur').first()).not.toBeEmpty();
  expect(erreurs).toEqual([]);
});

test('« Parcours » ouvre le niveau commencé (N5) ; l’onglet N4 reste accessible ; pas de puces devant les onglets', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/211');
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('.barre-lecon .prog-valeur')).toContainText('1 sur 6');
  await page.evaluate(() => { location.hash = '#/parcours'; });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N5');
  // après rechargement aussi (préférences relues depuis le stockage)
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N5');
  const puce = await page.locator('nav.niveaux li').first().evaluate((li) => getComputedStyle(li).listStyleType);
  expect(puce).toBe('none');
  await page.getByRole('link', { name: 'Niveau N4' }).click();
  await expect(page).toHaveURL(/#\/parcours\/N4$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N4');
});

test('révisions après une série : prochaine révision ou questions manquées annoncées pour demain, jamais « contenu vérifié »', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/215');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= 5; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = sec.locator('button.segment');
      for (let k = (await segs.count()) - 1; k >= 0; k--) await segs.nth(k).click();
    } else await sec.getByRole('radio').last().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    // pas de point ajouté après une ponctuation japonaise dans la correction
    await expect(sec).not.toContainText(/[。、]\./);
    await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await page.goto('/v2/index.html#/revision');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const vue = page.locator('#vue');
  await expect(vue).toContainText(/Prochaine révision : |reviendr(a|ont) dès demain/);
  await expect(vue).not.toContainText('contenu est vérifié');
});

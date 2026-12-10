// Examen interrompu (rechargement, page fermée) : reprise à la première question non répondue, mêmes questions, réponses gardées.
import { test, expect } from '@playwright/test';
import { ouvrir, surveillerConsole } from '../lib/app-aide.mjs';

async function repondre(zone) {
  if (await zone.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
    const segs = zone.locator('button.segment');
    for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
  } else await zone.getByRole('radio').first().check();
  await zone.getByRole('button', { name: /^Valider/ }).click();
}

test('examen coupé après trois réponses : reprise à la question 4, résultat sur toutes les réponses, marque-page effacé', async ({ page }) => {
  test.setTimeout(120_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/examen/N4');
  const zone = page.locator('.examen');
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  await zone.getByRole('button', { name: 'Commencer la partie' }).click();
  const questions = [];
  for (let i = 1; i <= 3; i++) {
    await expect(zone.locator('.ex-position')).toHaveText(new RegExp(`question ${i} sur \\d+$`));
    questions.push(await zone.locator('legend.question').textContent());
    await repondre(zone);
  }
  await expect(zone.locator('.ex-position')).toHaveText(/question 4 sur \d+$/);
  const quatrieme = await zone.locator('legend.question').textContent();
  await page.reload();
  await expect(zone).toContainText('Un examen a été interrompu à la partie 1, question 4');
  await expect(zone.getByRole('button', { name: 'Commencer l’examen' })).toHaveClass(/btn-secondaire/);
  await zone.getByRole('button', { name: 'Reprendre l’examen' }).click();
  await expect(zone.locator('.ex-position')).toHaveText(/question 4 sur \d+$/);
  expect(await zone.locator('legend.question').textContent()).toBe(quatrieme);
  await repondre(zone);
  await expect(zone.locator('.ex-position')).toHaveText(/question 5 sur \d+$/);
  await zone.getByRole('button', { name: 'Arrêter l’examen' }).click();
  await expect(zone.locator('.ex-score')).toHaveText(/sur 4 /);
  await expect(zone.locator('li.corrige-q')).toHaveCount(4);
  // terminé : plus de reprise proposée
  await zone.getByRole('button', { name: 'Passer un nouvel examen' }).click();
  await expect(zone.getByRole('button', { name: 'Commencer l’examen' })).toBeVisible();
  await expect(zone.getByRole('button', { name: 'Reprendre l’examen' })).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('« Commencer l’examen » reste possible à côté de la reprise et remplace le marque-page', async ({ page }) => {
  await ouvrir(page, null, '#/examen/N4');
  const zone = page.locator('.examen');
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  await zone.getByRole('button', { name: 'Commencer la partie' }).click();
  await repondre(zone);
  await expect(zone.locator('.ex-position')).toHaveText(/question 2 sur \d+$/);
  await page.reload();
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  await page.reload();
  await expect(zone.getByRole('button', { name: 'Reprendre l’examen' })).toHaveCount(0);
});

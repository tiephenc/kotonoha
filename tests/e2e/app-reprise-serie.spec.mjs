// Reprise d'une série coupée : les réponses déjà données sont au journal ; un marque-page sur l'appareil permet de reprendre
// à la première question non répondue, avec les mêmes questions, et le résumé compte toute la série.
import { test, expect } from '@playwright/test';
import { ouvrir, repondre, cocherBonne, reponsesJournal } from '../lib/app-aide.mjs';

test('série coupée après deux questions : reprise à la troisième, résumé complet, marque-page effacé', async ({ page }) => {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 2);
  // la troisième est corrigée (donc enregistrée) mais « Question suivante » n'est pas cliquée : coupure ici
  await cocherBonne(sec);
  await sec.getByRole('button', { name: 'Vérifier' }).click();
  await expect(sec.getByRole('button', { name: 'Question suivante' })).toBeVisible();
  expect((await reponsesJournal(page)).length).toBe(3);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(sec).toContainText('Une série a été interrompue après 3 questions sur 5. Vos réponses sont enregistrées.');
  await sec.getByRole('button', { name: 'Reprendre la série' }).click();
  await expect(sec.getByText('Question 4 sur 5')).toBeVisible();
  for (const i of [4, 5]) {
    await cocherBonne(sec);
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec).toContainText('Résumé de la série');
  await expect(sec).toContainText('Vous avez répondu juste à 5 questions sur 5.');
  await expect(sec.locator('li', { hasText: /^Question \d\s:\s/ })).toHaveCount(5);
  expect((await reponsesJournal(page)).length).toBe(5);

  // terminée : plus de proposition de reprise
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(sec.getByRole('button', { name: 'Commencer la série' })).toBeVisible();
  await expect(sec.getByRole('button', { name: 'Reprendre la série' })).toHaveCount(0);
});

test('« Commencer la série » reste possible à côté de la reprise, et remplace le marque-page', async ({ page }) => {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(sec.getByRole('button', { name: 'Reprendre la série' })).toBeVisible();
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await expect(sec.getByText('Question 1 sur 5')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(sec.getByRole('button', { name: 'Reprendre la série' })).toHaveCount(0);
});

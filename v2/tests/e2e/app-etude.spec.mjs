// L21-A : parcours d'étude réel avec le corpus V1 et l'étude personnelle (réglage activé par l'apprenant).
import { test, expect } from '@playwright/test';
import { ouvrir, axe } from '../lib/app-aide.mjs';

test('étude personnelle désactivée : message habituel et lien vers les réglages', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await expect(sec).toContainText('Exercices indisponibles pour l’instant');
  await expect(sec).toContainText('Vous pouvez activer l’étude personnelle dans les réglages.');
  await sec.getByRole('link', { name: 'les réglages' }).click();
  await expect(page).toHaveURL(/#\/reglages/);
  await expect(page.locator('#vue')).toContainText('Étude personnelle : proposer aussi les exercices de KOTONOHA V1 dont le niveau est seulement estimé.');
  await expect(page.getByRole('switch', { name: 'Étude personnelle' })).not.toBeChecked();
});

test('étude personnelle : réglage, leçon 1, exercices, section étudiée, rechargement, révision', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('switch', { name: 'Étude personnelle' }).click();
  await expect(page.getByRole('switch', { name: 'Étude personnelle' })).toBeChecked();

  await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const sec = page.locator('#s-quiz');
  await expect(sec).toContainText('Une série de 5 questions, sans note.');
  // Série 1 : réponses au hasard (justes et fausses) ; la correction indique la bonne réponse, retenue pour la série 2.
  const connu = new Map();
  let justes = 0, faux = 0;
  const serie = async (savoir) => {
    for (let i = 1; i <= 5; i++) {
      await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
      await expect(sec.getByText('Niveau estimé, non certifié')).toBeVisible();
      const q = (await sec.locator('legend.question').textContent()).trim();
      const ordre = await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count();
      let choisi = null;
      if (ordre) {
        const segs = sec.locator('button.segment');
        for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
      } else {
        const labels = await sec.locator('label.chk-radio').allTextContents();
        const k = savoir && connu.has(q) ? labels.findIndex((t) => t.trim() === connu.get(q)) : i % 2 === 0 ? 0 : 1;
        choisi = labels[k < 0 ? 0 : k].trim();
        await sec.getByRole('radio').nth(k < 0 ? 0 : k).check();
      }
      await sec.getByRole('button', { name: 'Vérifier' }).click();
      await expect(sec.getByText(/Bonne réponse\.|Ce n’est pas la bonne réponse/).first()).toBeVisible();
      const ko = await sec.getByText('Ce n’est pas la bonne réponse').count();
      if (!savoir) { ko ? faux++ : justes++; }
      if (!ordre) { if (!ko) connu.set(q, choisi); else { const t = await sec.getByText(/Il fallait/).first().textContent(); connu.set(q, t.replace(/^.*Il fallait\s*:\s*/, '').replace(/\.\s*$/, '').trim()); } }
      await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
    }
    await expect(sec).toContainText('Résumé de la série');
  };
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await serie(false);
  expect(justes + faux).toBe(5);
  // Série 2 : les bonnes réponses connues sont données (au moins une réussite, donc une carte à réviser)
  await sec.getByRole('button', { name: 'Refaire une série' }).click();
  await serie(true);

  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  await expect(page.locator('.etat-lecon')).toContainText(/Leçon (en cours|terminée)/);
  const scoreAvant = await sec.locator('.ex-score').textContent();

  // rechargement : réglage, section cochée et réponses (journal local) conservés
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  await expect(page.locator('.etat-lecon')).toContainText(/Leçon (en cours|terminée)/);
  await expect(page.locator('#s-quiz')).toContainText('Une série de 5 questions');
  expect(scoreAvant).toMatch(/sur 5/);

  // révision : les cartes répondues sont dues un mois plus tard (horloge avancée, mêmes données locales)
  await page.goto('about:blank');
  await ouvrir(page, { avance: 30 }, '#/revision');
  await expect(page.getByRole('heading', { name: /^Révisions, environ/ })).toBeVisible();
  await expect(page.locator('.revision')).toContainText(/\d+ élément/);
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.getByText('Niveau estimé, non certifié')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

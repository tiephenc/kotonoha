// Examen d'entraînement par niveau : déroulement, consignes, supports de lecture et d'écoute, résultat par partie, corrigé, arrêt.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

/** Répond à la question affichée (réponse quelconque) et valide. */
async function repondre(zone) {
  if (await zone.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
    const segs = zone.locator('button.segment');
    for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
  } else await zone.getByRole('radio').first().check();
  await zone.getByRole('button', { name: /^Valider/ }).click();
}

test('examen N5 complet : quatre parties, textes et dialogues présents, résultat par partie, leçons à revoir, corrigé', async ({ page }) => {
  test.setTimeout(180_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/parcours/N5');
  await page.getByRole('link', { name: 'Examen d’entraînement N5' }).click();
  await expect(page).toHaveURL(/#\/examen\/N5$/);
  const zone = page.locator('.examen');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Examen d’entraînement N5');
  await expect(zone.locator('.examen-structure tbody th')).toHaveText(['Vocabulaire, kanji et grammaire', 'Construction de phrases', 'Compréhension écrite', 'Compréhension orale']);
  await expect(zone).toContainText('ce n’est pas une note JLPT');
  await axe(page);
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  for (let p = 1; p <= 4; p++) {
    await expect(zone.getByRole('heading', { level: 2 })).toContainText(`Partie ${p} sur 4`);
    await zone.getByRole('button', { name: 'Commencer la partie' }).click();
    for (let i = 1; ; i++) {
      // attendre l'affichage de la question i avant de lire le total
      const position = zone.locator('.ex-position');
      await expect(position).toHaveText(new RegExp(`question ${i} sur \\d+$`));
      const total = Number((await position.textContent()).trim().split(' ').pop());
      if (p === 3) await expect(zone.locator('.support-question .lecture-texte').first()).toBeVisible();
      if (p === 4) await expect(zone.locator('.support-question').getByRole('button', { name: 'Écouter le dialogue' })).toBeVisible();
      // aucune correction avant la fin
      await expect(zone).not.toContainText('Bonne réponse');
      await repondre(zone);
      if (i === total) break;
    }
  }
  await expect(zone.getByRole('heading', { name: 'Résultat', level: 2 })).toBeFocused();
  await expect(zone.locator('.examen-resultat tbody tr')).toHaveCount(4);
  await expect(zone.locator('.ex-score')).toHaveText(/bonnes? réponses? sur \d+/);
  await expect(zone.getByRole('heading', { name: 'Corrigé' })).toBeVisible();
  await expect(zone.locator('.examen-corrige li .ex-explication').first()).toBeVisible();
  const revoir = zone.locator('.examen-a-revoir a');
  if (await revoir.count()) expect(Number((await revoir.first().getAttribute('href')).split('/').pop())).toBeGreaterThanOrEqual(211);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await axe(page);
  // un nouvel essai repart de l'accueil de l'examen
  await zone.getByRole('button', { name: 'Passer un nouvel examen' }).click();
  await expect(zone.getByRole('button', { name: 'Commencer l’examen' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('examen N3 : arrêt en cours, seules les questions abordées sont comptées ; réponse requise avant de valider', async ({ page }) => {
  await ouvrir(page, null, '#/examen/N3');
  const zone = page.locator('.examen');
  await zone.getByRole('button', { name: 'Commencer l’examen' }).click();
  await zone.getByRole('button', { name: 'Commencer la partie' }).click();
  await zone.getByRole('button', { name: /^Valider/ }).click();
  await expect(zone).toContainText('Choisissez d’abord une réponse.');
  await repondre(zone);
  await expect(zone.locator('.ex-position')).toHaveText(/question 2 sur \d+$/);
  await repondre(zone);
  await expect(zone.locator('.ex-position')).toHaveText(/question 3 sur \d+$/);
  await zone.getByRole('button', { name: 'Arrêter l’examen' }).click();
  await expect(zone.locator('.ex-score')).toHaveText(/sur 2 /);
  await expect(zone).toContainText(/questions non abordées : elles ne sont pas comptées/);
  await expect(zone.locator('.examen-corrige li.corrige-q')).toHaveCount(2);
});

test('examen blanc V1 (unité 54) : l’examen noté reste indisponible, l’examen d’entraînement N4 est proposé', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/54');
  await expect(page.locator('#s-examen')).toContainText('L’examen blanc noté n’est pas proposé');
  await page.getByRole('link', { name: 'Passer l’examen d’entraînement N4' }).click();
  await expect(page).toHaveURL(/#\/examen\/N4$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Examen d’entraînement N4');
});

test('étude personnelle désactivée : l’examen d’entraînement l’explique et renvoie aux réglages', async ({ page }) => {
  await ouvrirSansEtudePerso(page, null, '#/examen/N2');
  await expect(page.locator('.examen')).toContainText('fait partie de l’étude personnelle');
  await expect(page.getByRole('link', { name: 'les réglages' })).toHaveAttribute('href', '#/reglages');
});

test('test de module : une question de lecture ou d’écoute y est posée avec son texte ou son dialogue', async ({ page }) => {
  // le test du bilan N5-B1 tire ses questions des leçons N5-1 à N5-4, dont des questions de lecture et d'écoute
  await ouvrir(page, null, '#/lecon/235');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  let vu = false;
  for (let i = 1; i <= 15; i++) {
    await expect(sec.getByText(`Question ${i} sur 15`)).toBeVisible();
    if (await sec.locator('.support-question[open] .lecture-texte, .support-question[open] .dialogue').count()) { vu = true; break; }
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = sec.locator('button.segment');
      for (let k = 0, n = await segs.count(); k < n; k++) await segs.nth(k).click();
    } else await sec.getByRole('radio').first().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await sec.getByRole('button', { name: i < 15 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  expect(vu).toBe(true);
});

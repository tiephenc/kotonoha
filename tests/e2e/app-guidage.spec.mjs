// Lot L2 (guidage) : séance du jour, acquis réels, vérification de fin de leçon, carnet d'erreurs, tous tirés du journal.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

/** Série de 5 questions de la leçon ouverte ; `juste(i)` choisit une option (0 ou dernière). Renvoie le nombre de réponses fausses. */
async function serie(page, choix) {
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  let faux = 0;
  for (let i = 1; i <= 5; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = sec.locator('button.segment');
      for (let k = (await segs.count()) - 1; k >= 0; k--) await segs.nth(k).click();
    } else { const r = sec.getByRole('radio'); await r.nth(choix(i) === 'premiere' ? 0 : (await r.count()) - 1).check(); }
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByText(/Bonne réponse\.|Ce n’est pas la bonne réponse/).first()).toBeVisible();
    faux += await sec.getByText('Ce n’est pas la bonne réponse').count();
    await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec).toContainText('Résumé de la série');
  return faux;
}

test('nouvel apprenant : « Aujourd’hui » propose N5-1, aucun acquis inventé, parcours ouvert sur N5', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/');
  const jour = page.locator('#acc-jour-lecon');
  await expect(jour).toContainText('Leçon N5-1 · Se présenter');
  await expect(jour.getByRole('link', { name: 'Commencer la leçon N5-1' })).toBeVisible();
  await expect(page.locator('#acc-jour-revision')).toContainText('Rien à revoir pour l’instant');
  await expect(page.locator('#acc-erreurs')).toContainText('Aucune question à revoir.');
  await expect(page.locator('.vue-accueil')).not.toContainText('Par compétence');
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Apprendre' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Parcours N5');
  expect(erreurs).toEqual([]);
});

test('série avec erreurs : acquis par niveau et compétence, carnet d’erreurs retravaillé, résultat dans le parcours, révisions du lendemain', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/lecon/211'); // `{}` : point d'entrée de test (horloge réglable), données réelles
  const faux = await serie(page, (i) => (i % 2 ? 'derniere' : 'premiere'));
  await page.evaluate(() => { location.hash = '#/'; });
  const acquis = page.locator('.vue-accueil');
  await expect(acquis).toContainText(new RegExp(`Exercices\\s:\\s${5 - faux} questions? réussies? sur 5`));
  await expect(acquis).toContainText('Par compétence');
  test.skip(faux === 0, 'toutes les réponses étaient justes par hasard : le carnet ne peut pas être observé dans ce passage');
  await expect(page.locator('#acc-erreurs')).toContainText(`${faux} question`);
  await expect(page.locator('#acc-jour-lecon')).toContainText('Leçon suivante'); // un exercice répondu : l'apprenant a commencé
  // carnet : bonne réponse et leçon à relire, puis série de reprise
  await page.locator('#acc-erreurs').getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Carnet d’erreurs' })).toBeVisible();
  await expect(page.locator('#erreurs-total')).toContainText(`${faux} question`);
  await expect(page.locator('.liste-erreurs > li').first()).toContainText('Bonne réponse');
  await expect(page.getByRole('link', { name: 'Relire la leçon N5-1' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: /^Retravailler / }).click();
  const zone = page.locator('#erreurs-zone');
  for (let i = 1; i <= faux; i++) {
    await expect(zone.getByText(`Question ${i} sur ${faux}`)).toBeVisible();
    if (await zone.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      const segs = zone.locator('button.segment');
      for (let k = (await segs.count()) - 1; k >= 0; k--) await segs.nth(k).click();
    } else await zone.getByRole('radio').first().check();
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    await zone.getByRole('button', { name: i < faux ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(zone).toContainText(/Série terminée/);
  await zone.getByRole('button', { name: 'Voir le carnet' }).click();
  // les réponses de la reprise sont au journal : le carnet et l'accueil concordent
  const reste = await page.locator('.liste-erreurs > li').count();
  await page.evaluate(() => { location.hash = '#/'; });
  if (reste) await expect(page.locator('#acc-erreurs')).toContainText(`${reste} question`);
  else await expect(page.locator('#acc-erreurs')).toContainText('Aucune question à revoir.');
  // parcours : résultat des exercices sur la ligne de la leçon
  await page.evaluate(() => { location.hash = '#/parcours/N5'; });
  await expect(page.locator('.lecon-ligne').first()).toContainText(/exercices\s: \d+ réussies? sur \d+|acquise d’après les exercices/);
  // le lendemain : les questions manquées reviennent, annoncées à l'accueil comme à l'écran Révisions
  await page.evaluate(async () => { const { ctx } = await window.kxApp; const t0 = Date.now(); ctx.maintenant = () => t0 + 864e5 + 3600e3; });
  await page.evaluate(() => { location.hash = '#/'; });
  // Reprise entièrement réussie le jour même (réponses tirées au hasard) : les éléments entrent en consolidation et reviennent
  // plus tard, pas le lendemain (la dernière réponse n'est plus un échec) ; le carnet vide après la reprise en est le témoin.
  if (!reste) { await expect(page.locator('#acc-jour-revision')).toContainText('Rien à revoir aujourd’hui'); return; }
  await expect(page.locator('#acc-jour-revision')).toContainText(/question.* à revoir, environ \d+ min/);
  await page.locator('#acc-jour-revision').getByRole('link', { name: 'Réviser maintenant' }).click();
  await expect(page.locator('.revision')).toContainText(/à revoir aujourd’hui/);
  expect(erreurs).toEqual([]);
});

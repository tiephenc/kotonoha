// Révision espacée des leçons (core/revision-lecons.js, ui/app/revision-lecon.js) : une leçon étudiée revient à réviser le
// lendemain ; une révision = rappel libre auto-évalué, questions inédites, production comparée à un modèle ; la leçon n'est validée
// qu'après une réussite espacée d'au moins 21 jours. L'horloge de la page est fixée pour avancer de jour en jour.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const jour = (j) => new Date(2027, 0, 10 + j, 12, 0, 0);

async function reviser(page) {
  const sec = page.locator('#s-revision');
  await sec.getByRole('button', { name: /Commencer la révision|Réviser en avance/ }).click();
  await expect(sec.getByRole('heading', { name: '1. Rappel libre' })).toBeFocused();
  await sec.getByRole('textbox').fill('〜ます : la forme polie.');
  await sec.getByRole('button', { name: 'Comparer avec la leçon' }).click();
  await expect(sec.getByText('Les points de la leçon')).toBeVisible();
  await sec.getByRole('radio', { name: 'Presque tout' }).check();
  await sec.getByRole('button', { name: 'Passer aux questions' }).click();
  await expect(sec.getByRole('heading', { name: '2. Questions inédites' })).toBeVisible();
  for (let garde = 0; garde < 12; garde++) {
    if (await sec.getByRole('button', { name: 'Passer à la production écrite' }).isVisible()) break;
    await sec.getByRole('radio').first().check();
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await sec.getByRole('button', { name: /Question suivante|Voir le résumé/ }).click();
  }
  await sec.getByRole('button', { name: 'Passer à la production écrite' }).click();
  await expect(sec.getByRole('heading', { name: '3. Production écrite' })).toBeFocused();
  await sec.getByRole('textbox').fill('毎日日本語を勉強します。');
  await sec.getByRole('button', { name: 'Comparer avec un modèle' }).click();
  await sec.getByRole('radio', { name: 'Juste' }).check();
  await sec.getByRole('button', { name: 'Terminer la révision' }).click();
  await expect(sec.getByRole('heading', { name: 'Révision terminée' })).toBeFocused();
  return sec;
}

test('révision espacée d’une leçon : à réviser le lendemain, trois temps, validation seulement après un long espacement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.clock.setFixedTime(jour(0));
  await ouvrir(page, { verifie: 'quiz' }, '#/lecon/1');
  const sec = page.locator('#s-revision');
  await expect(sec).toContainText('La révision espacée commence quand la leçon est étudiée.');
  await page.getByRole('button', { name: 'Marquer toute la leçon comme étudiée' }).click();
  await expect(sec.locator('.rl-etat')).toContainText('À consolider. Prochaine révision');
  await expect(page.locator('.etat-revision')).toHaveText('Révision espacée : à consolider.');

  // lendemain : l'accueil propose la révision avant la leçon suivante, qui passe en bouton secondaire
  await page.clock.setFixedTime(jour(1));
  await page.goto('/v2/index.html#/');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const etape = page.locator('#acc-jour-lecons');
  await expect(etape).toContainText('1 leçon à réviser');
  await expect(page.locator('#acc-jour-lecon .btn-principal')).toHaveCount(0);
  await etape.getByRole('link', { name: 'Réviser la leçon 1' }).click();
  // due : la section est en tête de la leçon
  await expect(page.locator('.lecon-texte > section.section').first()).toHaveAttribute('id', 's-revision');
  await expect(sec.locator('.rl-etat')).toHaveText('Première révision prévue aujourd’hui.');
  expect(await axe(page)).toEqual([]);
  await reviser(page);
  await expect(sec.locator('.rl-verdict')).toHaveText(/^Révision réussie/);
  expect(await axe(page)).toEqual([]);

  // révisions suivantes, chacune à son échéance (enregistrées directement, réussies) : aucune validation tant que l'écart reste
  // sous 21 jours ; la révision qui tombe 21 jours ou plus après la précédente, faite à l'écran, valide la leçon.
  const etat = () => page.evaluate(async () => {
    const { etatsRevision } = await import('./src/core/revision-lecons.js');
    const { jourLocal } = await import('./src/core/revision.js');
    const app = await window.kxApp;
    return etatsRevision(app.ctx.journal.derived, [app.ctx.cat.lecon(1)], { dayOf: jourLocal }).get(1);
  });
  let j = 1, valide = false;
  for (let k = 0; k < 15 && !valide; k++) {
    const e = await etat();
    expect(e.validee).toBe(false);
    const ecart = e.due - e.dernier;
    j += ecart;
    await page.clock.setFixedTime(jour(j));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    if (ecart >= 21) {
      await reviser(page);
      await expect(sec.locator('.rl-verdict')).toContainText('Leçon validée');
      valide = true;
    } else {
      await expect(sec.locator('.rl-etat')).toHaveText('Révision prévue aujourd’hui.');
      await page.evaluate(async () => { const { journal } = await window.kxApp; await journal.record('answer', 'kc:revlecon.1', { ok: true, ctx: 'verification', fmt: 'revision-lecon', prv: 4, fresh: true }); });
    }
  }
  expect(valide).toBe(true);
  expect((await etat()).validee).toBe(true);
  await page.goto('/v2/index.html#/parcours/N4');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.lecon-ligne[data-revision="validee"]')).toHaveCount(1);
  await expect(page.getByRole('progressbar', { name: 'Leçons validées par la révision espacée' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

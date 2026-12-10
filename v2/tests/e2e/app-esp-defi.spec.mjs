// Défi du jour (#/defi) : série stable sur la journée, réponses sur les vrais items (journal), résultat du jour relu après rechargement,
// reprise, chronomètre facultatif, cartes difficiles à retravailler, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPT = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPT) { mkdirSync(CAPT, { recursive: true }); await page.screenshot({ path: `${CAPT}/${nom}.png`, fullPage: true }); } };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const reponses = (page) => page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer').map((o) => o.payload.item));

/** Répond à la question affichée (première option) puis passe à la suivante. */
async function repondreUne(page, derniere) {
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await page.getByRole('button', { name: derniere ? 'Voir le résumé' : /Question suivante/ }).click();
}
const questionsAffichees = async (page) => { const t = await page.locator('.ex-position').first().textContent(); return Number(/sur (\d+)/.exec(t)[1]); };

test('série du jour : 5 à 10 questions variées, jamais de flamme ni de points, axe jour et nuit, 320 px', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/defi');
  await expect(page.getByRole('heading', { level: 1, name: 'Défi du jour' })).toBeVisible();
  await expect(page.locator('.em-svg')).toBeVisible();
  const resume = await page.locator('#df-resume').textContent();
  const n = Number(/^(\d+) questions/.exec(resume)[1]);
  expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(10);
  expect(resume).toMatch(/grammaire/); expect(resume).toMatch(/vocabulaire/);
  const texte = (await page.locator('main').innerText()).toLowerCase();
  expect(texte).not.toMatch(/flamme|série de \d+ jours|xp|points/);
  await capture(page, 'defi-accueil-jour');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  await capture(page, 'defi-accueil-nuit');
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await capture(page, 'defi-accueil-320');
  expect(erreurs).toEqual([]);
});

test('la série est la même après rechargement ; répondre l’écrit au journal ; résultat relu ; reprise après arrêt', async ({ page }) => {
  await ouvrir(page, {}, '#/defi');
  const resume1 = await page.locator('#df-resume').textContent();
  await page.getByLabel(/Chronomètre indicatif/).check();
  await page.getByRole('button', { name: 'Commencer le défi' }).click();
  await expect(page.locator('.df-chrono')).toContainText('Temps écoulé');
  const total = await questionsAffichees(page);
  await repondreUne(page, false);
  await repondreUne(page, false);
  await page.getByRole('button', { name: 'Arrêter ici' }).click();
  await expect(page.getByRole('heading', { name: /Défi mis de côté|Défi terminé/ })).toBeVisible();
  await capture(page, 'defi-arret');
  expect((await reponses(page)).length).toBe(2);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await page.locator('#df-resume').textContent()).toBe(resume1);
  await expect(page.getByRole('button', { name: `Reprendre le défi (${total - 2} restantes)` })).toBeVisible();
  await page.getByRole('button', { name: /Reprendre le défi/ }).click();
  const reste = await questionsAffichees(page);
  expect(reste).toBe(total - 2);
  for (let i = 0; i < reste; i++) await repondreUne(page, i === reste - 1);
  await expect(page.getByRole('heading', { name: 'Défi terminé' })).toBeVisible();
  await page.getByRole('button', { name: 'Voir le résultat du jour' }).click();
  await expect(page.getByRole('heading', { name: 'Défi du jour terminé' })).toBeVisible();
  const score = await page.locator('#df-score').textContent();
  expect(score).toMatch(new RegExp(`sur ${total}`));
  await capture(page, 'defi-resultat-jour');
  expect((await reponses(page)).length).toBe(total);
  expect(await axe(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Défi du jour terminé' })).toBeVisible();
  expect(await page.locator('#df-score').textContent()).toBe(score);
  await expect(page.locator('.df-defi .df-bande')).toHaveCount(total);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
});

test('cartes difficiles : issues du journal, retravaillables', async ({ page }) => {
  await ouvrir(page, {}, '#/defi');
  await expect(page.getByText('Aucune carte difficile pour l’instant')).toBeVisible();
  // deux échecs sur de vrais items du parcours, écrits comme le ferait un exercice
  await page.evaluate(async () => {
    const { ctx, journal } = await window.kxApp;
    const { questionsDuParcours } = await import('/v2/src/ui/app/revision-banque.js');
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const items = questionsDuParcours(ctx).filter((q) => q.source === 'quiz').slice(0, 2);
    for (const it of items) { await enregistrerReponse(journal, it, { ok: false }); await enregistrerReponse(journal, it, { ok: false }); }
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('.df-carte')).toHaveCount(2);
  await expect(page.locator('.df-carte').first()).toContainText('Bonne réponse');
  await capture(page, 'defi-cartes');
  await page.getByRole('button', { name: /Retravailler ces 2 cartes/ }).click();
  await repondreUne(page, false);
  await repondreUne(page, true);
  await expect(page.getByRole('heading', { name: 'Cartes retravaillées' })).toBeVisible();
  expect((await reponses(page)).length).toBe(6);
  expect(await axe(page)).toEqual([]);
});

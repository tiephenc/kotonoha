// PH-4, écrans : séance de révision (PX-04). Application réelle : jamais rien à réviser. Flux complet : uniquement avec le jeu de
// démonstration de tests/lib/app-aide.mjs (items `verifie`, fictifs) et une horloge avancée ; Q-12 jamais contournée.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, surveillerConsole, repondre, reponsesJournal, cocherBonne } from '../lib/app-aide.mjs';

/** Travaille trois questions de la leçon 1, puis rouvre l'application 60 jours plus tard (même base locale). */
async function preparerRevisionsDues(page, essai = {}) {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 3);
  expect((await reponsesJournal(page)).length).toBe(3);
  await page.goto('about:blank'); // vrai rechargement : une navigation par le hash seul garderait l'application ouverte
  const { sansEtudePerso, ...reste } = essai;
  if (sansEtudePerso) await ouvrirSansEtudePerso(page, { demo: true, avance: 60, ...reste }, '#/revision');
  else await ouvrir(page, { demo: true, avance: 60, ...reste }, '#/revision');
}

test('application réelle : rien à réviser, aucune échéance, aucun contenu de leçon servi', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/revision');
  await expect(page.getByRole('heading', { level: 1, name: 'Révisions' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
  await expect(page.locator('.revision')).toContainText('Aucune révision n’est prévue pour l’instant');
  await expect(page.getByRole('button', { name: 'Commencer la séance' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Pratiquer' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Rubriques Pratiquer' }).getByRole('link', { name: 'Révisions' })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle('Révisions · KOTONOHA');
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('état de chargement : « Calcul des révisions… » est annoncé avant le résultat', async ({ page }) => {
  await page.addInitScript(() => {
    window.__vuChargement = false;
    new MutationObserver(() => { if (document.querySelector('.revision [role="status"]')?.textContent.includes('Calcul des révisions')) window.__vuChargement = true; }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  await ouvrir(page, null, '#/revision');
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
  expect(await page.evaluate(() => window.__vuChargement)).toBe(true);
});

test('après un travail du jour : rien à réviser, avec la prochaine échéance', async ({ page }) => {
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 2);
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Pratiquer' }).click(); // onglet des révisions
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
  await expect(page.locator('.revision')).toContainText(/Prochaine révision\s: \S+ \d+ \S+\./);
  await expect(page.locator('.revision')).not.toContainText(/retard/i);
  expect(await axe(page)).toEqual([]);
});

test('séance complète : file du moteur, enregistrement de chaque réponse, fin avec la prochaine échéance, rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await preparerRevisionsDues(page);
  const zone = page.locator('.revision');
  await expect(zone.getByRole('heading', { level: 2, name: /^Révisions, environ \d+ min$/ })).toBeVisible();
  const texte = await zone.locator('p').first().textContent();
  const n = Number(/^(\d+) élément/.exec(texte.trim())[1]);
  expect(n).toBeGreaterThan(0);
  expect(await axe(page)).toEqual([]);
  const avant = (await reponsesJournal(page)).length;
  await zone.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(zone.getByText(`Question 1 sur ${n}`)).toBeVisible();
  await expect(zone).toContainText('[Démonstration]');
  await expect(zone.getByRole('button', { name: 'Arrêter ici' })).toBeVisible();
  for (let i = 1; i <= n; i++) {
    await cocherBonne(zone);
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    await zone.getByRole('button', { name: i < n ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(zone.getByRole('heading', { level: 2, name: 'Séance terminée' })).toBeFocused();
  await expect(zone).toContainText(`${n} élément`);
  await expect(zone).toContainText('Prochaine révision :');
  expect(await axe(page)).toEqual([]);
  const apres = await reponsesJournal(page);
  expect(apres.length).toBe(avant + n);
  expect(apres.slice(avant).every((s) => /^kf:demo\.1\.\d#V-LEC$/.test(s))).toBe(true);
  // les éléments révisés ne sont plus dus : rechargement, état conservé
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
  expect((await reponsesJournal(page)).length).toBe(avant + n);
  expect(erreurs).toEqual([]);
});

test('séance : « Arrêter ici » conserve le reste sans perte ni pénalité', async ({ page }) => {
  await preparerRevisionsDues(page);
  const zone = page.locator('.revision');
  const avant = (await reponsesJournal(page)).length;
  await zone.getByRole('button', { name: 'Commencer la séance' }).click();
  await zone.getByRole('radio').first().check();
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await zone.getByRole('button', { name: 'Arrêter ici' }).click();
  await expect(zone.getByRole('heading', { level: 2, name: 'Séance arrêtée' })).toBeFocused();
  await expect(zone).toContainText('Révisé : 1 élément');
  await expect(zone).toContainText('Le reste est conservé et réparti sur les jours suivants, sans perte.');
  expect((await reponsesJournal(page)).length).toBe(avant + 1);
});

test('Q-12 : étude personnelle désactivée, des éléments dus mais aucun contenu admis (statut estimé) : message explicite, aucune question servie', async ({ page }) => {
  await preparerRevisionsDues(page, { statutRevision: 'estime-v1', sansEtudePerso: true });
  const zone = page.locator('.revision');
  await expect(zone).toContainText('aucun contenu de révision n’est disponible');
  await expect(zone).toContainText('sans contenu admissible');
  await expect(zone.getByRole('button')).toHaveCount(0);
  await expect(zone).not.toContainText('[Démonstration]');
  expect(await axe(page)).toEqual([]);
});

test('erreur de calcul : message, détail technique, nouvel essai', async ({ page }) => {
  await ouvrir(page, {}, '#/parcours');
  await page.evaluate(async () => { const { journal } = await window.kxApp; Object.defineProperty(journal, 'derived', { configurable: true, get() { throw new Error('panne simulée'); } }); });
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Pratiquer' }).click(); // onglet des révisions
  await expect(page.locator('.revision')).toContainText('Les révisions n’ont pas pu être calculées. Vos réponses sont intactes : réessayez.');
  await expect(page.locator('#revision-detail')).toContainText('panne simulée');
  expect(await axe(page)).toEqual([]);
  // la panne cesse (propriété retirée de l'objet de test) : « Réessayer » rend l'état normal
  await page.evaluate(async () => { const { journal } = await window.kxApp; delete journal.derived; Object.defineProperty(journal, 'derived', { configurable: true, get() { return journal.view && { sorted: journal.ops, neutralized: [] }; } }); });
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
});

test('actions en attente (ET-08) : la séance ne démarre pas tant que rien n’est enregistré ou exporté', async ({ page }) => {
  await preparerRevisionsDues(page);
  const zone = page.locator('.revision');
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    journal.store.appendOps = async () => { throw Object.assign(new Error('quota dépassé'), { code: 'quota' }); };
    await journal.record('pref', 'affichage.furigana', { v: true });
  });
  await zone.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.locator('#banniere-action')).toContainText('Des actions ne sont pas encore enregistrées');
  await expect(zone.getByText(/Question 1 sur/)).toHaveCount(0);
});

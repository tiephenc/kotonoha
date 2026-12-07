// PH-4, écrans : PX-02 (positionnement) et PX-05 (compte). Application réelle : entrée honnête, test non proposé (aucun item admis).
// Flux du test : uniquement avec le jeu de démonstration. Compte : état « sur cet appareil » ; avec le serveur factice, état de synchronisation.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, surveillerConsole, reponsesJournal, relier } from '../lib/app-aide.mjs';
import { fakeServer } from '../lib/serveur-factice.mjs';

const MSG = 'Ce test porte sur les niveaux N4 à N2. Si vous débutez, commencez par les kana, puis par le parcours N5.';

test('positionnement, étude personnelle désactivée (Q-12 seule) : message, test indisponible, deux actions sans lien mort', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirSansEtudePerso(page, null, '#/positionnement');
  await expect(page.getByRole('heading', { level: 1, name: 'Faire le point sur mon niveau' })).toBeVisible();
  await expect(page.locator('.positionnement')).toContainText(MSG);
  await expect(page.locator('.positionnement')).toContainText('Le test de positionnement n’est pas disponible pour l’instant');
  await expect(page.getByRole('button', { name: 'Commencer le test' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Explorer le parcours N4' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Parcours N4' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Commencer quand même au N4' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: /^Leçon 1/ })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('positionnement adaptatif (étude personnelle, application réelle) : N4 puis N5, aucun retour, conseil des kana, aucune erreur ni reprise inventée', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/positionnement');
  const z = page.locator('.positionnement');
  await expect(z).toContainText('Ce test parcourt les niveaux du N5 au N1');
  await expect(z).toContainText('niveau est estimé et non certifié');
  expect(await axe(page)).toEqual([]);
  await z.getByRole('button', { name: 'Commencer le test' }).click();
  for (let i = 1; i <= 24; i++) {
    const niveau = i <= 12 ? 'N4' : 'N5';
    await expect(z.locator('.ex-position')).toContainText(`Niveau ${niveau} · question ${((i - 1) % 12) + 1} sur 12`);
    if (i === 13) await expect(z.getByRole('status')).toContainText('Niveau suivant : N5.');
    await expect(z).not.toContainText(/Bonne réponse|pas la bonne réponse|Explication/);
    if (i === 1) expect(await axe(page)).toEqual([]);
    // N4 : une réponse au hasard (enregistrée), le reste « Je ne sais pas »
    await z.getByRole('radio', { name: i === 1 ? undefined : 'Je ne sais pas' }).first().check();
    await z.getByRole('button', { name: 'Valider et continuer' }).click();
  }
  const titre = z.getByRole('heading', { level: 2, name: 'Point de départ conseillé : N5' });
  await expect(titre).toBeFocused();
  await expect(z).toContainText('commencez par les kana');
  await expect(z.getByRole('link', { name: 'Commencer par les kana' })).toBeVisible();
  await expect(z.getByRole('link', { name: /^Commencer la leçon N5-/ })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // l'éventuel échec de la question 1 n'est ni une erreur au carnet ni une reprise
  await page.evaluate(() => { location.hash = '#/erreurs'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Carnet d’erreurs' })).toBeVisible();
  await expect(page.locator('#vue')).not.toContainText('Bonne réponse :');
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#acc-jour-revision')).not.toContainText('à reprendre');
  expect(erreurs).toEqual([]);
});

test('positionnement, jeu de démonstration : sections, « Je ne sais pas », aucun retour pendant le test, résultat à confiance faible', async ({ page }) => {
  await ouvrir(page, { demo: true }, '#/positionnement');
  const z = page.locator('.positionnement');
  await expect(z).toContainText('Il n’y a pas de note');
  expect(await axe(page)).toEqual([]);
  await z.getByRole('button', { name: 'Commencer le test' }).click();
  await expect(z).toContainText('Question 1 sur 9 · Grammaire');
  await z.getByRole('button', { name: 'Valider et continuer' }).click();                 // rien de coché : message
  await expect(z.getByRole('alert')).toContainText('Choisissez une réponse');
  for (let i = 1; i <= 9; i++) {
    await expect(z).toContainText(`Question ${i} sur 9`);
    await expect(z).not.toContainText(/Bonne réponse|pas la bonne réponse|Explication/);
    if (i === 1) expect(await axe(page)).toEqual([]);
    await z.getByRole('radio', { name: i > 6 ? 'Je ne sais pas' : 'Option B' }).check();
    await z.getByRole('button', { name: i < 9 ? 'Valider et continuer' : 'Voir le résultat' }).click();
  }
  await expect(z.getByRole('heading', { level: 2, name: 'Résultat par compétence' })).toBeFocused();
  await expect(z).toContainText('pas un niveau atteint');
  await expect(z).toContainText('Lecture : 0 réponse, 0 juste, 3 « Je ne sais pas » · non évaluée : aucune preuve');
  await expect(z).toContainText('confiance faible : peu de preuves');
  await expect(z).toContainText('Leçon proposée : leçon 1. Raison :');
  expect(await axe(page)).toEqual([]);
  // « Je ne sais pas » n'est pas écrit au journal ; les six autres réponses le sont, en contexte d'évaluation
  expect((await reponsesJournal(page)).length).toBe(6);
  const ctxs = await page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer').map((o) => o.payload.ctx));
  expect(new Set(ctxs)).toEqual(new Set(['evaluation']));
});

test('compte, sans service de comptes : état, message V1/V2, aucun champ de mot de passe', async ({ page }) => {
  await ouvrir(page, null, '#/compte');
  await expect(page.getByRole('heading', { level: 1, name: 'Compte et second appareil' })).toBeVisible();
  await expect(page.locator('#compte-etat')).toHaveText('Sur cet appareil uniquement');
  await expect(page.locator('#vue')).toContainText('Votre compte de la version précédente n’est pas utilisé ici ; vos données sont reprises par la migration.');
  await expect(page.locator('#vue')).toContainText('Aucune donnée locale n’est effacée à la connexion.');
  await expect(page.locator('input[type="password"], input[type="email"]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Profil' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Rubriques Profil' }).getByRole('link', { name: 'Profil', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await axe(page)).toEqual([]);
  await page.goto('about:blank');
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('link', { name: 'Se connecter ou créer un compte' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Compte et second appareil' })).toBeVisible();
});

test('compte, avec un module distant (serveur factice) : libellé de synchronisation et synchronisation à la demande', async ({ page }) => {
  const server = fakeServer();
  const uid = 'compte-' + Date.now();
  await relier(page, server, uid);
  await ouvrir(page, { remote: true, account: `ecrans-${uid}` }, '#/compte');
  await expect(page.locator('#compte-etat')).not.toHaveText('Sur cet appareil uniquement');
  await expect(page.locator('#vue')).toContainText('Votre travail sur cet appareil est envoyé au compte en arrière-plan');
  await page.getByRole('button', { name: 'Synchroniser maintenant' }).click();
  await expect(page.locator('#compte-etat')).toContainText(/Synchronisé/);
  expect(await axe(page)).toEqual([]);
});

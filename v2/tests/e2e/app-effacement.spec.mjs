// L20-01, écran « Effacement définitif » : déclenchement avec confirmation, états E2/E3/E4/détruit/annulé, annulation, confirmation sur
// l'appareil auteur d'une annulation faite ailleurs, hors connexion, rechargement, accessibilité, mobile.
// SERVEUR FACTICE (Node, relié par `exposeFunction`) : une SIMULATION des règles du fournisseur, jamais éprouvées. Ces essais ne valident
// pas PH-2 (V-REG-05 et V-REG-07). Textes de démonstration fictifs, jamais du contenu pédagogique.
import { test, expect } from '@playwright/test';
import { fakeServer } from '../lib/serveur-factice.mjs';
import { ouvrir, relier, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';
import { termeFr } from '../../src/ui/app/effacement-etats.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';

const uniq = () => Math.random().toString(36).slice(2, 10);
const ALPHA = 'Texte de démonstration alpha', BETA = 'Texte de démonstration beta';

async function appareil(page, server, uid, nom, hash = '#/effacement') {
  await relier(page, server, uid);
  await ouvrir(page, { remote: 'complet', account: `eff-${uid}-${nom}` }, hash);
}
/** Appareil dont le réseau se coupe SEUL (le serveur factice, lui, reste joignable par les autres appareils). */
async function appareilCoupable(page, server, uid, nom) {
  const { remote } = server.login(uid), etat = { coupe: false };
  await page.exposeFunction('kxRemote', async (m, args) => { if (etat.coupe) return { e: { code: 'offline', message: 'réseau indisponible (appareil coupé)' } }; try { return { v: await remote[m](...args) }; } catch (e) { return { e: { code: e.code, message: e.message } }; } });
  await ouvrir(page, { remote: 'complet', account: `eff-${uid}-${nom}` }, '#/effacement');
  return etat;
}
const creer = (page, textes) => page.evaluate(async (ts) => { const { journal } = await window.kxApp; const ids = []; for (const t of ts) ids.push((await journal.revise(journal.newDocId(), t)).obj.id); return ids; }, textes);
const cycle = (page) => page.evaluate(async () => (await window.kxApp).cycle());
const serveurA = (server, uid) => [...server.admin.objs(uid).keys()];
const carte = (page, etat) => page.locator(`.eff-item[data-etat="${etat}"]`);
const lancer = async (page, ...noms) => {
  for (const n of noms) await page.getByRole('checkbox', { name: new RegExp(n) }).check();
  await page.getByRole('button', { name: /Effacer les textes choisis/ }).click();
  const dlg = page.getByRole('dialog', { name: /Effacer définitivement/ });
  await expect(dlg).toBeVisible();
  return dlg;
};
const confirmer = async (dlg) => { await dlg.getByRole('checkbox').check(); await dlg.getByRole('button', { name: 'Effacer définitivement' }).click(); await expect(dlg).toBeHidden(); };
const termeDuServeur = (server, uid) => { const lots = [...server.admin.eraseLots(uid).values()]; return lots[lots.length - 1].createdAt + D_MS; };

test('sans compte : l’effacement n’est pas proposé, la raison est dite, axe-core', async ({ page }) => {
  await ouvrir(page, null, '#/effacement');
  await expect(page.locator('#eff-etat')).toContainText('Sur cet appareil uniquement');
  await expect(page.getByText('L’effacement définitif passe par votre compte')).toBeVisible();
  await expect(page.getByRole('button', { name: /Effacer les textes choisis/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Réglages' }).first()).toHaveAttribute('aria-current', 'page');
  expect(await axe(page)).toEqual([]);
});

test('accès depuis les réglages', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.getByRole('link', { name: 'Gérer les effacements' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Effacement définitif');
});

test('accès depuis l’écran Compte (avec un compte)', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a', '#/compte');
  await page.getByRole('link', { name: 'Effacement définitif des textes' }).click();
  await expect(page).toHaveURL(/#\/effacement$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Effacement définitif');
});

test('déclenchement : dialogue explicite, double confirmation, annulation par Échap, E2 hors ligne puis E3 avec le terme du serveur, rechargement, annulation', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a');
  await expect(page.locator('#eff-aucun')).toBeVisible();
  await creer(page, [ALPHA, BETA]);
  await cycle(page);
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
  await expect(page.locator('.eff-vide')).toHaveText('Aucun effacement pour le moment.');
  await expect(page.getByRole('button', { name: /Effacer les textes choisis/ })).toBeDisabled();
  expect(await sansDefilementHorizontal(page)).toBe(true);

  // dialogue : rien ne part sans la case ; Échap abandonne, rien n'est effacé, le focus revient au bouton
  let dlg = await lancer(page, ALPHA);
  await expect(dlg).toContainText('72 heures');
  await expect(dlg).toContainText('définitif');
  await expect(dlg.getByRole('button', { name: 'Effacer définitivement' })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: /Effacer les textes choisis/ })).toBeFocused();
  await expect(page.locator('.eff-item')).toHaveCount(0);
  expect(await page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'erase').length)).toBe(0);

  // E2 : le réseau est coupé, l'effacement est préparé et le texte masqué, rien ne part
  server.faults.offline = true;
  dlg = await lancer(page);
  await expect(dlg.getByRole('button', { name: 'Garder les textes' })).toBeVisible();
  await confirmer(dlg);
  await expect(carte(page, 'prepare')).toContainText('Préparé');
  await expect(carte(page, 'prepare')).toContainText('1 texte');
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: new RegExp(BETA) })).toBeVisible();
  await expect(page.locator('#eff-etat')).toContainText('Hors connexion');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(server.admin.eraseLots(uid).size).toBe(0);
  expect(await axe(page)).toEqual([]);

  // retour du réseau : E3, avec le terme calculé sur l'heure du SERVEUR (+ 72 h)
  server.faults.offline = false;
  await cycle(page);
  await expect(carte(page, 'attente')).toContainText('En attente');
  await expect(carte(page, 'attente')).toContainText(termeFr(termeDuServeur(server, uid)));
  await expect(carte(page, 'attente').getByRole('button', { name: 'Annuler l’effacement' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(await axe(page)).toEqual([]);

  // rechargement : même état, même terme, texte toujours masqué
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(carte(page, 'attente')).toContainText(termeFr(termeDuServeur(server, uid)));
  await expect(page.locator('body')).not.toContainText(ALPHA);

  // annulation en E3 : accord du serveur, le texte redevient visible
  await carte(page, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(carte(page, 'annule')).toContainText('Annulé');
  await expect(carte(page, 'annule').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
  expect(server.admin.unerase(uid).size).toBe(1);
  expect(erreurs.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});

test('annulation hors connexion : la demande est conservée et rejouée au retour du réseau', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a');
  await creer(page, [ALPHA]); await cycle(page);
  await confirmer(await lancer(page, ALPHA));
  await expect(carte(page, 'attente')).toBeVisible();
  server.faults.offline = true;
  await carte(page, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(page.locator('#eff-retour')).toContainText('pas de connexion');
  await expect(page.locator('#eff-retour')).toContainText('renvoyée automatiquement');
  await expect(carte(page, 'attente')).toContainText('Votre demande d’annulation est enregistrée');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(await axe(page)).toEqual([]);
  server.faults.offline = false;
  await cycle(page);
  await expect(carte(page, 'annule')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
});

test('erreur du module : l’état dit l’erreur et les textes restent masqués ; retour à jour ensuite', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a');
  await creer(page, [ALPHA]); await cycle(page);
  await confirmer(await lancer(page, ALPHA));
  await expect(carte(page, 'attente')).toBeVisible();
  server.faults.denyAll = true;
  await cycle(page);
  await expect(page.locator('#eff-etat')).toContainText('Erreur de synchronisation des effacements');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(await axe(page)).toEqual([]);
  server.faults.denyAll = false;
  await cycle(page);
  await expect(page.locator('#eff-etat')).toContainText('Effacements à jour');
});

test('terme atteint : définitif (sans bouton d’annulation), puis détruit ; une annulation tardive est refusée avec le message du module', async ({ page, context }) => {
  const server = fakeServer(), uid = `u${uniq()}`, pB = await context.newPage();
  await appareil(page, server, uid, 'a'); await appareil(pB, server, uid, 'b');
  await creer(page, [ALPHA]); await cycle(page);
  await confirmer(await lancer(page, ALPHA));
  await expect(carte(page, 'attente')).toBeVisible();
  await cycle(pB);
  await expect(carte(pB, 'attente')).toBeVisible();
  server.advance(D_MS + 1000); // le terme passe ; B n'a rien relu
  await carte(pB, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(pB.locator('#eff-retour')).toContainText('est devenu définitif le');
  await expect(pB.locator('#eff-retour')).toContainText('UTC');
  await cycle(page);
  await expect(carte(page, 'definitif')).toContainText('Définitif');
  await expect(carte(page, 'definitif').getByRole('button')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  server.advance(M_MS);
  await cycle(page);
  await expect(carte(page, 'detruit')).toContainText('Détruit');
  await expect(carte(page, 'detruit')).toContainText('exports et sauvegardes');
  await expect(carte(page, 'detruit').getByRole('button')).toHaveCount(0);
  expect(await page.evaluate(async () => (await (await window.kxApp).journal.objects()).length)).toBe(0);
  expect(serveurA(server, uid)).toEqual([]);
});

test('annulation faite sur un autre appareil : demande de confirmation sur l’appareil auteur, texte jamais réaffiché avant, hors ligne, rechargement, « Maintenir », confirmation', async ({ page, context }) => {
  const erreurs = surveillerConsole(page);
  const server = fakeServer(), uid = `u${uniq()}`, pB = await context.newPage();
  const reseauA = await appareilCoupable(page, server, uid, 'a'); await appareil(pB, server, uid, 'b');
  // A écrit puis efface SANS réseau : le texte n'a jamais quitté l'appareil (il ne doit pas partir non plus après l'annulation d'un tiers)
  reseauA.coupe = true;
  const [objA] = await creer(page, [ALPHA, BETA]);
  await confirmer(await lancer(page, ALPHA));
  await expect(carte(page, 'prepare')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  reseauA.coupe = false;
  await cycle(page);
  await expect(carte(page, 'attente')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  // A reperd son réseau AVANT que B n'annule : il ne peut rien apprendre
  reseauA.coupe = true;
  // B reçoit l'effacement (E3, « reçu d'un autre appareil ») et l'annule
  await cycle(pB);
  await expect(carte(pB, 'attente')).toContainText('reçu d’un autre appareil');
  await carte(pB, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(carte(pB, 'annule')).toBeVisible();
  expect(server.admin.unerase(uid).size).toBe(1);

  // A est déconnecté : rien n'est connu ni réaffiché
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(carte(page, 'attente')).toBeVisible();
  await expect(page.locator('#eff-etat')).toContainText('Hors connexion');
  await expect(page.locator('#eff-etat')).toContainText('pas encore connue');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  await expect(page.locator('#banniere-effacement')).toHaveCount(0);

  // retour du réseau : A apprend l'annulation, demande confirmation, ne réaffiche et n'envoie RIEN
  reseauA.coupe = false;
  await cycle(page);
  const d = carte(page, 'distant');
  await expect(d).toContainText('Un autre appareil a demandé l’annulation de cet effacement');
  await expect(d.getByRole('button', { name: 'Confirmer l’annulation' })).toBeVisible();
  await expect(d.getByRole('button', { name: 'Maintenir l’effacement' })).toBeVisible();
  await expect(d).toContainText('Il n’y a pas de date limite');
  await expect(page.locator('#banniere-effacement')).toContainText('Un autre appareil a demandé l’annulation');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toHaveCount(0);
  expect(serveurA(server, uid)).not.toContain(objA);
  expect(await page.evaluate(async (o) => (await (await window.kxApp).ctx.effacement.masque()).has(o), objA)).toBe(true);
  expect(await axe(page)).toEqual([]);

  // rechargement : la demande est reprise, toujours rien d'exposé
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(carte(page, 'distant')).toBeVisible();
  await expect(page.locator('#banniere-effacement')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(ALPHA);

  // « Maintenir » : rien ne change côté données, la limite est dite
  await carte(page, 'distant').getByRole('button', { name: 'Maintenir l’effacement' }).click();
  await expect(carte(page, 'distant')).toContainText('Effacement maintenu pour l’instant');
  await expect(carte(page, 'distant')).toContainText('le module n’a pas de commande pour la rejeter');
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(serveurA(server, uid)).not.toContain(objA);
  expect(await axe(page)).toEqual([]);
  await carte(page, 'distant').getByRole('button', { name: 'Revoir la demande' }).click();

  // confirmation explicite : seule elle rend le texte et le renvoie
  await carte(page, 'distant').getByRole('button', { name: 'Confirmer l’annulation' }).click();
  await expect(carte(page, 'annule')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
  await expect(page.locator('#banniere-effacement')).toHaveCount(0);
  await expect.poll(() => serveurA(server, uid)).toContain(objA);
  expect(erreurs.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});

test('annulation distante confirmée APRÈS le terme : l’effacement n’aboutit pas (le serveur l’avait acceptée avant T)', async ({ page, context }) => {
  const server = fakeServer(), uid = `u${uniq()}`, pB = await context.newPage();
  const reseauA = await appareilCoupable(page, server, uid, 'a'); await appareil(pB, server, uid, 'b');
  reseauA.coupe = true; // le texte n'a jamais quitté l'appareil auteur
  const [objA] = await creer(page, [ALPHA]);
  await confirmer(await lancer(page, ALPHA));
  reseauA.coupe = false;
  await cycle(page);
  await expect(carte(page, 'attente')).toBeVisible();
  await cycle(pB);
  await carte(pB, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(carte(pB, 'annule')).toBeVisible();
  await cycle(page);
  await expect(carte(page, 'distant')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  server.advance(D_MS + M_MS + 1000); // le terme et la marge passent sans confirmation
  await cycle(page); await cycle(page);
  await expect(carte(page, 'distant')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(await page.evaluate(async (o) => (await (await window.kxApp).journal.objects()).some((x) => x.id === o), objA)).toBe(true);
  await carte(page, 'distant').getByRole('button', { name: 'Confirmer l’annulation' }).click();
  await expect(carte(page, 'annule')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
  await expect.poll(() => serveurA(server, uid)).toContain(objA);
});

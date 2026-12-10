// « Effacer à nouveau » dans l'écran « Effacement définitif » : relance d'un effacement annulé (ici ou ailleurs), confirmation
// explicite, état « en cours », coupure, rechargement, destruction complète et absence de données résiduelles.
// SERVEUR FACTICE (Node, relié par `exposeFunction`) : une SIMULATION des règles du fournisseur, jamais éprouvées. Ces essais ne
// valident pas PH-2 (V-REG-05 et V-REG-07). Textes de démonstration fictifs.
import { test, expect } from '@playwright/test';
import { fakeServer } from '../lib/serveur-factice.mjs';
import { ouvrir, relier, axe, surveillerConsole } from '../lib/app-aide.mjs';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';

const uniq = () => Math.random().toString(36).slice(2, 10);
const ALPHA = 'Texte de démonstration alpha-nouveau', BETA = 'Texte de démonstration beta-nouveau';

async function appareil(page, server, uid, nom) {
  await relier(page, server, uid);
  await ouvrir(page, { remote: 'complet', account: `eff-${uid}-${nom}` }, '#/effacement');
}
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
const pret = (page) => expect(page.locator('html')).toHaveAttribute('data-pret', '1');
const lancer = async (page, ...noms) => {
  for (const n of noms) await page.getByRole('checkbox', { name: new RegExp(n) }).check();
  await page.getByRole('button', { name: /Effacer les textes choisis/ }).click();
  const dlg = page.getByRole('dialog', { name: /Effacer définitivement/ });
  await expect(dlg).toBeVisible();
  return dlg;
};
const confirmer = async (dlg) => { await dlg.getByRole('checkbox').check(); await dlg.getByRole('button', { name: 'Effacer définitivement' }).click(); await expect(dlg).toBeHidden(); };
const bouton = (page) => carte(page, 'annule').getByRole('button', { name: /Effacer à nouveau/ });
/** Ce qu'il reste du texte sur l'appareil : objets, registre, journal et copies de sécurité (sérialisés). */
const residus = (page, obj, fragment) => page.evaluate(async ([o, f]) => {
  const { journal } = await window.kxApp, st = journal.store;
  const objs = (await st.allObjs()).filter((x) => x.id === o).length, registre = (await st.erasedIds()).includes(o);
  const copies = JSON.stringify(await st.listBackups()).includes(f), dansJournal = JSON.stringify(journal.ops).includes(f);
  return { objs, registre, copies, dansJournal, dom: document.body.innerText.includes(f) };
}, [obj, fragment]);

async function annulerPuisRevenir(page, server, uid) {
  await creer(page, [BETA]);
  const [objA] = await creer(page, [ALPHA]);
  await cycle(page);
  await confirmer(await lancer(page, ALPHA));
  await expect(carte(page, 'attente')).toBeVisible();
  await carte(page, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(carte(page, 'annule')).toBeVisible();
  return objA;
}

test('annulé ici : « Effacer à nouveau » demande une confirmation explicite, puis le texte est détruit sans reste ; après rechargement aussi', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a');
  const objA = await annulerPuisRevenir(page, server, uid);
  await expect(bouton(page)).toBeVisible();
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Échap : rien ne change
  await bouton(page).click();
  const dlg = page.getByRole('dialog', { name: /Effacer définitivement/ });
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('Cet effacement avait été annulé');
  await expect(dlg).toContainText('nouveau délai');
  await expect(dlg.getByRole('button', { name: 'Effacer définitivement' })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(bouton(page)).toBeFocused();
  expect(server.admin.eraseLots(uid).size).toBe(1);
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toBeVisible();

  // confirmation : le nouvel effacement apparaît, le texte est masqué, l'ancien reste « annulé »
  await bouton(page).click();
  await confirmer(dlg);
  await expect(carte(page, 'attente').or(carte(page, 'prepare'))).toBeVisible();
  await expect(carte(page, 'annule')).toBeVisible();
  await expect(page.locator('#eff-retour, [role=status]').first()).toBeAttached();
  await expect(page.getByRole('checkbox', { name: new RegExp(ALPHA) })).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(ALPHA);
  await expect(bouton(page)).toHaveCount(0);
  await cycle(page);
  await expect(carte(page, 'attente')).toBeVisible();
  expect(server.admin.eraseLots(uid).size).toBe(2);
  await page.reload(); await pret(page);
  await expect(carte(page, 'attente')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(serveurA(server, uid)).toContain(objA);

  // le terme passe : détruit partout, sans reste, rechargement compris
  server.advance(D_MS + M_MS + 5000);
  await cycle(page);
  await expect(carte(page, 'detruit')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  expect(await residus(page, objA, ALPHA)).toEqual({ objs: 0, registre: true, copies: false, dansJournal: false, dom: false });
  await page.reload(); await pret(page);
  await expect(carte(page, 'detruit')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: new RegExp(BETA) })).toBeVisible();
  expect(await residus(page, objA, ALPHA)).toEqual({ objs: 0, registre: true, copies: false, dansJournal: false, dom: false });
  expect(erreurs.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});

test('annulé depuis un autre appareil : aucun « Effacer à nouveau » avant la confirmation sur cet appareil, puis oui', async ({ page, context }) => {
  const server = fakeServer(), uid = `u${uniq()}`, pB = await context.newPage();
  const reseauA = await appareilCoupable(page, server, uid, 'a'); await appareil(pB, server, uid, 'b');
  reseauA.coupe = true;
  const [objA] = await creer(page, [ALPHA]);
  await confirmer(await lancer(page, ALPHA));
  reseauA.coupe = false;
  await cycle(page);
  await cycle(pB);
  await carte(pB, 'attente').getByRole('button', { name: 'Annuler l’effacement' }).click();
  await expect(carte(pB, 'annule')).toBeVisible();
  await cycle(page);
  await expect(carte(page, 'distant')).toBeVisible();
  await expect(page.getByRole('button', { name: /Effacer à nouveau/ })).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(ALPHA);
  await carte(page, 'distant').getByRole('button', { name: 'Garder masqué pour l’instant' }).click();
  await expect(carte(page, 'distant')).toContainText('utilisez « Effacer à nouveau »');
  await expect(page.getByRole('button', { name: /Effacer à nouveau/ })).toHaveCount(0);
  await carte(page, 'distant').getByRole('button', { name: 'Confirmer l’annulation' }).click();
  await expect(carte(page, 'annule')).toBeVisible();
  await expect(bouton(page)).toBeVisible();
  await bouton(page).click();
  await confirmer(page.getByRole('dialog', { name: /Effacer définitivement/ }));
  await cycle(page);
  await expect(carte(page, 'attente')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(ALPHA);
  await cycle(pB);
  await expect(carte(pB, 'attente')).toBeVisible();
  server.advance(D_MS + M_MS + 5000);
  await cycle(page); await cycle(pB);
  await expect(carte(page, 'detruit')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  expect(await residus(page, objA, ALPHA)).toEqual({ objs: 0, registre: true, copies: false, dansJournal: false, dom: false });
  expect(await residus(pB, objA, ALPHA)).toEqual({ objs: 0, registre: true, copies: false, dansJournal: false, dom: false });
});

test('coupure pendant « Effacer à nouveau » : jamais « détruit » ni « en attente » à tort ; reprise au retour du réseau, même après rechargement', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  const reseau = await appareilCoupable(page, server, uid, 'a');
  const objA = await annulerPuisRevenir(page, server, uid);
  reseau.coupe = true;
  await bouton(page).click();
  await confirmer(page.getByRole('dialog', { name: /Effacer définitivement/ }));
  await cycle(page);
  await expect(carte(page, 'prepare')).toBeVisible();
  await expect(carte(page, 'attente')).toHaveCount(0);
  await expect(carte(page, 'detruit')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(ALPHA);
  expect(server.admin.eraseLots(uid).size).toBe(1);
  expect(serveurA(server, uid)).toContain(objA);
  await page.reload(); await pret(page);
  await expect(carte(page, 'prepare')).toBeVisible();
  await expect(page.locator('body')).not.toContainText(ALPHA);
  reseau.coupe = false;
  await cycle(page);
  await expect(carte(page, 'attente')).toBeVisible();
  expect(server.admin.eraseLots(uid).size).toBe(2);
  // coupure à l'étape de destruction : « détruit » seulement une fois le serveur confirmé
  server.advance(D_MS + M_MS + 5000);
  server.faults.failWrites = 1;
  await cycle(page);
  await expect(carte(page, 'detruit')).toHaveCount(0);
  await cycle(page);
  await expect(carte(page, 'detruit')).toBeVisible();
  expect(serveurA(server, uid)).not.toContain(objA);
  expect(await residus(page, objA, ALPHA)).toEqual({ objs: 0, registre: true, copies: false, dansJournal: false, dom: false });
});

test('mobile et clavier : le bouton et le dialogue s’utilisent au clavier, sans défilement horizontal', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  await appareil(page, server, uid, 'a');
  await annulerPuisRevenir(page, server, uid);
  await bouton(page).focus();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog', { name: /Effacer définitivement/ });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('button', { name: 'Garder les textes' })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  await dlg.getByRole('button', { name: 'Garder les textes' }).click();
  await expect(dlg).toBeHidden();
  await expect(bouton(page)).toBeFocused();
});

// PH-4, écrans : C-SYNC reflète l'état RÉEL du module de synchronisation. Sans compte : « sur cet appareil » (ET-20).
// Avec le SERVEUR FACTICE (une simulation : ces essais ne valident pas PH-2) : réconciliation, à jour, hors connexion, erreur.
import { test, expect } from '@playwright/test';
import { fakeServer } from '../lib/serveur-factice.mjs';
import { ouvrir, relier, axe, surveillerConsole } from '../lib/app-aide.mjs';

const uniq = () => Math.random().toString(36).slice(2, 10);
const sync = (page) => page.locator('#sync');
const nomSync = (page) => sync(page).evaluate((b) => b.textContent.replace(/\s+/g, ' ').trim());

test('sans compte : « sur cet appareil » (ET-20), détail du panneau, axe-core', async ({ page }) => {
  await ouvrir(page, null, '#/');
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-20');
  await expect(sync(page)).toHaveAccessibleName(/^Synchronisation\s:\sSur cet appareil$/);
  await sync(page).click();
  await expect(page.locator('#sync-panneau')).toContainText('Votre travail est enregistré sur cet appareil seulement.');
  await expect(page.locator('#sync-panneau')).toContainText('Créez un compte pour le retrouver ailleurs.');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sync-panneau')).toBeHidden();
  await expect(sync(page)).toBeFocused();
});

test('avec le serveur factice : à jour, hors connexion, erreur, retour à jour (états réels du module)', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  const server = fakeServer(), uid = `u${uniq()}`;
  await relier(page, server, uid);
  await ouvrir(page, { remote: true, account: `ecrans-${uid}` }, '#/lecon/1');
  // premier cycle : réconciliation puis à jour (ET-22)
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-22');
  expect(await nomSync(page)).toMatch(/^Synchronisation : Synchronisé \d{2}h\d{2}$/);
  expect(await page.evaluate(async () => (await window.kxApp).sync.state)).toBe('a-jour');
  // action pendant une coupure réseau : enregistrée sur l'appareil, état « hors ligne » (ET-23), bannière d'information
  server.faults.offline = true;
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('#kds-toasts')).toContainText('marquée comme étudiée');
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-23');
  expect(await nomSync(page)).toBe('Synchronisation : Hors ligne');
  await expect(page.locator('#banniere-sync')).toContainText('Hors ligne : vos actions sont enregistrées sur cet appareil.');
  expect(await page.evaluate(async () => { const a = await window.kxApp; return a.journal.status.buffer + ':' + (await a.journal.store.pendingIds()).length; })).toBe('0:1');
  // retour du réseau : un cycle, la file se vide, de nouveau à jour
  server.faults.offline = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-22');
  await expect(page.locator('#banniere-sync')).toHaveCount(0);
  expect(await page.evaluate(async () => (await (await window.kxApp).journal.store.pendingIds()).length)).toBe(0);
  // règle refusée par le serveur : erreur (ET-27), bannière avec Exporter et Réessayer, axe-core
  server.faults.denyAll = true;
  await page.getByRole('checkbox', { name: 'Section étudiée' }).nth(1).check();
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-27');
  expect(await nomSync(page)).toBe('Synchronisation : Erreur d’envoi');
  const banniere = page.locator('#banniere-sync');
  await expect(banniere).toContainText('Erreur de synchronisation');
  await expect(banniere.getByRole('button', { name: 'Exporter maintenant' })).toBeVisible();
  await expect(banniere.getByRole('button', { name: 'Réessayer' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  // réessai après rétablissement : à jour
  server.faults.denyAll = false;
  await banniere.getByRole('button', { name: 'Réessayer' }).click();
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-22');
  expect(erreurs.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});

test('annonce de l’état : région polie séparée, changement durable annoncé après 2 s', async ({ page }) => {
  const server = fakeServer(), uid = `u${uniq()}`;
  await relier(page, server, uid);
  await ouvrir(page, { remote: true, account: `ecrans-${uid}` }, '#/');
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-22');
  await expect(page.locator('#sync-annonce')).toHaveAttribute('aria-live', 'polite');
  server.faults.offline = true;
  await page.evaluate(async () => { const a = await window.kxApp; await a.cycle(); });
  await expect(sync(page)).toHaveAttribute('data-etat', 'ET-23');
  await expect(page.locator('#sync-annonce')).toHaveText('Synchronisation : Hors ligne', { timeout: 5000 });
});

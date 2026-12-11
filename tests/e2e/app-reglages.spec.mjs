// PH-4, écrans : réglages (compte non configuré, affichage, voix, mouvement réduit), sauvegarde et restauration avec
// confirmation explicite (PX-07, PX-08).
import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ouvrir, axe, surveillerConsole, ORIGINE } from '../lib/app-aide.mjs';

const nbOps = (page) => page.evaluate(async () => { const { openLocal } = await import('/src/app/open.js'); const j = await openLocal(); const n = j.ops.length; j.close(); return n; });

// Le service de comptes est configuré en production (projet kotonoha-v2-sync) : sans compte connecté, l'état le dit, aucun champ
// de mot de passe n'est affiché et aucune requête ne part.
test('sans compte connecté : état dit, aucune saisie de mot de passe, aucune requête, axe-core', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await expect(page.locator('#reg-compte-etat')).toHaveText('Sur cet appareil uniquement');
  await expect(page.getByText(/Aucun mot de passe n’est demandé tant que vous ne l’avez pas choisi/)).toBeVisible();
  expect(await page.locator('input[type="password"], input[type="email"]').count()).toBe(0);
  // aucune requête sortante : tout reste local
  const requetes = []; page.on('request', (r) => { if (!r.url().startsWith(ORIGINE + '/')) requetes.push(r.url()); });
  await page.getByRole('switch', { name: 'Afficher les furigana' }).click();
  expect(requetes).toEqual([]);
  expect(await axe(page)).toEqual([]);
});

test('mouvement réduit : le réglage coupe les animations et reste après rechargement', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  const sw = page.getByRole('switch', { name: 'Réduire les animations' });
  await sw.click();
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  await expect(page.locator('#kds-toasts')).toContainText('Animations réduites.');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dur-base').trim())).toBe('0ms');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  await expect(page.getByRole('switch', { name: 'Réduire les animations' })).toHaveAttribute('aria-checked', 'true');
});

test('mouvement réduit du système : durées à zéro sans réglage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, null, '#/parcours');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dur-base').trim())).toBe('0ms');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.prog-rempli')).transitionDuration)).toBe('0s');
  expect(await axe(page)).toEqual([]);
});

test('sauvegarde puis restauration : confirmation explicite, annulation sans effet, refus d’un fichier invalide', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/lecon/1');
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('#kds-toasts')).toContainText('marquée comme étudiée');
  await page.goto('/index.html#/reglages');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const dossier = mkdtempSync(join(tmpdir(), 'kx-ecrans-'));
  // sauvegarde : fichier téléchargé, vérifié
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Créer une sauvegarde' }).click()]);
  const fichier = join(dossier, 'sauvegarde.json'); await dl.saveAs(fichier);
  expect(JSON.parse(readFileSync(fichier, 'utf8')).header.format).toBe('kotonoha2-sauvegarde');
  await expect(page.locator('#reg-sauv-etat')).toContainText('Sauvegarde vérifiée et téléchargée');
  const avant = await nbOps(page);
  // restauration : aperçu, focus sur le titre de confirmation, annulation sans effet
  await page.locator('#reg-fichier').setInputFiles(fichier);
  const titre = page.getByRole('heading', { name: 'Confirmer la restauration' });
  await expect(titre).toBeFocused();
  await expect(page.getByText('Rien ne sera retiré.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(titre).toBeHidden();
  await expect(page.getByRole('button', { name: 'Restaurer depuis un fichier…' })).toBeFocused();
  await expect(page.locator('#reg-sauv-etat')).toContainText('Restauration annulée. Rien n’a été modifié.');
  expect(await nbOps(page)).toBe(avant);
  // restauration confirmée : une opération de traçabilité s'ajoute, rien n'est retiré
  await page.locator('#reg-fichier').setInputFiles(fichier);
  await page.getByRole('button', { name: 'Ajouter ces données' }).click();
  await expect(page.locator('#kds-toasts')).toContainText('Restauration terminée.');
  await expect(page.locator('#reg-sauv-etat')).toContainText('Restauration faite');
  expect(await nbOps(page)).toBeGreaterThan(avant);
  // fichier invalide : refusé, rien n'est modifié
  const faux = join(dossier, 'faux.json'); writeFileSync(faux, '{"format":"autre"}');
  const avant2 = await nbOps(page);
  await page.locator('#reg-fichier').setInputFiles(faux);
  await expect(page.locator('#banniere-action')).toContainText('Rien n’a été modifié.');
  expect(await nbOps(page)).toBe(avant2);
  expect(erreurs).toEqual([]);
});

test('tampon d’échec : action non enregistrée signalée, exportable, nouvelle activité bloquée, reprise après réessai', async ({ page }) => {
  await ouvrir(page, {}, '#/lecon/1');
  await page.evaluate(async () => {
    const { journal } = await window.kxApp;
    window.__ecrire = journal.store.appendOps.bind(journal.store);
    journal.store.appendOps = async () => { throw Object.assign(new Error('quota'), { code: 'QuotaExceededError' }); };
  });
  const coche = page.getByRole('checkbox', { name: 'Section étudiée' }).first();
  await coche.click();
  await expect(page.locator('#banniere-journal')).toContainText('L’enregistrement sur cet appareil a échoué');
  await expect(page.getByRole('button', { name: 'Exporter maintenant' })).toBeVisible();
  await expect(coche).not.toBeChecked(); // l'état affiché vient du journal, pas de l'intention
  // nouvelle activité bloquée tant que le tampon n'est ni enregistré ni exporté
  await page.getByRole('checkbox', { name: 'Section étudiée' }).nth(1).click();
  await expect(page.locator('#banniere-action')).toContainText('Des actions ne sont pas encore enregistrées.');
  // réessai après rétablissement du magasin : tout est enregistré, l'alerte disparaît
  await page.evaluate(async () => { const { journal } = await window.kxApp; journal.store.appendOps = window.__ecrire; });
  await page.getByRole('button', { name: 'Réessayer' }).first().click();
  await expect(page.locator('#banniere-journal')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
});

// Les animations du film de la présentation (tuto-scenes.css, chargée à l'ouverture de la présentation puis gardée) restent dans ses
// scènes : la classe générique `.carte` des sections des Réglages balançait sans fin (animation « film-tic » d'une scène).
test('après la présentation, les réglages restent immobiles : aucune animation du film hors de ses scènes', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.locator('#reg-revoir-tuto').click();
  await expect(page.locator('#tuto .film-scene')).not.toHaveCount(0);
  await page.locator('.tuto-passer').click();
  await page.locator('#tuto-passer-oui').click();
  await expect(page.locator('#tuto')).toHaveCount(0);
  await page.waitForTimeout(800);
  const fuites = await page.evaluate(() => document.getAnimations()
    .filter((a) => /^(film-|rp-)/.test(a.animationName || '') && !a.effect?.target?.closest?.('.film-scene, .tuto-renard'))
    .map((a) => `${a.animationName} sur ${a.effect.target.tagName}.${a.effect.target.className?.baseVal ?? a.effect.target.className}`));
  expect(fuites).toEqual([]);
  const penchees = await page.evaluate(() => [...document.querySelectorAll('.vue-reglages .carte')].map((c) => getComputedStyle(c).transform).filter((t) => t !== 'none'));
  expect(penchees).toEqual([]);
});

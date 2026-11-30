// Espace Écoute (#/ecoute) : poste de radio (voix simulée, jamais le réseau), transcription cachée, shadowing, dictée complète et à trous,
// compréhension orale, avancement relu depuis le journal après rechargement, axe jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPT = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPT) { mkdirSync(CAPT, { recursive: true }); await page.screenshot({ path: `${CAPT}/${nom}.png`, fullPage: true }); } };

/** Voix japonaise simulée : chaque phrase « dite » est notée dans window.__dites et se termine presque aussitôt. */
const AVEC_VOIX = () => {
  const voices = [{ name: 'Voix de test', lang: 'ja-JP' }];
  window.__dites = [];
  const s = { getVoices: () => voices, speaking: false, cancel() {}, speak(u) { window.__dites.push(u.text); setTimeout(() => u.onend && u.onend({}), 15); }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: s, configurable: true });
};
const SANS_VOIX = () => { Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], cancel() {}, speak() {}, addEventListener() {}, removeEventListener() {} }, configurable: true }); };
const learn = (page) => page.evaluate(async () => (await window.kxApp).journal.view.learn);
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });

test('accueil : engawa, niveaux, programme, axe jour et nuit, 320 px', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute');
  await expect(page.getByRole('heading', { level: 1, name: 'Écoute' })).toBeVisible();
  await expect(page.locator('.ea-scene')).toBeVisible();
  await expect(page.locator('.ec-niveaux a')).toHaveCount(5);
  await expect(page.locator('.ec-prog-ligne').first()).toBeVisible();
  await capture(page, 'ecoute-accueil-jour');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  await capture(page, 'ecoute-accueil-nuit');
  expect(await axe(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await capture(page, 'ecoute-accueil-320');
  await page.getByRole('link', { name: /N5/ }).click();
  await expect(page.getByRole('heading', { name: 'Programme N5' })).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('sans voix japonaise : message honnête, aide d’installation, transcription lisible', async ({ page }) => {
  await page.addInitScript(SANS_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211');
  await expect(page.locator('.ec-voix-etat')).toContainText('Aucune voix japonaise');
  await expect(page.getByText('Ajouter une voix japonaise')).toBeVisible();
  await page.getByRole('button', { name: 'Écouter le dialogue' }).click();
  await expect(page.locator('#ec-statut')).toContainText('indisponible');
  await page.getByLabel('Afficher la transcription').check();
  await expect(page.locator('.ec-texte').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('écouter : transcription cachée par défaut, réécoute par réplique, affichage ligne par ligne, vitesse mémorisée', async ({ page }) => {
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211');
  await expect(page.locator('.ec-voix-etat')).toContainText('Voix japonaise disponible');
  await expect(page.locator('.ec-texte').first()).toBeHidden();
  await page.getByRole('button', { name: 'Afficher le texte de la réplique 2' }).click();
  await expect(page.locator('#ec-texte-1')).toBeVisible();
  await expect(page.locator('#ec-texte-0')).toBeHidden();
  await page.getByRole('button', { name: 'Écouter la réplique 3' }).click();
  await expect.poll(() => page.evaluate(() => window.__dites.length)).toBe(1);
  await page.getByRole('button', { name: 'Répéter ×3 la réplique 1' }).click();
  await expect.poll(() => page.evaluate(() => window.__dites.length)).toBe(4);
  await page.getByRole('button', { name: 'Écouter le dialogue' }).click();
  await expect.poll(() => page.evaluate(() => window.__dites.length)).toBe(8);
  await capture(page, 'ecoute-ecouter-jour');
  await page.getByLabel('0,75 ×').check();
  await expect.poll(async () => (await page.evaluate(async () => (await window.kxApp).journal.view.prefs['ecoute.vitesse']))?.v).toBe('v75');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByLabel('0,75 ×')).toBeChecked();
  await page.getByLabel('Afficher la transcription').check();
  await expect(page.locator('.ec-texte').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  await capture(page, 'ecoute-ecouter-nuit');
  expect(await axe(page)).toEqual([]);
});

test('dictée complète : tolérante, correction caractère par caractère, réponse au journal et avancement après rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211/dictee');
  await page.getByRole('button', { name: 'Écouter la réplique', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__dites.length)).toBe(1);
  const champ = page.getByLabel('Écrivez ce que vous entendez, en kana');
  await champ.fill('');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByText('Écrivez d’abord')).toBeVisible();
  await champ.fill('ハジメマシテ、やまだです');          // katakana, virgule : tolérés
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.ec-verdict')).toContainText('Juste');
  await expect(page.locator('.ec-c-ok').first()).toBeVisible();
  await capture(page, 'ecoute-dictee-juste');
  await page.getByRole('button', { name: 'Réplique suivante' }).click();
  await page.getByLabel('Écrivez ce que vous entendez, en kana').fill('はじめまして');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.ec-verdict')).not.toContainText('Juste');
  await expect(page.locator('.ec-c-manque, .ec-c-faux, .ec-c-en-trop').first()).toBeVisible();
  await capture(page, 'ecoute-dictee-faux');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  const l = await learn(page);
  expect(l['kc:ecoute:dic:l211-0']).toMatchObject({ n: 1, ok: 1 });
  expect(l['kc:ecoute:dic:l211-1'].n).toBe(1);
  await page.goto('/v2/index.html#/ecoute/n5');
  await expect(page.locator('.ec-prog-ligne').first()).toContainText('dictée : 1 réussie sur 2 essayées');
  expect(erreurs).toEqual([]);
});

test('dictée à trous : blancs en kana, verdict par blanc, réponse au journal', async ({ page }) => {
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211/dictee');
  await page.getByLabel(/Dictée à trous/).check();
  const blancs = page.locator('.ec-saisie-trou');
  await expect(blancs.first()).toBeVisible();
  await blancs.first().fill('zzz');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.locator('.ec-trou-liste')).toContainText('faux');
  const l = await learn(page);
  expect(Object.keys(l).some((k) => k.startsWith('kc:ecoute:dit:l211-'))).toBe(true);
});

test('shadowing : écoute puis temps de répétition minuté, passage, note enregistrée, rien d’envoyé', async ({ page }) => {
  const requetes = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) requetes.push(r.url()); });
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211/shadowing');
  await page.getByRole('button', { name: 'Démarrer le shadowing' }).click();
  await expect(page.locator('#ec-sh-statut')).toContainText('à vous de répéter');
  await expect(page.locator('progress.ec-minuteur')).toBeVisible();
  await capture(page, 'ecoute-shadowing');
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Passer la répétition' }).click();
    if (i < 3) await expect(page.locator('#ec-sh-statut')).toContainText('à vous de répéter');
  }
  await expect(page.locator('#ec-sh-statut')).toContainText('Shadowing terminé');
  await page.getByRole('button', { name: 'C’était fluide' }).click();
  await expect.poll(async () => (await learn(page))['kc:ecoute:sh:l211']?.ok).toBe(1);
  expect(requetes).toEqual([]);
  expect(await axe(page)).toEqual([]);
});

test('comprendre : les vraies questions de l’écoute, réponses au journal', async ({ page }) => {
  await page.addInitScript(AVEC_VOIX);
  await ouvrir(page, {}, '#/ecoute/l211/comprendre');
  await page.getByRole('button', { name: 'Commencer les questions' }).click();
  await expect(page.getByText('Question 1 sur 2')).toBeVisible();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await page.getByRole('button', { name: 'Question suivante' }).click();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await page.getByRole('button', { name: 'Voir le résumé' }).click();
  await expect(page.getByRole('heading', { name: 'Résultat' })).toBeVisible();
  const l = await learn(page);
  expect(Object.keys(l).filter((k) => k.includes('v2~ecoute~211') || k.includes('v2:ecoute:211')).length).toBe(2);
  expect(await axe(page)).toEqual([]);
});

test('écoute inconnue : message, pas de page blanche', async ({ page }) => {
  await ouvrir(page, {}, '#/ecoute/l999');
  await expect(page.getByRole('heading', { name: 'Écoute introuvable' })).toBeVisible();
});

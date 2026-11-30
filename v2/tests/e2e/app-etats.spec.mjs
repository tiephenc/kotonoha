// PH-4, écrans : états de chargement, d'erreur et contexte non sécurisé (ET-01 à ET-03 pour PREM-1) ; les réglages restent
// accessibles quand le catalogue est indisponible (le journal local, lui, ne dépend pas du catalogue).
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, ORIGINE } from '../lib/app-aide.mjs';

const CATALOGUE = '**/v2/donnees/catalogue-v1/*.json';

test('chargement : indicateur annoncé et squelette tant que le catalogue arrive', async ({ page }) => {
  let ouvrirVanne; const vanne = new Promise((r) => { ouvrirVanne = r; });
  await page.route(CATALOGUE, async (r) => { await vanne; await r.continue(); });
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  await page.goto('/v2/index.html#/parcours');
  await expect(page.getByRole('status').filter({ hasText: 'Chargement du contenu des leçons…' })).toBeVisible();
  await expect(page.locator('#vue')).toHaveAttribute('aria-busy', 'true');
  await expect(page).toHaveTitle('Chargement · KOTONOHA');
  expect(await axe(page)).toEqual([]);
  ouvrirVanne();
  // nouvel apprenant : le parcours ouvre le niveau de la leçon recommandée (N5)
  await expect(page.getByRole('heading', { level: 1, name: 'Parcours N5' })).toBeVisible();
  await expect(page.locator('#vue')).toHaveAttribute('aria-busy', 'false');
});

test('catalogue indisponible : message, détail, nouvel essai qui réussit', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  let panne = true;
  await page.route(CATALOGUE, (r) => (panne ? r.abort() : r.continue()));
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  await page.goto('/v2/index.html#/lecon/1');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
  await expect(page.getByText('Le contenu des leçons n’a pas pu être chargé.')).toBeVisible();
  await expect(page.locator('#erreur-detail')).toContainText('Détail technique');
  expect(await axe(page)).toEqual([]);
  // les réglages restent utilisables : ils ne dépendent pas du catalogue
  await page.locator('#nav-principale').getByRole('link', { name: 'Profil', exact: true }).click();
  await page.locator('#sous-nav').getByRole('link', { name: 'Réglages', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible();
  await page.goBack(); await page.goBack(); // Réglages → Profil → leçon en panne
  panne = false;
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Leçon 1 ·/ })).toBeVisible();
  expect(erreurs.filter((e) => !/Failed to load resource|ERR_FAILED|net::/.test(e))).toEqual([]);
});

test('catalogue altéré (empreinte fausse) : refusé, jamais affiché', async ({ page }) => {
  await page.route('**/v2/donnees/catalogue-v1/v1-unites.json', async (r) => { const rep = await r.fetch(); await r.fulfill({ response: rep, body: (await rep.text()).replace('Les verbes', 'Les verbez') }); });
  await ouvrir(page, null, '#/parcours');
  await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
  await expect(page.locator('#erreur-detail')).toContainText('altéré');
});

test('manifeste des 1 890 identifiants bloqués altéré ou absent : catalogue refusé, jamais affiché', async ({ page }) => {
  let mode = 'altere';
  await page.route('**/v2/donnees/identifiants-bloques-1890.tsv', async (r) => {
    if (mode === 'absent') return r.fulfill({ status: 404, body: '' });
    const rep = await r.fetch(); await r.fulfill({ response: rep, body: (await rep.text()).replace('V200', 'V201') });
  });
  await ouvrir(page, null, '#/parcours');
  await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
  await expect(page.locator('#erreur-detail')).toContainText('identifiants bloqués altéré');
  mode = 'absent';
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.locator('#erreur-detail')).toContainText('identifiants-bloques-1890.tsv');
  await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
});

test('contexte non sécurisé : message clair, rien n’est lu ni écrit', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'isSecureContext', { value: false }));
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  await page.goto('/v2/index.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', 'non-securise');
  await expect(page.getByRole('heading', { level: 1, name: 'Page à ouvrir dans un contexte sécurisé' })).toBeVisible();
  await expect(page.getByText('Rien n’a été lu ni écrit.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('le contenu est sûr : aucune donnée n’est interprétée comme du HTML', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/1');
  // aucun script ni attribut d'événement injecté par une donnée ; tous les kanji du texte sont des nœuds texte
  expect(await page.locator('#vue script, #vue [onclick], #vue [onerror]').count()).toBe(0);
  const ruby = await page.locator('#vue ruby').count();
  expect(ruby).toBeGreaterThan(50);
  expect(await page.locator('#vue ruby > rt').first().textContent()).toMatch(/^[ぁ-ゟー]+$/);
});

// Espace Kanji (#/kanji) : écritoire, parcours par niveau et par leçon, fiche (ordre des traits KanjiVG), recherche, copie guidée, tracé de mémoire,
// bilan trait par trait, réponses enregistrées au journal (`kanji:`), états dérivés, tracés indisponibles, accessibilité jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';
import { polylignePourChemin, reechantillonner } from '../../src/core/kana-trace.js';

const KVG = JSON.parse(readFileSync(new URL('../../donnees/catalogue-v1/v1-kvg.json', import.meta.url), 'utf8')).valeur;
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const traitsDe = (car) => KVG[car].split('|');
/** Traits d'un kanji en points [x, y] du cadre 109 (rééchantillonnés), réduits à 80 % et centrés. */
const points = (car, { sauter = [], envers = [] } = {}) => traitsDe(car).map((d, i) => {
  const p = reechantillonner(polylignePourChemin(d), 24).map(([x, y]) => [x * 0.8 + 10, y * 0.8 + 10]);
  return envers.includes(i) ? p.reverse() : p;
}).filter((_, i) => !sauter.includes(i));
/** Trace des traits à la souris dans la zone d'écriture. */
async function tracer(page, traits) {
  const svg = page.locator('.zt-svg');
  await svg.scrollIntoViewIfNeeded();
  const b = await svg.boundingBox();
  const X = (x) => b.x + (x / 109) * b.width, Y = (y) => b.y + (y / 109) * b.height;
  for (const t of traits) {
    await page.mouse.move(X(t[0][0]), Y(t[0][1]));
    await page.mouse.down();
    for (const [x, y] of t.slice(1)) await page.mouse.move(X(x), Y(y));
    await page.mouse.up();
  }
}
const reponses = (page) => page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer' && o.subject.startsWith('kf:kanji:'))
  .map((o) => ({ s: o.subject, ok: o.payload.ok, aid: o.payload.aid ?? null, fmt: o.payload.fmt, prv: o.payload.prv })));

test('écritoire : kanji du jour animé, entrées, tableau d’état, licence KanjiVG, accessibilité jour et nuit, console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kanji');
  await expect(page.getByRole('heading', { level: 1, name: 'Kanji' })).toBeVisible();
  await expect(page).toHaveTitle('Kanji · KOTONOHA');
  await expect(page.locator('.kj-entree')).toHaveCount(4);
  await expect(page.locator('#kj-licence')).toContainText('KanjiVG');
  await expect(page.locator('#kj-licence')).toContainText('CC BY-SA 3.0');
  await expect(page.locator('.kj-vedette-trace .zt-apercu')).toBeVisible();
  // premier kanji du parcours (leçon N5-1), et non le premier par numéro de leçon (起, N4)
  await expect(page.locator('.kj-vedette-trace .zt-trait')).toHaveCount(traitsDe('人').length);
  await expect(page.locator('.kj-vedette-sens')).toContainText('人');
  await expect(page.locator('.kj-vedette-sens')).toContainText('personne');
  expect(await page.locator('.kj-table tbody tr').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.kj-table tbody tr').last()).toContainText('Tous');
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('parcourir : niveaux, leçons, liste filtrable par état, fiche d’un kanji avec ordre des traits', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kanji/parcourir');
  await expect(page.getByRole('heading', { level: 1, name: 'Parcourir' })).toBeVisible();
  await expect(page.locator('.kj-niveau[aria-current="true"]')).toHaveText('N5'); // premier niveau du parcours
  await page.locator('.kj-niveau', { hasText: 'N4' }).click();
  await expect(page.locator('.kj-niveau[aria-current="true"]')).toHaveText('N4');
  expect(await page.locator('.kj-lecon').count()).toBeGreaterThan(5);
  await expect(page.locator('.kj-lecon').first()).toContainText('起');
  expect(await axe(page)).toEqual([]);
  await page.locator('.kj-lecon').first().click();
  await expect(page).toHaveURL(/#\/kanji\/liste\/l1$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('leçon 1');
  const tuiles = page.locator('.kj-tuile');
  await expect(tuiles.first()).toContainText('起');
  await expect(page.locator('.kj-grille-bloc [role=status]')).toContainText('affichés sur');
  await page.getByRole('button', { name: 'Maîtrisé', exact: true }).click();
  await expect(page.locator('.kj-vide')).toContainText('Aucun kanji « maîtrisé »');
  await page.getByRole('button', { name: 'Tous', exact: true }).click();
  await tuiles.first().click();
  await expect(page).toHaveURL(/#\/kanji\/fiche\/u8d77$/);
  await expect(page.locator('#kj-fiche-t')).toHaveText('起');
  await expect(page.locator('.kj-fiche-sens')).toHaveText('se lever');
  await expect(page.locator('.kj-champs')).toContainText('キ');
  await expect(page.locator('.kj-champs')).toContainText('お-きる');
  await expect(page.locator('.kj-exemples li').first()).toContainText('起');
  await expect(page.locator('.kj-fiche-trace .zt-trait')).toHaveCount(traitsDe('起').length);
  await expect(page.locator('.kj-fiche-trace .zt-num')).toHaveCount(traitsDe('起').length);
  await expect(page.locator('.kj-fiche-feuille [role=status]')).toContainText('10 traits');
  await expect(page.getByRole('link', { name: /leçon 1/ })).toBeVisible();
  await page.getByRole('button', { name: 'Rejouer l’animation' }).click();
  await expect(page.locator('.kj-fiche-trace .zt-anime')).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('link', { name: /Suivant/ }).click();
  await expect(page).toHaveURL(/#\/kanji\/fiche\/u[0-9a-f]+$/);
  expect(erreurs).toEqual([]);
});

test('recherche : caractère, sens français, lecture en kana et en rōmaji, aucun résultat', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kanji/chercher');
  const q = page.getByLabel('Chercher un kanji');
  await q.fill('起');
  await q.press('Enter');
  await expect(page.locator('.kj-tuile').first()).toContainText('起');
  await q.fill('se lever');
  await q.press('Enter');
  await expect(page.locator('.kj-tuile').first()).toContainText('起');
  await q.fill('おきる');
  await page.getByRole('button', { name: 'Chercher', exact: true }).click();
  await expect(page.locator('.kj-tuile', { hasText: '起' })).toBeVisible();
  await q.fill('shoku');
  await q.press('Enter');
  await expect(page.locator('.kj-tuile', { hasText: '食' })).toBeVisible();
  await q.fill('zzzzqq');
  await q.press('Enter');
  await expect(page.locator('.kj-resultats [role=status]')).toContainText('Aucun kanji pour');
  await q.fill('');
  await q.press('Enter');
  await expect(page.locator('.kj-resultats [role=status]')).toContainText('Tapez un kanji');
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('copie guidée : trait par trait, juste, enregistrée au journal (facette K-ECR), persistante après rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kanji/ecrire/copie/u65e5');
  await expect(page.locator('.kj-progression')).toContainText('kanji 1 sur 1');
  await expect(page.locator('.kj-grand')).toHaveText('日');
  await expect(page.locator('.kj-seance-zone .zt-guide .zt-trait')).toHaveCount(4);
  await expect(page.locator('#kj-valider')).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await tracer(page, points('日'));
  await expect(page.locator('#kj-valider')).toBeEnabled();
  await page.locator('#kj-valider').click();
  await expect(page.locator('.kj-verdict')).toContainText('Juste.');
  await expect(page.locator('.kj-bilan-traits li')).toHaveCount(4);
  await expect(page.locator('.kj-bilan-traits li[data-statut="ok"]')).toHaveCount(4);
  const r = await reponses(page);
  expect(r).toEqual([{ s: 'kf:kanji:u65e5#K-ECR', ok: true, aid: null, fmt: 'trace-copie', prv: 3 }]);
  await page.locator('#kj-suite').click();
  await expect(page.getByRole('heading', { level: 2, name: 'Bilan de la série' })).toBeVisible();
  await expect(page.locator('.kj-bilan')).toContainText('1 kanji juste sur 1');
  expect(await axe(page)).toEqual([]);
  await page.reload();
  expect((await reponses(page)).length).toBe(1);
  await ouvrir(page, {}, '#/kanji/fiche/u65e5');
  await expect(page.locator('.kj-etat')).toContainText('En cours');
  expect(erreurs).toEqual([]);
});

test('de mémoire : trait manquant signalé, réessayer, puis juste ; modèle montré = réponse aidée ; « je ne m’en souviens pas »', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kanji/ecrire/memoire/u98df');
  await expect(page.locator('.kj-sens-grand')).toContainText('manger');
  await expect(page.locator('.kj-grand')).toHaveCount(0);
  await expect(page.locator('.kj-indices')).toContainText('〇');
  await expect(page.locator('.kj-indices')).not.toContainText('食');
  await expect(page.locator('.zt-guide')).toHaveCount(0);
  const n = traitsDe('食').length;
  await tracer(page, points('食', { sauter: [n - 1] }));
  await page.locator('#kj-valider').click();
  await expect(page.locator('.kj-verdict')).toContainText('À revoir.');
  await expect(page.locator('.kj-bilan-traits li[data-statut="manquant"]')).toHaveCount(1);
  await expect(page.locator('.kj-bilan-traits li').last()).toContainText('manquant');
  await expect(page.locator('.kj-retour')).toContainText('trait');
  expect((await reponses(page)).map((x) => x.ok)).toEqual([false]);
  // réessayer : zone neuve, tracé fidèle
  await page.locator('#kj-reessayer').click();
  await expect(page.locator('.zt-user path')).toHaveCount(0);
  await tracer(page, points('食'));
  await page.locator('#kj-valider').click();
  await expect(page.locator('.kj-verdict')).toContainText('Juste.');
  expect((await reponses(page)).map((x) => [x.ok, x.fmt])).toEqual([[false, 'trace'], [true, 'trace']]);
  // modèle montré avant de tracer : réponse aidée
  await ouvrir(page, {}, '#/kanji/ecrire/memoire/u65e5');
  await page.getByRole('button', { name: 'Montrer le modèle' }).click();
  await expect(page.locator('.zt-modele .zt-trait')).toHaveCount(4);
  await tracer(page, points('日'));
  await page.locator('#kj-valider').click();
  await expect(page.locator('.kj-verdict')).toContainText('Réussi avec le modèle');
  expect((await reponses(page)).at(-1)).toMatchObject({ s: 'kf:kanji:u65e5#K-ECR', ok: true, aid: 'decisive' });
  // abandon
  await ouvrir(page, {}, '#/kanji/ecrire/memoire/u8d77');
  await page.locator('#kj-oubli').click();
  await expect(page.locator('.kj-verdict')).toContainText('Pas de souci.');
  await expect(page.locator('.zt-modele .zt-trait')).toHaveCount(traitsDe('起').length);
  expect((await reponses(page)).at(-1)).toMatchObject({ s: 'kf:kanji:u8d77#K-ECR', ok: false });
  await ouvrir(page, {}, '#/kanji/fiche/u8d77');
  await expect(page.locator('.kj-fiche-sous .kj-etat')).toContainText('À revoir');
  expect(erreurs).toEqual([]);
});

test('séries : choix des sources, série de 5, kanji ratés à reprendre ; source vide ; adresses invalides', async ({ page }) => {
  await ouvrir(page, {}, '#/kanji/ecrire');
  await expect(page.getByRole('heading', { level: 1, name: 'S’exercer à écrire' })).toBeVisible();
  await page.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.getByRole('button', { name: '5', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await axe(page)).toEqual([]);
  await page.locator('a.kj-source', { hasText: 'Nouveaux' }).first().click();
  await expect(page).toHaveURL(/#\/kanji\/ecrire\/copie\/nouveaux$/);
  await expect(page.locator('.kj-progression')).toContainText('kanji 1 sur 5');
  // « à reprendre » est vide : message honnête
  await ouvrir(page, {}, '#/kanji/ecrire/memoire/revoir');
  await expect(page.getByText('aucun kanji n’y correspond')).toBeVisible();
  await ouvrir(page, {}, '#/kanji/ecrire/memoire/bizarre');
  await expect(page.getByText('n’existe pas')).toBeVisible();
  await ouvrir(page, {}, '#/kanji/fiche/u0041');
  await expect(page.getByText('n’existe pas')).toBeVisible();
  await ouvrir(page, {}, '#/kanji/inconnu');
  await expect(page.getByText('n’existe pas')).toBeVisible();
});

test('tracés indisponibles : message clair, fiches et listes restent utilisables, nouvel essai possible', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  let coupe = true;
  await page.route('**/v1-kvg.json', (route) => (coupe ? route.abort() : route.continue()));
  await ouvrir(page, {}, '#/kanji/fiche/u8d77');
  await expect(page.locator('.kj-fiche-sens')).toHaveText('se lever');
  await expect(page.locator('.kj-fiche-trace')).toContainText('tracés KanjiVG n’ont pas pu être lus');
  await ouvrir(page, {}, '#/kanji/ecrire/copie/u8d77');
  await expect(page.getByText('tracés KanjiVG n’ont pas pu être lus')).toBeVisible();
  coupe = false;
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.locator('.kj-progression')).toContainText('kanji 1 sur 1');
  expect(await axe(page)).toEqual([]);
  expect(erreurs.filter((e) => !/v1-kvg|Failed to load|net::ERR/.test(e))).toEqual([]);
});

test('téléphone 320 px : aucun défilement horizontal, cibles tactiles, écriture au doigt', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const h of ['#/kanji', '#/kanji/parcourir', '#/kanji/liste/n4', '#/kanji/fiche/u8d77', '#/kanji/chercher', '#/kanji/ecrire', '#/kanji/ecrire/copie/u65e5', '#/kanji/ecrire/memoire/u8d77']) {
    await ouvrir(page, {}, h);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.locator('.zt-svg, .kj-tuile, .kj-lecon, .kj-fiche, .kj-source, .kj-vedette-trace svg, #kj-q').first().waitFor();
    expect(await sansDefilementHorizontal(page), h).toBe(true);
  }
  await ouvrir(page, {}, '#/kanji/ecrire/copie/u65e5');
  const b = await page.locator('.zt-svg').boundingBox();
  expect(b.width).toBeGreaterThan(250);
  await tracer(page, points('日'));
  await page.locator('#kj-valider').click();
  await expect(page.locator('.kj-verdict')).toContainText('Juste.');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
});

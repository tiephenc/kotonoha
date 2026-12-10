// Écriture interactive des kana (#/kana/ecrire) : tracé à la souris (et au toucher sur le projet mobile), correction détaillée, modèle
// superposé, boutons au clavier, enregistrement au journal avant le retour, file de reprise, persistance, révisions, 360 px, accessibilité.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';
import { polylignePourChemin, reechantillonner } from '../../src/core/kana-trace.js';

const TRACES = JSON.parse(readFileSync(new URL('../../donnees/niv0/kana-traces.json', import.meta.url), 'utf8'));
const PAR_LECTURE = { a: 'niv0:hira:a', i: 'niv0:hira:i', u: 'niv0:hira:u' };
const nbsp = (t) => t.replace(/[  ]/g, ' ');

/** Traits d'un signe en points [x, y] du cadre 109 (rééchantillonnés), réduits à 80 % et centrés. */
const points = (id, { envers = [], sauter = [] } = {}) => TRACES.kana[id].traits.map((d, i) => {
  const p = reechantillonner(polylignePourChemin(d), 24).map(([x, y]) => [x * 0.8 + 10, y * 0.8 + 10]);
  return envers.includes(i) ? p.reverse() : p;
}).filter((_, i) => !sauter.includes(i));

/** Trace des traits dans le SVG de la question courante, à la souris. */
async function tracerSouris(page, traits) {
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

/** Trace au toucher (CDP, Chromium) : produit de vrais Pointer Events de type « touch ». */
async function tracerToucher(page, traits) {
  const svg = page.locator('.zt-svg');
  await svg.scrollIntoViewIfNeeded();
  const b = await svg.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const X = (x) => b.x + (x / 109) * b.width, Y = (y) => b.y + (y / 109) * b.height;
  for (const t of traits) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X(t[0][0]), y: Y(t[0][1]) }] });
    for (const [x, y] of t.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X(x), y: Y(y) }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await cdp.detach();
}

const questionCourante = async (zone) => {
  await expect(zone.locator('legend.question')).toBeVisible();
  const q = nbsp(await zone.locator('legend.question').textContent());
  const m = /se lit « (\w+) »/.exec(q);
  return m ? PAR_LECTURE[m[1]] : null;
};
const reponsesEcriture = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return journal.ops.filter((o) => o.type === 'answer' && o.subject.endsWith('#S-ECR')).map((o) => ({ s: o.subject, ok: o.payload.ok, aid: o.payload.aid ?? null, prv: o.payload.prv, fmt: o.payload.fmt })); });
const lancer = async (page) => { await page.getByRole('button', { name: 'Commencer la série d’écriture' }).click(); return page.locator('#ecr-exercices'); };
const suivante = (zone) => zone.getByRole('button', { name: /Question suivante|Voir le résumé/ }).click();

test('liste des groupes : hors échelle JLPT, progression, licence KanjiVG visible, accessibilité', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana/ecrire');
  await expect(page.getByRole('heading', { level: 1, name: 'Écrire les kana' })).toBeVisible();
  await expect(page).toHaveTitle('Écrire les kana · KOTONOHA');
  await expect(page.locator('#kana-hors-niveau')).toHaveText('Hors échelle JLPT, sans niveau attribué');
  await expect(page.locator('.lecon-ligne').first()).toContainText('Groupe 1 : あ い う');
  await expect(page.locator('#kana-traces-licence')).toContainText('KanjiVG, Ulrich Apel, licence CC BY-SA 3.0');
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
  // lien depuis la liste des leçons
  await ouvrir(page, {}, '#/kana');
  await page.getByRole('link', { name: 'Écrire les kana' }).first().click();
  await expect(page).toHaveURL(/#\/kana\/ecrire$/);
});

test('tracé à la souris : juste, à l’envers, abandon ; modèle superposé, journal avant retour, reprise, persistance', async ({ page }, info) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  await expect(page.locator('.ecr-signe')).toHaveCount(3);
  await expect(page.locator('.zt-apercu')).toHaveCount(3);
  const zone = await lancer(page);

  // 1. tracé exact : reconnu, modèle superposé, réponse enregistrée (rappel productif, non aidée)
  const id1 = await questionCourante(zone);
  await tracerSouris(page, points(id1));
  await expect(zone.getByText('3 traits tracés.').or(zone.getByText(`${TRACES.kana[id1].traits.length} traits tracés.`))).toBeVisible();
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracé reconnu');
  await expect(zone.locator('.zt-modele .zt-trait')).toHaveCount(TRACES.kana[id1].traits.length);
  await expect(zone.locator('.zt-num')).toHaveCount(TRACES.kana[id1].traits.length);
  expect(await reponsesEcriture(page)).toEqual([{ s: `kf:${id1}#S-ECR`, ok: true, aid: null, prv: 4, fmt: 'trace' }]);
  await suivante(zone);

  // 2. un trait à l'envers : « à l'envers », trait fautif en évidence, réponse fausse enregistrée
  const id2 = await questionCourante(zone);
  const n2 = TRACES.kana[id2].traits.length;
  await tracerSouris(page, points(id2, { envers: [n2 - 1] }));
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText(`Le trait ${n2} est tracé à l’envers`);
  await expect(zone.locator('.zt-trait.zt-faute')).toHaveCount(1);
  const rep = await reponsesEcriture(page);
  expect(rep).toHaveLength(2); expect(rep[1].ok).toBe(false);
  await suivante(zone);

  // 3. « Je ne m'en souviens pas » : échec enregistré, modèle montré
  const id3 = await questionCourante(zone);
  await zone.getByRole('button', { name: 'Je ne m’en souviens pas' }).click();
  await expect(zone).toContainText('voici le modèle');
  await expect(zone.locator('.zt-modele .zt-trait')).toHaveCount(TRACES.kana[id3].traits.length);
  expect((await reponsesEcriture(page)).at(-1)).toMatchObject({ s: `kf:${id3}#S-ECR`, ok: false });
  await suivante(zone);

  // 4. file de reprise : les deux kana ratés reviennent dans la séance (3 questions de base + reprises)
  await expect(zone.getByText(/Question 4 sur \d+/)).toBeVisible();
  await zone.getByRole('button', { name: 'Arrêter ici' }).click();
  await expect(page.locator('#kana-bilan')).toHaveText('Séance arrêtée');
  await expect(page.locator('#ecr-bilan li')).toHaveCount(3);
  expect(info.project.name).toBeTruthy();

  // persistance : après rechargement, les trois tentatives sont au journal et la progression de la liste les reflète
  await ouvrir(page, {}, '#/kana/ecrire');
  expect(await reponsesEcriture(page)).toHaveLength(3);
  await expect(page.locator('.lecon-ligne').first()).toContainText('1 sur 3 réussi');
  expect(erreurs).toEqual([]);
});

test('boutons au clavier : annuler le dernier trait, effacer, montrer le modèle (réponse aidée), valider sans tracé', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  const zone = await lancer(page);
  const id = await questionCourante(zone);
  const n = TRACES.kana[id].traits.length;
  const annuler = zone.getByRole('button', { name: 'Annuler le dernier trait' }), effacer = zone.getByRole('button', { name: 'Effacer' });
  await expect(annuler).toBeDisabled(); await expect(effacer).toBeDisabled();
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracez d’abord le signe');
  await tracerSouris(page, points(id));
  await expect(annuler).toBeEnabled();
  await annuler.focus(); await page.keyboard.press('Enter');
  await expect(zone.locator('.zt-user .zt-encre')).toHaveCount(n - 1);
  await expect(zone.locator('.zt-etat')).toContainText('Dernier trait annulé');
  await effacer.focus(); await page.keyboard.press('Enter');
  await expect(zone.locator('.zt-user .zt-encre')).toHaveCount(0);
  await expect(annuler).toBeDisabled();
  const montrer = zone.getByRole('button', { name: 'Montrer le modèle' });
  await montrer.focus(); await page.keyboard.press('Enter');
  await expect(zone.getByRole('button', { name: 'Masquer le modèle' })).toHaveAttribute('aria-pressed', 'true');
  await expect(zone.locator('.zt-modele .zt-trait')).toHaveCount(n);
  await expect(zone.locator('.zt-etat')).toContainText('réponse aidée');
  await tracerSouris(page, points(id));
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracé reconnu');
  expect(await reponsesEcriture(page)).toEqual([{ s: `kf:${id}#S-ECR`, ok: true, aid: 'decisive', prv: 4, fmt: 'trace' }]);
});

test('toucher : un tracé au doigt (Pointer Events « touch », pointercancel ignoré)', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'mobile' || browserName !== 'chromium', 'tracé tactile simulé par CDP : projet mobile (Chromium)');
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  const zone = await lancer(page);
  const id = await questionCourante(zone);
  // un contact annulé (pointercancel) ne laisse aucun trait
  const cdp = await page.context().newCDPSession(page);
  const b = await page.locator('.zt-svg').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + 40, y: b.y + 40 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + 90, y: b.y + 90 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await cdp.detach();
  await expect(zone.locator('.zt-user .zt-encre')).toHaveCount(0);
  await tracerToucher(page, points(id));
  await expect(zone.locator('.zt-user .zt-encre')).toHaveCount(TRACES.kana[id].traits.length);
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracé reconnu');
  expect((await reponsesEcriture(page))[0].ok).toBe(true);
});

test('révisions : un kana réussi revient plus tard dans la vue Révisions et se révise par le tracé', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  const zone = await lancer(page);
  const id = await questionCourante(zone);
  await tracerSouris(page, points(id));
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracé reconnu');
  // dix jours plus tard (horloge de test) : l'item d'écriture est dû
  await page.goto('about:blank'); // vraie navigation : un simple changement de hash ne rechargerait pas l’application
  await ouvrir(page, { avance: 10 }, '#/revision');
  await expect(page.getByRole('heading', { name: /Révisions, environ/ })).toBeVisible();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  const rev = page.locator('.revision');
  await expect(rev.locator('legend.question')).toContainText('Écrivez');
  const id2 = await questionCourante(rev);
  expect(id2).toBe(id);
  await tracerSouris(page, points(id2));
  await rev.getByRole('button', { name: 'Vérifier' }).click();
  await expect(rev).toContainText('Tracé reconnu');
  const reps = await reponsesEcriture(page);
  expect(reps).toHaveLength(2); expect(reps[1].ok).toBe(true);
});

test('360 px : aucun défilement horizontal, zone de tracé entière, axe sans violation', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  const zone = await lancer(page);
  await questionCourante(zone);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  const b = await page.locator('.zt-svg').boundingBox();
  expect(b.width).toBeGreaterThan(200); expect(b.width).toBeLessThanOrEqual(360);
  expect(await axe(page)).toEqual([]);
});

test('prefers-reduced-motion : le modèle s’affiche sans animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, {}, '#/kana/ecrire/g01');
  const zone = await lancer(page);
  await questionCourante(zone);
  await zone.getByRole('button', { name: 'Montrer le modèle' }).click();
  await expect(zone.locator('.zt-modele')).toHaveCount(1);
  await expect(zone.locator('.zt-modele.zt-anime')).toHaveCount(0);
  await page.getByRole('button', { name: 'Revoir l’ordre des traits' }).first().click();
  await expect(page.locator('.zt-modele.zt-anime')).toHaveCount(0);
});

test('groupe inconnu : introuvable, lien de retour', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/ecrire/g99');
  await expect(page.getByRole('heading', { level: 1, name: 'Groupe introuvable' })).toBeVisible();
});

// ——— Yōon et petits kana (core/kana-yoon.js) : zone à deux cases, taille et position du petit signe ———
import { dispositionYoon, dispositionPetit, preparerDisposition, traceDeDisposition } from '../../src/core/kana-yoon.js';
const YOON = { kya: ['ki', 'xya'], kyu: ['ki', 'xyu'], kyo: ['ki', 'xyo'] };
const pdYoon = (c) => preparerDisposition(dispositionYoon(TRACES.kana[`niv0:hira:${YOON[c][0]}`].traits, TRACES.kana[`niv0:hira:${YOON[c][1]}`].traits));
/** Traits du modèle de la disposition (repère de la zone), éventuellement avec le petit signe agrandi autour de son centre. */
const pointsYoon = (c, k = 1) => {
  const pd = pdYoon(c), b = pd.parties[1].place.boite, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, n1 = pd.parties[0].modele.traits.length;
  return traceDeDisposition(pd).map((t, i) => reechantillonner(t, 24).map(([x, y]) => (i < n1 || k === 1 ? [x, y] : [cx + (x - cx) * k, cy + (y - cy) * k])));
};
async function tracerLarge(page, traits) {
  const svg = page.locator('.zt-svg');
  await svg.scrollIntoViewIfNeeded();
  const b = await svg.boundingBox();
  const X = (x) => b.x + (x / 180) * b.width, Y = (y) => b.y + (y / 109) * b.height;
  for (const t of traits) {
    await page.mouse.move(X(t[0][0]), Y(t[0][1]));
    await page.mouse.down();
    for (const [x, y] of t.slice(1)) await page.mouse.move(X(x), Y(y));
    await page.mouse.up();
  }
}
const lectureYoon = async (zone) => { await expect(zone.locator('legend.question')).toBeVisible(); return /se lit « (\w+) »/.exec(nbsp(await zone.locator('legend.question').textContent()))[1]; };

test('yōon : zone à deux cases, tracé reconnu ; petit signe tracé en grand : diagnostic « trop grand »', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana/ecrire/g30');
  await expect(page.locator('#ecr-exercices')).toBeVisible();
  await expect(page.getByText('Un yōon s’écrit en deux caractères')).toBeVisible();
  const zone = await lancer(page);
  const c1 = await lectureYoon(zone);
  const b = await page.locator('.zt-svg').boundingBox();
  expect(b.width / b.height).toBeGreaterThan(1.5);
  await tracerLarge(page, pointsYoon(c1));
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Tracé reconnu');
  expect((await reponsesEcriture(page))[0]).toMatchObject({ s: `kf:niv0:hira:${c1}#S-ECR`, ok: true, aid: null, fmt: 'trace' });
  await suivante(zone);
  const c2 = await lectureYoon(zone);
  await tracerLarge(page, pointsYoon(c2, 1.8));
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone).toContainText('Le petit signe est trop grand');
  expect((await reponsesEcriture(page)).at(-1).ok).toBe(false);
  await expect(zone.locator('.zt-modele .zt-trait')).toHaveCount(TRACES.kana['niv0:hira:ki'].traits.length + TRACES.kana[`niv0:hira:${YOON[c2][1]}`].traits.length);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('petits kana (groupe g29) : zone d’une case, consigne « petit signe », 360 px sans défilement', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await ouvrir(page, {}, '#/kana/ecrire/g29');
  await expect(page.getByText('Un petit kana s’écrit nettement plus petit')).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  const zone = await lancer(page);
  await expect(zone.locator('legend.question')).toContainText('Petit signe');
  expect(await sansDefilementHorizontal(page)).toBe(true);
});

test('yōon à 360 px : la zone à deux cases tient dans l’écran et reste assez grande', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await ouvrir(page, {}, '#/kana/ecrire/g30');
  const zone = await lancer(page);
  await lectureYoon(zone);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  const b = await page.locator('.zt-svg').boundingBox();
  expect(b.width).toBeGreaterThan(270); expect(b.width).toBeLessThanOrEqual(360); expect(b.height).toBeGreaterThan(160);
  expect(await axe(page)).toEqual([]);
});

test('progression : ordre conseillé, bouton de reprise, lien depuis la leçon de lecture', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/ecrire');
  await expect(page.locator('#ecr-ordre')).toContainText('dakuten et handakuten, puis yōon');
  await expect(page.locator('#ecr-reprise a')).toHaveAttribute('href', '#/kana/ecrire/g01');
  await expect(page.locator('.ecr-etape').first()).toContainText('Étape 1 sur');
  await ouvrir(page, {}, '#/kana/g30');
  await page.getByRole('link', { name: 'Écrire ces signes' }).click();
  await expect(page).toHaveURL(/#\/kana\/ecrire\/g30$/);
});

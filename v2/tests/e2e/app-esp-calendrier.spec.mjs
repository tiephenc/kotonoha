// Espace Calendrier (#/calendrier) : le koyomi. Mois et semaine, historique du jour, séance planifiée puis déplacée, jour de repos,
// pause sur plusieurs jours, date d'examen visée ; documents `seance` et `repos` ; persistance après rechargement ; ton jamais culpabilisant.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: true }); };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const jourPlus = (page, n) => page.evaluate((k) => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 + k * 864e5).toISOString().slice(0, 10), n);
const docs = (page, type) => page.evaluate(async (ty) => { const { ctx } = await window.kxApp; return (await ctx.docs.lister(ty)).map((d) => d.data); }, type);
/** Ouvre le calendrier en vue du mois (sur téléphone, il s'ouvre sur la semaine : vue plus lisible, testée à part). */async function ouvrirMois(page) {  await ouvrir(page, {}, '#/calendrier');  const mois = page.getByRole('button', { name: 'Mois', exact: true });  if ((await mois.getAttribute('aria-pressed')) !== 'true') await mois.click();  await expect(mois).toHaveAttribute('aria-pressed', 'true');}

test('rendu : koyomi du mois, légende, détail du jour ; axe jour et nuit ; console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirMois(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Calendrier' })).toBeVisible();
  await expect(page).toHaveTitle('Calendrier · KOTONOHA');
  await expect(page.locator('.koyomi .jour').first()).toBeVisible();
  await expect(page.locator('.koyomi .jour[aria-current="date"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 2, name: 'Rythme jusqu’à l’examen' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Périodes de travail et de pause' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Jours d’étude habituels' })).toBeVisible();
  const texte = (await page.locator('.vue-calendrier').innerText()).toLowerCase();
  for (const mot of ['en retard', 'retard accumulé', 'série perdue', 'manqué']) expect(texte).not.toContain(mot);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'calendrier-jour');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'calendrier-nuit');
  expect(erreurs).toEqual([]);
});

test('mois et semaine : navigation, retour à aujourd’hui, mode annoncé', async ({ page }) => {
  await ouvrirMois(page);
  const titre = page.locator('#cal-titre');
  const avant = await titre.innerText();
  await page.getByRole('button', { name: 'Mois suivant' }).click();
  await expect(titre).not.toHaveText(avant, { useInnerText: true });
  await page.getByRole('button', { name: 'Revenir à aujourd’hui' }).click();
  await expect(titre).toHaveText(avant, { useInnerText: true });
  await page.getByRole('button', { name: 'Semaine', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Semaine', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(titre).toContainText('Semaine du');
  await expect(page.locator('.koyomi .jour')).toHaveCount(7);
  await page.getByRole('button', { name: 'Semaine suivante' }).click();
  await page.getByRole('button', { name: 'Mois', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mois', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('séance planifiée, déplacée puis retirée ; jour de repos ; persistance après rechargement', async ({ page }) => {
  await ouvrirMois(page);
  const demain = await jourPlus(page, 1), apres = await jourPlus(page, 3);
  await page.locator(`.koyomi .jour[data-jour="${demain}"]`).click();
  await page.getByRole('button', { name: 'Planifier une séance ce jour' }).click();
  await expect(page.getByText('Séance prévue : 20 min')).toBeVisible();
  expect(await docs(page, 'seance')).toEqual([{ jour: demain, minutes: 20 }]);
  // déplacement d'une séance
  await page.getByLabel('Déplacer au').fill(apres);
  await page.getByRole('button', { name: 'Déplacer la séance' }).click();
  await expect.poll(() => docs(page, 'seance')).toEqual([{ jour: apres, minutes: 20, depuis: demain }]);
  await page.goto('about:blank');
  await ouvrirMois(page);
  await page.locator(`.koyomi .jour[data-jour="${apres}"]`).click();
  await expect(page.locator('.cal-seance')).toContainText('reportée depuis le');
  // jour de repos sur un autre jour
  const repos = await jourPlus(page, 2);
  await page.locator(`.koyomi .jour[data-jour="${repos}"]`).click();
  await page.getByRole('button', { name: 'Poser un jour de repos' }).click();
  await expect(page.getByRole('button', { name: 'Retirer le jour de repos' })).toBeVisible();
  await expect.poll(() => docs(page, 'repos')).toEqual([{ jour: repos }]);
  await capture(page, 'calendrier-plan');
  // retrait : corbeille, restaurable (aucun effacement)
  await page.getByRole('button', { name: 'Retirer le jour de repos' }).click();
  await expect(page.getByRole('button', { name: 'Poser un jour de repos' })).toBeVisible();
  expect(await docs(page, 'repos')).toEqual([]);
  expect(await page.evaluate(async () => { const { ctx } = await window.kxApp; return (await ctx.docs.lister('repos', { corbeille: true })).length; })).toBe(1);
  expect(await axe(page)).toEqual([]);
});

test('pause sur plusieurs jours : ajout, validation, retrait', async ({ page }) => {
  await ouvrirMois(page);
  const de = await jourPlus(page, 5), fin = await jourPlus(page, 8);
  await page.getByLabel('Du', { exact: true }).fill(fin);
  await page.getByLabel('Au', { exact: true }).fill(de);
  await page.getByRole('button', { name: 'Ajouter la pause' }).click();
  expect(await docs(page, 'repos')).toEqual([]); // fin avant le début : refusé, avec un message
  await page.getByLabel('Du', { exact: true }).fill(de);
  await page.getByLabel('Au', { exact: true }).fill(fin);
  await page.getByLabel('Nom', { exact: true }).fill('Voyage');
  await page.getByRole('button', { name: 'Ajouter la pause' }).click();
  await expect.poll(() => docs(page, 'repos')).toEqual([{ jour: de, fin, label: 'Voyage' }]);
  await page.goto('about:blank');
  await ouvrirMois(page);
  await expect(page.getByRole('button', { name: 'Retirer la pause Voyage' })).toBeVisible();
  await page.getByRole('button', { name: 'Retirer la pause Voyage' }).click();
  await expect.poll(() => docs(page, 'repos')).toEqual([]);
});

test('historique du jour : séance et réponses du journal ; examen visé et rythme', async ({ page }) => {
  await ouvrirMois(page);
  const examen = await jourPlus(page, 60);
  await page.evaluate(async (ex) => {
    const { journal } = await window.kxApp;
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const { newId } = await import('/v2/src/core/ids.js');
    const t = Date.now();
    await journal.record('session', newId('ku', 'ses', t), { start: t - 1800000, end: t, active: 1200000 });
    for (let i = 0; i < 12; i++) await enregistrerReponse(journal, { id: `vocab:cal${i}`, type: 'qcm' }, { ok: i < 9, ctx: 'pratique' });
    await journal.record('pref', 'profil.examen', { v: ex });
  }, examen);
  await page.goto('about:blank');
  await ouvrirMois(page);
  const aujourdhui = page.locator('.koyomi .jour[aria-current="date"]');
  await aujourdhui.click();
  await expect(page.locator('.cal-hist')).toContainText('Séance de');
  await expect(page.locator('.cal-hist')).toContainText('12 réponses, dont 9 justes');
  await expect(aujourdhui).toHaveAttribute('aria-label', /faite/i);
  await expect(page.locator('#cal-rythme').locator('xpath=..')).toContainText('60');
  await capture(page, 'calendrier-histoire');
});

test('conflit sur une séance : les deux versions sont montrées, le choix est explicite', async ({ page }) => {
  await ouvrirMois(page);
  const jour = await jourPlus(page, 2);
  await page.evaluate(async (j) => {
    const { ctx } = await window.kxApp;
    const { id } = await ctx.docs.creer('seance', { jour: j, minutes: 20 });
    const d = await ctx.docs.lire(id);
    await ctx.docs.modifier(id, { jour: j, minutes: 30 }, { depuis: d.obj });
    await ctx.docs.modifier(id, { jour: j, minutes: 45 }, { depuis: d.obj });
  }, jour);
  await page.goto('about:blank');
  await ouvrirMois(page);
  await page.locator(`.koyomi .jour[data-jour="${jour}"]`).click();
  const conflit = page.getByRole('region', { name: /Conflit/ });
  await expect(conflit).toBeVisible();
  await expect(conflit).toContainText('30 min');
  await expect(conflit).toContainText('45 min');
  await conflit.getByRole('button', { name: 'Garder la version A' }).click();
  await expect(page.getByRole('region', { name: /Conflit/ })).toHaveCount(0);
});

test('téléphone 320 px : pas de défilement horizontal, jours touchables', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await ouvrirMois(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Calendrier' })).toBeVisible();
  await expect(page.locator('.koyomi .jour').first()).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  const boite = await page.locator('.koyomi .jour').first().boundingBox();
  expect(boite.height).toBeGreaterThanOrEqual(40);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'calendrier-320');
});

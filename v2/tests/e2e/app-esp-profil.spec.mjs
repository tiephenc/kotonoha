// Espace Profil (#/profil) : plaque (niveau de départ, niveau visé, date d'examen), résumé, objectifs personnels (documents
// `objectif` : création, case cochée, corbeille, restauration, conflit entre deux appareils), portes vers les autres espaces.
// Rendu, persistance après rechargement, axe jour et nuit, console, 320 px.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CAPTURES = process.env.KX_CAPTURES;
const capture = async (page, nom) => { if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: true }); };
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const jourPlus = (page, n) => page.evaluate((k) => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 + k * 864e5).toISOString().slice(0, 10), n);

test('rendu : seuil, plaque, résumé, objectifs, portes ; axe jour et nuit ; console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/profil');
  await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
  await expect(page).toHaveTitle('Profil · KOTONOHA');
  await expect(page.getByRole('heading', { level: 2, name: 'Mes repères' })).toBeVisible();
  await expect(page.getByLabel('Niveau visé')).toBeVisible();
  await expect(page.getByLabel('Date d’examen visée')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Où j’en suis' })).toBeVisible();
  await expect(page.getByText('Rien n’est encore enregistré')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Mes objectifs' })).toBeVisible();
  const portes = page.locator('.pf-portes');
  await expect(portes.getByRole('link', { name: 'Réglages' })).toHaveAttribute('href', '#/reglages');
  await expect(portes.getByRole('link', { name: 'Compte et sauvegardes' })).toHaveAttribute('href', '#/compte');
  expect(await axe(page)).toEqual([]);
  await capture(page, 'profil-jour');
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'profil-nuit');
  expect(erreurs).toEqual([]);
});

test('niveau de départ, niveau visé et date d’examen : enregistrés dans le journal, retrouvés après rechargement', async ({ page }) => {
  await ouvrir(page, {}, '#/profil');
  const examen = await jourPlus(page, 40);
  await page.getByLabel('Niveau visé').selectOption('n3');
  await page.getByLabel('Niveau de départ').selectOption('n4');
  await page.getByLabel('Date d’examen visée').fill(examen);
  await expect(page.locator('#pf-info')).toContainText('Niveau visé : N3');
  await expect(page.locator('#pf-info')).toContainText('dans 40 jours');
  await expect.poll(() => page.evaluate(async () => { const { journal } = await window.kxApp; const p = journal.view.prefs; return [p['profil.niveau']?.v, p['profil.depart']?.v, p['profil.examen']?.v]; })).toEqual(['n3', 'n4', examen]);
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/profil');
  await expect(page.getByLabel('Niveau visé')).toHaveValue('n3');
  await expect(page.getByLabel('Niveau de départ')).toHaveValue('n4');
  await expect(page.getByLabel('Date d’examen visée')).toHaveValue(examen);
  // une session habituelle du JLPT remplit la date ; on peut la retirer
  await page.getByRole('list', { name: 'Sessions habituelles du JLPT' }).getByRole('button').first().click();
  await expect(page.getByLabel('Date d’examen visée')).not.toHaveValue(examen);
  await expect(page.locator('#pf-info')).toContainText('Examen visé');
  await page.getByRole('button', { name: 'Retirer la date' }).click();
  await expect(page.locator('#pf-info')).toContainText('Aucune date d’examen');
  await expect.poll(() => page.evaluate(async () => { const { journal } = await window.kxApp; return journal.view.prefs['profil.examen']?.v ?? null; })).toBe(null);
});

test('objectifs personnels : ajout, case cochée, corbeille, restauration, persistance', async ({ page }) => {
  await ouvrir(page, {}, '#/profil');
  await page.getByLabel('Nouvel objectif').fill('Lire un court article par semaine');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  const objectifs = page.locator('.pf-objectifs');
  await expect(objectifs.getByText('Lire un court article par semaine')).toBeVisible();
  await objectifs.getByRole('checkbox', { name: 'Lire un court article par semaine' }).check();
  await expect.poll(() => page.evaluate(async () => { const { ctx } = await window.kxApp; return (await ctx.docs.lister('objectif')).map((d) => d.data.fait); })).toEqual([true]);
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/profil');
  await expect(page.locator('.pf-objectifs').getByRole('checkbox', { name: 'Lire un court article par semaine' })).toBeChecked();
  await page.getByRole('button', { name: 'Supprimer l’objectif « Lire un court article par semaine »' }).click();
  await expect(page.getByText('Aucun objectif pour le moment')).toBeVisible();
  await page.getByText('Objectifs supprimés (1)').click();
  await page.getByRole('button', { name: 'Restaurer l’objectif « Lire un court article par semaine »' }).click();
  await expect(page.locator('.pf-objectifs').getByRole('checkbox', { name: 'Lire un court article par semaine' })).toBeVisible();
  // l'objectif n'est qu'une phrase pour soi : le journal ne reçoit que des documents et des préférences
  expect(await page.evaluate(async () => { const { journal } = await window.kxApp; return [...new Set(journal.ops.map((o) => o.type))].sort(); })).toEqual(['doc.rev', 'trash', 'untrash']);
});

test('conflit sur un objectif : les deux versions sont montrées, le choix est explicite', async ({ page }) => {
  await ouvrir(page, {}, '#/profil');
  await page.evaluate(async () => {
    const { ctx } = await window.kxApp;
    const { id } = await ctx.docs.creer('objectif', { texte: 'Version initiale', fait: false });
    const d = await ctx.docs.lire(id);
    await ctx.docs.modifier(id, { texte: 'Version de l’appareil A', fait: false }, { depuis: d.obj });
    await ctx.docs.modifier(id, { texte: 'Version de l’appareil B', fait: true }, { depuis: d.obj }); // même parent : deux têtes
  });
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/profil');
  const conflit = page.getByRole('region', { name: /Conflit/ });
  await expect(conflit).toBeVisible();
  await expect(conflit).toContainText('Version de l’appareil A'); // la plus récente (appareil B) est la version A, l'autre la version B
  await expect(conflit).toContainText('Version de l’appareil B');
  expect(await axe(page)).toEqual([]);
  await conflit.getByRole('button', { name: 'Garder la version A' }).click();
  await expect(page.getByRole('region', { name: /Conflit/ })).toHaveCount(0);
  await expect(page.locator('.pf-objectifs').getByRole('checkbox', { name: 'Version de l’appareil B' })).toBeChecked();
});

test('téléphone 320 px : pas de défilement horizontal, mise en page lisible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await ouvrir(page, {}, '#/profil');
  await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await capture(page, 'profil-320');
});

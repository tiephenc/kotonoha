// « Venir de KOTONOHA V1 » (Réglages) : analyse À BLANC d'un export V1 FICTIF (générateur synthétique, aucune donnée réelle) :
// rapport lisible, contrôles d'intégrité (dont les 1 890 identifiants bloqués), rapport téléchargeable, RIEN d'écrit dans le
// journal ; fichier illisible refusé sans écriture ; axe-core.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';
import { genererExportV1, genererEtatV1, texteExport } from '../lib/v1-synthetique.mjs';

const ops = (page) => page.evaluate(async () => (await window.kxApp).journal.ops.length);

test('export V1 fictif : rapport à blanc, intégrité vérifiée, rapport téléchargeable, aucune écriture', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/reglages');
  const avant = await ops(page);
  const texte = texteExport(genererExportV1({ graine: 7, cartes: 80, core: 0, anki: 0, kanjis: 0 }));
  await page.locator('#reg-v1-fichier').setInputFiles({ name: 'kotonoha-sauvegarde-essai.json', mimeType: 'application/json', buffer: Buffer.from(texte) });
  const titre = page.getByRole('heading', { name: 'Rapport d’analyse' });
  await expect(titre).toBeVisible();
  await expect(titre).toBeFocused();
  const zone = page.locator('#reg-v1-resultat');
  await expect(zone).toContainText('Contrôles d’intégrité réussis');
  await expect(zone).toContainText(/carte(s)? sur \d+ retrouvent leur équivalent en V2/);
  await expect(zone).toContainText('Rien n’a été écrit ni envoyé');
  await expect(zone.locator('table tbody tr').first()).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), zone.getByRole('button', { name: 'Télécharger le rapport' }).click()]);
  const contenu = JSON.parse(await (await dl.createReadStream()).toArray().then((b) => Buffer.concat(b).toString('utf8')));
  expect(contenu.rapport.mode).toBe('blanc');
  expect(contenu.rapport.ecritures).toEqual({ operations: 0, alias: 0, archive: 0, inventaire: 0 });
  expect(contenu.integrite.controles['aucun-identifiant-bloque-produit'].ok).toBe(true);
  expect(await ops(page)).toBe(avant);                         // rien d’écrit dans le journal
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('fichier illisible : refusé avec un message clair, rien d’écrit', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  const avant = await ops(page);
  await page.locator('#reg-v1-fichier').setInputFiles({ name: 'faux.json', mimeType: 'application/json', buffer: Buffer.from('ceci n’est pas du JSON') });
  await expect(page.locator('#reg-v1-resultat')).toContainText('ne peut pas être analysé');
  await expect(page.locator('#reg-v1-resultat')).toContainText('Rien n’a été modifié');
  expect(await ops(page)).toBe(avant);
});

test('progression V1 du même navigateur (même origine) : analysée en lecture seule, stockage V1 inchangé', async ({ page }) => {
  const etat = JSON.stringify(genererEtatV1({ graine: 3, cartes: 50, core: 0, anki: 0, kanjis: 0 }));
  await page.addInitScript((t) => { if (!sessionStorage.getItem('v1-pose')) { localStorage.setItem('kotonoha.progress.v1', t); sessionStorage.setItem('v1-pose', '1'); } }, etat);
  await ouvrir(page, {}, '#/reglages');
  const avant = await ops(page);
  await expect(page.locator('#reg-v1')).toBeVisible();
  await page.getByRole('button', { name: 'Analyser la progression V1 de ce navigateur' }).click();
  await expect(page.getByRole('heading', { name: 'Rapport d’analyse' })).toBeFocused();
  await expect(page.locator('#reg-v1-resultat')).toContainText('Progression V1 de ce navigateur');
  await expect(page.locator('#reg-v1-resultat')).toContainText('Contrôles d’intégrité réussis');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha.progress.v1'))).toBe(etat);   // jamais modifiée
  expect(await ops(page)).toBe(avant);
});

test('sans progression V1 dans ce navigateur : pas de bouton d’analyse locale', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  await expect(page.getByRole('button', { name: 'Analyser la progression V1 de ce navigateur' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Analyser un export de la V1…' })).toBeVisible();
});

// « Venir de la première version de KOTONOHA » (Réglages) : analyse À BLANC d'un export V1 FICTIF (générateur synthétique, aucune donnée réelle) :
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
  await expect(zone).toContainText(/carte(s)? sur \d+ retrouvent leur équivalent dans KOTONOHA/);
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

test('progression de la première version du même navigateur (même origine) : analysée en lecture seule, stockage V1 inchangé', async ({ page }) => {
  const etat = JSON.stringify(genererEtatV1({ graine: 3, cartes: 50, core: 0, anki: 0, kanjis: 0 }));
  await page.addInitScript((t) => { if (!sessionStorage.getItem('v1-pose')) { localStorage.setItem('kotonoha.progress.v1', t); sessionStorage.setItem('v1-pose', '1'); } }, etat);
  await ouvrir(page, {}, '#/reglages');
  const avant = await ops(page);
  await expect(page.locator('#reg-v1')).toBeVisible();
  await page.getByRole('button', { name: 'Analyser la progression de la première version de ce navigateur' }).click();
  await expect(page.getByRole('heading', { name: 'Rapport d’analyse' })).toBeFocused();
  await expect(page.locator('#reg-v1-resultat')).toContainText('Progression de la première version de ce navigateur');
  await expect(page.locator('#reg-v1-resultat')).toContainText('Contrôles d’intégrité réussis');
  expect(await page.evaluate(() => localStorage.getItem('kotonoha.progress.v1'))).toBe(etat);   // jamais modifiée
  expect(await ops(page)).toBe(avant);
});

test('sans progression de la première version dans ce navigateur : pas de bouton d’analyse locale', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  await expect(page.getByRole('button', { name: 'Analyser la progression de la première version de ce navigateur' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Analyser un export de la première version…' })).toBeVisible();
});

test('import réel : sauvegarde vérifiée imposée, accord explicite, progression ajoutée et conservée, annulation réversible', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/reglages');
  const importees = () => page.evaluate(async () => { const { journal } = await window.kxApp; const n = journal.derived.neutralized; return { n: journal.ops.filter((o) => o.origin === 'v1-import').length, neutralisees: n.length }; });
  const texte = texteExport(genererExportV1({ graine: 11, cartes: 40, core: 0, anki: 0, kanjis: 0 }));
  await page.locator('#reg-v1-fichier').setInputFiles({ name: 'export-v1.json', mimeType: 'application/json', buffer: Buffer.from(texte) });
  await expect(page.locator('#reg-v1-resultat')).toContainText('Contrôles d’intégrité réussis');
  const accord = page.locator('#reg-v1-accord'), importer = page.locator('#reg-v1-importer');
  // Étapes imposées : ni accord ni import avant la sauvegarde téléchargée et vérifiée.
  await expect(accord).toBeDisabled(); await expect(importer).toBeDisabled();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Télécharger la sauvegarde de KOTONOHA' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^kotonoha2-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.locator('#reg-v1-import-etat')).toContainText('Sauvegarde téléchargée et vérifiée');
  await expect(importer).toBeDisabled();
  await accord.check();
  await expect(importer).toBeEnabled();
  expect(await axe(page)).toEqual([]);
  await importer.click();
  await expect(page.getByRole('heading', { name: 'Progression de la première version importée' })).toBeFocused();
  const r1 = await importees();
  expect(r1.n).toBeGreaterThan(0);
  // Conservée après rechargement (écrite dans la base de cet appareil).
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect((await importees()).n).toBe(r1.n);
  // Annulation : rien n'est effacé, les opérations importées sont neutralisées.
  await expect(page.getByRole('heading', { name: 'Import de la première version en place' })).toBeVisible();
  await page.getByRole('button', { name: 'Annuler l’import de la première version' }).click();
  await expect(page.locator('.v1-deja')).toContainText('Import annulé');
  const r2 = await importees();
  expect(r2.n).toBe(r1.n);
  expect(r2.neutralisees).toBeGreaterThanOrEqual(r1.n);
  expect(erreurs).toEqual([]);
});

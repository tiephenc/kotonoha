// Import Anki avec progression, de bout en bout, dans l'application réelle (index.html tel quel) : analyse, résumé, confirmation,
// écriture, contrôle, réimport sans effet, révision, persistance, progression KOTONOHA préservée, correspondances, recherche,
// annulation réversible, sauvegarde et restauration, fichiers invalides, import interrompu, mobile. Paquets SYNTHÉTIQUES.
import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';
import { chargerSqlJs, collectionAnki, jeuEtude, zip, zstd } from '../lib/anki-synthetique.mjs';

let F = null;
test.beforeAll(async ({}, info) => {
  // Dossier PROPRE à ce processus : les paquets dépendent de l'heure ; un dossier commun était réécrit par un autre processus
  // pendant le test (réimport vu comme une « nouvelle version », échec intermittent sous charge).
  const d = mkdtempSync(join(tmpdir(), 'kx-anki-e2e-'));
  const SQL = await chargerSqlJs();
  const j = jeuEtude({ maintenant: Date.now() });
  const apkg = (db) => zip([{ nom: 'collection.anki2', data: collectionAnki(SQL, { ...jeuEtude({ n: 1, prefixe: 'factice' }), ver: 11 }) }, { nom: 'collection.anki21b', data: zstd(db), methode: 0 }, { nom: 'media', data: Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0x20, 0, 1, 0, 0]), methode: 0 }, { nom: '0', data: Buffer.from('son'), methode: 0 }]);
  const w = (nom, b) => { const p = join(d, nom); writeFileSync(p, b); return p; };
  // Version 2 du même paquet : mêmes cartes, une étude de plus dans Anki (carte 5 passée en révision), une note ajoutée.
  const j2 = jeuEtude({ n: 13, maintenant: Date.now() });
  j2.cartes[5] = { ...j2.cartes[5], type: 2, queue: 2, ivl: 3, factor: 2500, reps: 2, due: j2.cartes[1].due + 3, mod: 1795000000 };
  F = {
    principal: w('Essai.apkg', apkg(collectionAnki(SQL, j))),
    version2: w('Essai-novembre.apkg', apkg(collectionAnki(SQL, j2))),
    colpkg: w('collection-2026-11-20.colpkg', zip([{ nom: 'collection.anki21b', data: zstd(collectionAnki(SQL, { ...jeuEtude({ prefixe: 'col', base: 1790000000000, nomPaquet: 'Collection::Mots' }) })), methode: 0 }])),
    sansPlanif: w('sans-planification.apkg', apkg(collectionAnki(SQL, { ...j, revlog: [], cartes: j.cartes.map((c) => ({ ...c, type: 0, queue: 0, ivl: 0, reps: 0 })) }))),
    invalide: w('invalide.apkg', Buffer.from('ceci n’est pas une archive')),
    tronque: w('tronque.apkg', apkg(collectionAnki(SQL, j)).subarray(0, 900)),
    vide: w('vide.apkg', zip([{ nom: 'collection.anki21b', data: zstd(collectionAnki(SQL, { ...j, notes: [], cartes: [], revlog: [] })), methode: 0 }])),
  };
});

const pret = (page) => expect(page.locator('html')).toHaveAttribute('data-pret', '1', { timeout: 60_000 });
const nbOps = (page) => page.evaluate(() => new Promise((ok, ko) => { const r = indexedDB.open('kotonoha2-local'); r.onsuccess = () => { const t = r.result.transaction('ops').objectStore('ops').count(); t.onsuccess = () => { ok(t.result); r.result.close(); }; t.onerror = ko; }; r.onerror = ko; }));

async function importer(page, chemin, { confirmer = true } = {}) {
  await page.locator('#anki-fichier').setInputFiles(chemin);
  await expect(page.getByRole('heading', { name: 'Résumé avant import' })).toBeVisible({ timeout: 60_000 });
  if (!confirmer) return;
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
}

test('import complet : résumé fidèle, progression KOTONOHA intacte, réimport sans effet, révision enregistrée et persistante', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  // Progression KOTONOHA antérieure : une section de la leçon 1 étudiée.
  await ouvrir(page, null, '#/lecon/1'); await pret(page);
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('#kds-toasts')).toContainText('marquée comme étudiée');
  const opsAvant = await nbOps(page);
  await page.goto('/v2/index.html#/anki'); await pret(page);
  await expect(page.locator('#anki-a-revoir')).toContainText('Aucune fiche Anki importée');
  await importer(page, F.principal, { confirmer: false });
  const resume = page.locator('#anki-import-zone');
  await expect(resume).toContainText('Essai.apkg · paquet (.apkg), base récente');
  await expect(resume).toContainText('12 notes, 12 cartes');
  await expect(resume).toContainText('Progression récupérable : 1 carte maîtrisée, 3 en cours, 7 nouvelles, 1 suspendue');
  await expect(resume).toContainText('Historique : 9 entrées de révision');
  await expect(resume).toContainText('Aucune de ces cartes n’est encore dans KOTONOHA');
  await expect(resume).toContainText('3 notes rattachées (2 vocabulaire, 1 kanji), 9 sans correspondance');
  await expect(resume).toContainText('Non importé : 1 fichier média');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  await expect(resume).toContainText('12 notes, 12 cartes et 9 révisions relues dans la base de cet appareil');
  await expect(resume).toContainText('Progression reprise : 1 maîtrisée, 3 en cours, 7 nouvelles');
  // L'import n'écrit rien dans le journal d'étude.
  expect(await nbOps(page)).toBe(opsAvant);
  await expect(page.locator('#anki-paquets-liste')).toContainText('Essai::Vocabulaire');
  await expect(page.locator('#anki-a-revoir')).toContainText('2 fiches à revoir aujourd’hui, 7 nouvelles proposées');
  // Réimport du même fichier : aucun effet.
  await importer(page, F.principal, { confirmer: false });
  await expect(resume).toContainText('Ce fichier est déjà importé');
  await expect(page.getByRole('button', { name: 'Importer ces fiches' })).toHaveCount(0);
  await expect(page.locator('.anki-version')).toHaveCount(1);
  // Révision (espace Fiches, lot D2) : les deux fiches dues (séance personnalisée « fiches dues » du paquet), notées « Correct », puis arrêt.
  await page.getByRole('link', { name: 'Étudier dans « Fiches »' }).click(); await pret(page);
  await page.goto('/v2/index.html#/fiches/jour'); await pret(page);
  const ligne = page.locator('li.fi-paquet', { hasText: 'Essai::Vocabulaire' });
  const paquet = await ligne.getAttribute('data-paquet');
  const compteurs = async () => (await ligne.locator('.fi-compteur strong').allInnerTexts()).map(Number);
  expect(await compteurs()).toEqual([7, 1, 1]); // nouvelles, apprentissage, à revoir
  await page.goto('/v2/index.html#/fiches/personnalisee'); await pret(page);
  await page.locator('#fi-perso-paquet').selectOption(paquet);
  await page.locator('#fi-perso-etat').selectOption('due');
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.getByRole('heading', { name: 'Séance personnalisée : 2 fiches' })).toBeVisible();
  for (let i = 1; i <= 2; i++) {
    await page.getByRole('button', { name: 'Afficher la réponse' }).click();
    await page.getByRole('button', { name: /^Correct/ }).click();
    await expect.poll(() => nbOps(page)).toBe(opsAvant + i);
  }
  // Fin de séance (ou fiche remise en apprentissage qui revient) : on quitte.
  await page.locator('#fi-arreter, #fi-seance-titre ~ .fi-seance-zone .barre-actions .btn-principal').first().click();
  expect(await nbOps(page)).toBe(opsAvant + 2);
  await page.goto('/v2/index.html#/fiches/jour'); await pret(page);
  const apres = await compteurs();
  expect(apres[0]).toBe(7); // aucune nouvelle introduite
  await page.goto('/v2/index.html#/anki'); await pret(page);
  // Même état du jour sur « Paquets Anki » et dans le tableau des fiches.
  const texteJour = `${apres[1] + apres[2]} fiche${apres[1] + apres[2] > 1 ? 's' : ''} à revoir aujourd’hui, 7 nouvelles proposées`;
  await expect(page.locator('#anki-a-revoir')).toContainText(texteJour);
  // Persistance : rechargement.
  await page.reload(); await pret(page);
  await expect(page.locator('#anki-a-revoir')).toContainText(texteJour);
  await expect(page.locator('#anki-paquets-liste')).toContainText('ici : 2 réponses');
  // Progression KOTONOHA toujours là.
  await page.goto('/v2/index.html#/lecon/1'); await pret(page);
  await expect(page.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  // Intégration : encart de la leçon et des révisions.
  await expect(page.locator('#lecon-anki')).toContainText('2 des');
  await expect(page.locator('#lecon-anki')).toContainText('1 des');
  await page.goto('/v2/index.html#/revision'); await pret(page);
  await expect(page.locator('#revision-anki')).toContainText(`Fiches Anki : ${apres[1] + apres[2]} à revoir aujourd’hui, 7 nouvelles`);
  // Recherche
  await page.goto('/v2/index.html#/anki'); await pret(page);
  await page.locator('#anki-recherche').fill('ねる');
  await expect(page.locator('#anki-resultats')).toContainText('1 fiche trouvée');
  await expect(page.locator('#anki-resultats').getByRole('link', { name: 'leçon 1' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('nouvelle version du même paquet : reconnue, aucune carte en double, progression continue ; annulation réversible', async ({ page }) => {
  test.setTimeout(240_000);
  await ouvrir(page, null, '#/anki'); await pret(page);
  await importer(page, F.principal);
  await importer(page, F.version2, { confirmer: false });
  const resume = page.locator('#anki-import-zone');
  await expect(resume).toContainText('12 cartes déjà connues ici');
  await expect(page.getByRole('radio', { name: /Nouvelle version de « Essai::Vocabulaire » \(12 fiches en commun\)/ })).toBeChecked();
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.anki-version')).toHaveCount(2);
  await expect(page.locator('#anki-paquets-liste')).toContainText('13 fiches'); // 12 + 1 note ajoutée, sans doublon
  await expect(page.locator('#anki-paquets-liste')).toContainText('13 fiches : 1 maîtrisée, 4 en cours, 7 nouvelles'); // carte 5 étudiée dans Anki entre-temps ; note 12 ajoutée
  // Annuler le second import : on revient à l'état du premier, rien n'est effacé ; puis rétablir.
  await page.locator('.anki-version').first().getByRole('button', { name: 'Annuler cet import' }).click();
  await expect(page.locator('#kds-toasts')).toContainText('Import annulé');
  await expect(page.locator('#anki-paquets-liste')).toContainText('12 fiches : 1 maîtrisée, 3 en cours, 7 nouvelles');
  await expect(page.locator('#anki-paquets-liste')).toContainText('import annulé (données conservées)');
  await page.reload(); await pret(page);
  await page.locator('.anki-version').first().getByRole('button', { name: 'Rétablir cet import' }).click();
  await expect(page.locator('#anki-paquets-liste')).toContainText('13 fiches');
  await expect(page.locator('#anki-journal-liste')).toContainText('Import rétabli');
  // Collection complète (.colpkg) : format reconnu ; paquet distinct
  await importer(page, F.colpkg, { confirmer: false });
  await expect(resume).toContainText('collection complète (.colpkg)');
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await expect(page.getByRole('heading', { name: 'Import terminé et vérifié' })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('#anki-paquets-liste')).toContainText('Collection::Mots');
});

test('fichiers refusés sans rien écrire : invalide, tronqué, collection vide ; export sans planification signalé ; import interrompu signalé', async ({ page }) => {
  test.setTimeout(180_000);
  await ouvrir(page, null, '#/anki'); await pret(page);
  const zone = page.locator('#anki-import-zone');
  await page.locator('#anki-fichier').setInputFiles(F.invalide);
  await expect(zone).toContainText('n’est pas une archive Anki lisible'); await expect(zone).toContainText('Rien n’a été importé ni modifié');
  await page.locator('#anki-fichier').setInputFiles(F.tronque);
  await expect(zone).toContainText('Rien n’a été importé ni modifié');
  await page.locator('#anki-fichier').setInputFiles(F.vide);
  await expect(zone).toContainText('Import refusé'); await expect(zone).toContainText('aucune note');
  await expect(page.locator('#anki-paquets-liste')).toContainText('Aucun paquet importé');
  await page.locator('#anki-fichier').setInputFiles(F.sansPlanif);
  await expect(zone).toContainText('ne contient aucune progression');
  await expect(zone).toContainText('Inclure la planification');
  // Import interrompu (onglet fermé pendant l'écriture) : la marque reste, l'écran le dit, rien n'a été écrit.
  await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('kotonoha2-anki-local'); r.onsuccess = () => { const t = r.result.transaction('meta', 'readwrite'); t.objectStore('meta').put({ k: 'import:en-cours', v: { t: Date.now(), fichier: 'Essai.apkg' } }); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await page.reload(); await pret(page);
  await expect(zone).toContainText('Un import a été interrompu (Essai.apkg) : rien n’a été enregistré');
  await expect(page.locator('#anki-paquets-liste')).toContainText('Aucun paquet importé');
});

test('sauvegarde complète (progression + fiches Anki) puis restauration sur un appareil vierge', async ({ page, browser }) => {
  test.setTimeout(240_000);
  await ouvrir(page, null, '#/lecon/1'); await pret(page);
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await page.goto('/v2/index.html#/anki'); await pret(page);
  await importer(page, F.principal);
  // Une réponse « À revoir » à une carte du paquet, dans l'espace Fiches (lot D2).
  const avant = await nbOps(page);
  await page.goto('/v2/index.html#/fiches/jour'); await pret(page);
  await page.locator('li.fi-paquet', { hasText: 'Essai::Vocabulaire' }).getByRole('button').click();
  await page.getByRole('button', { name: 'Afficher la réponse' }).click();
  await page.getByRole('button', { name: /^À revoir/ }).click();
  await expect.poll(() => nbOps(page)).toBe(avant + 1);
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.goto('/v2/index.html#/reglages'); await pret(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Créer une sauvegarde' }).click()]);
  const chemin = join(test.info().outputDir, 'sauvegarde.json'); await dl.saveAs(chemin);
  await expect(page.locator('#reg-sauv-etat')).toContainText('12 cartes Anki');
  const b = JSON.parse(readFileSync(chemin, 'utf8'));
  expect(b.header.version).toBe(2); expect(b.parts.corpus.cartes).toBe(12); expect(b.parts.corpus.revisions).toBe(9);
  expect(b.ops.filter((o) => o.type === 'answer' && o.subject.startsWith('anki:'))).toHaveLength(1);
  // Appareil vierge
  const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage();
  await ouvrir(p2, null, '#/reglages'); await pret(p2);
  await p2.locator('#reg-fichier').setInputFiles(chemin);
  await expect(p2.getByRole('heading', { name: 'Confirmer la restauration' })).toBeVisible();
  await expect(p2.locator('#reg-apercu-anki')).toContainText('1 import à ajouter (12 cartes)');
  await p2.getByRole('button', { name: 'Ajouter ces données' }).click();
  await expect(p2.locator('#kds-toasts')).toContainText('Restauration terminée.');
  await expect(p2.locator('#reg-sauv-etat')).toContainText('12 cartes Anki ajoutées');
  await p2.goto('/v2/index.html#/anki'); await pret(p2);
  await expect(p2.locator('#anki-paquets-liste')).toContainText('Essai::Vocabulaire');
  await expect(p2.locator('#anki-paquets-liste')).toContainText('ici : 1 réponse');
  await expect(p2.locator('#anki-journal-liste')).toContainText('Restauration depuis une sauvegarde');
  await p2.goto('/v2/index.html#/lecon/1'); await pret(p2);
  await expect(p2.getByRole('checkbox', { name: 'Section étudiée' }).first()).toBeChecked();
  // Restaurer une seconde fois : rien n'est dupliqué.
  await p2.goto('/v2/index.html#/reglages'); await pret(p2);
  await p2.locator('#reg-fichier').setInputFiles(chemin);
  await expect(p2.locator('#reg-apercu-anki')).toContainText('déjà toutes présentes');
  await ctx2.close();
});

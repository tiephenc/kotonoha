// KOTONOHA 2.0 · vérification de l'import Anki avec de VRAIS fichiers, dans un vrai navigateur (Chromium), par l'interface :
//   node v2/tools/verifier-import-anki.mjs <url du site> <fichier.apkg|.colpkg> [autres fichiers…]
// Profil de navigateur temporaire et vierge : aucune donnée de l'utilisateur n'est lue ni modifiée ; les fichiers ne sont que lus.
// Pour chaque fichier : analyse, résumé, import, contrôle ; puis réimport du premier (aucun effet), révision d'une fiche,
// rechargement, sauvegarde complète vérifiée. Imprime les constats et les durées ; code 1 au premier échec.
import { chromium } from '@playwright/test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';

const [URL_SITE, ...FICHIERS] = process.argv.slice(2);
if (!URL_SITE || !FICHIERS.length) throw new Error('usage : node v2/tools/verifier-import-anki.mjs <url> <fichier> [fichiers…]');
const base = URL_SITE.endsWith('/') ? URL_SITE : URL_SITE + '/';
const dossier = mkdtempSync(join(tmpdir(), 'kx-anki-'));
const ok = (m) => console.log('OK  ' + m);
const echec = (m) => { console.log('ÉCHEC ' + m); process.exitCode = 1; throw new Error(m); };
const b = await chromium.launch();
const ctx = await b.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const erreurs = [];
page.on('pageerror', (e) => erreurs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
const pret = async () => { await page.waitForFunction(() => { const v = document.documentElement.dataset.pret; return v && v !== '0'; }, null, { timeout: 120_000 }); if ((await page.evaluate(() => document.documentElement.dataset.pret)) !== '1') echec('démarrage'); };
await page.goto(base + 'index.html#/anki'); await pret();
const zone = page.locator('#anki-import-zone');
for (const f of FICHIERS) {
  const t0 = Date.now();
  await page.locator('#anki-fichier').setInputFiles(f);
  await page.getByRole('heading', { name: 'Résumé avant import' }).waitFor({ timeout: 600_000 });
  const resume = (await zone.innerText()).replace(/\s+\n/g, '\n');
  const t1 = Date.now();
  console.log(`\n— ${basename(f)} : analyse en ${((t1 - t0) / 1000).toFixed(1)} s\n${resume.split('\n').filter((l) => /notes|Progression|Historique|déjà|Correspondances|signaler|conflit|Non importé|aucune progression|déjà importé/.test(l)).map((l) => '    ' + l).join('\n')}`);
  if (await page.getByRole('button', { name: 'Importer ces fiches' }).count() === 0) { ok(`${basename(f)} : déjà importé, aucun effet`); continue; }
  await page.getByRole('button', { name: 'Importer ces fiches' }).click();
  await page.locator('#anki-bilan-titre').waitFor({ timeout: 600_000 });
  const titre = await page.locator('#anki-bilan-titre').innerText();
  if (titre !== 'Import terminé et vérifié') echec(`${basename(f)} : ${titre}`);
  ok(`${basename(f)} : importé et vérifié en ${((Date.now() - t1) / 1000).toFixed(1)} s — ${(await zone.locator('.note, [class*=note]').first().innerText()).trim()}`);
}
// Réimport du premier fichier : aucun effet
await page.locator('#anki-fichier').setInputFiles(FICHIERS[0]);
await page.getByRole('heading', { name: 'Résumé avant import' }).waitFor({ timeout: 600_000 });
if (!(await zone.innerText()).includes('déjà importé')) echec('réimport : non détecté');
ok('réimport du premier fichier : détecté, aucun effet');
const avant = await page.locator('#anki-a-revoir').innerText();
ok(`à réviser : ${avant}`);
if (await page.getByRole('button', { name: 'Commencer la révision' }).count()) {
  await page.getByRole('button', { name: 'Commencer la révision' }).click();
  await page.getByRole('button', { name: 'Afficher la réponse' }).click();
  await page.getByRole('button', { name: 'Je savais' }).click();
  await page.getByRole('button', { name: 'Arrêter' }).click();
  ok('révision d’une fiche : enregistrée');
}
await page.reload(); await pret();
ok(`après rechargement : ${await page.locator('#anki-a-revoir').innerText()}`);
console.log((await page.locator('#anki-paquets-liste').innerText()).split('\n').filter(Boolean).slice(0, 30).map((l) => '    ' + l).join('\n'));
await page.goto(base + 'index.html#/reglages'); await pret();
const t2 = Date.now();
const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 300_000 }), page.getByRole('button', { name: 'Créer une sauvegarde' }).click()]);
const chemin = join(dossier, 'sauvegarde.json'); await dl.saveAs(chemin);
const sv = JSON.parse(readFileSync(chemin, 'utf8'));
ok(`sauvegarde complète en ${((Date.now() - t2) / 1000).toFixed(1)} s : ${(readFileSync(chemin).length / 1e6).toFixed(1)} Mo, ${sv.parts.corpus?.cartes} cartes, ${sv.parts.corpus?.revisions} révisions Anki, ${sv.parts.ops.count} opérations`);
const usage = await page.evaluate(async () => (navigator.storage?.estimate ? (await navigator.storage.estimate()).usage : null));
ok(`stockage utilisé par le site : ${usage ? (usage / 1e6).toFixed(1) + ' Mo' : 'inconnu'}`);
if (erreurs.length) echec(`erreurs de console : ${erreurs.slice(0, 3).join(' | ')}`);
ok('aucune erreur de console');
await b.close();

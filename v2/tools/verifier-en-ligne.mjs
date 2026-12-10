// KOTONOHA 2.0 · vérification réelle du site publié (Chromium) : node v2/tools/verifier-en-ligne.mjs [url]
// Étude réelle (série d'exercices, section étudiée), rechargement, fermeture puis réouverture du navigateur, sauvegarde,
// restauration dans un autre profil (« autre appareil »), parcours mobile. Imprime un constat par étape ; code 1 au premier échec.
import { chromium, devices } from '@playwright/test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_SITE = process.argv[2] || 'https://tiephenc.github.io/kotonoha-v2/';
const dossier = mkdtempSync(join(tmpdir(), 'kx-en-ligne-'));
const etapes = [];
const ok = (m) => { etapes.push('OK  ' + m); console.log('OK  ' + m); };
const echec = (m) => { console.log('ÉCHEC ' + m); process.exitCode = 1; throw new Error(m); };
const pret = async (page) => { await page.waitForFunction(() => { const v = document.documentElement.dataset.pret; return v && v !== '0'; }, null, { timeout: 60_000 }); const v = await page.evaluate(() => document.documentElement.dataset.pret); if (v !== '1') echec(`démarrage : data-pret=${v}`); };
const aller = async (page, hash) => { await page.goto(URL_SITE + 'index.html' + hash); await pret(page); };
const surveiller = (page, erreurs) => { page.on('pageerror', (e) => erreurs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); }); };

// ——— 1. Profil persistant : étude réelle ———
const profil = join(dossier, 'profil');
let ctx = await chromium.launchPersistentContext(profil, { acceptDownloads: true });
let page = ctx.pages()[0] ?? await ctx.newPage();
const erreurs = []; surveiller(page, erreurs);
await aller(page, '#/');
ok(`ouverture de ${URL_SITE} : application démarrée (${await page.title()})`);
const version = await (await page.request.get(URL_SITE + 'VERSION.json')).json();
ok(`version servie : commit ${version.commit.slice(0, 7)}`);
await aller(page, '#/parcours');
if (!(await page.locator('#vue').textContent()).includes('N4')) echec('parcours : N4 absent');
ok('parcours affiché');
await aller(page, '#/reglages');
const sw = page.getByRole('switch', { name: 'Étude personnelle' });
if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
if ((await sw.getAttribute('aria-checked')) !== 'true') echec('étude personnelle non activée');
await page.waitForTimeout(1000);
await aller(page, '#/');
await aller(page, '#/reglages');
if ((await page.getByRole('switch', { name: 'Étude personnelle' }).getAttribute('aria-checked')) !== 'true') echec('réglage non enregistré');
ok('étude personnelle activée et enregistrée');
await aller(page, '#/lecon/1');
const sec = page.locator('#s-quiz');
await sec.getByRole('button', { name: 'Commencer la série' }).click();
for (let i = 1; i <= 5; i++) {
  await sec.getByText(`Question ${i} sur 5`).waitFor();
  if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) { const s = sec.locator('button.segment'); for (let k = 0, n = await s.count(); k < n; k++) await s.nth(k).click(); }
  else await sec.getByRole('radio').first().check();
  await sec.getByRole('button', { name: 'Vérifier' }).click();
  await sec.getByText(/Bonne réponse\.|Ce n’est pas la bonne réponse/).first().waitFor();
  await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
}
await sec.getByText('Résumé de la série').waitFor();
ok('leçon 1 : série de 5 exercices faite, réponses corrigées, résumé affiché');
await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
await page.locator('#kds-toasts').getByText(/marquée comme étudiée/).waitFor();
ok('section marquée comme étudiée');
const opsAvant = await page.evaluate(async () => { const r = indexedDB.databases ? await indexedDB.databases() : []; return r.map((d) => d.name).filter((n) => n.startsWith('kotonoha2-')); });
if (!opsAvant.length) echec('aucune base kotonoha2- dans IndexedDB');
ok(`base locale : ${opsAvant.join(', ')}`);
// rechargement et changement de page
await page.reload(); await pret(page);
if (!(await page.getByRole('checkbox', { name: 'Section étudiée' }).first().isChecked())) echec('rechargement : section non conservée');
await aller(page, '#/parcours'); await aller(page, '#/lecon/1');
if (!(await page.getByRole('checkbox', { name: 'Section étudiée' }).first().isChecked())) echec('changement de page : section non conservée');
ok('rechargement et changement de page : progression conservée');
const persiste = await page.evaluate(async () => (navigator.storage?.persisted ? navigator.storage.persisted() : null));
ok(`stockage persistant demandé au démarrage ; état rapporté par le navigateur : ${persiste}`);
// sauvegarde
await aller(page, '#/reglages');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Créer une sauvegarde' }).click()]);
const fichier = join(dossier, 'sauvegarde.json'); await dl.saveAs(fichier);
const sauv = JSON.parse(readFileSync(fichier, 'utf8'));
if (sauv.header?.format !== 'kotonoha2-sauvegarde') echec('sauvegarde : format inattendu');
await page.locator('#reg-sauv-etat').getByText(/Sauvegarde vérifiée et téléchargée/).waitFor();
ok(`sauvegarde téléchargée et vérifiée (${(readFileSync(fichier).length / 1024).toFixed(1)} Kio)`);
await ctx.close();

// ——— 2. Fermeture puis réouverture du navigateur (même profil) ———
ctx = await chromium.launchPersistentContext(profil);
page = ctx.pages()[0] ?? await ctx.newPage(); surveiller(page, erreurs);
await aller(page, '#/lecon/1');
if (!(await page.getByRole('checkbox', { name: 'Section étudiée' }).first().isChecked())) echec('réouverture : progression perdue');
await aller(page, '#/reglages');
if ((await page.getByRole('switch', { name: 'Étude personnelle' }).getAttribute('aria-checked')) !== 'true') echec('réouverture : réglage perdu');
ok('navigateur fermé puis rouvert : progression et réglages conservés');
await ctx.close();

// ——— 3. Restauration sur un « autre appareil » (profil vierge) ———
const b = await chromium.launch();
ctx = await b.newContext(); page = await ctx.newPage(); surveiller(page, erreurs);
await aller(page, '#/lecon/1');
if (await page.getByRole('checkbox', { name: 'Section étudiée' }).first().isChecked()) echec('profil vierge déjà marqué');
await aller(page, '#/reglages');
await page.locator('#reg-fichier').setInputFiles(fichier);
await page.getByRole('button', { name: 'Ajouter ces données' }).click();
await page.locator('#kds-toasts').getByText('Restauration terminée.').waitFor();
await aller(page, '#/lecon/1');
if (!(await page.getByRole('checkbox', { name: 'Section étudiée' }).first().isChecked())) echec('restauration : progression absente');
await aller(page, '#/reglages');
if ((await page.getByRole('switch', { name: 'Étude personnelle' }).getAttribute('aria-checked')) !== 'true') echec('restauration : réglage absent');
ok('restauration dans un profil vierge : progression et réglages retrouvés');
await ctx.close();

// ——— 4. Mobile ———
ctx = await b.newContext({ ...devices['Pixel 7'] }); page = await ctx.newPage(); surveiller(page, erreurs);
for (const h of ['#/', '#/parcours', '#/lecon/56', '#/revision', '#/kana', '#/reglages', '#/focus']) {
  await aller(page, h);
  const deb = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (deb > 1) echec(`mobile ${h} : défilement horizontal de ${deb} px`);
}
ok('mobile (Pixel 7) : accueil, parcours, leçon 56, révision, kana, réglages, focus sans défilement horizontal');
for (const h of ['#/parcours/N5', '#/lecon/236', '#/lecon/229', '#/examen/N3']) {
  await aller(page, h);
  const deb = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (deb > 1) echec(`mobile ${h} : défilement horizontal de ${deb} px`);
}
ok('mobile : parcours N5, bilan N5-B2, leçon N1-7 (production, nuances), examen d’entraînement N3 sans défilement horizontal');

// ——— 5. Hors ligne (service worker du dossier publié) ———
await aller(page, '#/');
// Attente sondée depuis Node (une fonction async passée à waitForFunction rend une promesse, toujours « vraie ») :
// installation complète (≈ 11 Mo par le réseau réel), page contrôlée et cache de la version rempli.
const t0 = Date.now();
let etatSw = null;
while (Date.now() - t0 < 180_000) {
  etatSw = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    let n = 0, polices = 0;
    for (const k of await caches.keys()) {
      const nb = (await (await caches.open(k)).keys()).length;
      if (k === 'k2v2-polices') polices = nb; else if (k.startsWith('k2v2-') && k !== 'k2v2-sons') n = Math.max(n, nb);
    }
    return { actif: r?.active?.state === 'activated', controle: !!navigator.serviceWorker.controller, n, polices };
  });
  if (etatSw.actif && etatSw.controle && etatSw.n > 100 && etatSw.polices >= 200) break;
  await page.waitForTimeout(1000);
}
if (!etatSw?.actif) echec('hors ligne : service worker non activé en 3 min');
if (!etatSw.controle) echec('hors ligne : page non contrôlée par le service worker');
if (etatSw.n <= 100) echec(`hors ligne : fichiers de l’application non mis en cache (${etatSw.n})`);
if (etatSw.polices < 200) echec(`hors ligne : police du texte non mise en cache (${etatSw.polices} tranches)`);
console.log(`    (service worker prêt en ${Math.round((Date.now() - t0) / 1000)} s, ${etatSw.n} fichiers de l’application et ${etatSw.polices} tranches de police en cache)`);
await ctx.setOffline(true);
for (const h of ['#/lecon/180', '#/lecon/240', '#/examen/N1', '#/revision']) await aller(page, h);
await page.reload(); await pret(page);
await ctx.setOffline(false);
ok('hors ligne : application, leçons N2 et N1, examen et révisions disponibles sans réseau, rechargement compris');
await b.close();

const graves = erreurs.filter((e) => !/favicon/i.test(e));
if (graves.length) echec(`erreurs de console : ${graves.slice(0, 3).join(' | ')}`);
ok('aucune erreur de console ni de page');
console.log(`\n${etapes.length} étapes vérifiées sur ${URL_SITE}`);

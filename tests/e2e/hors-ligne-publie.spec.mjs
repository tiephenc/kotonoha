// HORS LIGNE DE BOUT EN BOUT sur un dossier PUBLIÉ (pas sur le dépôt, où le service worker est désactivé).
// Le dossier est construit par `tools/publication.mjs` dans un dossier temporaire hors dépôt, puis servi par
// `tools/serve-publie.mjs` (port KX_PORT_PUBLIE, 8811 par défaut). Configuration : playwright.hors-ligne.config.mjs.
//   npx --no-install playwright test -c playwright.hors-ligne.config.mjs --project=chromium
// Aucune écriture vers un service distant : tout ce qui sort de l'origine locale est refusé, et compté.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, appendFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { servirDossier } from '../../tools/serve-publie.mjs';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.KX_PORT_PUBLIE || 8811);
const ORIGINE = `http://127.0.0.1:${PORT}`;
const MARQUE_V2 = '<!-- kotonoha-test-version-2 -->';

test.describe.configure({ mode: 'serial' });

let dossier, serveur, requetesServeur = 0, versionV1;

/** (Re)construit le dossier publié ; si `v2`, la version du service worker est changée et index.html porte une marque. */
function publier({ v2 = false } = {}) {
  execFileSync(process.execPath, [join(RACINE, 'tools/publication.mjs'), dossier], { cwd: RACINE, stdio: 'pipe' });
  const sw = join(dossier, 'sw.js');
  const src = readFileSync(sw, 'utf8');
  const m = /const VERSION = '([^']+)';/.exec(src);
  if (!m) throw new Error('VERSION introuvable dans sw.js');
  if (!v2) { versionV1 = m[1]; return; }
  writeFileSync(sw, src.replace(m[0], "const VERSION = 'testv2';"));
  appendFileSync(join(dossier, 'index.html'), `\n${MARQUE_V2}\n`);
}

test.beforeAll(async () => {
  dossier = mkdtempSync(join(tmpdir(), 'kotonoha-hors-ligne-'));
  // garde-fous : jamais les dossiers de publication réels, jamais dans le dépôt
  if (/kotonoha-pub|kotonoha-publication/.test(dossier) || dossier.startsWith(RACINE)) throw new Error('dossier de test refusé');
  publier();
  serveur = await servirDossier(dossier, PORT);
  serveur.on('request', () => { requetesServeur++; });
});
test.afterAll(async () => {
  await new Promise((ok) => (serveur ? serveur.close(ok) : ok()));
  serveur?.closeAllConnections?.();
  if (dossier && existsSync(dossier)) rmSync(dossier, { recursive: true, force: true });
});

/**
 * Coupe ou rétablit le réseau. Chromium et WebKit : émulation hors ligne du navigateur. Firefox : l'émulation de Playwright y bloque
 * la navigation avant le service worker (limite de l'outil, pas du site) ; on arrête donc vraiment le serveur, comme une coupure réelle.
 */
async function reseau(context, browserName, actif) {
  if (browserName !== 'firefox') return context.setOffline(!actif);
  if (!actif) {
    await new Promise((ok) => serveur.close(ok)); serveur.closeAllConnections?.();
  } else if (!serveur.listening) {
    serveur = await servirDossier(dossier, PORT);
    serveur.on('request', () => { requetesServeur++; });
  }
}
/**
 * Messages de console sans conséquence propres à WebKit (moteur de Safari) :
 * - la clé de viewport « interactive-widget », qu'il ne connaît pas et ignore ;
 * - la création d'une liste déroulante (`<select>`) : son arbre interne porte un style que WebKit signale à la politique de sécurité
 *   (directive style-src-attr, échantillon vide, source dom.js à document.createElement) alors qu'aucun style du site n'est refusé ;
 *   relevé le 10/12/2026 par l'événement securitypolicyviolation, la liste fonctionne normalement.
 */
const benin = (e, moteur) => /Viewport argument key "interactive-widget" not recognized/.test(e)
  || (moteur === 'webkit' && e === "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.");

/** Contexte avec service workers, réseau externe refusé et compté, erreurs de console et requêtes échouées collectées. */
async function nouveauContexte(browser, use) {
  const context = await browser.newContext({ ...use, serviceWorkers: 'allow', baseURL: ORIGINE });
  const suivi = { externes: [], erreurs: [], echecs: [] };
  await context.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => { suivi.externes.push(r.request().url()); return r.abort(); });
  const surveiller = (page) => {
    page.on('console', (m) => { if (m.type() === 'error' && !benin(m.text(), browser.browserType().name())) suivi.erreurs.push(m.text()); });
    page.on('pageerror', (e) => suivi.erreurs.push(String(e)));
    page.on('requestfailed', (r) => suivi.echecs.push(`${r.url()} : ${r.failure()?.errorText}`));
  };
  context.on('page', surveiller);
  // la présentation de premier lancement est modale : écartée ici comme dans les autres suites (tests/lib/app-aide.mjs)
  await context.addInitScript(() => { try { localStorage.setItem('kotonoha2.tuto', 'non'); } catch { /* sans stockage */ } });
  return { context, suivi };
}

async function ouvrirPublie(page, hash = '') {
  await page.goto('/index.html' + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}

/** Service worker installé, actif et maître de la page ; cache de la version présent. */
async function attendreInstalle(page) {
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.ready).active && !!navigator.serviceWorker.controller), { timeout: 60_000 }).toBe(true);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('k2v2-') && k !== 'k2v2-polices' && k !== 'k2v2-sons').length), { timeout: 60_000 }).toBe(1);
}

/** Opérations `answer` du journal lues directement dans IndexedDB (lecture seule, sans passer par l'application). */
const reponsesIdb = (page) => page.evaluate(async () => {
  const noms = (await indexedDB.databases()).map((d) => d.name).filter((n) => n && n.startsWith('kotonoha'));
  const out = {};
  for (const nom of noms) {
    const db = await new Promise((ok, ko) => { const r = indexedDB.open(nom); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
    if (db.objectStoreNames.contains('ops')) {
      const ops = await new Promise((ok, ko) => { const r = db.transaction('ops', 'readonly').objectStore('ops').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
      out[nom] = ops.filter((o) => o.type === 'answer').length;
    }
    db.close();
  }
  return Object.values(out).reduce((a, b) => a + b, 0);
});

/** Répond à la question affichée de la série : options (première) ou phrase à reconstruire (tous les éléments). Ne passe pas à la suivante. */
async function repondreAffichee(zone) {
  const radios = zone.getByRole('radio');
  if (await radios.count()) await radios.first().check();
  else {
    const segments = zone.locator('button.segment');
    const n = await segments.count();
    if (!n) throw new Error('type de question non géré par le test');
    for (let i = 0; i < n; i++) await segments.nth(i).click();
  }
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone.getByRole('button', { name: /Question suivante|Voir le résumé/ })).toBeVisible();
}

/** Lance la série de la leçon 1 et répond à `n` questions ; la dernière reste « corrigée » (sans passer à la suivante) si `derniereOuverte`. */
async function repondreSerie(page, n, { derniereOuverte = false } = {}) {
  const zone = page.locator('#s-quiz');
  await zone.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= n; i++) {
    await expect(zone.getByText(`Question ${i} sur 5`)).toBeVisible();
    await repondreAffichee(zone);
    if (i < n || !derniereOuverte) await zone.getByRole('button', { name: /Question suivante|Voir le résumé/ }).click();
  }
}

const echecsBloquants = (suivi) => suivi.echecs.filter((e) => !/\.woff2\b|\/sons\//.test(e)); // polices du titre et sons : à la demande, repli prévu

test('installation : le service worker prend le contrôle, le cache contient index.html et les modules', async ({ browser, browserName }, info) => {
  const { context, suivi } = await nouveauContexte(browser, info.project.use);
  const page = await context.newPage();
  await ouvrirPublie(page);
  await attendreInstalle(page);
  const etat = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const cles = (await caches.keys()).filter((k) => k !== 'k2v2-polices' && k !== 'k2v2-sons');
    const cache = await caches.open(cles[0]);
    const urls = (await cache.keys()).map((r) => new URL(r.url).pathname);
    return { scope: reg.scope, script: reg.active.scriptURL, cles, urls, controle: !!navigator.serviceWorker.controller, polices: (await (await caches.open('k2v2-polices')).keys()).length };
  });
  expect(etat.scope).toBe(ORIGINE + '/');
  expect(etat.script).toBe(ORIGINE + '/sw.js');
  expect(etat.cles).toEqual([`k2v2-${versionV1}`]);
  for (const f of ['/index.html', '/manifest.webmanifest', '/src/ui/app/amorce.js', '/src/app/hors-ligne.js', '/src/app/hors-ligne-config.js', '/src/ui/app/coquille.js', '/focus.html', '/diagnostic.html']) expect(etat.urls, f).toContain(f);
  expect(etat.urls.filter((u) => u.startsWith('/src/') && u.endsWith('.js')).length).toBeGreaterThan(100);
  expect(etat.urls.some((u) => u.startsWith('/donnees/'))).toBe(true);
  expect(etat.urls.some((u) => u.startsWith('/sons/'))).toBe(false); // sons : à la demande
  expect(etat.polices).toBeGreaterThan(100); // polices du texte (japonais) préchargées
  // toute la liste publiée est dans le cache : même nombre de fichiers que le service worker déclare
  const declares = JSON.parse(/const FICHIERS = (\[.*?\]);/s.exec(readFileSync(join(dossier, 'sw.js'), 'utf8'))[1]);
  expect(etat.urls.length).toBe(declares.length);
  expect(suivi.externes, 'aucune requête hors de l’origine locale').toEqual([]);
  expect(suivi.erreurs).toEqual([]);
  await context.close();
});

test('hors connexion : accueil rechargé, leçon, révision et Histoire s’ouvrent sans erreur ni requête', async ({ browser, browserName }, info) => {
  const { context, suivi } = await nouveauContexte(browser, info.project.use);
  const page = await context.newPage();
  await ouvrirPublie(page);
  await attendreInstalle(page);
  // pages visitées une fois en ligne (le contenu est dans le cache de la version, pas seulement la coquille)
  await reseau(context, browserName, false);
  const avant = requetesServeur;
  suivi.erreurs.length = 0; suivi.echecs.length = 0;

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('h1').first()).toBeVisible();
  if (browserName !== 'firefox') expect(await page.evaluate(() => navigator.onLine)).toBe(false);

  await ouvrirPublie(page, '#/lecon/1');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Les verbes et leurs groupes');
  await expect(page.locator('#s-grammar')).toContainText('Les trois groupes');
  await expect(page.locator('#s-grammar rt').first()).toBeVisible(); // japonais + furigana rendus

  await ouvrirPublie(page, '#/revision');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Révisions');

  await ouvrirPublie(page, '#/histoire');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
  await page.locator('.hi-lien', { hasText: 'Kamakura, le premier gouvernement guerrier' }).click();
  await expect(page).toHaveURL(/#\/histoire\/kamakura$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kamakura, le premier gouvernement guerrier');
  await expect(page.locator('.hi-vocab ruby').first()).toBeVisible();

  // nouvelle page (nouvel onglet) hors ligne : la coquille vient du cache, pas d'une page « indisponible »
  const autre = await context.newPage();
  await ouvrirPublie(autre, '#/parcours');
  await expect(autre.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(autre.locator('body')).not.toContainText('pas encore disponible hors ligne');

  expect(requetesServeur, 'aucune requête n’a atteint le serveur hors connexion (hors polices du titre)').toBeLessThanOrEqual(avant);
  expect(echecsBloquants(suivi), 'requêtes échouées hors polices du titre / sons').toEqual([]);
  // WebKit annonce les polices du titre non mises en cache sans leur adresse : toléré seulement si tous les échecs sont ces polices
  const policesSeules = suivi.echecs.every((e) => /\.woff2 :/.test(e));
  const muet = (e) => policesSeules && /^(Response served by service worker is an error|Cannot load \.)$/.test(e);
  expect(suivi.erreurs.filter((e) => !/\.woff2|Failed to load resource/.test(e) && !muet(e)), 'erreurs de console').toEqual([]);
  expect(suivi.externes).toEqual([]);
  await reseau(context, browserName, true);
  await context.close();
});

test('reprise : réponses conservées après coupure du réseau et fermeture de la page ; retour en ligne sans perte', async ({ browser, browserName }, info) => {
  const { context, suivi } = await nouveauContexte(browser, info.project.use);
  const page = await context.newPage();
  await ouvrirPublie(page, '#/lecon/1');
  await attendreInstalle(page);
  await repondreSerie(page, 3, { derniereOuverte: true }); // 3 réponses ; la 3e corrigée, « Question suivante » pas encore cliquée
  await expect.poll(() => reponsesIdb(page)).toBe(3);

  // coupure brutale : réseau coupé, page fermée sans passer par « suivante » ni déchargement propre
  await reseau(context, browserName, false);
  await page.close({ runBeforeUnload: false });

  const page2 = await context.newPage();
  await ouvrirPublie(page2, '#/lecon/1');
  expect(await reponsesIdb(page2), 'réponses relues après réouverture hors ligne').toBe(3);
  await expect(page2.locator('#s-quiz')).toBeVisible();
  // la séance reprend : une nouvelle série démarre hors ligne et ses réponses s'ajoutent
  await repondreSerie(page2, 2);
  await expect.poll(() => reponsesIdb(page2)).toBe(5);
  // la révision connaît le travail fait (elle n'est plus vide de tout travail), hors ligne
  await ouvrirPublie(page2, '#/revision');
  await expect(page2.getByRole('heading', { level: 1 })).toHaveText('Révisions');

  // retour en ligne : rechargement, rien n'est perdu, rien n'est dupliqué, aucun envoi externe
  await reseau(context, browserName, true);
  await page2.reload();
  await expect(page2.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await reponsesIdb(page2)).toBe(5);
  await ouvrirPublie(page2, '#/lecon/1');
  await repondreSerie(page2, 1);
  await expect.poll(() => reponsesIdb(page2)).toBe(6);
  expect(suivi.externes, 'aucune écriture vers un service distant').toEqual([]);
  expect(suivi.erreurs.filter((e) => !/\.woff2|Failed to load resource/.test(e))).toEqual([]);
  await context.close();
});

test('mise à jour : proposée sans rien imposer pendant une activité, appliquée après acceptation', async ({ browser, browserName }, info) => {
  const { context, suivi } = await nouveauContexte(browser, info.project.use);
  const page = await context.newPage();
  await ouvrirPublie(page, '#/lecon/1');
  await attendreInstalle(page);
  // activité en cours : une question répondue, correction affichée
  await repondreSerie(page, 1, { derniereOuverte: true });
  await page.evaluate(() => { window.__marqueSansRechargement = 'v1'; });
  await expect(page.locator('#banniere-version')).toHaveCount(0);

  // seconde version publiée dans le même dossier (VERSION du service worker différente)
  publier({ v2: true });
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });

  // la proposition apparaît, avec son action ; rien n'a été rechargé ni interrompu
  const banniere = page.locator('#banniere-version');
  await expect(banniere).toBeVisible({ timeout: 60_000 });
  await expect(banniere).toContainText('Une nouvelle version de KOTONOHA est prête');
  await expect(banniere.getByRole('button', { name: 'Mettre à jour maintenant' })).toBeVisible();
  expect(await page.evaluate(() => window.__marqueSansRechargement), 'page non rechargée').toBe('v1');
  await expect(page.locator('#s-quiz').getByRole('button', { name: /Question suivante|Voir le résumé/ })).toBeVisible(); // correction toujours à l'écran
  const pendant = await page.evaluate(async () => ({ cles: (await caches.keys()).filter((k) => k.startsWith('k2v2-')).sort(), ctl: navigator.serviceWorker.controller.scriptURL }));
  expect(pendant.cles, 'ancienne version toujours en service, nouvelle installée à côté').toContain(`k2v2-${versionV1}`);
  expect(pendant.cles).toContain('k2v2-testv2');
  // l'ancienne version sert encore : pas de marque de la v2
  expect(await page.evaluate(async () => (await (await fetch('/index.html')).text()).includes('kotonoha-test-version-2'))).toBe(false);
  // la bannière est fermable sans rien appliquer ; la page reste utilisable
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => window.__marqueSansRechargement)).toBe('v1');

  // acceptation : rechargement et chargement de la nouvelle version
  const rechargee = page.waitForEvent('load');
  await banniere.getByRole('button', { name: 'Mettre à jour maintenant' }).click();
  await rechargee;
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  expect(await page.evaluate(() => window.__marqueSansRechargement)).toBeUndefined();
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('k2v2-') && k !== 'k2v2-polices' && k !== 'k2v2-sons')), { timeout: 30_000 }).toEqual(['k2v2-testv2']);
  expect(await page.evaluate(async () => (await (await fetch('/index.html')).text()).includes('kotonoha-test-version-2'))).toBe(true);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.locator('#banniere-version')).toHaveCount(0);
  // les données de l'apprenant ne sont pas touchées par la mise à jour
  expect(await reponsesIdb(page)).toBe(1);

  // et la nouvelle version fonctionne hors ligne
  await reseau(context, browserName, false);
  await ouvrirPublie(page, '#/histoire');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histoire du Japon');
  await reseau(context, browserName, true);
  expect(suivi.externes).toEqual([]);
  await context.close();
});

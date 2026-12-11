// Aides des tests de bout en bout des écrans (PH-4). Le point d'entrée de test est servi par `page.route` à l'adresse de
// /index.html : l'application réelle (amorce.js) n'est jamais modifiée, et le jeu d'items de démonstration n'existe que
// dans ces tests (marqué « Démonstration », statut `verifie`, jamais servi hors test).
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Origine du serveur de test : 8772 par défaut ; KX_ORIGINE la change quand la configuration Playwright utilise un autre port.
export const ORIGINE = process.env.KX_ORIGINE || 'http://127.0.0.1:8772';
/** Méthodes du port distant : de base (synchronisation) ou `remote: 'complet'` (plus le cycle de vie d'un effacement, L20-01). */
const METHODES_BASE = ['createLot', 'getLot', 'listLots', 'listLotIds', 'createObj', 'getObj'];
const METHODES_SUPPRESSION = ['getDeletion']; // + 'complet' : le port sait lire la suppression du compte (gel, ET-19)
const METHODES_COMPLET = [...METHODES_BASE, 'serverTime', 'createEraseLot', 'getEraseLot', 'listEraseLots', 'createUnerase', 'listUnerase', 'createErased', 'replaceErased', 'getErased', 'listErased', 'deleteObj'];
export const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const INDEX = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const AMORCE = '<script type="module" src="src/ui/app/amorce.js"></script>';
if (!INDEX.includes(AMORCE)) throw new Error('index.html : amorce introuvable');

/** Jeu de démonstration : 8 items `verifie` par leçon, contenu fictif sans japonais (jamais du contenu pédagogique réel). Chaque item déclare un élément et la facette V-LEC : ses réponses alimentent la consolidation. */
export const ITEMS_DEMO = `(l) => Array.from({ length: 8 }, (_, i) => ({ id: 'demo:' + l.numero + ':' + i, statut: 'verifie', source: 'demo', question: '[Démonstration] Question ' + (i + 1) + ' : quelle option est la bonne ?', element: 'demo.' + l.numero + '.' + (i % 4), facette: 'V-LEC', options: ['Option A', 'Option B', 'Option C'], reponse: i % 3, explication: '[Démonstration] La bonne option était ' + 'ABC'[i % 3] + '.' }))`;

/**
 * Ouvre l'application. `essai` : { verifie: 'quiz'|'lecture'|'ecoute'|'ordonner' : contenu V1 RÉEL, marqué `verifie` dans ce test seulement, demo: bool, statutRevision: statut des items de la banque de révision, avance: jours d'avance de l'horloge, remote: bool, account, retryAuto } ; sans `essai`, c'est index.html tel quel.
 * Les requêtes hors de l'origine locale sont refusées.
 */
export async function ouvrir(page, essai = null, hash = '') {
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  // La présentation de premier lancement (tuto.js) est écartée sur l'appareil de test, sauf demande (`essai.tuto`) : elle est modale.
  if (!essai?.tuto) await page.addInitScript(() => { try { localStorage.setItem('kotonoha2.tuto', 'non'); } catch { /* sans stockage */ } });
  if (essai) {
    // Le point d'entrée de test est un FICHIER (pas de script inline) : la politique de sécurité du contenu de index.html reste celle de la production.
    const corps = `
      import { demarrer } from './src/ui/app/coquille.js';
      ${essai.verifie ? `import { poolComplet } from './src/core/exercices.js';` : ''}
      const o = { retryAuto: ${essai.retryAuto === true} };
      ${essai.account ? `o.account = ${JSON.stringify(essai.account)};` : ''}
      ${essai.verifie ? `o.itemsExercices = (l) => poolComplet(l).filter((i) => i.source === ${JSON.stringify(essai.verifie)}).map((i) => ({ ...i, statut: 'verifie' }));` : ''}
      ${essai.demo ? `const demoItems = ${ITEMS_DEMO}; o.itemsExercices = demoItems; o.itemsPositionnement = () => ['grammaire', 'vocabulaire', 'lecture'].flatMap((c, k) => Array.from({ length: 3 }, (_, i) => ({ id: 'pos:' + c + ':' + i, competence: c, statut: 'verifie', source: 'demo', question: '[Démonstration] Question ' + (k * 3 + i + 1) + ' : quelle option est la bonne ?', options: ['Option A', 'Option B', 'Option C'], reponse: i % 3, explication: '[Démonstration]' })));
      o.itemsRevision = () => [1, 2, 3, 4, 5].flatMap((n) => demoItems({ numero: n }))${essai.statutRevision ? `.map((i) => ({ ...i, statut: ${JSON.stringify(essai.statutRevision)} }))` : ''};` : ''}
      ${essai.avance ? `o.maintenant = () => Date.now() + ${Number(essai.avance)} * 864e5;` : ''}
      ${essai.remote ? `const appel = (m) => async (...a) => { const r = await window.kxRemote(m, a); if (r.e) throw Object.assign(new Error(r.e.message), { code: r.e.code }); return r.v; };
      o.remote = Object.fromEntries(${JSON.stringify(essai.remote === 'suppression' ? [...METHODES_COMPLET, ...METHODES_SUPPRESSION] : essai.remote === 'complet' ? METHODES_COMPLET : METHODES_BASE)}.map((m) => [m, appel(m)]));` : ''}
      window.kxApp = demarrer(o);
      window.kxApp.catch((e) => { document.documentElement.dataset.pret = 'erreur'; console.error(e); });
    `;
    await page.route(ORIGINE + '/essai-amorce.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: corps }));
    await page.route(ORIGINE + '/index.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INDEX.replace(AMORCE, '<script type="module" src="essai-amorce.js"></script>') }));
  }
  await page.goto('/index.html' + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}

/** Relie la page au serveur factice (Node) : chaque méthode du port distant passe par `exposeFunction`. */
/** L'étude personnelle est activée par défaut (ETUDE_PERSO_DEFAUT) : pour éprouver l'état « désactivée » (règle Q-12 seule),
 *  l'apprenant la désactive dans les réglages, puis la page demandée s'ouvre. Le réglage est relu avant de continuer. */
export async function ouvrirSansEtudePerso(page, essai, hash) {
  await ouvrir(page, essai, '#/reglages');
  const s = page.getByRole('switch', { name: 'Étude personnelle' });
  await expect(s).toBeChecked();
  await s.click();
  await expect(s).not.toBeChecked();
  await page.waitForTimeout(500);
  await page.goto('/index.html#/reglages');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.getByRole('switch', { name: 'Étude personnelle' })).not.toBeChecked();
  await page.goto('/index.html' + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}

export async function relier(page, server, uid) {
  const { remote } = server.login(uid);
  await page.exposeFunction('kxRemote', async (m, args) => { try { return { v: await remote[m](...args) }; } catch (e) { return { e: { code: e.code, message: e.message } }; } });
}

/** axe-core WCAG 2.2 A/AA sur la page courante. */
export async function axe(page) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return r.violations.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

/** Erreurs de console collectées (hors requêtes volontairement refusées). */
export function surveillerConsole(page) {
  const erreurs = [];
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(String(e)));
  return erreurs;
}

export const sansDefilementHorizontal = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

/** Répond à `n` questions de la série en cours (première option, puis « Question suivante »). */
export async function repondre(page, zone, n, total = 5) {
  for (let i = 1; i <= n; i++) {
    await expect(zone.getByText(`Question ${i} sur ${total}`)).toBeVisible();
    await cocherBonne(zone);
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    await zone.getByRole('button', { name: i < total ? 'Question suivante' : 'Voir le résumé' }).click();
  }
}
/** Nombre d'opérations `answer` du journal et leurs sujets. */
export const reponsesJournal = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return journal.ops.filter((o) => o.type === 'answer').map((o) => o.subject); });

/** Coche la bonne option du jeu de démonstration (la question « Question N » a pour bonne réponse l'option de rang (N - 1) mod 3). */
export async function cocherBonne(zone) {
  const q = await zone.locator('legend.question').textContent();
  const n = Number(/Question (\d+)/.exec(q)[1]);
  await zone.getByRole('radio', { name: 'Option ' + 'ABC'[(n - 1) % 3] }).check();
}

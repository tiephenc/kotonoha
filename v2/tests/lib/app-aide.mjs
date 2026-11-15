// Aides des tests de bout en bout des écrans (PH-4). Le point d'entrée de test est servi par `page.route` à l'adresse de
// /v2/index.html : l'application réelle (amorce.js) n'est jamais modifiée, et le jeu d'items de démonstration n'existe que
// dans ces tests (marqué « Démonstration », statut `verifie`, jamais servi hors test).
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const ORIGINE = 'http://127.0.0.1:8772';
export const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const INDEX = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const AMORCE = '<script type="module" src="src/ui/app/amorce.js"></script>';
if (!INDEX.includes(AMORCE)) throw new Error('index.html : amorce introuvable');

/** Jeu de démonstration : 8 items `verifie`, contenu fictif sans japonais (jamais du contenu pédagogique réel). */
export const ITEMS_DEMO = `(l) => Array.from({ length: 8 }, (_, i) => ({ id: 'demo:' + l.numero + ':' + i, statut: 'verifie', source: 'demo', question: '[Démonstration] Question ' + (i + 1) + ' : quelle option est la bonne ?', options: ['Option A', 'Option B', 'Option C'], reponse: i % 3, explication: '[Démonstration] La bonne option était ' + 'ABC'[i % 3] + '.' }))`;

/**
 * Ouvre l'application. `essai` : { demo: bool, remote: bool, account, retryAuto } ; sans `essai`, c'est index.html tel quel.
 * Les requêtes hors de l'origine locale sont refusées.
 */
export async function ouvrir(page, essai = null, hash = '') {
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  if (essai) {
    const script = `<script type="module">
      import { demarrer } from './src/ui/app/coquille.js';
      const o = { retryAuto: ${essai.retryAuto === true} };
      ${essai.account ? `o.account = ${JSON.stringify(essai.account)};` : ''}
      ${essai.demo ? `o.itemsExercices = ${ITEMS_DEMO};` : ''}
      ${essai.remote ? `const appel = (m) => async (...a) => { const r = await window.kxRemote(m, a); if (r.e) throw Object.assign(new Error(r.e.message), { code: r.e.code }); return r.v; };
      o.remote = Object.fromEntries(['createLot', 'getLot', 'listLots', 'listLotIds', 'createObj', 'getObj'].map((m) => [m, appel(m)]));` : ''}
      window.kxApp = demarrer(o);
      window.kxApp.catch((e) => { document.documentElement.dataset.pret = 'erreur'; console.error(e); });
    </script>`;
    await page.route(ORIGINE + '/v2/index.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INDEX.replace(AMORCE, script) }));
  }
  await page.goto('/v2/index.html' + hash);
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}

/** Relie la page au serveur factice (Node) : chaque méthode du port distant passe par `exposeFunction`. */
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

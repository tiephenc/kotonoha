// PH-4, écrans : politique de sécurité du contenu (balise meta de v2/index.html). Aucune violation signalée sur toutes les vues, y compris
// pendant les séries d'exercices, la révision, le positionnement et le compte ; la politique est réellement appliquée (contrôles négatifs).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrir, surveillerConsole, repondre, cocherBonne, relier } from '../lib/app-aide.mjs';
import { fakeServer } from '../lib/serveur-factice.mjs';

const INDEX = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const VUES = ['#/', '#/parcours', '#/lecon/1', '#/lecon/6', '#/lecon/7', '#/lecon/52', '#/lecon/53', '#/lecon/54', '#/lecon/55', '#/revision', '#/positionnement', '#/compte', '#/reglages', '#/inexistante'];

const surveillerCsp = (page) => page.addInitScript(() => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
});
const violations = (page) => page.evaluate(() => window.__csp);

test('la politique est posée par une balise meta, sans unsafe-inline ni unsafe-eval, et index.html n’a aucun code inline', () => {
  const m = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(INDEX);
  expect(m, 'balise meta CSP').toBeTruthy();
  const dirs = Object.fromEntries(m[1].split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  expect(dirs['default-src']).toEqual(["'self'"]);
  expect(dirs['script-src']).toEqual(["'self'"]);
  expect(dirs['style-src']).toEqual(["'self'"]);
  expect(dirs['object-src']).toEqual(["'none'"]);
  expect(dirs['base-uri']).toEqual(["'none'"]);
  expect(dirs['connect-src']).toEqual(["'self'", 'https://firestore.googleapis.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com']);
  expect(dirs['frame-src']).toEqual(['https://www.youtube-nocookie.com']);   // le lecteur des bandes-annonces du cinéma de la maison
  expect(m[1]).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  expect(dirs['frame-ancestors']).toBeUndefined();   // ignoré dans une balise meta : documenté, non simulé
  const sansCommentaires = INDEX.replace(/<!--[\s\S]*?-->/g, '');
  expect(sansCommentaires).not.toMatch(/<script(?![^>]*\ssrc=)[^>]*>/i);
  expect(sansCommentaires).not.toMatch(/\son[a-z]+\s*=|\sstyle\s*=|javascript:/i);
  expect(sansCommentaires).not.toMatch(/<style\b/i);
});

test('application réelle : aucune violation de la politique sur toutes les vues', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await surveillerCsp(page);
  await ouvrir(page, null, VUES[0]);
  for (const v of VUES) {
    await page.evaluate((h) => { location.hash = h; }, v);
    await expect(page.locator('#vue h1').first()).toBeVisible();
  }
  expect(await violations(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('parcours avec exercices, révision, positionnement et compte distant : aucune violation', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await surveillerCsp(page);
  const server = fakeServer();
  await relier(page, server, 'csp-' + Date.now());
  await ouvrir(page, { demo: true, remote: true, account: 'ecrans-csp-' + Date.now() }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 5);
  await page.evaluate(() => { location.hash = '#/positionnement'; });
  const z = page.locator('.positionnement');
  await z.getByRole('button', { name: 'Commencer le test' }).click();
  for (let i = 1; i <= 9; i++) { await z.getByRole('radio', { name: 'Je ne sais pas' }).check(); await z.getByRole('button', { name: i < 9 ? 'Valider et continuer' : 'Voir le résultat' }).click(); }
  await page.evaluate(() => { location.hash = '#/compte'; });
  await page.getByRole('button', { name: 'Synchroniser maintenant' }).click();
  await expect(page.locator('#compte-etat')).toContainText('Synchronisé');
  await page.evaluate(() => { location.hash = '#/reglages'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible();
  expect(await violations(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('séance de révision et phrases à ordonner : aucune violation', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await surveillerCsp(page);
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  for (let i = 1; i <= 3; i++) { await cocherBonne(sec); await sec.getByRole('button', { name: 'Vérifier' }).click(); await sec.getByRole('button', { name: 'Question suivante' }).click(); }
  await page.goto('about:blank');
  await surveillerCsp(page);
  await ouvrir(page, { demo: true, avance: 60 }, '#/revision');
  const zone = page.locator('.revision');
  await zone.getByRole('button', { name: 'Commencer la séance' }).click();
  await cocherBonne(zone); await zone.getByRole('button', { name: 'Vérifier' }).click(); await zone.getByRole('button', { name: 'Arrêter ici' }).click();
  await expect(zone.getByRole('heading', { level: 2, name: 'Séance arrêtée' })).toBeVisible();
  await page.goto('about:blank');
  await surveillerCsp(page);
  await ouvrir(page, { verifie: 'ordonner' }, '#/lecon/1');
  await page.locator('#s-quiz').getByRole('button', { name: 'Commencer la série' }).click();
  await page.locator('#s-quiz button.segment').first().click();
  expect(await violations(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('contrôles négatifs : script inline et connexion à un domaine non prévu sont bloqués ; les domaines Firebase prévus ne le sont pas', async ({ page }) => {
  await surveillerCsp(page);
  await ouvrir(page, null, '#/');
  const r = await page.evaluate(async () => {
    const sortie = {};
    const s = document.createElement('script'); s.textContent = 'window.__inline = true'; document.head.append(s);
    sortie.inline = window.__inline === true;
    try { await fetch('https://example.com/x'); } catch { /* attendu */ }
    try { await fetch('https://firestore.googleapis.com/v1/x'); } catch { /* refusé par le routage de test, pas par la politique */ }
    const img = document.createElement('img'); img.src = 'https://example.com/i.png'; document.body.append(img);
    await new Promise((res) => setTimeout(res, 300));
    return { ...sortie, violations: window.__csp };
  });
  expect(r.inline).toBe(false);
  const dirs = r.violations.map((v) => v.split(' ')[0]);
  expect(dirs).toContain('script-src-elem');
  expect(r.violations.some((v) => v.startsWith('connect-src') && v.includes('example.com'))).toBe(true);
  expect(r.violations.some((v) => v.startsWith('img-src') && v.includes('example.com'))).toBe(true);
  expect(r.violations.some((v) => v.includes('firestore.googleapis.com'))).toBe(false);
});

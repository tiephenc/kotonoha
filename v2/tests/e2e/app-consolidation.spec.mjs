// L20-03 (PH-4) : consolidation des intégrations. Parcours réellement intégrés dans la coquille : routeur, retour arrière, lien direct,
// rechargement, états vides et d'erreur, C-SYNC (dont ET-19), persistance, CSP, mobile (défilement horizontal, cibles tactiles WCAG 2.5.8).
// Aucun accès réseau externe : toute requête hors de l'origine locale est refusée par `ouvrir`.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal, repondre, ORIGINE } from '../lib/app-aide.mjs';

const VUES = [
  ['accueil', '#/'],
  ['parcours', '#/parcours'],
  ['leçon', '#/lecon/1'],
  ['exercices', '#/lecon/1', 'exercices'],
  ['révision', '#/revision'],
  ['positionnement', '#/positionnement'],
  ['compte', '#/compte'],
  ['réglages', '#/reglages'],
  ['Focus', '#/focus'],
];
const h1 = (page) => page.locator('#vue h1').first();
const IGNORES = /Failed to load resource|ERR_FAILED|net::/;
const motif = (hash) => new RegExp(hash.replace(/\//g, '\\/') + '$');

const surveillerCsp = (page) => page.addInitScript(() => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
});

async function afficher(page, hash, sorte) {
  await ouvrir(page, sorte === 'exercices' ? { demo: true } : null, hash);
  if (sorte === 'exercices') { await page.getByRole('button', { name: 'Commencer la série' }).click(); await expect(page.getByRole('radio').first()).toBeVisible(); }
  else await expect(h1(page)).toBeVisible();
}

test('routeur : navigation par la barre entre toutes les vues, retour arrière et avance du navigateur, h1 focalisé, titres distincts', async ({ page }) => {
  const erreurs = surveillerConsole(page); await surveillerCsp(page);
  await ouvrir(page, null, '');
  // Onglets (#nav-principale) et rubriques de l'onglet courant (#sous-nav) : Focus est une rubrique d'« Aujourd'hui », Réglages une rubrique de « Profil ».
  const suite = [['#sous-nav', 'Focus', '#/focus'], ['#nav-principale', 'Apprendre', '#/parcours'], ['#nav-principale', 'Pratiquer', '#/revision'], ['#nav-principale', 'Profil', '#/profil'], ['#sous-nav', 'Réglages', '#/reglages'], ['#nav-principale', 'Aujourd’hui', '#/']];
  const titres = [];
  for (const [barre, nom, hash] of suite) {
    await page.locator(barre).getByRole('link', { name: nom, exact: true }).click();
    await expect(page).toHaveURL(motif(hash));
    await expect(h1(page)).toBeVisible(); await expect(h1(page)).toBeFocused();
    titres.push(await page.title());
  }
  expect(new Set(titres).size, 'un titre de document distinct par vue : ' + titres.join(' | ')).toBe(titres.length);
  await page.goBack(); await expect(page).toHaveURL(/#\/reglages$/); await expect(h1(page)).toHaveText('Réglages');
  await page.goBack(); await expect(page).toHaveURL(/#\/profil$/); await expect(h1(page)).toBeVisible();
  await page.goForward(); await expect(page).toHaveURL(/#\/reglages$/);
  await page.locator('#nav-principale').getByRole('link', { name: 'Aujourd’hui', exact: true }).click();
  await page.getByRole('link', { name: 'Faire le point sur mon niveau' }).click();
  await expect(page).toHaveURL(/#\/positionnement$/);
  await page.evaluate(() => { location.hash = '#/reglages'; });
  await page.getByRole('link', { name: 'Se connecter ou créer un compte' }).click();
  await expect(page).toHaveURL(/#\/compte$/);
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(erreurs).toEqual([]);
});

for (const [nom, hash, sorte] of VUES) {
  test(`lien direct et rechargement « ${nom} » (${hash}) : s’affiche, survit au rechargement, sans erreur ni violation CSP`, async ({ page }) => {
    const erreurs = surveillerConsole(page); await surveillerCsp(page);
    await afficher(page, hash, sorte);
    const avant = sorte ? null : await h1(page).textContent();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    await expect(page).toHaveURL(motif(hash));
    await expect(h1(page)).toBeVisible();
    if (!sorte) await expect(h1(page)).toHaveText(avant);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(erreurs.filter((e) => !IGNORES.test(e))).toEqual([]);
  });
}

test('adresse inconnue ou leçon hors périmètre (unités 1 à 240) : page introuvable avec retour à l’accueil', async ({ page }) => {
  for (const hash of ['#/nimportequoi', '#/lecon/241', '#/lecon/0', '#/lecon/abc']) {
    await ouvrir(page, null, hash);
    await expect(h1(page)).toHaveText('Page introuvable');
    expect(await axe(page), hash).toEqual([]);
  }
  await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
  await expect(page).toHaveURL(/#\/$/);
});

test('états vides : aucune donnée, chaque vue le dit clairement', async ({ page }) => {
  await ouvrir(page, {}, '#/revision');   // `{}` : point d'entrée de test sans données, qui expose `window.kxApp`
  await expect(page.getByRole('heading', { level: 2, name: 'Rien à réviser pour l’instant.' })).toBeVisible();
  await page.evaluate(() => { location.hash = '#/compte'; });
  await expect(page.locator('#compte-etat')).toHaveText('Sur cet appareil uniquement');
  // étude personnelle active par défaut : le test adaptatif se présente, sans rien écrire
  await page.evaluate(() => { location.hash = '#/positionnement'; });
  await expect(page.locator('.positionnement')).toContainText('Ce test parcourt les niveaux du N5 au N1');
  await page.evaluate(() => { location.hash = '#/parcours'; });
  await expect(h1(page)).toBeVisible();
  expect(await page.evaluate(async () => (await window.kxApp).journal.ops.length)).toBe(0);
});

test('erreur de chargement : catalogue indisponible, les vues qui en dépendent échouent proprement, les autres restent utilisables, nouvel essai', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  let panne = true;
  await page.route('**/v2/donnees/catalogue-v1/**', (r) => (panne ? r.abort() : r.continue()));
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  // les révisions et le positionnement puisent dans le catalogue quand l’étude personnelle est active, ce qui est le cas par défaut
  for (const hash of ['#/', '#/parcours', '#/lecon/1', '#/revision', '#/positionnement']) {
    await page.goto('/v2/index.html' + hash);
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' }), hash).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible();
    expect(await axe(page), hash).toEqual([]);
  }
  for (const hash of ['#/compte', '#/reglages', '#/focus']) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await expect(h1(page), hash).toBeVisible();
    await expect(h1(page), hash).not.toHaveText('Contenu indisponible');
  }
  panne = false;
  await page.evaluate(() => { location.hash = '#/parcours'; });
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toHaveCount(0);
  expect(erreurs.filter((e) => !IGNORES.test(e))).toEqual([]);
});

test('erreur de chargement : catalogue en HTTP 500, puis en JSON invalide', async ({ page }) => {
  await page.route((u) => !u.toString().startsWith(ORIGINE + '/'), (r) => r.abort());
  for (const reponse of [{ status: 500, body: 'panne' }, { status: 200, contentType: 'application/json', body: '{pas du json' }]) {
    await page.route('**/v2/donnees/catalogue-v1/v1-unites.json', (r) => r.fulfill(reponse));
    await page.goto('/v2/index.html#/lecon/1');
    await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
    await expect(page.getByRole('heading', { level: 1, name: 'Contenu indisponible' })).toBeVisible();
    await page.unroute('**/v2/donnees/catalogue-v1/v1-unites.json');
  }
});

test('C-SYNC ET-19 : rendu de « suppression du compte » dans la coquille (état forcé : la coquille ne passe pas `halt` à createSync)', async ({ page }) => {
  // L'état réel ET-19 vient de `createSync({ halt })`. coquille.js appelle `createSync({ journal, remote })` sans `halt` : le chemin n'est
  // donc PAS atteignable dans l'application intégrée. Ce test prouve seulement le rendu (indicateur, panneau, bannière, axe jour et nuit).
  await ouvrir(page, {}, '#/lecon/1');
  await page.evaluate(async () => { const a = await window.kxApp; Object.defineProperty(a.sync, 'state', { configurable: true, get: () => 'suppression-compte' }); });
  await page.getByRole('checkbox', { name: 'Section étudiée' }).first().check();
  await expect(page.locator('#sync')).toHaveAttribute('data-etat', 'ET-19');
  await expect(page.locator('#sync')).toHaveAccessibleName(/^Synchronisation\s:\sSuppression du compte$/);
  await expect(page.locator('#banniere-sync')).toContainText('La suppression de votre compte est en cours');
  await page.locator('#sync').click();
  await expect(page.locator('#sync-panneau').getByRole('button', { name: 'Exporter maintenant' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'nuit'); });
  expect(await axe(page)).toEqual([]);
});

test('persistance : deux réponses d’exercice, un réglage et une séance Focus survivent à un rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  await repondre(page, sec, 2);
  const nb = () => page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer').length);
  expect(await nb()).toBe(2);
  await page.evaluate(() => { location.hash = '#/reglages'; });
  await page.getByRole('switch', { name: 'Réduire les animations' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  await page.evaluate(() => { location.hash = '#/focus'; });
  await page.fill('#foc-travail', '7'); await page.locator('#foc-travail').blur();
  await page.click('#foc-principal');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  await expect(page.locator('#foc-travail')).toHaveValue('7');
  await expect(page.locator('html')).toHaveAttribute('data-mouvement', 'reduit');
  expect(await nb()).toBe(2);
  expect(erreurs).toEqual([]);
});

test('CSP : aucune violation ni erreur console sur un parcours de toutes les vues, exercices en démonstration inclus', async ({ page }) => {
  const erreurs = surveillerConsole(page); await surveillerCsp(page);
  await ouvrir(page, { demo: true }, '#/');
  for (const [, hash] of VUES) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await expect(h1(page)).toBeVisible();
  }
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(erreurs).toEqual([]);
});

for (const [nom, hash, sorte] of VUES) {
  test(`largeurs « ${nom} » : pas de défilement horizontal à 375, 768 et 1280 px ; cibles d’au moins 24 px (WCAG 2.5.8) à 375 px`, async ({ page }) => {
    await afficher(page, hash, sorte);
    for (const [w, hh] of [[375, 800], [768, 1024], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: hh });
      expect(await sansDefilementHorizontal(page), `${w} px`).toBe(true);
    }
    await page.setViewportSize({ width: 375, height: 800 });
    const petites = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const sel = 'a[href], button, select, summary, input:not([type=hidden]), textarea, [role=button], [role=switch], [role=radio], [role=checkbox]';
      const sorties = [];
      for (const e of document.querySelectorAll(sel)) {
        if (e.closest('[hidden]') || e.disabled) continue;
        const boites = [e, ...(e.labels ? [...e.labels] : [])].filter(vis).map((x) => x.getBoundingClientRect());
        if (!boites.length) continue;
        // exception « en ligne » de 2.5.8 : un lien au milieu d'une phrase
        if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p, li, dd, td') && e.parentElement.textContent.trim() !== e.textContent.trim()) continue;
        if (boites.some((r) => r.width >= 24 && r.height >= 24)) continue;
        // exception « espacement » de 2.5.8 : un cercle de 24 px centré sur la cible ne touche aucune autre cible
        const r0 = e.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
        const touche = [...document.querySelectorAll(sel)].some((o) => {
          if (o === e || o.closest('[hidden]') || e.contains(o) || o.contains(e) || (e.labels && [...e.labels].some((l) => l.contains(o) || o.contains(l))) || !vis(o)) return false;
          const q = o.getBoundingClientRect();
          return Math.hypot(Math.max(q.left - cx, 0, cx - q.right), Math.max(q.top - cy, 0, cy - q.bottom)) < 12;
        });
        if (!touche) continue;
        sorties.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${[...e.classList].join('.')} « ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)} » ${Math.round(boites[0].width)}x${Math.round(boites[0].height)}`);
      }
      return sorties;
    });
    expect(petites).toEqual([]);
  });
}

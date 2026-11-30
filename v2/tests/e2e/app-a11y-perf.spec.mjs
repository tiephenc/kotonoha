// L20-03 (PH-4) : accessibilité (axe-core, clavier) et performance (Performance API, en local : PAS une mesure terrain) sur chaque vue.
// Les violations sérieuses et critiques font échouer le test ; les modérées et mineures sont relevées en console (« A11Y| »).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ouvrir, TAGS } from '../lib/app-aide.mjs';

const VUES = [
  ['accueil', '#/'], ['parcours', '#/parcours'], ['leçon', '#/lecon/1'], ['exercices', '#/lecon/1', 'exercices'], ['révision', '#/revision'],
  ['positionnement', '#/positionnement'], ['compte', '#/compte'], ['réglages', '#/reglages'], ['Focus', '#/focus'],
];
const h1 = (page) => page.locator('#vue h1').first();
async function aller(page, hash, sorte) {
  await ouvrir(page, sorte ? { demo: true } : null, hash);
  if (sorte) { await page.getByRole('button', { name: 'Commencer la série' }).click(); await expect(page.getByRole('radio').first()).toBeVisible(); } else await expect(h1(page)).toBeVisible();
}

for (const [nom, hash, sorte] of VUES) {
  test(`axe-core « ${nom} » : aucune violation sérieuse ou critique (jour et nuit) ; les autres sont relevées`, async ({ page }, info) => {
    await aller(page, hash, sorte);
    const total = [];
    for (const theme of ['jour', 'nuit']) {
      if (theme === 'nuit') await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'nuit'));
      const v = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
      for (const x of v) total.push(`${theme} ${x.id} (${x.impact}) ${x.nodes.length} nœud(s)`);
      expect(v.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id + ' : ' + x.nodes[0].target.join(' ')), theme).toEqual([]);
    }
    console.log(`A11Y|${info.project.name}|${nom}|${total.length ? total.join(' ; ') : 'aucune violation'}`);
    expect(await page.locator('html').getAttribute('lang')).toBe('fr');
  });

  test(`clavier « ${nom} » : lien d’évitement en tête, navigation atteinte, focus visible à chaque arrêt, pas de piège`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Tab suit les préférences système sous WebKit');
    await aller(page, hash, sorte);
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
    const vus = []; const sansIndicateur = [];
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab');
      const e = await page.evaluate(() => {
        const a = document.activeElement; if (!a || a === document.body) return null;
        const s = getComputedStyle(a), r = a.getBoundingClientRect();
        const marque = (st) => (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2) || (st.boxShadow && st.boxShadow !== 'none');
        const p = a.closest('label, .segment');
        return { id: a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + ':' + (a.textContent || a.getAttribute('aria-label') || a.name || '').trim().slice(0, 24), visible: !!(marque(s) || (p && marque(getComputedStyle(p)))), hors: r.width === 0 || r.height === 0 };
      });
      if (!e) break;
      if (vus.includes(e.id)) break; // cycle fermé
      vus.push(e.id);
      if (!e.visible && !e.hors) sansIndicateur.push(e.id);
    }
    // dans une série en cours (exercices), le point de départ de Tab est le dernier élément cliqué : l'ordre de tête n'y est pas vérifié
    if (!sorte) {
      expect(vus[0], 'premier arrêt = lien d’évitement').toMatch(/Aller au contenu/);
      expect(vus.join(' > '), 'navigation atteinte').toMatch(/Aujourd’hui/); // premier onglet de la navigation principale
    }
    expect(vus.length).toBeGreaterThan(4);
    expect(sansIndicateur, 'arrêts sans indicateur de focus visible').toEqual([]);
    console.log(`A11Y|clavier|${nom}|${vus.length} arrêts : ${vus.slice(0, 9).join(' > ')}`);
  });
}

test('clavier : le panneau de synchronisation s’ouvre au clavier, Échap le ferme et rend le focus au bouton ; rien n’est inerte ni modal', async ({ page }) => {
  await ouvrir(page, null, '#/reglages');
  await page.locator('#sync').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sync-panneau')).toBeVisible();
  await expect(page.locator('#sync')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#sync-panneau')).toBeHidden();
  await expect(page.locator('#sync')).toBeFocused();
  // la confirmation de restauration est en ligne (non modale) ; son parcours complet est dans app-reglages.spec.mjs
  expect(await page.evaluate(() => document.querySelectorAll('[inert], [aria-modal="true"], dialog[open]').length)).toBe(0);
});

test('clavier : une série d’exercices se fait entièrement au clavier (Espace, flèches, Entrée)', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit');
  await ouvrir(page, { demo: true }, '#/lecon/1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).focus();
  await page.keyboard.press('Enter');
  await expect(sec.getByText('Question 1 sur 5')).toBeVisible();
  const radio = sec.getByRole('radio').first();
  await radio.focus(); await page.keyboard.press('Space');
  await expect(radio).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(sec.getByRole('radio').nth(1)).toBeChecked();
  await sec.getByRole('button', { name: 'Vérifier' }).focus(); await page.keyboard.press('Enter');
  await expect(sec.locator('.ex-explication')).toBeVisible();
});

// ---- performance : un chargement à froid par vue, en local ; ordre de grandeur, pas une mesure terrain ----
for (const [nom, hash] of VUES.filter((v) => !v[2])) {
  test(`performance « ${nom} » : premier rendu utile, poids transféré, tâches longues (local)`, async ({ page }, info) => {
    await page.addInitScript(() => {
      window.__longues = []; window.__pret = null;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch { /* non pris en charge (Firefox) */ }
      // le script d'initialisation s'exécute avant l'élément racine : on observe le document entier
      new MutationObserver(() => { if (window.__pret === null && document.documentElement.dataset.pret === '1') window.__pret = Math.round(performance.now()); }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-pret'] });
    });
    await ouvrir(page, null, hash);
    await expect(h1(page)).toBeVisible();
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const res = performance.getEntriesByType('resource');
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const octets = (e) => e.transferSize || e.encodedBodySize || e.decodedBodySize || 0;
      return {
        dcl: Math.round(nav.domContentLoadedEventEnd), charge: Math.round(nav.loadEventEnd), fcp: fcp ? Math.round(fcp.startTime) : null, pret: window.__pret,
        nRes: res.length + 1, octets: res.reduce((s, e) => s + octets(e), octets(nav)),
        gros: res.map((e) => [e.name.split('/').slice(-2).join('/'), octets(e)]).sort((a, b) => b[1] - a[1]).slice(0, 3),
        nLong: window.__longues.length, maxLong: Math.max(0, ...window.__longues),
      };
    });
    console.log(`PERF|${info.project.name}|${nom}|prêt=${m.pret} ms|FCP=${m.fcp} ms|DCL=${m.dcl} ms|load=${m.charge} ms|requêtes=${m.nRes}|octets=${m.octets}|tâches longues=${m.nLong} (max ${m.maxLong} ms)|plus gros=${m.gros.map((g) => g.join(':')).join(',')}`);
    // seuils larges : détecter une régression grossière en local, pas valider un budget terrain
    expect(m.pret, 'data-pret').not.toBeNull();
    expect(m.pret).toBeLessThan(6000);
    expect(m.octets).toBeLessThan(8 * 1024 * 1024);
  });
}

// Cycle 22 : niveaux N3 et N2 ouverts dans le parcours (corpus V1 réel, unités 56 à 210), étude personnelle et reprises des éléments manqués.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

test('accueil et parcours : trois niveaux, onglets, leçon N3 et retour au bon parcours', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, null, '#/');
  for (const n of ['N4', 'N3', 'N2']) await expect(page.getByRole('progressbar', { name: `Leçons terminées, niveau ${n}` })).toBeVisible();
  await page.getByRole('link', { name: 'Voir le parcours N3' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Parcours N3' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Niveau N3' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.lecon-ligne')).toHaveCount(74);
  await expect(page.locator('#vue')).toContainText('Niveau estimé N3');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('link', { name: /^Leçon 56 ·/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Leçon 56 ·/ })).toBeVisible();
  await page.getByRole('link', { name: '← Parcours N3' }).click();
  await expect(page).toHaveURL(/#\/parcours\/N3$/);
  await page.getByRole('link', { name: 'Niveau N2' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Parcours N2' })).toBeVisible();
  await expect(page.locator('.lecon-ligne')).toHaveCount(81);
  await page.getByRole('link', { name: 'Niveau N4' }).click();
  await expect(page).toHaveURL(/#\/parcours$/);
  await expect(page.locator('.lecon-ligne')).toHaveCount(55);
  expect(erreurs).toEqual([]);
});

test('les 155 leçons N3 et N2 : aucune erreur, chaque section annoncée a son contenu ou un état explicite, aucune valeur brute', async ({ page }) => {
  test.setTimeout(600_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/lecon/56');
  for (let n = 56; n <= 210; n++) {
    await page.evaluate((num) => { location.hash = `#/lecon/${num}`; }, n);
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(`^Leçon ${n} ·`) })).toBeVisible();
    const attendues = await page.evaluate(async (num) => {
      const { ctx } = await window.kxApp;
      const { sectionsDeLecon } = await import('/v2/src/core/parcours.js');
      const { poolComplet } = await import('/v2/src/core/exercices.js');
      const l = ctx.cat.lecon(num), ids = sectionsDeLecon(l).map((s) => `s-${s.cle}`);
      if (poolComplet(l).length || l.champs.bilan || ['lecture', 'ecoute', 'pratique'].includes(l.champs.kind)) ids.push('s-quiz');
      if (l.champs.bilan) ids.push('s-bilan');
      if (l.champs.kind === 'lecture') ids.push('s-textes');
      if (l.champs.kind === 'ecoute') ids.push('s-ecoutes');
      if (l.champs.kind === 'pratique') ids.push('s-pratique');
      if (l.champs.kind === 'examen') ids.push('s-examen');
      if (l.champs.kind === 'diag') ids.push('s-diag');
      return ids;
    }, n);
    const presentes = await page.locator('#vue section.section').evaluateAll((els) => els.map((e) => e.id));
    for (const id of attendues) expect(presentes, `leçon ${n} : section ${id} absente`).toContain(id);
    const vides = await page.locator('#vue section.section').evaluateAll((els) => els.filter((e) => e.textContent.replace(e.querySelector('h2').textContent, '').trim().length < 12).map((e) => e.id));
    expect(vides, `leçon ${n} : sections vides`).toEqual([]);
    const texte = await page.locator('#vue').textContent();
    expect(texte, `leçon ${n}`).not.toMatch(/undefined|\[object|NaN|\bnull\b/);
    if (presentes.includes('s-quiz')) await expect(page.locator('#s-quiz')).toContainText(/Exercices indisponibles pour l’instant|Commencer la série/);
    // chaque élément affiche sa validation : contrôle automatique AC-0 (rapports N3, N2), jamais « validé par un humain »
    if (n % 10 === 6 && await page.locator('#vue .validation').count()) {
      // leçons 56 à 60 : lot N3-L1 servi (contrôle par IA) ; 61 à 70 et 130 à 134 : corrigées, lots non servis ; ailleurs, AC-0 seul
      const attendu = n >= 56 && n <= 60 ? /^contrôle par IA \(AC-0, AC-1, AC-2, AC-3(, AC-4)?\), sans relecture humaine/
        : (n >= 61 && n <= 70) || (n >= 130 && n <= 134) ? /contrôle automatique AC-0|extrait sans contrôle|^à recontrôler après correction$/
        : /contrôle automatique AC-0|extrait sans contrôle/;
      await expect(page.locator('#vue .validation').first()).toContainText(attendu);
      expect(texte).not.toMatch(/validé par un humain/);
    }
  }
  expect(erreurs).toEqual([]);
});

test('étude personnelle au N3 : série de la leçon 56, réponses au journal, élément manqué repris le lendemain', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages'); // `{}` : point d'entrée de test sans données, qui expose `window.kxApp`
  await page.getByRole('switch', { name: 'Étude personnelle' }).click();
  await expect(page.getByRole('switch', { name: 'Étude personnelle' })).toBeChecked();
  await page.goto('/v2/index.html#/lecon/57');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  const sec = page.locator('#s-quiz');
  await sec.getByRole('button', { name: 'Commencer la série' }).click();
  let faux = 0;
  for (let i = 1; i <= 5; i++) {
    await expect(sec.getByText(`Question ${i} sur 5`)).toBeVisible();
    await expect(sec.getByText('Niveau estimé, non certifié')).toBeVisible();
    if (await sec.getByRole('button', { name: 'Retirer le dernier élément' }).count()) {
      // phrase à ordonner : ordre inverse des segments affichés (faux sauf coïncidence)
      const segs = sec.locator('button.segment');
      for (let k = (await segs.count()) - 1; k >= 0; k--) await segs.nth(k).click();
    } else {
      // toujours la dernière option : au moins une réponse fausse sur la série est quasi certaine ; on la compte
      const r = sec.getByRole('radio');
      await r.nth((await r.count()) - 1).check();
    }
    await sec.getByRole('button', { name: 'Vérifier' }).click();
    await expect(sec.getByText(/Bonne réponse\.|Ce n’est pas la bonne réponse/).first()).toBeVisible();
    faux += await sec.getByText('Ce n’est pas la bonne réponse').count();
    await sec.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(sec).toContainText('Résumé de la série');
  const sujets = await page.evaluate(async () => { const { journal } = await window.kxApp; return journal.ops.filter((o) => o.type === 'answer').map((o) => ({ s: o.subject, ok: o.payload.ok })); });
  expect(sujets).toHaveLength(5);
  for (const x of sujets) expect(x.s).toMatch(/^kf:v1:.*#G-COMP$/);
  test.skip(faux === 0, 'toutes les réponses étaient justes par hasard : la reprise ne peut pas être observée dans ce passage');
  // Le lendemain : l'élément manqué est proposé en reprise, avec un lien vers la leçon à relire.
  await page.evaluate(async () => { const { ctx } = await window.kxApp; const t0 = Date.now(); ctx.maintenant = () => t0 + 864e5 + 3600e3; });
  await page.evaluate(() => { location.hash = '#/revision'; });
  const zone = page.locator('.revision');
  await expect(zone).toContainText(/manqué.* au premier essai, à reprendre/);
  await expect(zone.getByRole('link', { name: 'leçon 57' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('leçon 56 : nuances et production (saisie libre, modèle à comparer, rien n’est noté), section marquée', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/56');
  const nu = page.locator('#s-nuance');
  await expect(nu.getByRole('heading', { level: 2, name: 'Nuances' })).toBeVisible();
  await expect(nu).toContainText('うちに');
  const pr = page.locator('#s-prod');
  await expect(pr.getByRole('heading', { level: 2, name: 'Production' })).toBeVisible();
  const saisie = pr.getByRole('textbox').first();
  await saisie.fill('新鮮なうちに、ケーキを食べて。');
  const btn = pr.getByRole('button', { name: 'Comparer avec un modèle' }).first();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(pr.locator('.prod-modele').first()).toBeHidden();
  await btn.click();
  await expect(pr.locator('.prod-modele').first()).toBeVisible();
  await expect(pr.locator('.prod-modele').first()).toContainText('おいしいうちに'); // modèle corrigé (C-0012)
  await expect(pr.getByRole('button', { name: 'Masquer le modèle' }).first()).toHaveAttribute('aria-expanded', 'true');
  await expect(saisie).toHaveValue('新鮮なうちに、ケーキを食べて。');
  await pr.getByRole('checkbox', { name: 'Section étudiée' }).check();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#s-prod').getByRole('checkbox', { name: 'Section étudiée' })).toBeChecked();
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
});

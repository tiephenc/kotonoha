// PH-4, écrans : les 55 leçons N4 et leurs interactions pédagogiques. Contenu V1 RÉEL ; pour prouver chaque interaction (quiz, lecture,
// écoute, phrases à ordonner), les items sont marqués `verifie` DANS CE TEST SEULEMENT (essai.verifie) : l'application réelle n'en sert aucun.
// Une leçon n'est pas « terminée » parce qu'elle s'affiche : ces tests vérifient le contenu de chaque section annoncée et l'exactitude des corrections.
import { test, expect } from '@playwright/test';
import { ouvrir, ouvrirSansEtudePerso, axe, surveillerConsole } from '../lib/app-aide.mjs';

const norm = (t) => t.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();

/** Réponses justes (texte sans furigana) des questions à options de la leçon n, d'après le catalogue chargé dans la page. */
const bonnes = (page, n) => page.evaluate(async (num) => {
  const { ctx } = await window.kxApp;
  const { poolComplet } = await import('/v2/src/core/exercices.js');
  const { sansFurigana } = await import('/v2/src/core/catalogue.js');
  return poolComplet(ctx.cat.lecon(num)).filter((i) => i.options).map((i) => ({ q: sansFurigana(i.question), bonne: sansFurigana(i.options[i.reponse]), options: i.options.map(sansFurigana), source: i.source }));
}, n);

/** Répond juste à toute la série en cours, en retrouvant la bonne option par son texte : prouve que le mélange remappe bien la clé. */
async function serieJuste(page, zone, n, total) {
  const table = await bonnes(page, n);
  let ambigus = 0;
  for (let i = 1; i <= total; i++) {
    await expect(zone.getByText(`Question ${i} sur ${total}`)).toBeVisible();
    const q = norm(await zone.locator('legend.question').textContent());
    const labels = zone.locator('label.chk-radio');
    const textes = (await labels.allTextContents()).map(norm);
    // plusieurs items partagent parfois le même énoncé : on identifie l'item par l'énoncé ET l'ensemble de ses options
    const candidats = table.filter((x) => norm(x.q) === q && [...x.options.map(norm)].sort().join('|') === [...textes].sort().join('|'));
    expect(candidats.length, `question inconnue du catalogue : ${q}`).toBeGreaterThan(0);
    // énoncé ET options identiques mais clés différentes (ex. « 1, 2, 3 » de l'écoute) : la question est ambiguë pour ce test, on ne l'exige pas juste
    const ambigu = new Set(candidats.map((x) => norm(x.bonne))).size > 1;
    if (ambigu) ambigus++;
    const ligne = candidats[0];
    const k = textes.indexOf(norm(ligne.bonne));
    expect(k, `option juste absente : ${ligne.bonne} parmi ${textes}`).toBeGreaterThanOrEqual(0);
    await zone.getByRole('radio').nth(k).check();
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    if (!ambigu) await expect(zone.getByText('Bonne réponse.')).toBeVisible(); else await expect(zone.locator('[role="status"]').filter({ hasText: /Bonne réponse|pas la bonne réponse/ }).first()).toBeVisible();
    await zone.getByRole('button', { name: i < total ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  const juste = Number(/juste à (\d+) question/.exec(await zone.locator('.ex-score').textContent())[1]);
  expect(juste).toBeGreaterThanOrEqual(total - ambigus);
}

for (const [source, n, libelle] of [['quiz', 7, 'quiz'], ['lecture', 1, 'question de lecture'], ['ecoute', 1, 'question d’écoute']]) {
  test(`interaction « ${libelle} » : contenu V1 réel, options mélangées, bonne réponse retrouvée par son texte`, async ({ page }) => {
    const erreurs = surveillerConsole(page);
    await ouvrir(page, { verifie: source }, `#/lecon/${n}`);
    const zone = page.locator('#s-quiz');
    await zone.getByRole('button', { name: 'Commencer la série' }).click();
    const total = Number(/sur (\d+)/.exec(await zone.getByText(/Question 1 sur/).textContent())[1]);
    expect(total).toBeGreaterThan(0);
    await serieJuste(page, zone, n, total);
    expect(erreurs).toEqual([]);
  });
}

test('interaction « phrase à ordonner » (SORT) : segments mélangés, ordre juste accepté, mauvais ordre corrigé, retrait possible', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, { verifie: 'ordonner' }, '#/lecon/1');
  const zone = page.locator('#s-quiz');
  await zone.getByRole('button', { name: 'Commencer la série' }).click();
  const items = await page.evaluate(async () => { const { ctx } = await window.kxApp; const { poolOrdonner } = await import('/v2/src/core/exercices.js'); const { sansFurigana } = await import('/v2/src/core/catalogue.js'); return poolOrdonner(ctx.cat.lecon(1)).map((i) => i.segments.map(sansFurigana)); });
  const attendu = (segs) => items.find((i) => [...i].sort().join('|') === [...segs].sort().join('|'));
  const lireSegs = async () => (await zone.locator('button.segment').allTextContents()).map(norm);
  // question 1 : vérifier sans rien placer, placer dans le mauvais ordre
  let segs = await lireSegs();
  expect(attendu(segs), 'phrase inconnue').toBeTruthy();
  expect(segs.join('|')).not.toBe(attendu(segs).join('|'));                   // jamais présentée dans l'ordre juste
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  await expect(zone.getByText('Placez d’abord tous les éléments de la phrase.')).toBeVisible();
  await zone.locator('button.segment').first().click();
  await expect(zone.locator('.phrase-construite')).toContainText('1 sur');
  await zone.getByRole('button', { name: 'Retirer le dernier élément' }).click();
  await expect(zone.locator('.phrase-construite')).toContainText('0 sur');
  const bonOrdre = attendu(segs);
  const jouer = async (ordre) => {
    for (const s of ordre) {
      const boutons = zone.locator('button.segment'), textes = (await boutons.allTextContents()).map(norm);
      let k = -1;
      for (let i = 0; i < textes.length; i++) if (textes[i] === s && await boutons.nth(i).isEnabled()) { k = i; break; }
      expect(k, `segment ${s} introuvable parmi ${textes}`).toBeGreaterThanOrEqual(0);
      await boutons.nth(k).click();
    }
  };
  const nonJuste = [...bonOrdre].reverse().join('|') === bonOrdre.join('|') ? bonOrdre : [...bonOrdre].reverse();
  await jouer(nonJuste);
  await zone.getByRole('button', { name: 'Vérifier' }).click();
  if (nonJuste.join('|') !== bonOrdre.join('|')) await expect(zone.getByText('Ce n’est pas la bonne réponse. Il fallait :')).toBeVisible();
  await expect(zone.locator('.ex-explication')).toContainText(/Traduction|Explication/);
  await zone.getByRole('button', { name: 'Question suivante' }).click();
  // questions suivantes : ordre juste
  for (let i = 2; i <= 5; i++) {
    await expect(zone.getByText(`Question ${i} sur 5`)).toBeVisible();
    segs = await lireSegs();
    await jouer(attendu(segs));
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    await expect(zone.getByText('Bonne réponse.')).toBeVisible();
    await zone.getByRole('button', { name: i < 5 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(zone.locator('.ex-score')).toHaveText(/^Vous avez répondu juste à [4-5] questions sur 5\.$/);
  const ops = await page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer').map((o) => o.payload.fmt));
  expect(ops).toEqual(Array(5).fill('ordonner'));
  expect(erreurs).toEqual([]);
});

test('bilan de module (unité 6) : synthèse par unité avec liens, test de module sous la règle Q-12', async ({ page }) => {
  await ouvrirSansEtudePerso(page, null, '#/lecon/6');
  const bilan = page.locator('#s-bilan');
  await expect(bilan.getByRole('heading', { level: 2, name: 'Bilan du module' })).toBeVisible();
  await expect(bilan.getByRole('link')).toHaveCount(5);
  await bilan.getByRole('link', { name: /^Leçon 3 ·/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Leçon 3 ·/ })).toBeVisible();
  await page.goBack();
  await expect(page.locator('#s-quiz')).toContainText('Exercices indisponibles pour l’instant');
  expect(await axe(page)).toEqual([]);
});

test('unité 52 (lecture) : textes d’entraînement lisibles, conseils, questions sous Q-12 ; avec contenu vérifié, série correcte', async ({ page }) => {
  await ouvrirSansEtudePerso(page, null, '#/lecon/52');
  await expect(page.locator('#s-textes article')).toHaveCount(5);
  await expect(page.getByText('Lire la question avant le texte')).toBeVisible();
  await expect(page.locator('#s-quiz')).toContainText('Exercices indisponibles pour l’instant');
  expect(await axe(page)).toEqual([]);
  await page.goto('about:blank');
  await ouvrir(page, { verifie: 'lecture' }, '#/lecon/52');
  const zone = page.locator('#s-quiz');
  await zone.getByRole('button', { name: 'Commencer la série' }).click();
  await serieJuste(page, zone, 52, 5);
});

test('unité 53 (écoute) : huit écoutes avec transcription et lecture sur action, questions sous Q-12 ; série correcte avec contenu vérifié', async ({ page }) => {
  await ouvrirSansEtudePerso(page, null, '#/lecon/53');
  await expect(page.locator('#s-ecoutes article')).toHaveCount(8);
  await expect(page.locator('#s-ecoutes button', { hasText: 'Écouter le dialogue' })).toHaveCount(8);
  await expect(page.locator('#s-ecoutes details.transcription')).toHaveCount(8);
  await expect(page.locator('#s-quiz')).toContainText('Exercices indisponibles pour l’instant');
  expect(await axe(page)).toEqual([]);
  await page.goto('about:blank');
  await ouvrir(page, { verifie: 'ecoute' }, '#/lecon/53');
  const zone = page.locator('#s-quiz');
  await zone.getByRole('button', { name: 'Commencer la série' }).click();
  await serieJuste(page, zone, 53, 5);
});

test('unité 54 (examen blanc) : aucun examen noté proposé (motif de la sélection en mode examen), lien vers l’examen d’entraînement', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/54');
  const s = page.locator('#s-examen');
  await expect(s.getByRole('heading', { level: 2, name: 'Examen blanc' })).toBeVisible();
  await expect(s).toContainText('L’examen blanc noté n’est pas proposé');
  await expect(s.getByRole('link', { name: 'Passer l’examen d’entraînement N4' })).toHaveAttribute('href', '#/examen/N4');
  await expect(s).toContainText('Examen noté : examen incomplet : 0 item(s) de niveau vérifié disponible(s) pour 30 demandé(s) ; aucun item estimé n’est ajouté.');
  await expect(s.getByRole('button')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
});

test('unité 55 (bilan N4) : chaque compétence non évaluée, état explicite, pas de critère de passage inventé', async ({ page }) => {
  await ouvrir(page, null, '#/lecon/55');
  const s = page.locator('#s-diag');
  await expect(s.locator('li')).toHaveCount(5);
  await expect(s).toContainText('Grammaire : non évaluée, aucune preuve enregistrée.');
  await expect(s).toContainText('ne sont pas calculés dans cette version');
  await expect(s.getByRole('link', { name: 'Faire le point sur mon niveau' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('les 55 leçons : aucune erreur, chaque section annoncée a son contenu ou un état explicite, aucune valeur brute affichée', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/lecon/1');
  for (let n = 1; n <= 55; n++) {
    await page.evaluate((num) => { location.hash = `#/lecon/${num}`; }, n);
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(`^Leçon ${n} ·`) })).toBeVisible();
    const attendues = await page.evaluate(async (num) => {
      const { ctx } = await window.kxApp;
      const { sectionsDeLecon } = await import('/v2/src/core/parcours.js');
      const { poolComplet } = await import('/v2/src/core/exercices.js');
      const l = ctx.cat.lecon(num), ids = sectionsDeLecon(l).map((s) => `s-${s.cle}`);
      if (poolComplet(l).length || l.champs.bilan || l.champs.kind === 'lecture' || l.champs.kind === 'ecoute') ids.push('s-quiz');
      if (l.champs.bilan) ids.push('s-bilan');
      if (l.champs.kind === 'lecture') ids.push('s-textes');
      if (l.champs.kind === 'ecoute') ids.push('s-ecoutes');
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
    // chaque section d'exercices est soit disponible (bouton), soit un état explicite
    if (presentes.includes('s-quiz')) await expect(page.locator('#s-quiz')).toContainText(/Exercices indisponibles pour l’instant|Commencer la série/);
  }
  expect(erreurs).toEqual([]);
});

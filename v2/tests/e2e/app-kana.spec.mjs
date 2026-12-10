// PH-6, L21-C : écran du module kana NIV-0 (#/kana). Liste des groupes, leçon d'un groupe (réponses justes et fausses, bilan, seuil
// provisoire de 90 %), section « Longueurs et petit っ », conservation au rechargement, accessibilité, 375 px.
// La vue charge donnees/niv0/*.json elle-même : aucun catalogue V1 n'est nécessaire.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

/** Table caractère -> romanisation et romanisation -> caractère, lues dans les données servies (jamais recopiées). */
async function tables(page) {
  return page.evaluate(async () => {
    const d = await (await fetch('/v2/donnees/niv0/kana.json')).json();
    return { entrees: d.entrees.map((e) => ({ c: e.caractere, r: e.romanisation, ec: e.ecriture, sec: e.secondaire })), groupes: d.parcours.groupes };
  });
}

/** Répond à toutes les questions d'une série de groupe ; `fautes` : nombre de réponses volontairement fausses (les premières). */
async function repondreSerie(page, t, fautes = 0) {
  const zone = page.locator('#kana-exercices');
  let faites = 0;
  for (;;) {
    const bilan = page.locator('#kana-bilan');
    const legende = zone.locator('legend.question');
    await expect(bilan.or(legende)).toBeVisible();
    if (await bilan.isVisible()) return faites;
    const q = (await legende.textContent()).trim();
    let bonne;
    const lecture = /^Comment se lit « (.) » \?$/.exec(q.replace(/ /g, ' '));
    if (lecture) bonne = t.entrees.find((e) => e.c === lecture[1]).r;
    else {
      const m = /^Quel signe \((\w+)\) se lit « (\w+) » \?$/.exec(q.replace(/ /g, ' '));
      bonne = t.entrees.find((e) => e.ec === m[1] && e.r === m[2] && !e.sec).c;
    }
    const radios = zone.getByRole('radio');
    const noms = await zone.locator('label.chk-radio').allTextContents();
    const juste = noms.findIndex((n) => n.trim() === bonne);
    expect(juste, `bonne réponse « ${bonne} » parmi ${noms}`).toBeGreaterThanOrEqual(0);
    const choix = faites < fautes ? (juste === 0 ? 1 : 0) : juste;
    await radios.nth(choix).check();
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    if (faites < fautes) await expect(zone).toContainText('Il fallait');
    else await expect(zone).toContainText('Bonne réponse.');
    faites++;
    await zone.getByRole('button', { name: /Question suivante|Voir le résumé/ }).click();
  }
}

const nbReponses = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return journal.ops.filter((o) => o.type === 'answer').length; });
const lienGroupe = (page, n) => page.locator('.lecon-ligne').nth(n - 1);

test('liste des groupes : 86 groupes dans l’ordre, hors échelle JLPT, navigation, accessibilité', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana');
  await expect(page.getByRole('heading', { level: 1, name: 'Kana' })).toBeVisible();
  await expect(page.locator('#kana-hors-niveau')).toHaveText('Hors échelle JLPT, sans niveau attribué');
  await expect(page.locator('.lecon-ligne')).toHaveCount(86);
  await expect(lienGroupe(page, 1)).toContainText('Groupe 1 : あ い う');
  await expect(lienGroupe(page, 1)).toContainText('non commencé');
  await expect(page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Apprendre' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Rubriques Apprendre' }).getByRole('link', { name: 'Kana' })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle('Kana · KOTONOHA');
  const ordre = await page.locator('.vue-kana h2').allTextContents();
  expect(ordre[1]).toMatch(/^Hiragana/);
  expect(ordre.findIndex((x) => /^Katakana/.test(x))).toBeGreaterThan(ordre.findIndex((x) => /^Hiragana/.test(x)));
  expect(await page.locator('.vue-kana [lang="ja"]').count()).toBeGreaterThan(80);
  expect(await axe(page)).toEqual([]);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('depuis l’accueil : nouvel apprenant orienté vers les kana', async ({ page }) => {
  await ouvrir(page, {}, '#/');
  await expect(page.locator('#acc-jour-lecon')).toContainText('Si vous ne lisez pas encore les kana');
  await page.locator('#acc-jour-lecon').getByRole('link', { name: 'les kana', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Kana' })).toBeVisible();
  await expect(page).toHaveURL(/#\/kana$/);
});

test('un groupe complet répondu juste : présentation, correction, bilan, groupe terminé, conservé au rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana');
  const t = await tables(page);
  await lienGroupe(page, 1).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Groupe 1 : あ い う');
  await expect(page.locator('.kana-signe')).toHaveCount(3);
  await expect(page.locator('.kana-signe').first().locator('[lang="ja"]').first()).toHaveText('あ');
  await expect(page.locator('.kana-signe').first()).toContainText('Romanisation : a');
  await expect(page.locator('.kana-signe').first()).toContainText('À ne pas confondre avec');
  await expect(page.locator('#kana-hors-niveau')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Commencer la série' }).click();
  await expect(page.locator('#kana-exercices')).toContainText('Contenu d’entraînement, hors échelle JLPT, sans niveau attribué.');
  const n = await repondreSerie(page, t);
  expect(n).toBe(6);
  await expect(page.locator('#kana-score')).toContainText('6 questions sur 6 (100 %)');
  await expect(page.locator('#kana-verdict')).toContainText('Groupe terminé');
  await expect(page.locator('#kana-verdict')).toContainText(/le seuil de \d+\s%\s?est atteint/);
  await expect(page.locator('#kana-exercices')).not.toContainText('[Hyp'); // marqueur interne retiré de l’interface
  expect(await nbReponses(page)).toBe(6);
  expect(await axe(page)).toEqual([]);
  await page.locator('#kana-exercices').getByRole('link', { name: 'Retour à la liste des groupes' }).click();
  await expect(lienGroupe(page, 1)).toContainText('terminé');
  await expect(lienGroupe(page, 2)).toContainText('non commencé');
  // Rechargement complet : l'état et les réponses sont dans le journal local.
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/kana');
  await expect(lienGroupe(page, 1)).toContainText('terminé');
  await expect(page.locator('#kana-prog')).toHaveAttribute('aria-valuenow', '1');
  expect(await nbReponses(page)).toBe(6);
  expect(erreurs).toEqual([]);
});

test('une réponse fausse : correction avec la bonne réponse, groupe « en cours » sous 90 %', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/g02');
  const t = await tables(page);
  await page.getByRole('button', { name: 'Commencer la série' }).click();
  const n = await repondreSerie(page, t, 1);
  expect(n).toBe(4);
  await expect(page.locator('#kana-score')).toContainText('3 questions sur 4 (75 %)');
  await expect(page.locator('#kana-verdict')).toContainText('Groupe pas encore terminé');
  await expect(page.locator('#kana-exercices').getByRole('link', { name: /Groupe suivant/ })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.locator('#kana-exercices').getByRole('link', { name: 'Retour à la liste des groupes' }).click();
  await expect(lienGroupe(page, 2)).toContainText('en cours');
  await page.goto('about:blank');
  await ouvrir(page, {}, '#/kana');
  await expect(lienGroupe(page, 2)).toContainText('en cours');
  await expect(lienGroupe(page, 2)).not.toContainText('terminé');
});

test('une série refaite : le groupe se termine après une série réussie', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/g02');
  const t = await tables(page);
  await page.getByRole('button', { name: 'Commencer la série' }).click();
  await repondreSerie(page, t, 2);
  await expect(page.locator('#kana-verdict')).toContainText('pas encore terminé');
  await page.getByRole('button', { name: 'Refaire une série' }).click();
  await repondreSerie(page, t, 0);
  await expect(page.locator('#kana-verdict')).toContainText('Groupe terminé');
  await expect(page.locator('#kana-exercices').getByRole('link', { name: 'Groupe suivant (3)' })).toBeVisible();
  expect(await nbReponses(page)).toBe(8);
});

test('groupe sans question isolée (petit kana) : « J’ai vu ces signes »', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/g29');
  await expect(page.getByRole('button', { name: 'Commencer la série' })).toHaveCount(0);
  await page.getByRole('button', { name: 'J’ai vu ces signes' }).click();
  await page.getByRole('link', { name: 'Liste des groupes' }).click();
  await expect(lienGroupe(page, 29)).toContainText('terminé');
});

test('Longueurs et petit っ : paires, convention ii, série de 8 questions', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/kana');
  await page.getByRole('link', { name: 'Exercices sur les longueurs' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Longueurs et petit っ');
  await expect(page.locator('.vue-kana')).toContainText('ii s’écrit ii');
  await expect(page.locator('.kana-paire')).toHaveCount(15);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Commencer la série' }).click();
  const zone = page.locator('#kana-exercices');
  for (let i = 1; i <= 8; i++) {
    await expect(zone.getByText(`Question ${i} sur 8`)).toBeVisible();
    await zone.getByRole('radio').first().check();
    await zone.getByRole('button', { name: 'Vérifier' }).click();
    await zone.getByRole('button', { name: i < 8 ? 'Question suivante' : 'Voir le résumé' }).click();
  }
  await expect(page.locator('#kana-score')).toContainText('sur 8');
  expect(await nbReponses(page)).toBe(8);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('groupe inconnu et adresse invalide : pas de lien mort', async ({ page }) => {
  await ouvrir(page, {}, '#/kana/g99');
  await expect(page.getByRole('heading', { level: 1, name: 'Groupe introuvable' })).toBeVisible();
  await page.goto('/v2/index.html#/kana/xyz');
  await expect(page.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible();
});

test('375 px : pas de défilement horizontal, cibles d’au moins 24 px, clavier', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await ouvrir(page, {}, '#/kana');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  for (const hash of ['#/kana', '#/kana/g20', '#/kana/longueurs']) {
    await page.evaluate((x) => { location.hash = x; }, hash);
    await expect(page.locator('.vue-kana h1')).toBeVisible();
    await expect(page.locator('.kana-corps [role="status"].chargement')).toHaveCount(0);
    expect(await sansDefilementHorizontal(page)).toBe(true);
    const petits = await page.evaluate(() => [...document.querySelectorAll('.vue-kana a, .vue-kana button')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 24 || r.width < 24).length);
    expect(petits).toBe(0);
  }
  // Clavier : une réponse se choisit et se valide sans souris.
  await page.evaluate(() => { location.hash = '#/kana/g01'; });
  await page.getByRole('button', { name: 'Commencer la série' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio').first()).toBeFocused();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Vérifier' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#kana-exercices')).toContainText(/Bonne réponse|Il fallait/);
});

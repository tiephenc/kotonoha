// Espace Vocabulaire (#/vocab) : casier, listes de fréquence et de leçon, fiche, recherche, séances (choix, saisie, cartes, écoute), réponses
// enregistrées au journal (`vocab:`), états dérivés, reprise d'une séance, accessibilité jour et nuit, 320 px.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const VOC = JSON.parse(readFileSync(new URL('../../donnees/catalogue-v1/v1-vocabulaire.json', import.meta.url), 'utf8'));
const SENS = new Map(VOC.map((x) => [x.valeur[0], x.valeur[2]]));
const LECT = new Map(VOC.map((x) => [x.valeur[0], x.valeur[1]]));
const nbsp = (t) => t.replace(/[  ]/g, ' ');
// Firefox signale l'abandon d'un téléchargement de police quand on change de page pendant le chargement : bruit sans effet, pas une erreur du site.
const sansBruitPolices = (e) => !/downloadable font: download failed/.test(e);
const nuit = (page) => page.evaluate(() => { document.documentElement.dataset.theme = 'nuit'; });
const reponses = (page) => page.evaluate(async () => (await window.kxApp).journal.ops.filter((o) => o.type === 'answer' && o.subject.startsWith('kf:vocab:')).map((o) => ({ s: o.subject, ok: o.payload.ok })));
const voixSimulee = (page) => page.addInitScript(() => {
  window.__dits = [];
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ lang: 'ja-JP', name: 'Voix de test' }], speak(u) { window.__dits.push(u.text); setTimeout(() => u.onend && u.onend(), 10); }, cancel() {}, addEventListener() {}, removeEventListener() {} } });
});

/** Répond à la question de choix courante (bonne ou fausse), puis passe à la suite. */
async function repondreChoix(page, { juste = true } = {}) {
  const mot = (await page.locator('.vo-mot-grand').innerText()).trim();
  const attendu = SENS.get(mot);
  expect(attendu, `mot ${mot} connu`).toBeTruthy();
  const options = page.locator('.vo-option');
  const textes = await options.locator('.vo-option-texte').allInnerTexts();
  const coupe = (t) => (t.length > 90 ? `${t.slice(0, 89).trimEnd()}…` : t);
  const i = textes.findIndex((t) => nbsp(t) === nbsp(coupe(attendu)));
  expect(i).toBeGreaterThanOrEqual(0);
  const cible = juste ? i : textes.findIndex((_, k) => k !== i);
  await options.nth(cible).click();
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.locator('.vo-verdict')).toContainText(juste ? 'Juste.' : 'Pas tout à fait.');
  return mot;
}
const suite = (page) => page.locator('#vo-suite').click();

test('casier : tiroirs, registre, licence JMdict, lien Anki, accessibilité jour et nuit, console propre', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/vocab');
  await expect(page.getByRole('heading', { level: 1, name: 'Vocabulaire' })).toBeVisible();
  await expect(page).toHaveTitle('Vocabulaire · KOTONOHA');
  await expect(page.locator('.pq-corpus')).toHaveCount(3);
  await expect(page.locator('.pq-corpus').nth(0).locator('.pq-titre')).toHaveText('Leçons');
  await expect(page.locator('.pq-corpus').nth(1).locator('.pq-titre')).toHaveText('Fréquence');
  await expect(page.locator('#vo-licence')).toContainText('CC BY-SA 4.0');
  await expect(page.locator('#vo-licence')).toContainText('JMdict');
  await expect(page.locator('.pq-corpus').nth(1).locator('.pq-c b').first()).not.toHaveText('0');
  await expect(page.getByRole('link', { name: /Fiches Anki/ }).first()).toHaveAttribute('href', '#/anki');
  await expect(page.locator('.pq-corpus', { hasText: 'Fiches Anki' })).toHaveAttribute('href', '#/fiches');
  await expect(page.locator('.pq-corpus', { hasText: 'Aucune fiche importée' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  expect(erreurs.filter(sansBruitPolices)).toEqual([]);
});

test('fréquence : 24 tiroirs, registre de la liste, filtres, pagination, fiche d’un mot', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/vocab/freq');
  await expect(page.locator('.pq-etape')).toHaveCount(24);
  await page.locator('.pq-etape').first().click();
  await expect(page).toHaveURL(/#\/vocab\/liste\/jm-01$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Liste 1');
  await expect(page.locator('.vo-ligne')).toHaveCount(60);
  await expect(page.locator('.vo-registre-bloc [role=status]')).toContainText('sur 97');
  await page.getByRole('button', { name: /Afficher les 37 suivants/ }).click();
  await expect(page.locator('.vo-ligne')).toHaveCount(97);
  await page.getByRole('button', { name: 'Maîtrisé', exact: true }).click();
  await expect(page.locator('.vo-vide')).toContainText('Aucun mot « maîtrisé »');
  await page.getByRole('button', { name: 'Nouveau', exact: true }).click();
  await expect(page.locator('.vo-ligne')).toHaveCount(60);
  await page.getByRole('button', { name: 'Tous', exact: true }).click();
  expect(await axe(page)).toEqual([]);
  await page.locator('.vo-lien').first().click();
  await expect(page).toHaveURL(/#\/vocab\/mot\/j\d+$/);
  await expect(page.locator('.vo-fiche-champs')).toContainText('Sens (anglais, JMdict)');
  await expect(page.locator('.vo-fiche-champs')).toContainText('Catégorie (JMdict)');
  await expect(page.locator('#vo-licence')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Exemples' })).toBeVisible();
  expect(erreurs.filter(sansBruitPolices)).toEqual([]);
});

test('leçons : niveaux, registre d’une leçon, fiche avec exemples, écoute indisponible sans voix', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/vocab/lecons');
  await expect(page.locator('.vo-niveau')).toHaveCount(5);
  await expect(page.locator('.vo-niveau[aria-current="true"]')).toHaveText('N5'); // premier niveau du parcours
  await page.locator('.vo-niveau', { hasText: 'N5' }).click();
  await expect(page).toHaveURL(/lecons\/n5$/);
  await page.goto('/v2/index.html#/vocab/lecon/1');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('leçon 1');
  await expect(page.locator('.vo-ligne')).toHaveCount(15);
  await page.locator('.vo-lien', { hasText: 'se lever, se réveiller' }).click();
  await expect(page.locator('.vo-fiche-mot')).toContainText('起きる');
  await expect(page.locator('.vo-fiche-champs')).toContainText('おきる');
  await expect(page.locator('.vo-exemples li').first()).toBeVisible();
  await page.getByRole('button', { name: 'Écouter le mot' }).click();
  await expect(page.locator('.vo-fiche [role=status]')).toContainText('aucune voix japonaise');
  await expect(page.getByRole('link', { name: 'leçon 1', exact: true })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await nuit(page);
  expect(await axe(page)).toEqual([]);
  expect(erreurs.filter(sansBruitPolices)).toEqual([]);
});

test('fiche : avec une voix japonaise, la lecture ne démarre que sur action', async ({ page }) => {
  await voixSimulee(page);
  await ouvrir(page, {}, '#/vocab/lecon/1');
  await ouvrir(page, {}, '#/vocab/mot/l1-0');
  await expect(page.locator('.vo-fiche-mot')).toContainText('起きる');
  expect(await page.evaluate(() => window.__dits.length)).toBe(0);
  await page.getByRole('button', { name: 'Écouter le mot' }).click();
  expect(await page.evaluate(() => window.__dits)).toEqual(['おきる']);
});

test('recherche : écriture, rōmaji, sens français et anglais, aucun résultat', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/vocab/chercher');
  const q = page.getByLabel('Chercher un mot');
  await q.fill('taberu');
  await page.getByRole('button', { name: 'Chercher', exact: true }).click();
  await expect(page.locator('.vo-registre .vo-lien').first()).toContainText('食べる');
  await q.fill('se lever');
  await q.press('Enter');
  await expect(page.locator('.vo-registre .vo-lien', { hasText: '起きる' }).first()).toBeVisible();
  await q.fill('起きる');
  await q.press('Enter');
  await expect(page.locator('.vo-registre .vo-lien').first()).toContainText('se lever');
  await q.fill('security');
  await q.press('Enter');
  await expect(page.locator('.vo-resultats [role=status]')).toContainText('résultat');
  await expect(page.locator('.vo-registre .vo-lien').first()).toBeVisible();
  await q.fill('zzzzqqq');
  await q.press('Enter');
  await expect(page.locator('.vo-resultats [role=status]')).toContainText('Aucun résultat');
  expect(await axe(page)).toEqual([]);
  // depuis le casier : la recherche mène à la page de résultats
  await ouvrir(page, {}, '#/vocab');
  await page.getByLabel('Chercher un mot').fill('eau');
  await page.getByRole('button', { name: 'Chercher', exact: true }).click();
  await expect(page).toHaveURL(/#\/vocab\/chercher$/);
  await expect(page.locator('.vo-registre .vo-lien').first()).toBeVisible();
  expect(erreurs.filter(sansBruitPolices)).toEqual([]);
});

test('séance au choix : réponses enregistrées avant le retour, états dérivés, persistance, bilan', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/vocab/seance/qcm/l1');
  await expect(page.locator('.vo-progression')).toContainText('Étape 1 sur 10');
  // validation sans choix : demande de choisir
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Choisissez une proposition');
  expect(await reponses(page)).toEqual([]);
  const mots = [];
  mots.push(await repondreChoix(page, { juste: true }));
  expect((await reponses(page)).length).toBe(1);
  expect((await reponses(page))[0].ok).toBe(true);
  expect((await reponses(page))[0].s).toMatch(/^kf:vocab:l1-\d+#V-SEN$/);
  await suite(page);
  mots.push(await repondreChoix(page, { juste: false }));
  expect((await reponses(page)).map((r) => r.ok)).toEqual([true, false]);
  expect(await axe(page)).toEqual([]);
  await suite(page);
  for (let k = 2; k < 10; k++) { await repondreChoix(page, { juste: true }); await suite(page).catch(() => {}); }
  await expect(page.getByRole('heading', { name: 'Séance terminée' })).toBeFocused();
  await expect(page.locator('.vo-bilan')).toContainText('9 réponses justes sur 10');
  await expect(page.locator('.vo-a-revoir li')).toHaveCount(1);
  expect((await reponses(page)).length).toBe(10);
  // états : le mot manqué est « à revoir », les autres « en cours », après rechargement
  await page.goto('/v2/index.html#/vocab/lecon/1');
  await page.reload();
  await expect(page.locator('.vo-ligne[data-etat="a-revoir"]')).toHaveCount(1);
  await expect(page.locator('.vo-ligne[data-etat="en-cours"]')).toHaveCount(9);
  await expect(page.locator('.vo-ligne[data-etat="a-revoir"] .vo-lien')).toContainText(mots[1]);
  await page.getByRole('button', { name: 'À revoir' }).click();
  await expect(page.locator('.vo-ligne')).toHaveCount(1);
  await page.goto('/v2/index.html#/vocab');
  await page.reload();
  await expect(page.locator('.pq-corpus').first()).toContainText('Leçons');
  expect(await axe(page)).toEqual([]);
  expect(erreurs.filter(sansBruitPolices)).toEqual([]);
});

test('séance en kana : saisie, rōmaji accepté, mauvaise réponse corrigée, journal', async ({ page }) => {
  await ouvrir(page, {}, '#/vocab/seance/saisie/l1');
  const mots = [...SENS.keys()];
  const motDe = async () => { const s = nbsp((await page.locator('.vo-sens-grand').innerText()).trim()); return mots.find((m) => nbsp(SENS.get(m)) === s); };
  const m1 = await motDe();
  // vide : message
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Écrivez une réponse');
  await page.getByLabel('Votre réponse').fill(LECT.get(m1));
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Juste.');
  await suite(page);
  const m2 = await motDe();
  await page.getByLabel('Votre réponse').fill('xxxx');
  await page.getByLabel('Votre réponse').press('Enter');
  await expect(page.locator('.vo-verdict')).toContainText('Pas tout à fait.');
  await expect(page.locator('.vo-corrige')).toContainText(LECT.get(m2));
  await suite(page);
  await page.getByRole('button', { name: 'Je ne sais pas' }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Pas tout à fait.');
  const r = await reponses(page);
  expect(r.map((x) => x.ok)).toEqual([true, false, false]);
  expect(r.every((x) => x.s.endsWith('#V-FOR'))).toBe(true);
});

test('cartes à retourner et apprendre : journal, étapes', async ({ page }) => {
  await ouvrir(page, {}, '#/vocab/seance/flash/l1');
  await page.getByRole('button', { name: 'Retourner la carte' }).click();
  await expect(page.locator('.vo-verso')).toContainText(/\p{Script=Han}|\p{Script=Hiragana}/u);
  await page.getByRole('button', { name: 'Je savais', exact: true }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Juste.');
  await suite(page);
  await page.getByRole('button', { name: 'Retourner la carte' }).click();
  await page.getByRole('button', { name: 'Je ne savais pas' }).click();
  await expect(page.locator('.vo-verdict')).toContainText('Pas tout à fait.');
  expect((await reponses(page)).map((x) => x.ok)).toEqual([true, false]);
  // apprendre : fiches puis questions
  await ouvrir(page, {}, '#/vocab/seance/apprendre/l1');
  await expect(page.locator('.vo-progression')).toContainText('sur 20');
  await expect(page.getByText('Mot nouveau à retenir')).toBeVisible();
  for (let k = 0; k < 10; k++) await page.getByRole('button', { name: 'J’ai lu, suivant' }).click();
  await expect(page.locator('.vo-mot-grand')).toBeVisible();
});

test('écoute : sans voix le mode est désactivé ; avec une voix, la lecture est lancée sur action et la réponse enregistrée', async ({ page }) => {
  await ouvrir(page, {}, '#/vocab/seance');
  await expect(page.locator('#vo-mode-ecoute')).toBeDisabled();
  await expect(page.locator('.vo-mode', { hasText: 'Écouter' })).toContainText('Indisponible');
  expect(await axe(page)).toEqual([]);
  const p2 = await page.context().newPage();
  await voixSimulee(p2);
  await ouvrir(p2, {}, '#/vocab/seance/ecoute/l1');
  expect(await p2.evaluate(() => window.__dits.length)).toBe(0);
  await p2.getByRole('button', { name: 'Écouter', exact: true }).first().click();
  const dits = await p2.evaluate(() => window.__dits);
  expect(dits.length).toBe(1);
  await p2.locator('.vo-option').first().click();
  await p2.getByRole('button', { name: 'Valider' }).click();
  await expect(p2.locator('.vo-verdict')).toBeVisible();
  const r = await reponses(p2);
  expect(r.length).toBe(1);
  expect(r[0].s).toMatch(/#V-ORA$/);
  await p2.close();
});

test('réglages enregistrés dans le journal ; séance interrompue reprenable puis close', async ({ page }) => {
  await ouvrir(page, {}, '#/vocab/seance');
  await page.getByLabel('Mots par séance').selectOption('5');
  await expect(page.locator('#vo-reg-statut')).toContainText('Réglage enregistré');
  await page.getByLabel(/Accepter le rōmaji/).uncheck();
  await expect.poll(() => page.evaluate(async () => { const j = (await window.kxApp).journal; return [j.view.prefs['vocab.taille']?.v, j.view.prefs['vocab.romaji']?.v]; })).toEqual([5, false]);
  await page.getByLabel(/Accepter le rōmaji/).check();
  await page.locator('#vo-source').selectOption('l1');
  await page.locator('#vo-mode-qcm').check();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await expect(page.locator('.vo-progression')).toContainText('sur 5');
  await repondreChoix(page); await suite(page);
  await repondreChoix(page); await suite(page);
  await page.getByRole('link', { name: /Quitter la séance/ }).click();
  await expect(page.getByRole('heading', { name: 'Une séance attend' })).toBeVisible();
  await expect.poll(() => page.evaluate(async () => (await window.kxApp).journal.view.prefs['vocab.reprise']?.v)).toMatch(/^q\.l1\./);
  await page.reload();
  await page.getByRole('link', { name: 'Reprendre' }).click();
  await expect(page.locator('.vo-progression')).toContainText('Étape 3 sur 5');
  // les mots déjà vus ne reviennent pas : la sélection est figée par la graine et l'état au départ
  const deja = (await reponses(page)).length;
  expect(deja).toBe(2);
  await repondreChoix(page);
  expect((await reponses(page)).length).toBe(3);
  await page.goto('/v2/index.html#/vocab');
  await page.reload();
  await page.getByRole('button', { name: 'Clore cette séance' }).click();
  await expect(page.getByRole('heading', { name: 'Une séance attend' })).toHaveCount(0);
});

test('états vides et adresses inconnues', async ({ page }) => {
  await ouvrir(page, {}, '#/vocab/seance/reviser/revoir');
  await expect(page.locator('.vue-vocab')).toContainText('Rien à revoir pour l’instant');
  await page.goto('/v2/index.html#/vocab/mot/zzz');
  await page.reload();
  await expect(page.locator('.vue-vocab')).toContainText('Cette fiche n’existe pas');
  await page.goto('/v2/index.html#/vocab/liste/jm-99');
  await page.reload();
  await expect(page.locator('.vue-vocab')).toContainText('n’existe pas');
  await page.goto('/v2/index.html#/vocab/seance/qcm/zzz');
  await page.reload();
  await expect(page.locator('.vue-vocab')).toContainText('n’existe pas');
  await page.goto('/v2/index.html#/vocab/reprise');
  await page.reload();
  await expect(page.locator('.vue-vocab')).toContainText('Aucune séance interrompue');
  await page.goto('/v2/index.html#/vocab/inconnu');
  await page.reload();
  await expect(page.locator('.vue-vocab')).toContainText('n’existe pas');
});

test('téléphone 320 px : aucune barre de défilement horizontale sur les pages principales, clavier dans la séance', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const h of ['#/vocab', '#/vocab/freq', '#/vocab/lecons', '#/vocab/liste/jm-01', '#/vocab/lecon/1', '#/vocab/mot/l1-0', '#/vocab/chercher', '#/vocab/seance', '#/vocab/seance/qcm/l1']) {
    await ouvrir(page, {}, h);
    await expect(page.locator('.vue-vocab h1')).toBeVisible();
    await page.waitForTimeout(150);
    expect(await sansDefilementHorizontal(page), h).toBe(true);
  }
  // clavier : touche 2 choisit la deuxième proposition, Entrée valide
  await page.keyboard.press('2');
  await expect(page.locator('.vo-option input').nth(1)).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.locator('.vo-verdict')).toBeVisible();
  await expect(page.locator('#vo-suite')).toBeFocused();
});

test('recherche rapide globale : la requête de sessionStorage pré-remplit la recherche, puis la clé est supprimée', async ({ page }) => {
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('test-pose')) { sessionStorage.setItem('test-pose', '1'); sessionStorage.setItem('kotonoha2.recherche', '食べる'); } } catch { /* sans stockage */ } });
  await ouvrir(page, {}, '#/vocab');
  await expect(page).toHaveURL(/#\/vocab\/chercher$/);
  await expect(page.getByLabel('Chercher un mot')).toHaveValue('食べる');
  await expect(page.locator('.vo-registre .vo-lien').first()).toContainText('食べる');
  expect(await page.evaluate(() => sessionStorage.getItem('kotonoha2.recherche'))).toBeNull();
});

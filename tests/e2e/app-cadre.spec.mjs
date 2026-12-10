// Lot A « accueil et cadre » (reprise de la première version) : Bienvenue au premier lancement, bandeau de chiffres de l'affiche, journal de la
// semaine, Focus et lanterne dans l'en-tête, recherche étendue (mots, lectures, grammaire), installation de l'application.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const prefs = (page) => page.evaluate(async () => { const { journal } = await window.kxApp; return Object.fromEntries(Object.entries(journal.view.prefs).map(([k, v]) => [k, v.v])); });
const lancerFocus = (page, travailMin = 25) => page.evaluate(async (m) => {
  const F = await import('/src/core/focus.js');
  localStorage.setItem('kotonoha2.focus.v1', F.serialiser(F.demarrer(F.creer({ travailMin: m, pauseMin: 5 }), Date.now())));
}, travailMin);

test('Bienvenue : premier lancement, trois réglages enregistrés dans le journal, ne revient pas ; l’accueil reste accessible dessous', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  const bv = page.locator('#bienvenue');
  await expect(bv.getByRole('heading', { level: 2, name: 'Bienvenue' })).toBeVisible();
  // non bloquant : l'accueil est là, dessous
  await expect(page.getByRole('link', { name: /^Commencer la leçon N5-1$/ })).toBeVisible();
  await expect(bv.getByRole('group', { name: /Quelle session visez-vous/ }).getByRole('radio')).toHaveCount(4);
  await expect(bv.getByRole('radio', { name: /^Faire le test de positionnement/ })).toBeChecked();
  await expect(bv.getByRole('radio', { name: /^Régulier/ })).toBeChecked();
  expect(await axe(page)).toEqual([]);
  const session = bv.getByRole('group', { name: /Quelle session/ }).getByRole('radio').first();
  const iso = await session.getAttribute('value');
  await session.check();
  await bv.getByRole('radio', { name: /^N4 · / }).check();
  await bv.getByRole('radio', { name: /^Intensif/ }).check();
  await bv.getByRole('button', { name: 'Commencer' }).click();
  await expect(bv).toHaveCount(0);
  await expect(page.locator('#kds-toasts')).toContainText('C’est parti');
  const p = await prefs(page);
  expect(p).toMatchObject({ 'profil.examen': iso, 'profil.depart': 'n4', 'seance.duree': 60, 'profil.bienvenue': true });
  // le niveau de départ choisi est proposé tant que rien n'est commencé ; le J-n de la session apparaît dans le bandeau
  await expect(page.getByRole('link', { name: 'Commencer la leçon 1', exact: true })).toBeVisible();
  const jlpt = page.locator('#acc-faits [data-fait="jlpt"]');
  await expect(jlpt.locator('dd')).toContainText(/^J-\d+session de (juillet|décembre) \d{4}$/);
  await expect(page.locator('#acc-faits [data-fait="seance"] dd')).toContainText('1 h 00');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-faits')).toBeVisible();
  await expect(page.locator('#bienvenue')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('Bienvenue : le test de positionnement est proposé d’abord, et s’ouvre juste après les réglages', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  const bv = page.locator('#bienvenue');
  await expect(bv.getByRole('radio', { name: /^Faire le test de positionnement/ })).toBeChecked();
  await bv.getByRole('button', { name: 'Commencer' }).click();
  await expect(page).toHaveURL(/#\/positionnement$/);
  await expect(page.getByRole('heading', { name: 'Faire le point sur mon niveau' })).toBeVisible();
  await expect(page.getByText(/12 questions par niveau/)).toBeVisible();
  const p = await prefs(page);
  expect(p['profil.bienvenue']).toBe(true);
  expect(p['profil.depart']).toBeUndefined();
  expect(erreurs).toEqual([]);
});

test('Bienvenue : « Plus tard » l’écarte pour de bon ; jamais affiché si l’appareil a déjà des données', async ({ page }) => {
  await ouvrir(page, {}, '#/');
  await page.locator('#bienvenue').getByRole('button', { name: 'Plus tard' }).click();
  await expect(page.locator('#bienvenue')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  expect((await prefs(page))['profil.bienvenue']).toBe('plus-tard');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#acc-faits')).toBeVisible();
  await expect(page.locator('#bienvenue')).toHaveCount(0);
});

test('Bienvenue : absent quand le journal contient déjà de l’étude (migration, sauvegarde, autre appareil)', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  await page.getByRole('switch', { name: 'Étude personnelle' }).click();
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/'; });
  await expect(page.locator('#acc-faits')).toBeVisible();
  await expect(page.locator('#bienvenue')).toHaveCount(0);
});

test('accueil : bandeau de cinq chiffres réels et journal de la semaine (sept jours, semaines passées), accessibles', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/');
  await page.locator('#bienvenue').getByRole('button', { name: 'Plus tard' }).click();
  const faits = page.locator('#acc-faits');
  await expect(faits.locator('dt')).toHaveText(['Séance du jour', 'À réviser', 'Parcours', 'JLPT', 'En voyage']);
  await expect(faits.locator('[data-fait="parcours"] dd')).toContainText('0/240');
  await expect(faits.locator('[data-fait="jlpt"] dd')).toContainText('—à mon rythme');
  await expect(faits.locator('[data-fait="voyage"] dd')).toContainText('Tokyo');
  await expect(faits.locator('[data-fait="reviser"] dd')).toContainText(/^\d+fiches? dues?$/, { timeout: 30_000 });
  await expect(faits.locator('[data-fait="seance"] dd')).toContainText(/déjà faite/);
  const js = page.locator('.journal-semaine');
  await expect(js.getByRole('heading', { level: 2, name: 'Journal de la semaine' })).toBeVisible();
  await expect(js.locator('.sj-jour')).toHaveCount(7);
  await expect(js.locator('.sj-auj')).toHaveCount(1);
  await expect(js.locator('.sj-auj')).toContainText('Aujourd’hui');
  await expect(js).toContainText('jamais comptés comme des échecs');
  const titre = await js.locator('h3').textContent();
  await expect(js.getByRole('button', { name: 'Semaine suivante' })).toBeDisabled();
  await js.getByRole('button', { name: 'Semaine précédente' }).click();
  await expect(js.locator('h3')).not.toHaveText(titre);
  await expect(js.locator('.sj-auj')).toHaveCount(0);
  await js.getByRole('button', { name: 'Semaine suivante' }).click();
  await expect(js.locator('h3')).toHaveText(titre);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('en-tête : bouton Focus avec compte à rebours, pastille hors de l’écran Focus, renard en pose de concentration', async ({ page }) => {
  await ouvrir(page, {}, '#/');
  const btn = page.locator('#btn-focus');
  await expect(btn).toHaveAccessibleName(/^Focus \(minuteur de concentration\)$/);
  await expect(page.locator('#focus-pastille')).toBeHidden();
  await lancerFocus(page, 25);
  await expect(btn.locator('.btn-focus-texte')).toHaveText(/^2[45]:\d\d$/);
  await expect(btn).toHaveAccessibleName(/concentration en cours, 2[45] minutes restantes/);
  const pastille = page.locator('#focus-pastille');
  await expect(pastille).toBeVisible();
  await expect(pastille).toContainText(/2[45]:\d\d/);
  await expect(page.locator('.seance-renard')).toHaveAttribute('data-pose', 'focus', { timeout: 20_000 });
  expect(await axe(page)).toEqual([]);
  // La pastille ouvre le minuteur dans une bulle, sans quitter la page ; Échap la ferme et rend le focus au bouton de l'en-tête.
  await pastille.click();
  const bulle = page.locator('#focus-bulle');
  await expect(bulle).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
  await expect(bulle.getByRole('heading', { name: 'Minuteur de concentration' })).toBeFocused();
  await expect(bulle.locator('#bul-temps')).toHaveText(/^2[45]:\d\d$/);
  await expect(pastille).toBeHidden();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(bulle).toBeHidden();
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(pastille).toBeVisible();
  // Le bouton de l'en-tête ouvre et ferme la bulle ; le lien du pied mène à l'écran Focus complet (un seul minuteur monté).
  await btn.click();
  await expect(bulle).toBeVisible();
  await btn.click();
  await expect(bulle).toBeHidden();
  await btn.click();
  await bulle.getByRole('link', { name: /écran Focus/ }).click();
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(page.locator('#focus-bulle')).toHaveCount(0);
  await expect(pastille).toBeHidden();
  await expect(page.locator('.focus-renard')).toHaveAttribute('data-pose', 'focus');
  // bloc arrêté depuis l'écran Focus : l'en-tête revient au repos
  await page.locator('#foc-arreter').click();
  await expect(btn.locator('.btn-focus-texte')).toHaveText('Focus');
  await expect(btn).toHaveAccessibleName(/^Focus \(minuteur de concentration\)$/);
});

test('en-tête : la lanterne passe selon l’heure (défaut) → jour → nuit → selon l’heure, préférence du journal reprise par les Réglages', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 5, 12, 0, 0)); // midi : « selon l'heure » donne le jour
  await ouvrir(page, {}, '#/reglages');
  const lanterne = page.locator('#btn-lanterne');
  await expect(lanterne).toHaveAccessibleName('Ambiance : selon l’heure. Passer à : jour');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
  await lanterne.click();
  await expect(page.getByRole('radio', { name: 'Jour (papier clair)' })).toBeChecked();
  await expect(lanterne).toHaveAccessibleName('Ambiance : jour. Passer à : nuit');
  await lanterne.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit');
  await expect(page.getByRole('radio', { name: 'Nuit (fond sombre)' })).toBeChecked();
  await lanterne.click();
  await expect(page.getByRole('radio', { name: 'Selon l’heure (nuit de 19 h à 7 h)' })).toBeChecked();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'nuit');
  expect((await prefs(page))['affichage.theme']).toBe('heure');
  expect(await axe(page)).toEqual([]);
});

test('recherche Ctrl+K : mots par lecture, points de grammaire du catalogue corrigé, même depuis une vue sans catalogue', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrir(page, {}, '#/reglages');
  await page.keyboard.press('Control+k');
  const champ = page.locator('#recherche-champ');
  await champ.fill('おきる');
  const mot = page.locator('.recherche-option-mot').filter({ hasText: '起きる' }).first();
  await expect(mot).toBeVisible({ timeout: 30_000 });
  await expect(mot).toContainText('Mot · Leçon');
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await champ.fill('forme ます');
  const gram = page.locator('.recherche-option-grammaire').first();
  await expect(gram).toContainText('Grammaire · Leçon');
  await gram.click();
  await expect(page).toHaveURL(/#\/lecon\/\d+$/);
  await page.keyboard.press('Control+k');
  await champ.fill('起きる');
  await page.locator('.recherche-option-mot').filter({ hasText: '起きる' }).first().click();
  await expect(page).toHaveURL(/#\/vocab\/chercher$/);
  expect(erreurs).toEqual([]);
});

test('Réglages : « Installer l’application » quand le navigateur le propose ; l’invite n’est ouverte que sur un appui', async ({ page }) => {
  await ouvrir(page, {}, '#/reglages');
  const carte = page.locator('section[aria-labelledby="reg-app"]');
  await expect(carte.getByRole('heading', { level: 2, name: 'Application' })).toBeVisible();
  await expect(carte.getByRole('button', { name: 'Installer l’application' })).toBeHidden();
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => { window.__invite = (window.__invite || 0) + 1; };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
  });
  const b = carte.getByRole('button', { name: 'Installer l’application' });
  await expect(b).toBeVisible();
  expect(await page.evaluate(() => window.__invite ?? 0)).toBe(0);
  await b.click();
  expect(await page.evaluate(() => window.__invite)).toBe(1);
  await expect(page.locator('#kds-toasts')).toContainText('KOTONOHA est installé');
  await expect(b).toBeHidden();
});

test('Réglages sur iPhone : consigne « Partager », puis « Sur l’écran d’accueil »', async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await ouvrir(page, {}, '#/reglages');
  await expect(page.locator('#reg-app-ios')).toContainText('touchez le bouton Partager, puis « Sur l’écran d’accueil »');
  await ctx.close();
});

test('320 px : accueil (bienvenue, bandeau, journal) et en-tête avec un Focus en cours, sans défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await ouvrir(page, {}, '#/');
  await expect(page.locator('#bienvenue')).toBeVisible();
  await expect(page.locator('.journal-semaine .sj-jour')).toHaveCount(7);
  expect(await sansDefilementHorizontal(page)).toBe(true);
  await lancerFocus(page, 50);
  await expect(page.locator('#btn-focus .btn-focus-texte')).toHaveText(/^(49|50):\d\d$/);
  await expect(page.locator('#focus-pastille')).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  for (const id of ['#btn-focus', '#btn-lanterne', '#btn-recherche']) {
    const r = await page.locator(id).boundingBox();
    expect(r.width).toBeGreaterThanOrEqual(24); expect(r.x + r.width).toBeLessThanOrEqual(320);
  }
  expect(await axe(page)).toEqual([]);
});

test('pause : Kitsune prend le thé (pose de la première version)', async ({ page }) => {
  await ouvrir(page, {}, '#/pause');
  await expect(page.locator('.pause-renard svg.kit.p-repos')).toHaveCount(1);
});

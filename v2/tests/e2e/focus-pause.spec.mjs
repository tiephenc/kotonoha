// Écran de pause du Focus (route #/pause) : étude → pause → reprise, dans la coquille, avec l'horloge de Playwright.
// Lancement : npx --no-install playwright test -c v2/playwright.pause.config.mjs --output=<dossier hors projet>
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole, sansDefilementHorizontal } from '../lib/app-aide.mjs';

const CLE = 'kotonoha2.focus.v1';
const MIN = 60_000;

/** Espions : lectures audio et oscillateurs du carillon (aucun son réel ne sort). */
const ESPIONS = () => {
  const e = window.__esp = { play: 0, oscillateurs: 0 };
  HTMLMediaElement.prototype.play = function () { e.play += 1; return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () {};
  HTMLMediaElement.prototype.load = function () {};
  const C = window.AudioContext;
  window.AudioContext = class extends C {
    createOscillator() { e.oscillateurs += 1; return super.createOscillator(); }
  };
};
const espions = (page) => page.evaluate(() => ({ ...window.__esp }));
const etatStocke = (page) => page.evaluate((c) => JSON.parse(localStorage.getItem(c)), CLE);
/** axe-core utilise des minuteries : l'horloge simulée est relâchée avant l'audit. */
const axeLibre = async (page) => { await page.clock.resume(); return axe(page); };
const h1 = (page) => page.getByRole('heading', { level: 1 });

/** Ouvre l'application à `hash` avec l'horloge simulée et les espions. */
async function demarrer(page, hash = '#/reglages') {
  await page.addInitScript(ESPIONS);
  await page.clock.install({ time: new Date('2026-03-02T09:00:00') });
  await ouvrir(page, null, hash);
  await page.clock.pauseAt(new Date('2026-03-02T09:05:00')); // le temps ne passe plus que par runFor
}
/** Depuis la vue courante : ouvre le Focus, règle 5 min de travail et `pause` min de pause, commence, fait finir le bloc. */
async function blocTermine(page, pause = 10) {
  await page.getByRole('link', { name: 'Focus', exact: true }).click();
  await page.fill('#foc-travail', '5'); await page.fill('#foc-pause', String(pause)); await page.locator('#foc-pause').blur();
  await page.click('#foc-principal');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  await page.clock.runFor(5 * MIN + 500);
  await expect(page.locator('#foc-phase')).toContainText('Bloc terminé');
}

test('parcours complet : étude → bloc terminé → écran de pause → reprise au même endroit, séance préservée', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await demarrer(page, '#/reglages');
  await blocTermine(page);
  await page.click('#foc-principal'); // « Lancer la pause »
  await expect(page).toHaveURL(/#\/pause$/);
  await expect(h1(page)).toHaveText('Pause');
  await expect(h1(page)).toBeFocused();
  await expect(page).toHaveTitle('Pause · KOTONOHA');
  await expect(page.locator('#nav-principale')).toBeHidden(); // plein écran : la barre de navigation s'efface
  await expect(page.locator('#pz-statut')).toHaveText('Pause en cours. Rien d’autre à faire.');
  await expect(page.locator('#pz-temps')).toHaveText('10:00');
  await expect(page.locator('#vue')).not.toContainText(/leçon|question|score|série|exercice(?! médical)/i);
  await page.clock.runFor(3 * MIN);
  await expect(page.locator('#pz-temps')).toHaveText('07:00');
  // la prolongation ajoute 5 minutes sans toucher aux réglages du minuteur
  await page.click('#pz-prolonger');
  await expect(page.locator('#pz-temps')).toHaveText('12:00');
  await expect(page.locator('#pz-annonce')).toHaveText('Pause prolongée de 5 minutes.');
  const st = await etatStocke(page);
  expect([st.etat.phase, st.etat.totalMs, st.etat.pauseMin]).toEqual(['brk', 15 * MIN, 10]);
  // rechargement : la pause est reprise, l'écran de pause revient, le temps est celui de l'heure de fin
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#pz-statut')).toHaveText('Pause en cours. Rien d’autre à faire.');
  await expect(page.locator('#pz-temps')).toHaveText(/^1[12]:\d\d$|^12:00$/);
  // reprise : retour à la vue quittée avant le Focus, nouveau bloc de travail, h1 focalisé
  await page.click('#pz-reprendre');
  await expect(page).toHaveURL(/#\/reglages$/);
  await expect(h1(page)).toHaveText('Réglages');
  await expect(h1(page)).toBeFocused();
  await expect(page.locator('#nav-principale')).toBeVisible();
  const apres = await etatStocke(page);
  expect([apres.etat.phase, apres.etat.totalMs, apres.etat.resteMs]).toEqual(['work', 5 * MIN, null]);
  await page.getByRole('link', { name: 'Focus', exact: true }).click();
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  expect(erreurs).toEqual([]);
});

test('fin de pause : annoncée sans brutalité, carillon seulement s’il est activé, l’écran reste jusqu’à la reprise', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await demarrer(page);
  await page.getByRole('link', { name: 'Focus', exact: true }).click();
  await page.click('#foc-carillon'); // geste : le contexte audio est créé, aucun son encore
  await expect(page.locator('#foc-carillon')).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('link', { name: 'Réglages', exact: true }).click();
  await blocTermine(page, 1);
  await page.click('#foc-principal');
  await expect(page).toHaveURL(/#\/pause$/);
  const avant = await espions(page);
  await page.clock.runFor(MIN + 1500);
  await expect(page.locator('#pz-statut')).toHaveText('Pause terminée. Reprenez quand vous voulez.');
  await expect(page.locator('#pz-annonce')).toHaveText('Pause terminée. Reprenez quand vous voulez.');
  await expect(page.locator('#pz-temps')).toHaveText('00:00');
  await expect(page).toHaveURL(/#\/pause$/, { message: 'aucune navigation d’office' });
  expect((await espions(page)).oscillateurs - avant.oscillateurs).toBe(3);
  await expect(page.locator('#pz-prolonger')).toHaveText('Encore 5 minutes');
  // « Encore 5 minutes » relance une pause de 5 minutes
  await page.click('#pz-prolonger');
  await expect(page.locator('#pz-statut')).toHaveText('Pause en cours. Rien d’autre à faire.');
  await expect(page.locator('#pz-temps')).toHaveText('05:00');
  expect(erreurs).toEqual([]);
});

test('sans carillon activé, la fin de pause est silencieuse ; les ambiances ne démarrent que sur appui', async ({ page }) => {
  await demarrer(page);
  await blocTermine(page, 1);
  await page.click('#foc-principal');
  await expect(page).toHaveURL(/#\/pause$/);
  await page.click('[data-activite="ambiance"]');
  expect((await espions(page)).play).toBe(0);
  await page.locator('.pz-amb', { hasText: 'Pluie' }).click();
  expect((await espions(page)).play).toBe(1);
  await expect(page.locator('.pz-amb', { hasText: 'Pluie' })).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(MIN + 1500);
  await expect(page.locator('#pz-statut')).toContainText('Pause terminée');
  expect((await espions(page)).oscillateurs).toBe(0);
});

test('écourter : « Reprendre l’étude » en pleine pause lance un bloc de travail complet, la durée réglée est intacte', async ({ page }) => {
  await demarrer(page, '#/kana');
  await blocTermine(page);
  await page.click('#foc-principal');
  await page.clock.runFor(2 * MIN);
  await page.click('#pz-suspendre');
  await expect(page.locator('#pz-statut')).toHaveText('Pause suspendue.');
  const susp = await etatStocke(page);
  expect(susp.etat.resteMs).toBe(8 * MIN);
  await page.clock.runFor(30 * MIN);
  await expect(page.locator('#pz-temps')).toHaveText('08:00');
  await page.click('#pz-suspendre');
  await page.click('#pz-reprendre');
  await expect(page).toHaveURL(/#\/kana$/);
  const st = await etatStocke(page);
  expect([st.etat.phase, st.etat.travailMin, st.etat.pauseMin]).toEqual(['work', 5, 10]);
});

test('« Masquer le temps » : respecté dans la pause et mémorisé', async ({ page }) => {
  await demarrer(page);
  await page.getByRole('link', { name: 'Focus', exact: true }).click();
  await page.click('#foc-masquer-temps');
  await page.getByRole('link', { name: 'Réglages', exact: true }).click();
  await blocTermine(page);
  await expect(page.locator('#foc-temps')).toHaveClass(/kds-masque/);
  await page.click('#foc-principal');
  await expect(page.locator('#pz-temps')).toHaveClass(/kds-masque/);
  await expect(page.locator('#pz-masquer-temps')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#pz-masquer-temps');
  await expect(page.locator('#pz-temps')).not.toHaveClass(/kds-masque/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#pz-temps')).not.toHaveClass(/kds-masque/);
});

test('souffle guidé : inspiration 4 s, expiration 6 s, arrêt à la demande ; sans mouvement, seul le texte change', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await demarrer(page);
  await blocTermine(page);
  await page.click('#foc-principal');
  await expect(page.locator('#pz-panneau-souffle')).toBeHidden();
  await page.click('[data-activite="souffle"]');
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Prêt');
  await page.click('#pz-souffle-bouton');
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Inspirez');
  await page.clock.runFor(4100);
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Expirez');
  await page.clock.runFor(6100);
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Inspirez');
  expect(await page.locator('.pz-rond').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  await page.click('#pz-souffle-bouton');
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Prêt');
  await page.clock.runFor(20_000);
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Prêt');
});

test('arrivée directe sur #/pause sans pause en cours : message calme, sortie claire, aucun contenu scolaire', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await demarrer(page, '#/pause');
  await expect(page.locator('#pz-statut')).toHaveText('Aucune pause en cours.');
  await expect(page.locator('#pz-temps')).toBeHidden();
  await expect(page.locator('#pz-reprendre')).toHaveText('Retour à l’étude');
  await expect(page.locator('#pz-prolonger')).toBeHidden();
  expect(await axeLibre(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('accessibilité, clavier et largeur de 360 px : pas de défilement horizontal, focus conservé, axe sans violation', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await demarrer(page);
  await blocTermine(page);
  await page.click('#foc-principal');
  await page.click('[data-activite="corps"]');
  await expect(page.locator('#pz-panneau-corps')).toBeVisible();
  expect(await sansDefilementHorizontal(page)).toBe(true);
  expect(await axeLibre(page)).toEqual([]);
  await page.click('[data-activite="ambiance"]');
  expect(await sansDefilementHorizontal(page)).toBe(true);
  // clavier : Tab depuis le h1 atteint les commandes dans l'ordre, Entrée active « Prolonger »
  await h1(page).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#pz-reprendre')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#pz-prolonger')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pz-temps')).toHaveText(/^(15:00|14:5\d)$/); // l'audit axe a relâché l'horloge : quelques secondes ont pu passer
  await expect(page.locator('#pz-prolonger')).toBeFocused();
  // la région d'annonce est polie et le minuteur ne parle pas à chaque seconde
  await expect(page.locator('#pz-annonce')).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#pz-temps')).toHaveAttribute('aria-live', 'off');
  expect(await axeLibre(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('démontage : quitter l’écran de pause arrête ambiance et souffle, rend la navigation', async ({ page }) => {
  await demarrer(page);
  await blocTermine(page);
  await page.click('#foc-principal');
  await page.click('[data-activite="souffle"]');
  await page.click('#pz-souffle-bouton');
  await page.click('#pz-lien-minuteur');
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(page.locator('#nav-principale')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-pause', /.*/);
  await expect(page.locator('#foc-phase')).toContainText('Pause');
  await expect(page.locator('#foc-ecran-pause')).toBeVisible();
  await page.click('#foc-ecran-pause');
  await expect(page).toHaveURL(/#\/pause$/);
  await expect(page.locator('#pz-souffle-texte')).toHaveText('Prêt');
});

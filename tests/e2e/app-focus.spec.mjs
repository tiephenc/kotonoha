// PH-4 « navigation Focus » : le minuteur Focus (PH-7) dans la coquille, route #/focus.
// Les espions (minuteries et écouteurs de window et document posés depuis focus.js) servent à prouver le démontage : rien ne reste après la sortie de la route.
import { test, expect } from '@playwright/test';
import { ouvrir, axe, surveillerConsole } from '../lib/app-aide.mjs';

const CLE = 'kotonoha2.focus.v1';

const ESPIONS = () => {
  const w = window;
  const e = w.__esp = { minuteries: new Set(), ecouteurs: new Map(), ids: new WeakMap(), audios: [] };
  const venantDeFocus = () => /ui\/focus\.js/.test(new Error().stack || '');
  const st = w.setTimeout, ct = w.clearTimeout, si = w.setInterval, ci = w.clearInterval;
  w.setTimeout = function (f, ...a) {
    if (!venantDeFocus()) return st.call(w, f, ...a);
    let id;
    id = st.call(w, function () { e.minuteries.delete(id); return typeof f === 'function' ? f.apply(this, arguments) : undefined; }, ...a);
    e.minuteries.add(id);
    return id;
  };
  w.clearTimeout = function (id) { e.minuteries.delete(id); return ct.call(w, id); };
  w.setInterval = function (f, ...a) { const id = si.call(w, f, ...a); if (venantDeFocus()) e.minuteries.add(id); return id; };
  w.clearInterval = function (id) { e.minuteries.delete(id); return ci.call(w, id); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const cle = (cible, t, l) => {
    if (!e.ids.has(l)) e.ids.set(l, e.ids.size + 1);
    return t + '#' + e.ids.get(l) + '@' + (cible === w ? 'w' : cible === document ? 'd' : 'x');
  };
  EventTarget.prototype.addEventListener = function (t, l, o) { if (l && (this === w || this === document) && venantDeFocus()) e.ecouteurs.set(cle(this, t, l), t); return add.call(this, t, l, o); };
  EventTarget.prototype.removeEventListener = function (t, l, o) { if (l) e.ecouteurs.delete(cle(this, t, l)); return rem.call(this, t, l, o); };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { e.audios.push(this); return play.apply(this, arguments); };
};
const etat = (page) => page.evaluate(() => ({
  minuteries: window.__esp.minuteries.size,
  ecouteurs: [...window.__esp.ecouteurs.values()].sort(),
  audiosActifs: window.__esp.audios.filter((a) => !a.paused).length,
}));
const ouvrirFocus = async (page, hash = '#/focus') => { await page.addInitScript(ESPIONS); await ouvrir(page, null, hash); };
const aller = (page, nom) => page.getByRole('link', { name: nom, exact: true }).click();

test('navigation : lien « Focus » au niveau des autres, route #/focus, h1 focalisé, titre, aria-current, axe', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirFocus(page, '');
  await expect(page.locator('#nav-principale li > a')).toHaveText(['Aujourd’hui', 'Apprendre', 'Pratiquer', 'Voyager', 'Détente', 'Profil']);
  await expect(page.locator('#nav-principale a[aria-current]')).toHaveText('Aujourd’hui');
  // Focus est une rubrique de l'onglet « Aujourd'hui » (navigation « Rubriques Aujourd'hui »).
  await expect(page.locator('#sous-nav li > a')).toHaveText(['Séance du jour', 'Défi du jour', 'Focus']);
  await expect(page.locator('#sous-nav a[aria-current]')).toHaveText('Séance du jour');
  await aller(page, 'Focus');
  await expect(page).toHaveURL(/#\/focus$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Focus');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page).toHaveTitle('Focus · KOTONOHA');
  await expect(page.locator('#nav-principale a[aria-current="page"]')).toHaveText('Aujourd’hui');
  await expect(page.locator('#nav-principale a[aria-current]')).toHaveCount(1);
  await expect(page.locator('#sous-nav a[aria-current="page"]')).toHaveText('Focus');
  await expect(page.locator('#sous-nav a[aria-current]')).toHaveCount(1);
  await expect(page.locator('#vue #foc-principal')).toBeVisible();
  await expect(page.locator('#vue h2')).toHaveText('Minuteur de concentration');
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('arrivée directe sur #/focus : aucun contenu scolaire, pas d’erreur', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirFocus(page);
  await expect(page.locator('#vue #foc-principal')).toBeVisible();
  await expect(page.locator('#vue [lang="ja"]')).toHaveCount(0);
  await expect(page.locator('#vue')).not.toContainText(/exercice|leçon|question/i);
  expect(await axe(page)).toEqual([]);
  expect(erreurs).toEqual([]);
});

test('aller-retour de route : la séance en cours survit, puis survit à un rechargement', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirFocus(page);
  await page.fill('#foc-travail', '5');
  await page.locator('#foc-travail').blur();
  await page.click('#foc-principal');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  const avant = JSON.parse(await page.evaluate((c) => localStorage.getItem(c), CLE));
  // Focus est une rubrique de l'onglet « Aujourd'hui » : on en sort par l'onglet « Apprendre », on y revient par l'onglet puis la rubrique.
  await aller(page, 'Apprendre');
  await expect(page.locator('#vue #foc-principal')).toHaveCount(0);
  await aller(page, 'Aujourd’hui');
  await aller(page, 'Focus');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  const apres = JSON.parse(await page.evaluate((c) => localStorage.getItem(c), CLE));
  expect(apres.etat).toEqual(avant.etat);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  expect(erreurs).toEqual([]);
});

test('démontage : ni minuterie, ni écouteur, ni son après avoir quitté la route', async ({ page }) => {
  const erreurs = surveillerConsole(page);
  await ouvrirFocus(page);
  await page.click('#foc-principal');
  await page.locator('.foc-amb').first().click();
  const monte = await etat(page);
  expect(monte.minuteries).toBeGreaterThan(0);
  expect(monte.ecouteurs).toEqual(['focus', 'pageshow', 'visibilitychange']);
  for (const lien of ['Profil', 'Aujourd’hui', 'Focus', 'Aujourd’hui']) await aller(page, lien);
  await expect(page.locator('#vue #foc-principal')).toHaveCount(0);
  expect(await etat(page)).toEqual({ minuteries: 0, ecouteurs: [], audiosActifs: 0 });
  // un bloc en cours continue de courir sur son heure de fin : au retour, il est repris, avec un seul jeu d'écouteurs
  await aller(page, 'Focus');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  const retour = await etat(page);
  expect(retour.ecouteurs).toEqual(monte.ecouteurs);
  expect(retour.minuteries).toBe(monte.minuteries);
  expect(erreurs).toEqual([]);
});

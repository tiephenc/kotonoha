// Focus (PH-7, F-M09) : accessibilité (axe-core WCAG 2.2 A/AA jour et nuit), clavier, cibles, annonce de fin,
// reprise après veille, T-A11Y-06 (mouvement réduit), aucun son sans action, notifications sur demande,
// absence de compteur et de message culpabilisant (D-34, PR-07), 320 px. Horloge simulée par page.clock.
// Les modules ES exigent http : la page est servie par tools/serve.mjs (voir playwright.config.mjs).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const MIN = 60_000;
const T_INIT = new Date('2026-11-15T10:00:00Z');

// Espions installés avant la page : lectures audio, contextes audio, notifications.
const ESPIONS = () => {
  const w = window;
  w.__esp = { play: 0, pause: 0, audios: [], contextes: 0, oscillateurs: 0, permDemandes: 0, notifs: [] };
  const play = HTMLMediaElement.prototype.play, pause = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play = function () { w.__esp.play++; w.__esp.audios.push(this); return play.apply(this, arguments); };
  HTMLMediaElement.prototype.pause = function () { w.__esp.pause++; return pause.apply(this, arguments); };
  const AC = w.AudioContext || w.webkitAudioContext;
  if (AC) {
    const Faux = function () { w.__esp.contextes++; const c = new AC(); const co = c.createOscillator.bind(c); c.createOscillator = () => { w.__esp.oscillateurs++; return co(); }; return c; };
    Faux.prototype = AC.prototype; w.AudioContext = Faux; w.webkitAudioContext = Faux;
  }
  const options = new URLSearchParams(location.hash.slice(1));
  const perm = options.get('notif') || 'default';
  const N = function (titre, o) { w.__esp.notifs.push({ titre, o }); };
  N.permission = perm;
  N.requestPermission = () => { w.__esp.permDemandes++; N.permission = options.get('reponse') || 'granted'; return Promise.resolve(N.permission); };
  w.Notification = N;
};

async function ouvrir(page, { theme, hash = '', horloge = true } = {}) {
  await page.addInitScript(ESPIONS);
  if (horloge) await page.clock.install({ time: T_INIT });
  await page.goto('/v2/focus.html' + hash);
  await page.waitForSelector('#foc-principal');
  if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
}
const esp = (page) => page.evaluate(() => ({ ...window.__esp, audios: window.__esp.audios.length }));
const texte = (page, sel) => page.locator(sel).innerText();
const reglerCourt = async (page) => { await page.fill('#foc-travail', '5'); await page.fill('#foc-pause', '1'); await page.locator('#foc-pause').blur(); };

async function tabJusqua(page, sel, max = 80) {
  for (let k = 0; k < max; k++) {
    if (await page.$eval(sel, (el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('focus jamais atteint au clavier : ' + sel);
}

for (const theme of [null, 'nuit']) {
  const nom = theme || 'jour';
  test(`axe-core WCAG 2.2 A/AA : aucune violation, repos, bloc, fin de bloc, tout ouvert (${nom})`, async ({ page }) => {
    await ouvrir(page, { theme });
    const v = async () => (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((x) => x.id + ' : ' + x.nodes.map((n) => n.target).join(', '));
    expect(await v(), 'repos').toEqual([]);
    await page.click('#foc-principal'); await page.click('#foc-carillon'); await page.click('.foc-amb >> nth=0');
    expect(await v(), 'bloc en cours').toEqual([]);
    await page.click('#foc-principal');
    expect(await v(), 'bloc suspendu').toEqual([]);
    await page.click('#foc-suite');
    expect(await v(), 'bloc terminé').toEqual([]);
    await page.click('#foc-principal');
    await page.locator('.foc-credits summary').click();
    expect(await v(), 'pause, crédits ouverts').toEqual([]);
  });
}

test('clavier seul : parcours complet sans souris, focus visible, jamais perdu', async ({ page }) => {
  await ouvrir(page);
  await tabJusqua(page, '#foc-principal');
  expect(await texte(page, '#foc-principal')).toBe('Commencer un bloc');
  await page.keyboard.press('Enter');
  await expect(page.locator('#foc-principal')).toHaveText('Mettre en pause');
  await expect(page.locator('#foc-annonce')).toContainText('Bloc commencé, 50 minutes.');
  expect(await page.$eval('#foc-principal', (e) => e === document.activeElement)).toBe(true);
  await page.keyboard.press('Space');
  await expect(page.locator('#foc-principal')).toHaveText('Reprendre');
  await expect(page.locator('#foc-annonce')).toContainText('Minuteur en pause.');
  await page.keyboard.press('Space');
  await expect(page.locator('#foc-principal')).toHaveText('Mettre en pause');
  await expect(page.locator('#foc-annonce')).toContainText('Minuteur repris.');
  // Terminer le bloc : le bouton « suite » change de rôle mais reste présent
  await page.keyboard.press('Tab');
  expect(await page.$eval('#foc-suite', (e) => e === document.activeElement)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-principal')).toHaveText('Lancer la pause');
  // Arrêter : le bouton disparaît, le focus passe au bouton principal
  await page.focus('#foc-arreter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#foc-phase')).toHaveText('Prêt quand vous l’êtes');
  expect(await page.$eval('#foc-principal', (e) => e === document.activeElement)).toBe(true);
  // Anneau de focus visible (2 px)
  await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
  const s = await page.$eval('#foc-principal', (e) => { const c = getComputedStyle(e); return { fv: e.matches(':focus-visible'), w: c.outlineWidth, st: c.outlineStyle }; });
  expect(s).toEqual({ fv: true, w: '2px', st: 'solid' });
});

test('clavier : l’ordre du DOM est l’ordre de lecture, aucune tabulation positive', async ({ page }) => {
  await ouvrir(page);
  expect(await page.$$eval('.foc [tabindex]', (els) => els.filter((e) => Number(e.getAttribute('tabindex')) > 0).length)).toBe(0);
  // Ordre du DOM = ordre de tabulation = ordre de lecture
  const ok = await page.evaluate((sels) => sels.every((sel, i) => i === 0 || !!(document.querySelector(sels[i - 1]).compareDocumentPosition(document.querySelector(sel)) & Node.DOCUMENT_POSITION_FOLLOWING)), ['#foc-principal', '#foc-arreter', '#foc-preset-0', '#foc-travail', '#foc-pause', '#foc-carillon', '#foc-notification', '.foc-amb', '#foc-volume', '#foc-arret-fin']);
  expect(ok).toBe(true);
});

test('cibles tactiles : au moins 44 × 44 px (boutons, cases, radios, interrupteurs, curseur, résumé)', async ({ page }) => {
  await ouvrir(page);
  await page.click('#foc-principal'); // fait apparaître « suite » et « arrêter »
  const petits = await page.$$eval('.foc button:not([hidden]), .foc input:not([type=hidden]), .foc summary', (els) => els
    .filter((e) => !e.closest('[hidden]'))
    .map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.w < 44 || x.h < 44));
  expect(petits).toEqual([]);
});

test('fin de bloc : annonce polie en aria-live, ton neutre, pause proposée', async ({ page }) => {
  await ouvrir(page);
  const zone = page.locator('#foc-annonce');
  expect(await zone.getAttribute('role')).toBe('status');
  expect(await zone.getAttribute('aria-live')).toBe('polite');
  expect(await page.locator('#foc-temps').getAttribute('aria-live')).toBe('off');
  expect(await page.locator('#foc-temps').getAttribute('role')).toBe('timer');
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(5 * MIN - 2000);
  await expect(page.locator('#foc-temps')).toHaveText('00:02');
  await expect(zone).not.toContainText('Bloc terminé.');
  await page.clock.fastForward(2000);
  await expect(zone).toHaveText('Bloc terminé. Une pause vous attend quand vous voulez.');
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-temps')).toHaveText('01:00');
  await page.click('#foc-principal'); // lancer la pause
  await expect(page.locator('#foc-phase')).toContainText('Pause');
  await page.clock.fastForward(MIN);
  await expect(zone).toHaveText('Pause terminée. Reprenez quand vous voulez.');
  await expect(page.locator('#foc-principal')).toHaveText('Commencer un bloc');
});

test('décompte : une seconde à la fois, figé en pause, reprise au reste', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await expect(page.locator('#foc-temps')).toHaveText('05:00');
  await page.clock.fastForward(1000);
  await expect(page.locator('#foc-temps')).toHaveText('04:59');
  await page.clock.fastForward(61_000);
  await expect(page.locator('#foc-temps')).toHaveText('03:58');
  await page.click('#foc-principal');
  await page.clock.fastForward(10 * MIN);
  await expect(page.locator('#foc-temps')).toHaveText('03:58');
  await expect(page.locator('#foc-phase')).toContainText('en pause');
  await page.click('#foc-principal');
  await page.clock.fastForward(8000);
  await expect(page.locator('#foc-temps')).toHaveText('03:50');
});

test('veille : l’horloge saute sans tick, le retour sur l’onglet recalcule sur l’heure de fin', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(60_000);
  // Veille de 3 h : l'heure change, aucun timer ne se déclenche
  await page.clock.setSystemTime(new Date(T_INIT.getTime() + 3 * 3600_000));
  await expect(page.locator('#foc-temps')).toHaveText('04:00'); // pas encore resynchronisé
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-annonce')).toContainText('Bloc terminé.');
  await expect(page.locator('#foc-temps')).toHaveText('01:00');
  // Une seule fin, aucun rattrapage : un second réveil ne produit rien de plus
  await page.clock.setSystemTime(new Date(T_INIT.getTime() + 9 * 3600_000));
  await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')));
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  // Veille moins longue, au milieu du bloc : le reste est juste
  await page.click('#foc-suite'); // enchaîner un bloc
  await page.clock.setSystemTime(new Date(T_INIT.getTime() + 9 * 3600_000 + 2 * MIN));
  await page.evaluate(() => globalThis.dispatchEvent(new Event('pageshow')));
  await expect(page.locator('#foc-temps')).toHaveText('03:00');
});

for (const [nom, declencheur] of [['visibilitychange', () => document.dispatchEvent(new Event('visibilitychange'))], ['pageshow', () => globalThis.dispatchEvent(new Event('pageshow'))], ['focus', () => globalThis.dispatchEvent(new Event('focus'))]]) {
  test(`réveil : l’évènement « ${nom} » seul resynchronise, horloge arrêtée (aucun timer ne peut le faire)`, async ({ page }) => {
    await ouvrir(page);
    await reglerCourt(page);
    await page.click('#foc-principal');
    await page.clock.pauseAt(new Date(T_INIT.getTime() + 2000));
    await page.clock.setSystemTime(new Date(T_INIT.getTime() + 3 * 3600_000));
    await expect(page.locator('#foc-phase')).toContainText('Concentration');
    await page.evaluate(declencheur);
    await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
    await expect(page.locator('#foc-annonce')).toContainText('Bloc terminé.');
  });
}

test('notifications : permission retirée après l’activation, plus aucune notification', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-notification');
  await expect(page.locator('#foc-notification')).toHaveAttribute('aria-checked', 'true');
  await page.evaluate(() => { window.Notification.permission = 'denied'; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); });
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  expect((await esp(page)).notifs.length).toBe(0);
});

test('durées : Entrée dans le champ applique et rend la valeur bornée, sans quitter le champ', async ({ page }) => {
  await ouvrir(page);
  await page.fill('#foc-travail', '999'); await page.press('#foc-travail', 'Enter');
  expect(await page.inputValue('#foc-travail')).toBe('180');
  await page.fill('#foc-pause', '0'); await page.press('#foc-pause', 'Enter');
  expect(await page.inputValue('#foc-pause')).toBe('1');
  expect(await page.$eval('#foc-pause', (e) => e === document.activeElement)).toBe(true);
});

test('une commande après l’heure de fin constate d’abord la fin du bloc', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.setSystemTime(new Date(T_INIT.getTime() + 20 * MIN));
  await page.click('#foc-principal'); // « Mettre en pause » vu par l'apprenant, mais le bloc est fini
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-annonce')).toContainText('Bloc terminé.');
  await expect(page.locator('#foc-principal')).toHaveText('Lancer la pause'); // la commande n'a pas été appliquée
});

test('durées : préréglages, saisie bornée, verrouillées pendant un bloc', async ({ page }) => {
  await ouvrir(page);
  expect(await page.inputValue('#foc-travail')).toBe('50');
  await page.check('#foc-preset-1', { force: true });
  expect([await page.inputValue('#foc-travail'), await page.inputValue('#foc-pause')]).toEqual(['25', '5']);
  await page.fill('#foc-travail', '999'); await page.locator('#foc-travail').blur();
  expect(await page.inputValue('#foc-travail')).toBe('180');
  await page.fill('#foc-pause', '0'); await page.locator('#foc-pause').blur();
  expect(await page.inputValue('#foc-pause')).toBe('1');
  await page.fill('#foc-travail', ''); await page.locator('#foc-travail').blur();
  expect(await page.inputValue('#foc-travail')).toBe('50');
  await page.click('#foc-principal');
  for (const sel of ['#foc-travail', '#foc-pause', '#foc-preset-0', '#foc-preset-1', '#foc-preset-2']) expect(await page.isDisabled(sel), sel).toBe(true);
  await expect(page.locator('#foc-aide-durees')).toBeVisible();
  await page.click('#foc-arreter');
  expect(await page.isDisabled('#foc-travail')).toBe(false);
  await expect(page.locator('#foc-aide-durees')).toBeHidden();
});

test('T-A11Y-06 : en mouvement réduit, aucune animation ni transition, du chargement à la fin du cycle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page);
  const audit = () => page.evaluate(() => {
    const fautifs = [];
    for (const el of document.querySelectorAll('.foc, .foc *, .foc *::before')) {
      for (const pseudo of [null, '::before', '::after']) {
        const c = getComputedStyle(el, pseudo);
        if (c.animationName !== 'none') fautifs.push(['animation', el.id || el.className, pseudo, c.animationName]);
        if (c.transitionProperty !== 'none' && c.transitionDuration.split(',').some((d) => parseFloat(d) !== 0)) fautifs.push(['transition', el.id || el.className, pseudo, c.transitionDuration]);
      }
    }
    return { fautifs, anims: document.getAnimations().length };
  });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  expect(await audit()).toEqual({ fautifs: [], anims: 0 });
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.hover('#foc-principal');
  await page.clock.fastForward(2 * MIN);
  expect(await audit()).toEqual({ fautifs: [], anims: 0 });
  await page.clock.fastForward(3 * MIN);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  expect(await audit()).toEqual({ fautifs: [], anims: 0 });
  await page.click('#foc-principal'); await page.clock.fastForward(MIN);
  await page.click('#foc-carillon');
  expect(await audit()).toEqual({ fautifs: [], anims: 0 });
});

test('D-85 : mouvement normal, aucune animation en boucle', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(MIN);
  const r = await page.evaluate(() => {
    const boucles = [];
    for (const el of document.querySelectorAll('.foc, .foc *')) for (const p of [null, '::before', '::after']) {
      const c = getComputedStyle(el, p);
      if (c.animationName !== 'none' && (c.animationIterationCount.includes('infinite') || c.animationDuration !== '0s')) boucles.push(el.id || el.className);
    }
    return { boucles, infinies: document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations === Infinity).length };
  });
  expect(r).toEqual({ boucles: [], infinies: 0 });
});

test('aucun son sans action : ni lecture, ni contexte audio, ni demande de notification au chargement et pendant un cycle', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(5 * MIN);
  await page.click('#foc-principal'); await page.clock.fastForward(MIN);
  const e = await esp(page);
  expect({ play: e.play, audios: e.audios, contextes: e.contextes, oscillateurs: e.oscillateurs, permDemandes: e.permDemandes, notifs: e.notifs.length }).toEqual({ play: 0, audios: 0, contextes: 0, oscillateurs: 0, permDemandes: 0, notifs: 0 });
  // Aucune ressource audio demandée non plus
  expect(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\.mp3/.test(r.name)).length)).toBe(0);
  for (const sel of ['#foc-carillon', '#foc-notification']) expect(await page.getAttribute(sel, 'aria-checked'), sel).toBe('false');
  { const amb = await page.$$eval('.foc-amb', (b) => b.map((x) => x.getAttribute('aria-pressed'))); expect(amb.length).toBeGreaterThanOrEqual(9); expect(amb).toEqual(Array(amb.length).fill('false')); } // ambiances et disques de musique : aucun ne joue
});

test('ambiances : chaque son démarre sur un appui, volume réglable, arrêt propre', async ({ page }) => {
  await ouvrir(page);
  await page.click('.foc-amb >> nth=0'); // Pluie
  expect(await page.getAttribute('.foc-amb >> nth=0', 'aria-pressed')).toBe('true');
  let e = await esp(page);
  expect([e.play, e.audios]).toEqual([1, 1]);
  const info = () => page.evaluate(() => window.__esp.audios.map((a) => ({ src: a.getAttribute('src'), loop: a.loop, vol: a.volume, paused: a.paused })));
  expect(await info()).toEqual([{ src: '../sons/rain.mp3', loop: true, vol: 0.6, paused: false }]);
  await page.fill('#foc-volume', '0.3');
  expect((await info())[0].vol).toBe(0.3);
  await expect(page.locator('#foc-volume-valeur')).toHaveText('30 %');
  await page.click('.foc-amb >> nth=4'); // Vent : mélange de deux ambiances
  expect((await info()).length).toBe(2);
  await page.click('.foc-amb >> nth=0'); // arrêt de la pluie
  expect(await page.getAttribute('.foc-amb >> nth=0', 'aria-pressed')).toBe('false');
  e = await esp(page);
  expect(e.pause).toBeGreaterThanOrEqual(1);
  expect(await page.evaluate(() => window.__esp.audios[0].paused)).toBe(true);
  expect(await page.evaluate(() => window.__esp.audios[0].hasAttribute('src'))).toBe(false);
  // Clavier : Entrée lance, Entrée arrête
  await page.focus('.foc-amb >> nth=1'); await page.keyboard.press('Enter');
  expect(await page.getAttribute('.foc-amb >> nth=1', 'aria-pressed')).toBe('true');
  await page.keyboard.press('Space');
  expect(await page.getAttribute('.foc-amb >> nth=1', 'aria-pressed')).toBe('false');
  // Détruire le composant arrête tout
  await page.evaluate(() => window.__focus.detruire());
  expect(await page.evaluate(() => window.__esp.audios.every((a) => a.paused))).toBe(true);
  expect(await page.evaluate(() => window.__focus.sonsActifs().length)).toBe(0);
});

test('ambiances : arrêtées à la fin d’un bloc par défaut, conservées si la case est décochée, et à l’arrêt', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.click('.foc-amb >> nth=0');
  await page.clock.fastForward(5 * MIN);
  expect(await page.evaluate(() => window.__focus.sonsActifs())).toEqual([]);
  expect(await page.getAttribute('.foc-amb >> nth=0', 'aria-pressed')).toBe('false');
  await page.click('#foc-principal'); await page.clock.fastForward(MIN); // pause, puis fin de pause
  await page.uncheck('#foc-arret-fin', { force: true });
  await page.click('#foc-principal'); await page.click('.foc-amb >> nth=1');
  await page.clock.fastForward(5 * MIN);
  expect(await page.evaluate(() => window.__focus.sonsActifs())).toEqual(['orage']);
  await page.click('#foc-arreter');
  expect(await page.evaluate(() => window.__focus.sonsActifs())).toEqual([]);
});

test('carillon : désactivé par défaut, activé sur appui, joué à la fin seulement', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  expect((await esp(page)).oscillateurs).toBe(0);
  await page.click('#foc-principal'); await page.clock.fastForward(MIN); // pause finie
  await page.click('#foc-carillon');
  expect(await page.getAttribute('#foc-carillon', 'aria-checked')).toBe('true');
  expect((await esp(page)).contextes).toBe(1);
  expect((await esp(page)).oscillateurs).toBe(0);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  expect((await esp(page)).oscillateurs).toBe(3);
  await page.click('#foc-carillon');
  await page.click('#foc-principal'); await page.clock.fastForward(MIN); await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  expect((await esp(page)).oscillateurs, 'désactivé : plus de carillon').toBe(3);
});

test('notifications : demande explicite seulement, envoyée en arrière-plan uniquement', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  expect((await esp(page)).permDemandes).toBe(0);
  await page.click('#foc-notification');
  expect((await esp(page)).permDemandes).toBe(1);
  await expect(page.locator('#foc-notification')).toHaveAttribute('aria-checked', 'true');
  // Onglet visible : aucune notification
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  expect((await esp(page)).notifs.length).toBe(0);
  // Onglet en arrière-plan : une notification sobre
  await page.click('#foc-principal'); await page.clock.fastForward(MIN);
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }));
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  const n = await page.evaluate(() => window.__esp.notifs);
  expect(n.length).toBe(1);
  expect(n[0].titre).toBe('KOTONOHA · Focus'); expect(n[0].o.body).toBe('Bloc terminé.');
});

test('notifications refusées : l’interrupteur reste désactivé, le message est sobre', async ({ page }) => {
  await ouvrir(page, { hash: '#reponse=denied' });
  await page.click('#foc-notification');
  expect(await page.getAttribute('#foc-notification', 'aria-checked')).toBe('false');
  await expect(page.locator('#foc-message')).toContainText('bloquées');
  expect((await esp(page)).notifs.length).toBe(0);
});

test('notifications indisponibles : interrupteur marqué indisponible, aucune demande', async ({ page }) => {
  await page.addInitScript(() => { delete window.Notification; });
  await page.clock.install({ time: T_INIT });
  await page.goto('/v2/focus.html');
  await page.waitForSelector('#foc-principal');
  expect(await page.getAttribute('#foc-notification', 'aria-disabled')).toBe('true');
  await page.click('#foc-notification', { force: true });
  expect(await page.getAttribute('#foc-notification', 'aria-checked')).toBe('false');
});

test('D-34 et PR-07 : ni compteur, ni série, ni score, ni message culpabilisant', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  const vus = new Set();
  const noter = async () => vus.add(await page.locator('.foc').innerText());
  await noter();
  for (let i = 0; i < 3; i++) {
    await page.click('#foc-principal'); await noter();
    await page.click('#foc-principal'); await noter();
    await page.click('#foc-principal'); await noter();
    await page.clock.fastForward(5 * MIN); await noter();
    await page.clock.fastForward(30 * MIN); await noter();
    await page.click('#foc-principal'); await noter();
    await page.clock.fastForward(2 * MIN); await noter();
    await page.click('#foc-arreter'); await noter();
  }
  const tout = [...vus].join('\n');
  expect(tout).not.toMatch(/série|score|streak|point|récompense|bravo|félicit|objectif|niveau|trophée|médaille|badge|record|aujourd|combien|total|cumul/i);
  expect(tout).not.toMatch(/trop tard|en retard|retard|paresse|abandon|échec|dommage|déçu|culpab|vous devriez|il faut|n’avez pas|n'avez pas/i);
  expect(await page.locator('.foc').innerText()).not.toMatch(/\d+\s*(bloc|bloc terminé|blocs)\b/i);
});

test('320 px : aucun défilement horizontal, minuteur lisible, tout reste utilisable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await ouvrir(page);
  await page.fill('#foc-travail', '180'); await page.locator('#foc-travail').blur();
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.getElementById('foc-temps').getBoundingClientRect().right }));
  expect(r.sw).toBeLessThanOrEqual(r.cw);
  expect(r.t).toBeLessThanOrEqual(r.cw);
  await page.click('#foc-principal');
  await expect(page.locator('#foc-temps')).toHaveText('180:00');
  const dep = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(dep).toBeLessThanOrEqual(0);
});

test('bureau : deux colonnes ; téléphone : une colonne', async ({ page, isMobile }) => {
  await ouvrir(page);
  const [a, b] = await page.evaluate(() => [document.querySelector('.foc-cadran').getBoundingClientRect(), document.querySelector('.foc-reglages').getBoundingClientRect()]);
  const vp = page.viewportSize().width;
  if (vp >= 900 && !isMobile) expect(b.left).toBeGreaterThan(a.right - 1);
  else expect(b.top).toBeGreaterThanOrEqual(a.bottom - 1);
});

test('contrastes : texte du minuteur et libellés au moins 4,5:1 jour et nuit', async ({ page }) => {
  const lum = (rgb) => rgb.map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  for (const theme of [null, 'nuit']) {
    await ouvrir(page, { theme });
    for (const sel of ['#foc-temps', '#foc-phase', '#foc-aide', '#foc-annonce', '.foc-credits summary', '#foc-principal']) {
      const c = await page.$eval(sel, (el) => { let bg = 'rgb(255,255,255)'; for (let n = el; n; n = n.parentElement) { const v = getComputedStyle(n).backgroundColor, a = v.match(/[\d.]+/g); if (a && (a.length < 4 || Number(a[3]) > 0)) { bg = v; break; } } return { fg: getComputedStyle(el).color, bg }; });
      expect(ratio(rgb(c.fg), rgb(c.bg)), `${theme || 'jour'} ${sel} ${c.fg} sur ${c.bg}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('aucune erreur de console ni requête en échec au chargement et pendant un cycle', async ({ page }) => {
  const erreurs = [];
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('requestfailed', (r) => erreurs.push('échec ' + r.url()));
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  expect(erreurs).toEqual([]);
});

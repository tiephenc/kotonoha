// Focus (PH-7, lot 2) : persistance et reprise. Le rechargement garde le stockage du contexte ; les espions sont
// réinstallés à chaque chargement (addInitScript), donc `esp()` ne compte que ce qui se passe APRÈS le rechargement.
// Horloge simulée par page.clock ; « avancerHeure » fait sauter l'heure sans déclencher aucun timer (veille).
// Lancement : voir playwright.config.mjs (les modules ES exigent http, servi par tools/serve.mjs).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const MIN = 60_000;
const T_INIT = new Date('2026-11-15T10:00:00Z');
const CLE = 'kotonoha2.focus.v1';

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
  const N = function (titre, o) { w.__esp.notifs.push({ titre, o }); };
  N.permission = options.get('notif') || 'default';
  N.requestPermission = () => { w.__esp.permDemandes++; N.permission = options.get('reponse') || 'granted'; return Promise.resolve(N.permission); };
  w.Notification = N;
};

async function ouvrir(page, { theme, hash = '' } = {}) {
  await page.addInitScript(ESPIONS);
  await page.clock.install({ time: T_INIT });
  await page.goto('/v2/focus.html' + hash);
  await page.waitForSelector('#foc-principal');
  if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
}
const esp = (page) => page.evaluate(() => ({ ...window.__esp, audios: window.__esp.audios.length }));
const texte = (page, sel) => page.locator(sel).innerText();
const reglerCourt = async (page) => { await page.fill('#foc-travail', '5'); await page.fill('#foc-pause', '1'); await page.locator('#foc-pause').blur(); };
const brut = (page) => page.evaluate((c) => localStorage.getItem(c), CLE);
const recharger = async (page, theme) => {
  await page.reload(); await page.waitForSelector('#foc-principal');
  if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
};
const secondes = async (page) => { const [m, s] = (await texte(page, '#foc-temps')).split(':').map(Number); return m * 60 + s; };
const avancerHeure = async (page, ms) => { const maintenant = await page.evaluate(() => Date.now()); await page.clock.setSystemTime(new Date(maintenant + ms)); };
const aucunEffet = async (page) => {
  const e = await esp(page);
  expect({ play: e.play, audios: e.audios, contextes: e.contextes, oscillateurs: e.oscillateurs, permDemandes: e.permDemandes, notifs: e.notifs.length }).toEqual({ play: 0, audios: 0, contextes: 0, oscillateurs: 0, permDemandes: 0, notifs: 0 });
  { const amb = await page.$$eval('.foc-amb', (b) => b.map((x) => x.getAttribute('aria-pressed'))); expect(amb.length).toBeGreaterThanOrEqual(9); expect(amb).toEqual(Array(amb.length).fill('false')); } // ambiances et disques de musique : aucun ne joue
};
const suivreErreurs = (page) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  return erreurs;
};

test('reprise : un rechargement pendant un bloc reprend avec le bon reste, sans annonce ni son', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(MIN);
  await expect(page.locator('#foc-temps')).toHaveText('04:00');
  await avancerHeure(page, 90_000);
  await recharger(page);
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  // l'horloge simulée continue d'avancer pendant un rechargement lent : le reste est 02:30 moins ce délai
  await expect.poll(() => secondes(page)).toBeLessThanOrEqual(150);
  expect(await secondes(page)).toBeGreaterThan(60);
  expect(await texte(page, '#foc-annonce')).toBe('');
  await aucunEffet(page);
  await page.clock.fastForward(3 * MIN);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-annonce')).toContainText('Bloc terminé.');
});

test('reprise : un bloc suspendu le reste après rechargement, reste figé quelle que soit l’absence', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.clock.fastForward(MIN + 30_000);
  await page.click('#foc-principal');
  await avancerHeure(page, 5 * 3600_000);
  await recharger(page);
  await expect(page.locator('#foc-phase')).toContainText('Concentration en pause');
  await expect(page.locator('#foc-temps')).toHaveText('03:30');
  await expect(page.locator('#foc-principal')).toHaveText('Reprendre');
  await page.clock.fastForward(10 * MIN);
  await expect(page.locator('#foc-temps')).toHaveText('03:30');
  await aucunEffet(page);
  await page.click('#foc-principal');
  await page.clock.fastForward(MIN);
  await expect(page.locator('#foc-temps')).toHaveText('02:30');
});

test('reprise : après la fin du bloc, constat unique avec la durée écoulée, ni son ni notification, pas de répétition', async ({ page }) => {
  await ouvrir(page, { hash: '#notif=granted' });
  await reglerCourt(page);
  await page.click('#foc-carillon'); await page.click('#foc-notification');
  await page.click('#foc-principal');
  await page.clock.fastForward(MIN);
  await avancerHeure(page, 4 * MIN + 12 * MIN);
  await recharger(page);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await expect(page.locator('#foc-annonce')).toHaveText('Bloc terminé il y a 12 min.');
  await expect(page.locator('#foc-principal')).toHaveText('Lancer la pause');
  const rp = await page.evaluate(() => globalThis.__focus.reprise());
  expect(rp.phase).toBe('work'); expect(rp.retardMs).toBeGreaterThanOrEqual(12 * MIN); expect(rp.retardMs).toBeLessThan(12 * MIN + 10_000);
  await aucunEffet(page);
  expect(await page.getAttribute('#foc-carillon', 'aria-checked')).toBe('true');
  for (const plus of [0, 3600_000]) {
    await avancerHeure(page, plus);
    await recharger(page);
    await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
    expect(await texte(page, '#foc-annonce')).toBe('');
    expect(await page.evaluate(() => globalThis.__focus.reprise())).toBeNull();
    await aucunEffet(page);
  }
  expect(JSON.parse(await brut(page)).etat.phase).toBe('wdone');
});

test('reprise : pause expirée après rechargement, fin de pause constatée une fois', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  await page.click('#foc-principal');
  await avancerHeure(page, 3 * MIN);
  await recharger(page);
  await expect(page.locator('#foc-phase')).toHaveText('Pause terminée');
  await expect(page.locator('#foc-annonce')).toHaveText('Pause terminée il y a 2 min.');
  await recharger(page);
  expect(await texte(page, '#foc-annonce')).toBe('');
});

test('reprise : horloge qui recule, le reste reste borné à la durée du bloc', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await avancerHeure(page, -3 * 3600_000);
  await recharger(page);
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  await expect.poll(() => secondes(page)).toBeLessThanOrEqual(300);
  expect(await secondes(page)).toBeGreaterThan(240);
  const p = await page.evaluate(() => Number(document.querySelector('.foc-barre-rempli').style.getPropertyValue('--foc-p')));
  expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(1);
});

test('réglages : durées, préréglage, case de fin de bloc, carillon, volume et notification survivent au rechargement', async ({ page }) => {
  await ouvrir(page, { hash: '#notif=granted' });
  await page.check('#foc-preset-1');
  await expect(page.locator('#foc-travail')).toHaveValue('25');
  await page.uncheck('#foc-arret-fin');
  await page.click('#foc-carillon'); await page.click('#foc-notification');
  await page.fill('#foc-volume', '0.25');
  await recharger(page);
  await expect(page.locator('#foc-preset-1')).toBeChecked();
  await expect(page.locator('#foc-travail')).toHaveValue('25'); await expect(page.locator('#foc-pause')).toHaveValue('5');
  await expect(page.locator('#foc-arret-fin')).not.toBeChecked();
  expect(await page.getAttribute('#foc-carillon', 'aria-checked')).toBe('true');
  expect(await page.getAttribute('#foc-notification', 'aria-checked')).toBe('true');
  await expect(page.locator('#foc-volume')).toHaveValue('0.25');
  await expect(page.locator('#foc-volume-valeur')).toContainText('25');
  await aucunEffet(page);
  await page.fill('#foc-travail', '33'); await page.fill('#foc-pause', '7'); await page.locator('#foc-pause').blur();
  await recharger(page);
  await expect(page.locator('#foc-travail')).toHaveValue('33'); await expect(page.locator('#foc-pause')).toHaveValue('7');
  await expect(page.locator('#foc-temps')).toHaveText('33:00');
  await page.click('#foc-carillon');
  await recharger(page);
  expect(await page.getAttribute('#foc-carillon', 'aria-checked')).toBe('false');
  await aucunEffet(page);
});

test('réglages : le carillon réglé retentit à la première fin de bloc après rechargement', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-carillon');
  await recharger(page);
  expect((await esp(page)).contextes).toBe(0);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  expect((await esp(page)).oscillateurs).toBe(3);
});

test('notifications : réglage restauré seulement si la permission est déjà accordée, jamais redemandée', async ({ page }) => {
  await ouvrir(page, { hash: '#notif=granted' });
  await page.click('#foc-notification');
  expect((await esp(page)).permDemandes).toBe(0);
  for (const perm of ['default', 'denied']) {
    await page.goto('/v2/focus.html#notif=' + perm); await recharger(page);
    expect(await page.getAttribute('#foc-notification', 'aria-checked'), perm).toBe('false');
    expect((await esp(page)).permDemandes, perm).toBe(0);
  }
});

test('les ambiances ne sont jamais restaurées : aucun son au rechargement, même si une ambiance jouait', async ({ page }) => {
  await ouvrir(page);
  await page.click('.foc-amb >> nth=2');
  expect((await esp(page)).play).toBe(1);
  await recharger(page);
  await aucunEffet(page);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\.mp3/.test(r.name)).length)).toBe(0);
  expect(await page.evaluate(() => globalThis.__focus.sonsActifs())).toEqual([]);
});

const REGL = { arretFin: true, carillon: false, notification: false, volume: 0.6 };
const IDLE = { phase: 'idle', travailMin: 25, pauseMin: 5, totalMs: 0, finMs: null, resteMs: null };
const CORROMPUS = {
  'JSON tronqué': '{"v":1,"etat":{"phase":"wo',
  'texte quelconque': 'bonjour',
  'durée hors bornes': JSON.stringify({ v: 1, etat: { ...IDLE, travailMin: 9999 }, reglages: REGL }),
  'bloc incohérent': JSON.stringify({ v: 1, etat: { phase: 'work', travailMin: 25, pauseMin: 5, totalMs: 1, finMs: 5, resteMs: 5 }, reglages: REGL }),
  'volume hors bornes': JSON.stringify({ v: 1, etat: IDLE, reglages: { ...REGL, carillon: true, volume: 7 } }),
};
for (const [nom, valeur] of Object.entries(CORROMPUS)) {
  test(`corruption (${nom}) : repos, signalé une fois, aucune exception, rien ne sonne`, async ({ page }) => {
    const erreurs = suivreErreurs(page);
    await ouvrir(page);
    await page.evaluate(([c, v]) => localStorage.setItem(c, v), [CLE, valeur]);
    await recharger(page);
    await expect(page.locator('#foc-phase')).toHaveText('Prêt quand vous l’êtes');
    await expect(page.locator('#foc-message')).toContainText('illisibles');
    await expect(page.locator('#foc-travail')).toHaveValue('50'); await expect(page.locator('#foc-pause')).toHaveValue('10');
    expect(await page.getAttribute('#foc-carillon', 'aria-checked')).toBe('false');
    await expect(page.locator('#foc-arret-fin')).toBeChecked();
    await aucunEffet(page);
    await recharger(page);
    expect(await texte(page, '#foc-message')).toBe('');
    expect(erreurs).toEqual([]);
  });
}

test('stockage indisponible : le minuteur fonctionne sans mémoire, sans erreur', async ({ page }) => {
  const erreurs = suivreErreurs(page);
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('stockage refusé'); } }); });
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.clock.fastForward(5 * MIN);
  await expect(page.locator('#foc-phase')).toHaveText('Bloc terminé');
  await recharger(page);
  await expect(page.locator('#foc-phase')).toHaveText('Prêt quand vous l’êtes');
  expect(erreurs).toEqual([]);
});

test('stockage qui refuse l’écriture : aucune exception', async ({ page }) => {
  const erreurs = suivreErreurs(page);
  await page.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('quota', 'QuotaExceededError'); }; });
  await ouvrir(page);
  await page.click('#foc-principal'); await page.click('#foc-carillon');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  expect(erreurs).toEqual([]);
});

test('démontage : arrête sons, minuteurs et écouteurs, vide la racine, n’écrit plus ; remontage : état retrouvé', async ({ page }) => {
  const erreurs = suivreErreurs(page);
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal'); await page.click('.foc-amb >> nth=0'); await page.click('#foc-carillon');
  const avant = await brut(page);
  const r = await page.evaluate(() => {
    const A = window.__esp.audios[0];
    globalThis.__focus.detruire(); globalThis.__focus.detruire();
    const apres = { sons: globalThis.__focus.sonsActifs(), enPause: A.paused, sections: document.querySelectorAll('.foc').length, racine: document.getElementById('focus').children.length };
    document.dispatchEvent(new Event('visibilitychange')); globalThis.dispatchEvent(new Event('focus')); globalThis.dispatchEvent(new Event('pageshow'));
    return apres;
  });
  expect(r).toEqual({ sons: [], enPause: true, sections: 0, racine: 0 });
  await page.clock.fastForward(10 * MIN);
  expect(await brut(page)).toBe(avant);
  expect(await page.evaluate(() => window.__esp.oscillateurs)).toBe(0);
  const e = await page.evaluate(async () => {
    const { monterFocus } = await import('/v2/src/ui/focus.js');
    const div = document.createElement('div'); div.id = 'focus2'; document.getElementById('contenu').append(div);
    const f = monterFocus(div, { prefixe: 'foc2', baseSons: '../sons/' });
    window.__focus2 = f;
    return { phase: f.etat().phase, sections: document.querySelectorAll('.foc').length, sons: f.sonsActifs() };
  });
  expect(e).toEqual({ phase: 'wdone', sections: 1, sons: [] }); // les 10 min écoulées terminent le bloc de 5 min
  await expect(page.locator('#foc2-annonce')).toContainText('Bloc terminé il y a');
  await page.evaluate(() => globalThis.__focus2.detruire());
  expect(await page.locator('.foc').count()).toBe(0);
  expect(erreurs).toEqual([]);
});

for (const theme of [null, 'nuit']) {
  test(`axe-core après reprise : bloc repris, fin constatée, enregistrement illisible (${theme || 'jour'})`, async ({ page }) => {
    await ouvrir(page, { theme });
    await reglerCourt(page);
    await page.click('#foc-principal');
    const v = async () => (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((x) => x.id + ' : ' + x.nodes.map((n) => n.target).join(', '));
    await recharger(page, theme);
    expect(await v(), 'bloc repris').toEqual([]);
    await avancerHeure(page, 10 * MIN); await recharger(page, theme);
    await expect(page.locator('#foc-annonce')).toContainText('il y a');
    expect(await v(), 'fin constatée').toEqual([]);
    await page.evaluate((c) => localStorage.setItem(c, 'x'), CLE); await recharger(page, theme);
    await expect(page.locator('#foc-message')).toContainText('illisibles');
    expect(await v(), 'enregistrement illisible').toEqual([]);
  });
}

test('T-A11Y-06 : mouvement réduit après rechargement, aucune animation ni transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await avancerHeure(page, 6 * MIN); await recharger(page);
  await expect(page.locator('#foc-annonce')).toContainText('il y a');
  const audit = await page.evaluate(() => {
    const f = [];
    for (const el of document.querySelectorAll('.foc, .foc *')) for (const p of [null, '::before', '::after']) {
      const c = getComputedStyle(el, p);
      if (c.animationName !== 'none') f.push(['animation', el.id || el.className]);
      if (c.transitionProperty !== 'none' && c.transitionDuration.split(',').some((d) => parseFloat(d) !== 0)) f.push(['transition', el.id || el.className]);
    }
    return { f, anims: document.getAnimations().length, reduit: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  expect(audit).toEqual({ f: [], anims: 0, reduit: true });
});

test('D-34 et PR-07 : le texte de reprise ne culpabilise pas et ne compte rien', async ({ page }) => {
  await ouvrir(page);
  await reglerCourt(page);
  await page.click('#foc-principal');
  await avancerHeure(page, 3 * 3600_000); await recharger(page);
  expect(await page.locator('.foc').innerText()).not.toMatch(/retard|trop tard|échec|dommage|série|score|bravo|raté|abandon|paresse|aujourd/i);
  expect(await texte(page, '#foc-annonce')).toBe('Bloc terminé il y a 2 h.');
});

// Chaque réglage change seul, puis rechargement : l'enregistrement ne doit pas dépendre d'un autre changement.
for (const [nom, hash, agir, verifier] of [
  ['case « arrêter les ambiances » décochée', '', (p) => p.uncheck('#foc-arret-fin'), async (p) => { await expect(p.locator('#foc-arret-fin')).not.toBeChecked(); }],
  ['carillon activé', '', (p) => p.click('#foc-carillon'), async (p) => { expect(await p.getAttribute('#foc-carillon', 'aria-checked')).toBe('true'); }],
  ['notification activée', '#notif=granted', (p) => p.click('#foc-notification'), async (p) => { expect(await p.getAttribute('#foc-notification', 'aria-checked')).toBe('true'); }],
  ['volume', '', (p) => p.fill('#foc-volume', '0.4'), async (p) => { await expect(p.locator('#foc-volume')).toHaveValue('0.4'); }],
]) {
  test(`réglage seul (${nom}) : conservé au rechargement`, async ({ page }) => {
    await ouvrir(page, { hash });
    await agir(page);
    await recharger(page);
    await verifier(page);
    await aucunEffet(page);
  });
}

test('stockage dont la lecture lève une exception : minuteur au repos, sans erreur', async ({ page }) => {
  const erreurs = suivreErreurs(page);
  await page.addInitScript(() => { Storage.prototype.getItem = function () { throw new DOMException('refusé', 'SecurityError'); }; });
  await ouvrir(page);
  await expect(page.locator('#foc-phase')).toHaveText('Prêt quand vous l’êtes');
  await page.click('#foc-principal');
  await expect(page.locator('#foc-phase')).toContainText('Concentration');
  expect(erreurs).toEqual([]);
});

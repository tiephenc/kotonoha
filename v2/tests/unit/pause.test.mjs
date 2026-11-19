// Pause (écran de pause du Focus) : transitions étude → pause → reprise, prolongation, écourtement, persistance d'une
// pause prolongée, routes, textes. Domaine pur : l'heure est passée en millisecondes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../../src/core/focus.js';
import * as P from '../../src/core/pause.js';
import { TEXTES, VUE_PAUSE, SOUFFLE } from '../../src/ui/pause.js';
import { analyser, hashPour, entreeCourante, SANS_CATALOGUE } from '../../src/ui/app/routeur.js';

const MIN = 60_000, T0 = 1_700_000_000_000;
const base = () => F.creer({ travailMin: 25, pauseMin: 5 });
/** Un bloc de travail terminé à T0 + 25 min. */
const termine = () => { let e = F.demarrer(base(), T0); e = F.synchroniser(e, T0 + 25 * MIN).etat; assert.equal(e.phase, 'wdone'); return e; };

test('entrer : seule la fin d’un bloc de travail lance la pause ; ailleurs, l’état est rendu tel quel', () => {
  const e = termine(), t = T0 + 26 * MIN;
  const b = P.entrer(e, t);
  assert.deepEqual([b.phase, b.totalMs, b.finMs], ['brk', 5 * MIN, t + 5 * MIN]);
  const repos = base();
  assert.equal(P.entrer(repos, t), repos);
  const w = F.demarrer(repos, t);
  assert.equal(P.entrer(w, t + 1), w);
});

test('prolonger une pause en cours : reste et total augmentent de 5 min, rien d’autre ne bouge', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN), t = T0 + 28 * MIN;
  const p = P.prolonger(b, 5, t);
  assert.equal(p.phase, 'brk'); assert.equal(p.totalMs, 10 * MIN); assert.equal(p.finMs, b.finMs + 5 * MIN);
  assert.equal(F.restantMs(p, t), 8 * MIN);
  assert.ok(F.progression(p, t) > 0 && F.progression(p, t) < 1);
  assert.equal(p.travailMin, 25); assert.equal(p.pauseMin, 5, 'les réglages de durée ne changent pas');
});

test('prolonger une pause suspendue : le reste figé augmente, la pause reste suspendue', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN);
  const s = F.pause(b, T0 + 28 * MIN);
  assert.equal(s.resteMs, 3 * MIN);
  const p = P.prolonger(s, 5, T0 + 40 * MIN);
  assert.equal(p.resteMs, 8 * MIN); assert.equal(p.finMs, null); assert.equal(p.totalMs, 10 * MIN);
  assert.equal(P.situation(p), 'suspendue');
});

test('prolonger une pause terminée : une nouvelle pause de 5 min commence ; pause qui vient de finir : même effet', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN);
  const fin = F.synchroniser(b, T0 + 32 * MIN).etat;
  assert.equal(fin.phase, 'bdone');
  const t = T0 + 33 * MIN;
  const p = P.prolonger(fin, 5, t);
  assert.deepEqual([p.phase, p.totalMs, p.finMs], ['brk', 5 * MIN, t + 5 * MIN]);
  // la fin n'avait pas encore été constatée : prolonger la constate puis relance
  const q = P.prolonger(b, 5, T0 + 32 * MIN);
  assert.equal(q.phase, 'brk'); assert.equal(q.finMs, T0 + 37 * MIN);
});

test('prolonger : plafond de 120 min, durées invalides et états sans pause laissés tels quels', () => {
  let e = P.entrer(termine(), T0 + 26 * MIN);
  while (P.peutProlonger(e)) e = P.prolonger(e, 5, T0 + 27 * MIN);
  assert.ok(e.totalMs <= P.PAUSE_MAX_MIN * MIN);
  assert.equal(P.prolonger(e, 5, T0 + 27 * MIN), e);
  const b = P.entrer(termine(), T0 + 26 * MIN);
  for (const m of [0, -3, NaN, 'x', null, undefined]) assert.equal(P.prolonger(b, m, T0 + 27 * MIN), b, String(m));
  const w = termine();
  assert.equal(P.prolonger(w, 5, T0 + 30 * MIN), w);
});

test('reprendreEtude : écourter une pause en cours ou suspendue, ou reprendre après la fin, lance un bloc de travail neuf', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN), t = T0 + 27 * MIN;
  for (const x of [b, F.pause(b, t), F.synchroniser(b, T0 + 40 * MIN).etat, termine()]) {
    const w = P.reprendreEtude(x, t);
    assert.deepEqual([w.phase, w.totalMs, w.finMs, w.resteMs], ['work', 25 * MIN, t + 25 * MIN, null], x.phase);
  }
  const repos = base(), w = F.demarrer(repos, t);
  assert.equal(P.reprendreEtude(repos, t), repos);
  assert.equal(P.reprendreEtude(w, t + 1000), w, 'un bloc de travail en cours n’est pas touché');
});

test('situation : une valeur par état, jamais de score ni de total', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN);
  assert.deepEqual([base(), F.demarrer(base(), T0), termine(), b, F.pause(b, T0 + 27 * MIN), F.synchroniser(b, T0 + 40 * MIN).etat].map(P.situation), ['aucune', 'travail', 'a-lancer', 'en-cours', 'suspendue', 'terminee']);
  assert.equal(P.enPause(b), true); assert.equal(P.enPause(termine()), false);
});

test('persistance : une pause prolongée est relue telle quelle, une durée incohérente reste refusée', () => {
  const b = P.entrer(termine(), T0 + 26 * MIN), p = P.prolonger(b, 5, T0 + 27 * MIN);
  const lu = F.lire(F.serialiser(p), T0 + 28 * MIN);
  assert.equal(lu.statut, 'ok');
  assert.equal(lu.etat.totalMs, 10 * MIN); assert.equal(F.restantMs(lu.etat, T0 + 28 * MIN), 8 * MIN);
  // pause plus courte que le préréglage (nouvelle pause de 3 min depuis « pause terminée ») : acceptée
  assert.equal(F.lire(F.serialiser({ ...b, totalMs: 3 * MIN, finMs: T0 + 40 * MIN }), T0 + 28 * MIN).statut, 'ok');
  for (const totalMs of [1, 90_000, 0, 121 * MIN, -MIN]) assert.equal(F.lire(F.serialiser({ ...b, totalMs }), T0 + 28 * MIN).statut, 'invalide', String(totalMs));
  // un bloc de travail, lui, garde sa durée stricte
  const w = F.demarrer(base(), T0);
  assert.equal(F.lire(F.serialiser({ ...w, totalMs: 20 * MIN }), T0 + 1).statut, 'invalide');
});

test('rechargement pendant la pause : le reste est recalculé sur l’heure de fin ; pause terminée en veille : une seule fin', () => {
  const p = P.prolonger(P.entrer(termine(), T0 + 26 * MIN), 5, T0 + 27 * MIN); // fin à T0 + 36 min
  const a = F.lire(F.serialiser(p), T0 + 30 * MIN);
  assert.equal(P.situation(a.etat), 'en-cours'); assert.equal(F.restantMs(a.etat, T0 + 30 * MIN), 6 * MIN); assert.deepEqual(a.evenements, []);
  const b = F.lire(F.serialiser(p), T0 + 500 * MIN);
  assert.equal(P.situation(b.etat), 'terminee'); assert.equal(b.evenements.length, 1); assert.equal(b.evenements[0].phase, 'brk');
  assert.equal(F.lire(F.serialiser(b.etat), T0 + 501 * MIN).evenements.length, 0, 'la fin n’est constatée qu’une fois');
});

test('routes : #/pause reconnue, indépendante du catalogue, entrée « Focus » courante ; ni sous-route ni variante', () => {
  assert.deepEqual(analyser('#/pause'), { vue: 'pause' });
  assert.deepEqual(analyser('#/pause/'), { vue: 'pause' });
  assert.equal(analyser('#/pause/2').vue, 'introuvable');
  assert.equal(hashPour('pause'), VUE_PAUSE.route);
  assert.equal(entreeCourante(analyser('#/pause')), 'focus');
  assert.ok(SANS_CATALOGUE.includes('pause'));
});

test('textes : sobres, sans score ni reproche, typographie française ; souffle 4 s / 6 s', () => {
  const tout = [...Object.values(TEXTES.statut), ...Object.values(TEXTES.annonce).map((x) => (typeof x === 'function' ? x(5) : x)), ...TEXTES.etirements].join('\n');
  assert.doesNotMatch(tout, /série|score|streak|point|récompense|bravo|félicit|objectif|niveau|trophée|badge|record|cumul/i);
  assert.doesNotMatch(tout, /trop tard|retard|paresse|abandon|échec|dommage|culpab|vous devriez|il faut|raté/i);
  assert.doesNotMatch(tout, / [:;?!]/);
  assert.doesNotMatch(tout, /"|'/);
  assert.deepEqual([SOUFFLE.inspireMs, SOUFFLE.expireMs], [4000, 6000]);
});

test('le composant ne lit jamais Date, ne lance aucun son au montage et ne consigne aucun historique', () => {
  const src = readFileSync(new URL('../../src/ui/pause.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/\bDate\.now\b|new Date\b/.test(src.replace(/\(\) => Date\.now\(\)/, '')));
  assert.ok(!/autoplay/i.test(src));
  assert.equal((src.match(/\.play\(\)/g) || []).length, 1, 'une seule lecture, sur appui d’une ambiance');
  assert.ok(!/localStorage\.setItem|sessionStorage/.test(src), 'la persistance passe par le stockage injecté');
});

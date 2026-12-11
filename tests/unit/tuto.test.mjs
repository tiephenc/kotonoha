// Présentation de premier lancement (src/ui/app/tuto-logique.js, tuto-scene.js) : déclenchement, étapes, réponses, préférences écrites
// (les mêmes que l'ancien écran « Bienvenue »), geste de balayage, effet machine à écrire, dessin de la forêt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ETAPES, NB_ETAPES, SUJET_VU, tutoAttendu, momentDuCiel, texteDeLEtape, voisine, libelleProgression, optionsSession, optionsDepart, optionsRythme,
  reponsesInitiales, ecritures, ecrituresPassage, versPositionnement, geste, visibles, couper,
} from '../../src/ui/app/tuto-logique.js';
import { disque, sapin, collines, ciel, rangee, L, H } from '../../src/ui/app/tuto-scene.js';
import { RYTHMES } from '../../src/ui/app/cadre-logique.js';
import { numeroDe } from '../../src/ui/app/espaces/profil/calculs.js';

const AUJ = numeroDe('2026-12-11');

test('tutoAttendu : premier lancement seulement, comme l’ancien écran ; jamais déjà vue, jamais avec un compte ou des données', () => {
  assert.equal(tutoAttendu({ ops: [], prefs: {}, compte: false }), true);
  assert.equal(tutoAttendu({ ops: [{ type: 'pref', subject: 'affichage.theme' }], prefs: {}, compte: false }), true);
  assert.equal(tutoAttendu({ ops: [], prefs: { [SUJET_VU]: { v: true } }, compte: false }), false);
  assert.equal(tutoAttendu({ ops: [], prefs: { 'profil.bienvenue': { v: 'plus-tard' } }, compte: false }), false);
  assert.equal(tutoAttendu({ ops: [], prefs: {}, compte: true }), false);
  assert.equal(tutoAttendu({ ops: [{ type: 'answer', subject: 'x' }], prefs: {}, compte: false }), false);
  assert.equal(tutoAttendu({ ops: [], prefs: { 'profil.depart': { v: 'n4' } }, compte: false }), false);
});

test('étapes : identifiants uniques, types connus, poses du renard existantes, texte français typographié à l’affichage', async () => {
  const { POSES_RENARD } = await import('../../src/ui/app/art/renard.js');
  assert.equal(new Set(ETAPES.map((e) => e.id)).size, NB_ETAPES);
  assert.equal(ETAPES[0].id, 'bonjour'); assert.equal(ETAPES.at(-1).id, 'fin');
  for (const e of ETAPES) {
    assert.ok(['texte', 'session', 'depart', 'rythme', 'perso', 'compte', 'fin'].includes(e.type), e.id);
    assert.ok(POSES_RENARD.includes(e.pose), `${e.id} : pose ${e.pose}`);
    assert.ok(e.blocs.length >= 1 && e.titre.length > 0, e.id);
    for (const b of e.blocs) { assert.ok(['p', 'li'].includes(b.t)); assert.ok(b.texte.length < 360, `${e.id} : texte trop long pour une boîte`); assert.doesNotMatch(b.texte, /\bnull\b|undefined/); }
  }
  // les trois questions de l’ancien écran et les réglages sont bien là, dans cet ordre
  const types = ETAPES.map((e) => e.type);
  assert.deepEqual(types.filter((t) => ['session', 'depart', 'rythme', 'perso', 'compte'].includes(t)), ['session', 'depart', 'rythme', 'perso', 'compte']);
  // aucun promesse de score, aucune série ni XP
  const tout = ETAPES.map(texteDeLEtape).join(' ');
  assert.doesNotMatch(tout, /\bXP\b|\bstreak\b|\bsérie de \d/i);
  assert.match(texteDeLEtape(ETAPES.find((e) => e.id === 'but')), /aucun score/);
  // vouvoiement : pas de tutoiement
  assert.doesNotMatch(tout, /\b(tu|toi|ton|ta|tes|ton|t’es)\b/i);
});

test('voisine, libellé de progression, moment du ciel', () => {
  assert.equal(voisine(0, -1), 0); assert.equal(voisine(NB_ETAPES - 1, 1), NB_ETAPES - 1); assert.equal(voisine(3, 1), 4);
  assert.equal(libelleProgression(2, 9), '3 sur 9');
  assert.deepEqual([2, 6, 12, 19, 23].map(momentDuCiel), ['nuit', 'aube', 'jour', 'crepuscule', 'nuit']);
});

test('réponses de départ : premier lancement (test, session habituelle, rythme régulier) et relecture (valeurs actuelles)', () => {
  const r = reponsesInitiales({ prefs: {}, aujourdhui: AUJ, relecture: false });
  assert.equal(r.depart, 'test'); assert.equal(r.rythme, 30); assert.match(r.session, /^\d{4}-\d{2}-01$|^\d{4}-\d{2}-\d{2}$|^libre$/);
  const rel = reponsesInitiales({ prefs: { 'profil.examen': { v: '2027-07-04' }, 'profil.depart': { v: 'n4' }, 'seance.duree': { v: 60 } }, aujourdhui: AUJ, relecture: true });
  assert.deepEqual(rel, { session: '2027-07-04', depart: 'n4', rythme: 60 });
  const vide = reponsesInitiales({ prefs: {}, aujourdhui: AUJ, relecture: true });
  assert.deepEqual(vide, { session: 'libre', depart: 'garder', rythme: 30 });
});

test('options des questions : sessions (la déjà choisie reste proposée), départ (test, niveaux, garder), rythmes de l’ancien écran', () => {
  const s = optionsSession(AUJ);
  assert.equal(s.at(-1).valeur, 'libre'); assert.ok(s.length >= 3);
  assert.ok(s.slice(0, -1).every((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.valeur)));
  const avec = optionsSession(AUJ, '2026-07-05');
  assert.equal(avec[0].valeur, '2026-07-05'); assert.match(avec[0].titre, /passée/);
  const niv = [{ lv: 'N5', title: 'Premiers pas', n: 12, goal: 'Se débrouiller.' }, { lv: 'N4', title: 'Bases', n: 1, goal: 'Aller plus loin.' }];
  const d = optionsDepart(niv);
  assert.deepEqual(d.map((o) => o.valeur), ['test', 'n5', 'n4']);
  assert.match(d[2].detail, /^1 leçon\./);
  assert.equal(optionsDepart(niv, { relecture: true, courant: null }).at(-1).valeur, 'garder');
  assert.equal(optionsDepart(niv, { relecture: true, courant: 'n5' }).at(-1).valeur, 'n4');
  assert.deepEqual(optionsRythme().map((o) => o.valeur), RYTHMES.map((r) => String(r.minutes)));
});

test('écritures : premier lancement = exactement les préférences de l’ancien écran ; test de positionnement = pas de profil.depart', () => {
  const sess = '2027-07-04';
  assert.deepEqual(ecritures({ session: sess, depart: 'n4', rythme: 60 }, { prefs: {}, relecture: false }),
    [['profil.examen', sess], ['profil.depart', 'n4'], ['seance.duree', 60], ['profil.bienvenue', true], [SUJET_VU, true]]);
  assert.deepEqual(ecritures({ session: 'libre', depart: 'test', rythme: 30 }, { prefs: {}, relecture: false }),
    [['seance.duree', 30], ['profil.bienvenue', true], [SUJET_VU, true]]);
  assert.equal(versPositionnement({ depart: 'test' }), true); assert.equal(versPositionnement({ depart: 'n5' }), false);
  assert.deepEqual(ecritures({ session: sess, depart: 'garder', rythme: 15 }, { prefs: {}, relecture: false }).map((x) => x[0]), ['profil.examen', 'seance.duree', 'profil.bienvenue', SUJET_VU]);
});

test('écritures en relecture : seulement ce qui change ; date retirée si « pas de date » ; rien d’écrit en double', () => {
  const prefs = { 'profil.examen': { v: '2027-07-04' }, 'profil.depart': { v: 'n4' }, 'seance.duree': { v: 30 }, 'profil.bienvenue': { v: true }, [SUJET_VU]: { v: true } };
  assert.deepEqual(ecritures({ session: '2027-07-04', depart: 'n4', rythme: 30 }, { prefs, relecture: true }), []);
  assert.deepEqual(ecritures({ session: 'libre', depart: 'n3', rythme: 60 }, { prefs, relecture: true }),
    [['profil.examen', null], ['profil.depart', 'n3'], ['seance.duree', 60]]);
  assert.deepEqual(ecritures({ session: 'libre', depart: 'garder', rythme: 30 }, { prefs: { ...prefs, 'profil.examen': undefined }, relecture: true }), []);
});

test('passer : le premier lancement ne se rouvre plus (profil.bienvenue « plus-tard », tuto.vu) ; en relecture, rien de plus', () => {
  assert.deepEqual(ecrituresPassage({ prefs: {}, relecture: false }), [['profil.bienvenue', 'plus-tard'], [SUJET_VU, true]]);
  assert.deepEqual(ecrituresPassage({ prefs: { 'profil.bienvenue': { v: true }, [SUJET_VU]: { v: true } }, relecture: true }), []);
  assert.equal(tutoAttendu({ ops: [{ type: 'pref', subject: 'profil.bienvenue' }], prefs: { 'profil.bienvenue': { v: 'plus-tard' } }, compte: false }), false);
});

test('geste : balayage franc, court et horizontal seulement', () => {
  assert.equal(geste(-90, 10, 200), 'suivant'); assert.equal(geste(90, -10, 200), 'precedent');
  assert.equal(geste(-30, 0, 100), null);            // trop court
  assert.equal(geste(-90, 80, 200), null);           // en diagonale (défilement)
  assert.equal(geste(-90, 5, 1500), null);           // trop lent (appui long)
});

test('machine à écrire : caractères visibles bornés, texte coupé sans rien perdre', () => {
  assert.equal(visibles(0, 100), 0); assert.equal(visibles(500, 100, 70), 35); assert.equal(visibles(60_000, 100), 100); assert.equal(visibles(-5, 10), 0);
  const [a, b] = couper('Bonjour', 3); assert.equal(a + b, 'Bonjour'); assert.equal(a, 'Bon');
});

test('forêt en pixel art : géométrie sur la grille, formes stables, aucune valeur invalide', () => {
  assert.equal(`${L}x${H}`, '280x120');
  const d = disque(10, 10, 3); assert.match(d, /^M/); assert.doesNotMatch(d, /NaN|undefined/);
  const s = sapin(50, 90, 5); assert.ok(s.clair.length > 0 && s.sombre.length > 0 && s.tronc.length > 0); assert.doesNotMatch(s.clair + s.sombre + s.tronc, /NaN/);
  assert.equal(collines(70, 9, 1.3), collines(70, 9, 1.3));
  assert.match(ciel(), /class="ciel c0"/); assert.match(ciel(), /class="ciel c4"/);
  const a = rangee(11, 20), b = rangee(11, 20); assert.deepEqual(a, b);
  assert.ok(rangee(23, 17, { degage: 26 }).every((x) => Math.abs(x.x - L / 2) >= 26));
});

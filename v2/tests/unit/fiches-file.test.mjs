// Lot B+D1 : file du jour et séances personnalisées comme Anki (compteurs, limites par paquet, apprentissage en minutes et
// « apprendre en avance », sœurs, suspendues et enfouies, mélange), déterministes et sans horloge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileDuJour, seancePersonnalisee, intercaler, cartesNatives } from '../../src/core/fiches/index.js';
import { contexteJour, etatInitial } from '../../src/core/planif/index.js';
import { derive } from '../../src/core/derive.js';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';

const JOUR = { heureDebut: 4, decalageMinutes: 60 };
const NOW = Date.UTC(2026, 10, 20, 12), MIN = 60_000, DAY = 864e5;
const AUJ = contexteJour(NOW, JOUR).jour;

/** Carte unifiée minimale (forme de core/fiches/cartes.js). */
function carte(sujet, o = {}) {
  const genre = o.genre ?? 'nouvelle';
  const type = o.type ?? (genre === 'nouvelle' ? 'nouvelle' : genre === 'revision' ? 'revision' : 'apprentissage');
  const etat = { ...etatInitial(sujet), type, intervalle: o.ivl ?? 0, repetitions: o.reps ?? 0, oublis: o.lapses ?? 0, echeance: o.echeance ?? null, echeanceJour: o.echeanceJour ?? null, memoire: o.memoire ?? null, facilite: o.ease ?? 0 };
  const paquet = o.paquet ?? 'fiches';
  return {
    sujet, source: o.source ?? 'natif', paquet, paquetNom: o.paquetNom ?? 'Fiches', paquets: o.paquets ?? [paquet], soeur: o.soeur ?? sujet, etiquettes: o.etiquettes ?? [],
    type: o.typeFiche ?? 'vocabulaire', facette: o.facette ?? 'V-SEN', niveau: o.niveau ?? 'N5', lecon: o.lecon ?? 1, etat, genre, intrajour: o.intrajour ?? (genre === 'apprentissage'),
    echeance: etat.echeance, echeanceJour: etat.echeanceJour, autorite: 'fiches', options: null,
    limites: o.limites ?? [{ paquet, nouvelles: 20, revisions: 200 }], suspendue: !!o.suspendue, enfouieJour: o.enfouieJour ?? null, drapeau: o.drapeau ?? 0,
    position: o.position ?? 0, texte: o.texte ?? '', historique: o.historique ?? [],
  };
}
const rev = (s, j, o = {}) => carte(s, { genre: 'revision', echeanceJour: j, echeance: 0, ivl: 5, ...o });
const appr = (s, t, o = {}) => carte(s, { genre: 'apprentissage', echeance: t, echeanceJour: contexteJour(t, JOUR).jour, ...o });
const neuve = (s, p, o = {}) => carte(s, { position: p, ...o });
const sujets = (f) => f.file.map((x) => x.sujet);

test('compteurs et ordre : apprentissage dû d’abord (par échéance), révisions par échéance, nouvelles par position', () => {
  const c = [neuve('n2', 2), rev('r-hier', AUJ - 1), appr('a2', NOW - 2 * MIN), neuve('n1', 1), rev('r-auj', AUJ), appr('a1', NOW - 5 * MIN), rev('r-demain', AUJ + 1)];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres' });
  assert.deepEqual(f.compteurs, { nouvelles: 2, apprentissage: 2, aRevoir: 2 });
  assert.deepEqual(sujets(f), ['a1', 'a2', 'r-hier', 'r-auj', 'n1', 'n2']);
  assert.equal(f.jour, AUJ);
  assert.deepEqual(sujets(fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'avant' })), ['a1', 'a2', 'n1', 'n2', 'r-hier', 'r-auj']);
  // mêlées (défaut d'Anki) : nouvelles réparties régulièrement parmi les révisions
  assert.deepEqual(intercaler(['r1', 'r2', 'r3', 'r4'], ['n1', 'n2']), ['r1', 'n1', 'r2', 'n2', 'r3', 'r4']);
  assert.deepEqual(intercaler(['r1', 'r2', 'r3', 'r4', 'r5'], ['n1']), ['r1', 'r2', 'n1', 'r3', 'r4', 'r5']);
  assert.deepEqual(intercaler([], ['n1']), ['n1']); assert.deepEqual(intercaler(['r1'], []), ['r1']);
  assert.deepEqual(sujets(fileDuJour(c, { maintenant: NOW, jour: JOUR })).length, 6);
});

test('apprendre en avance (20 min comme Anki) : compté et proposé en fin de file ; au-delà, attendu plus tard dans la journée', () => {
  const c = [appr('dans10', NOW + 10 * MIN), appr('dans30', NOW + 30 * MIN), appr('du', NOW - MIN), rev('r', AUJ)];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR });
  assert.deepEqual(sujets(f), ['du', 'r', 'dans10'], 'en avance : après tout le reste');
  assert.equal(f.compteurs.apprentissage, 2);
  assert.equal(f.prochainApprentissage, NOW + 30 * MIN);
  assert.deepEqual(sujets(fileDuJour(c, { maintenant: NOW, jour: JOUR, apprendreEnAvance: 0 })), ['du', 'r']);
  // apprentissage au jour (file 3 d'Anki) : avec les révisions, et compté dans la limite de révisions
  const j3 = carte('j3', { genre: 'apprentissage', intrajour: false, echeanceJour: AUJ, echeance: 0 });
  const g = fileDuJour([j3, rev('r', AUJ)], { maintenant: NOW, jour: JOUR });
  assert.deepEqual(g.compteurs, { nouvelles: 0, apprentissage: 1, aRevoir: 1 });
});

test('limites par paquet : nouvelles et révisions du jour, déjà faites déduites ; nouvelles aussi bornées par les révisions (v3)', () => {
  const L = (n, r) => [{ paquet: 'p', nouvelles: n, revisions: r }];
  const c = [...[1, 2, 3, 4].map((i) => neuve(`n${i}`, i, { paquet: 'p', limites: L(2, 3) })), ...[1, 2].map((i) => rev(`r${i}`, AUJ - i, { paquet: 'p', limites: L(2, 3) }))];
  let f = fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres' });
  assert.deepEqual(f.compteurs, { nouvelles: 1, apprentissage: 0, aRevoir: 2 }, '3 révisions au plus : 2 révisions + 1 nouvelle');
  assert.equal(f.exclues.limite, 3);
  // déjà fait aujourd'hui : une nouvelle introduite (avant = nouvelle) et une révision
  const fait = [{ t: NOW - 3600_000, g: 3, type: 0, ivl: -600, lastIvl: 0, ms: 2000, avant: 'nouvelle', source: 'kotonoha' }, { t: NOW - 3500_000, g: 3, type: 1, ivl: 9, lastIvl: 5, ms: 1000, avant: 'revision', source: 'kotonoha' }];
  const c2 = [...c, carte('x', { genre: 'revision', echeanceJour: AUJ + 9, paquet: 'p', limites: L(2, 3), historique: fait })];
  f = fileDuJour(c2, { maintenant: NOW, jour: JOUR, melange: 'apres', enfouirSoeurs: false });
  assert.deepEqual(f.compteurs, { nouvelles: 0, apprentissage: 0, aRevoir: 2 });
  // étude personnalisée : augmenter les limites d'aujourd'hui
  f = fileDuJour(c2, { maintenant: NOW, jour: JOUR, nouvellesEnPlus: 5, revisionsEnPlus: 5 });
  assert.deepEqual(f.compteurs, { nouvelles: 4, apprentissage: 0, aRevoir: 2 });
  // chaîne de limites (parent `fiches`, famille `fiches.kanji`) : la plus restrictive s'applique
  const ch = [{ paquet: 'fiches', nouvelles: 5, revisions: 200 }, { paquet: 'fiches.kanji', nouvelles: 1, revisions: 200 }];
  const k = [neuve('k1', 1, { paquet: 'fiches.kanji', paquets: ['fiches', 'fiches.kanji'], limites: ch }), neuve('k2', 2, { paquet: 'fiches.kanji', paquets: ['fiches', 'fiches.kanji'], limites: ch }), neuve('v1', 3, { limites: [ch[0]] })];
  assert.deepEqual(sujets(fileDuJour(k, { maintenant: NOW, jour: JOUR })), ['k1', 'v1']);
  // l'apprentissage en minutes n'est jamais limité
  const a = [1, 2, 3, 4, 5].map((i) => appr(`a${i}`, NOW - i * MIN, { paquet: 'p', limites: L(0, 0) }));
  assert.equal(fileDuJour(a, { maintenant: NOW, jour: JOUR }).compteurs.apprentissage, 5);
});

test('limites importées d’Anki : chaque paquet garde les siennes (paquet A : 1 nouvelle, paquet B : 3)', () => {
  const A = [{ paquet: 'anki:x#1', nouvelles: 1, revisions: 200 }], B = [{ paquet: 'anki:x#2', nouvelles: 3, revisions: 200 }];
  const c = [...[1, 2, 3].map((i) => neuve(`a${i}`, i, { source: 'anki', paquet: 'anki:x#1', limites: A })), ...[1, 2, 3, 4].map((i) => neuve(`b${i}`, i, { source: 'anki', paquet: 'anki:x#2', limites: B }))];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR });
  assert.equal(f.file.filter((x) => x.sujet.startsWith('a')).length, 1); assert.equal(f.file.filter((x) => x.sujet.startsWith('b')).length, 3);
  assert.equal(fileDuJour(c, { maintenant: NOW, jour: JOUR, paquet: 'anki:x#2' }).compteurs.nouvelles, 3, 'file d’un seul paquet');
});

test('sœurs : une sœur étudiée aujourd’hui enfouit nouvelles et révisions ; une seule carte par fratrie ; jamais l’apprentissage', () => {
  const vue = [{ t: NOW - 3600_000, g: 3, type: 1, ivl: 9, lastIvl: 5, ms: null, avant: 'revision', source: 'kotonoha' }];
  const c = [
    carte('m#SEN', { genre: 'revision', echeanceJour: AUJ + 5, soeur: 'm', historique: vue }), rev('m#LEC', AUJ, { soeur: 'm' }), neuve('m#FOR', 1, { soeur: 'm' }),
    appr('m#X', NOW - MIN, { soeur: 'm' }),
    rev('k#1', AUJ, { soeur: 'k' }), neuve('k#2', 2, { soeur: 'k' }), neuve('z', 3),
  ];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres' });
  assert.deepEqual(sujets(f), ['m#X', 'k#1', 'z']);
  assert.equal(f.exclues.soeurs, 3);
  const sans = fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres', enfouirSoeurs: false });
  assert.deepEqual(sujets(sans), ['m#X', 'm#LEC', 'k#1', 'm#FOR', 'k#2', 'z']);
});

test('suspendues et enfouies exclues ; résultat déterministe, indépendant de l’ordre d’entrée', () => {
  const c = [rev('s', AUJ, { suspendue: true }), rev('e', AUJ, { enfouieJour: AUJ }), rev('e-hier', AUJ, { enfouieJour: AUJ - 1 }), ...[1, 2, 3, 4, 5, 6].map((i) => rev(`r${i}`, AUJ))];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR });
  assert.ok(!sujets(f).includes('s') && !sujets(f).includes('e') && sujets(f).includes('e-hier'));
  assert.deepEqual(f.exclues, { suspendues: 1, enfouies: 1, soeurs: 0, limite: 0 });
  assert.deepEqual(sujets(fileDuJour([...c].reverse(), { maintenant: NOW, jour: JOUR })), sujets(f));
  assert.throws(() => fileDuJour(c, {}), /instant manquant/);
  // le jour d'Anki commence à 4 h : à 3 h du matin, c'est encore la veille
  const nuit = Date.UTC(2026, 10, 21, 2); // 3 h à Paris
  assert.equal(fileDuJour(c, { maintenant: nuit, jour: JOUR }).jour, AUJ);
});

test('séances personnalisées : réviser en avance, oubliées récemment, nouvelles en plus, filtre (paquet, étiquette, facette, niveau, drapeau, état), recherche', () => {
  const oubli = [{ t: NOW - 2 * DAY, g: 1, type: 1, ivl: -600, lastIvl: 5, ms: null, avant: 'revision', source: 'kotonoha' }];
  const c = [
    rev('demain', AUJ + 1, { texte: 'aller' }), rev('dans3', AUJ + 3), rev('dans9', AUJ + 9), rev('due', AUJ, { drapeau: 2, etiquettes: ['verbe'] }),
    carte('oubliee', { genre: 'revision', echeanceJour: AUJ + 2, historique: oubli }), neuve('n1', 1, { facette: 'K-SEN', niveau: 'N4' }), neuve('n2', 2), rev('susp', AUJ + 1, { suspendue: true }),
  ];
  const k = { maintenant: NOW, jour: JOUR };
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'avance', jours: 3 })), ['demain', 'oubliee', 'dans3']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'oubliees', jours: 3 })), ['oubliee']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'oubliees', jours: 1 })), []);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'nouvelles', nombre: 1 })), ['n1']);
  assert.equal(seancePersonnalisee(c, { ...k, mode: 'nouvelles', nombre: 1 }).total, 2);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, filtre: { drapeau: 2 } })), ['due']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, filtre: { etiquettes: ['VERBE'] } })), ['due']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'toutes', filtre: { facette: 'K-SEN', niveau: 'N4' } })), ['n1']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, filtre: { etat: 'due' } })), ['due']);
  assert.deepEqual(sujets(seancePersonnalisee(c, { ...k, mode: 'toutes', requete: 'aller' })), ['demain']);
  assert.ok(!sujets(seancePersonnalisee(c, { ...k, mode: 'toutes' })).includes('susp'), 'suspendue exclue');
  assert.throws(() => seancePersonnalisee(c, { ...k, mode: 'inconnu' }), /mode de séance inconnu/);
});

test('parcours réel (fiches natives) : nouvelle → Correct → étape de 10 min, proposée en avance ; Correct encore → diplômée', () => {
  const dev = newId('dev', undefined, NOW);
  let n = 0; const op = (s, p, t) => makeOp({ type: 'answer', subject: s, payload: p, dev, hlc: [t, n++], t });
  const fiches = [{ id: 'f1', type: 'vocabulaire', element: 'vocab:l1-0', loc: 'x', lecon: 1, niveau: 'N5', facette: 'V-SEN', sujet: 'kf:vocab:l1-0#V-SEN', recto: { invite: 'q', lignes: [] }, verso: { lignes: [] } },
    { id: 'f2', type: 'vocabulaire', element: 'vocab:l1-1', loc: 'y', lecon: 1, niveau: 'N5', facette: 'V-SEN', sujet: 'kf:vocab:l1-1#V-SEN', recto: { invite: 'q', lignes: [] }, verso: { lignes: [] } }];
  const k = { fuseau: 60, dayOf: (t) => contexteJour(t, { heureDebut: 0, decalageMinutes: 60 }).jour };
  let ops = [];
  let f = fileDuJour(cartesNatives(fiches, derive(ops), k), { maintenant: NOW, jour: JOUR });
  assert.deepEqual(f.compteurs, { nouvelles: 2, apprentissage: 0, aRevoir: 0 });
  ops = [op(fiches[0].sujet, { ok: true, g: 3, ms: 1500 }, NOW)];
  f = fileDuJour(cartesNatives(fiches, derive(ops), k), { maintenant: NOW + 1000, jour: JOUR });
  assert.deepEqual(f.compteurs, { nouvelles: 1, apprentissage: 1, aRevoir: 0 }, 'étape de 10 min : dans la limite d’apprentissage en avance');
  assert.deepEqual(sujets(f), [fiches[1].sujet, fiches[0].sujet]);
  ops.push(op(fiches[0].sujet, { ok: true, g: 3 }, NOW + 11 * MIN));
  const c = cartesNatives(fiches, derive(ops), k).find((x) => x.sujet === fiches[0].sujet);
  assert.equal(c.genre, 'revision'); assert.ok(c.echeanceJour > AUJ, 'diplômée : révision un autre jour');
});

test('limite du paquet parent partagée entre familles : les nouvelles vues ailleurs aujourd’hui sont déduites quand on étudie une famille (Anki v3)', () => {
  // `fiches` : 2 nouvelles par jour pour toutes les familles ; une nouvelle de Vocabulaire déjà introduite aujourd'hui.
  const ch = (fam) => [{ paquet: 'fiches', nouvelles: 2, revisions: 200 }, { paquet: fam, nouvelles: 20, revisions: 200 }];
  const vue = [{ t: NOW - 3600_000, g: 3, type: 0, ivl: -600, lastIvl: 0, ms: 2000, avant: 'nouvelle', source: 'kotonoha' }];
  const fam = (s, f, p, o = {}) => neuve(s, p, { paquet: f, paquets: ['fiches', f], limites: ch(f), ...o });
  const c = [
    fam('v-vu', 'fiches.vocabulaire', 1, { genre: 'apprentissage', intrajour: true, echeance: NOW + 600 * MIN, echeanceJour: AUJ, historique: vue }),
    fam('k1', 'fiches.kanji', 1), fam('k2', 'fiches.kanji', 2), fam('k3', 'fiches.kanji', 3),
  ];
  const f = fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres', paquet: 'fiches.kanji' });
  assert.deepEqual(sujets(f), ['k1'], 'une seule nouvelle restante sur la limite commune de 2');
  assert.equal(f.compteurs.nouvelles, 1);
  assert.equal(fileDuJour(c, { maintenant: NOW, jour: JOUR, melange: 'apres' }).compteurs.nouvelles, 1, 'même reste vu depuis le parent');
});

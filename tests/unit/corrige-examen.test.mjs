// Corrigé enrichi de l'examen d'entraînement : tri, ordre, explication, point de grammaire, types d'erreur, fiche, reprise (domaine pur).
import test from 'node:test';
import assert from 'node:assert/strict';
import { retirerFurigana, mediane, classerQuestions, differenceOrdre, explicationCiteChoix, pointDeOrdonner, pointsDeLecon, sectionPour,
  typeErreur, ficheErreurs, regrouperParModule, serieReprise, facetteDe, MAX_PRIORITES, MAX_REPRISE } from '../../src/core/corrige-examen.js';

const q = (id, extra = {}) => ({ id, lecon: 1, source: 'quiz', question: 'Q', options: ['a', 'b'], reponse: 0, explication: '', ...extra });
const rec = (state, ev) => ({ state, history: ev.map((e) => (typeof e === 'string' ? { ev: e } : e)) });

test('retirerFurigana et médiane', () => {
  assert.equal(retirerFurigana('書{か}きます'), '書きます');
  assert.equal(retirerFurigana(undefined), '');
  assert.equal(mediane([]), null);
  assert.equal(mediane([3, 1, 2]), 2);
  assert.equal(mediane([1, 2, 3, 4]), 2.5);
});

test('tri : manquées, puis justes lentes (> 1,5 × médiane), puis justes ; l’ordre de l’épreuve est gardé dans chaque groupe', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => q(id));
  const justes = new Map([['a', true], ['b', false], ['c', true], ['d', true], ['e', false], ['f', true]]);
  const durees = new Map([['a', 1000], ['b', 1000], ['c', 5000], ['d', 1000], ['e', 1000], ['f', 1000]]); // médiane 1000 : seuil 1500
  const r = classerQuestions(items, { justes, durees });
  assert.deepEqual(r.map((e) => `${e.q.id}:${e.statut}`), ['b:manquee', 'e:manquee', 'c:lente', 'a:juste', 'd:juste', 'f:juste']);
});

test('tri : exactement 1,5 × la médiane n’est pas lent ; moins de trois durées : aucune lenteur', () => {
  const items = ['a', 'b', 'c'].map((id) => q(id));
  const justes = new Map(items.map((i) => [i.id, true]));
  assert.deepEqual(classerQuestions(items, { justes, durees: new Map([['a', 1000], ['b', 1000], ['c', 1500]]) }).map((e) => e.statut), ['juste', 'juste', 'juste']);
  assert.deepEqual(classerQuestions(items, { justes, durees: new Map([['a', 1000], ['b', 90000]]) }).map((e) => e.statut), ['juste', 'juste', 'juste']);
  assert.deepEqual(classerQuestions(items, { justes }).map((e) => e.statut), ['juste', 'juste', 'juste']);
});

test('ordre : segments mal placés, par rapport à l’ordre d’origine ou à la variante la plus proche', () => {
  const seg = ['A', 'B', 'C', 'D'];
  const d = differenceOrdre(seg, [], ['A', 'C', 'B', 'D']);
  assert.deepEqual(d.donnee.map((x) => x.malPlace), [false, true, true, false]);
  assert.equal(d.nbMalPlaces, 2);
  assert.deepEqual(d.juste, seg);
  // une variante acceptée est plus proche : seul le dernier segment est faux par rapport à elle
  const v = differenceOrdre(seg, [['A', 'C', 'B', 'D']], ['A', 'C', 'D', 'B']);
  assert.deepEqual(v.donnee.map((x) => x.malPlace), [false, false, true, true]);
  assert.equal(v.nbMalPlaces, 2);
});

test('explication qui mentionne le choix : furigana retirés, choix d’un caractère seulement cité', () => {
  assert.equal(explicationCiteChoix('Groupe 1 : 「書{か}けます」 est la forme potentielle.', '書{か}けます'), true);
  assert.equal(explicationCiteChoix('Groupe 1 : 「書けます」 est la forme potentielle.', '書{か}けます'), true);
  assert.equal(explicationCiteChoix('Groupe 1 : く → き ＋ ます.', '書{か}けます'), false);
  assert.equal(explicationCiteChoix('La particule est が ici.', 'が'), false);
  assert.equal(explicationCiteChoix('On dit 「が」 ici.', 'が'), true);
  assert.equal(explicationCiteChoix('', 'a'), false);
  assert.equal(explicationCiteChoix('x', ''), false);
});

const lecon = {
  grammaire: [
    { motif: '〜ます', sens: 'forme polie', explication: 'Groupe 1 : u → i.', exemples: [{ loc: 'e1', jp: '書{か}きます。', fr: 'J’écris.' }, { loc: 'e2', jp: '食{た}べます。', fr: 'Je mange.' }, { loc: 'e3', jp: '行{い}きます。', fr: 'Je vais.' }] },
    { motif: '〜ません', sens: 'négation polie', explication: '', exemples: [{ loc: 'e4', jp: '書{か}きません。', fr: 'Je n’écris pas.' }] },
  ],
  ordonner: [{ loc: 'o1', exemple: 'e2' }, { loc: 'o2', exemple: null }, { loc: 'o3', exemple: 'inconnu' }, { loc: 'o4', exemple: 'e4' }],
};

test('point d’un item « ordonner » : exemple → grammaire ; jamais deviné pour un QCM ni sans lien dans les données', () => {
  const p = pointDeOrdonner(lecon, { id: 'o1', type: 'ordonner' });
  assert.equal(p.motif, '〜ます'); assert.equal(p.sens, 'forme polie'); assert.equal(p.explication, 'Groupe 1 : u → i.');
  assert.deepEqual(p.exemples.map((e) => e.jp), ['書{か}きます。', '行{い}きます。'], 'deux exemples, hors celui de la question');
  assert.equal(pointDeOrdonner(lecon, { id: 'o2', type: 'ordonner' }), null);
  assert.equal(pointDeOrdonner(lecon, { id: 'o3', type: 'ordonner' }), null);
  assert.equal(pointDeOrdonner(lecon, { id: 'absent', type: 'ordonner' }), null);
  assert.equal(pointDeOrdonner(lecon, { id: 'o1' }), null, 'un QCM n’est jamais rattaché à un point');
  assert.equal(pointDeOrdonner(null, { id: 'o1', type: 'ordonner' }), null);
  // un seul exemple dans le point : on le montre faute d’autre
  assert.deepEqual(pointDeOrdonner(lecon, { id: 'o4', type: 'ordonner' }).exemples.map((e) => e.propre), [true]);
});

test('points d’une leçon : motif et sens ; données brutes (pat, mean, expl) acceptées', () => {
  assert.deepEqual(pointsDeLecon(lecon).map((p) => p.motif), ['〜ます', '〜ません']);
  assert.deepEqual(pointsDeLecon({ grammaire: [{ pat: 'P', mean: 'M', expl: 'E', exemples: [] }] }), [{ motif: 'P', sens: 'M', explication: 'E' }]);
  assert.deepEqual(pointsDeLecon(null), []);
});

test('section de la leçon où revoir', () => {
  const tout = ['grammar', 'reading', 'listen', 'quiz'];
  assert.equal(sectionPour({ type: 'ordonner' }, tout), 'grammar');
  assert.equal(sectionPour({ source: 'lecture' }, tout), 'reading');
  assert.equal(sectionPour({ source: 'ecoute' }, tout), 'listen');
  assert.equal(sectionPour({ source: 'quiz' }, tout), 'grammar');
  assert.equal(sectionPour({ source: 'quiz' }, ['quiz']), 'quiz');
  assert.equal(sectionPour({ source: 'lecture' }, ['grammar']), null);
  assert.equal(sectionPour({ source: 'quiz' }, []), null);
});

test('types d’erreur : oubli après acquis, récidive, jamais retenu, hésitation, erreur isolée', () => {
  // passée M3 puis échec : état MF
  assert.equal(typeErreur(rec('MF', [{ ev: 'entree', state: 'M2' }, { ev: 'reussite', state: 'M3' }, { ev: 'echec', state: 'MF' }]), { juste: false }), 'oubli');
  // deux échecs consécutifs en MF : retour en M2 mais l’histoire garde M3 : toujours un oubli
  assert.equal(typeErreur(rec('M2', [{ ev: 'reussite', state: 'M3' }, { ev: 'echec', state: 'MF' }, { ev: 'echec', state: 'M2' }]), { juste: false }), 'oubli');
  // deux échecs sans être passée M3 : récidive
  assert.equal(typeErreur(rec('M0', ['echec-avant', 'echec-avant']), { juste: false }), 'recidive');
  assert.equal(typeErreur(rec('M2', [{ ev: 'entree', state: 'M2' }, { ev: 'echec', state: 'M2' }, { ev: 'echec', state: 'M2' }]), { juste: false }), 'recidive');
  // jamais entrée en révision, un seul échec ; ou aucune facette
  assert.equal(typeErreur(rec('M0', ['echec-avant']), { juste: false }), 'jamais');
  assert.equal(typeErreur(undefined, { juste: false }), 'jamais');
  // entrée en M2 puis un échec : erreur isolée
  assert.equal(typeErreur(rec('M2', [{ ev: 'entree', state: 'M2' }, { ev: 'echec', state: 'M2' }]), { juste: false }), 'isolee');
  // juste mais lent / juste et rapide
  assert.equal(typeErreur(rec('M2', []), { juste: true, lent: true }), 'hesitation');
  assert.equal(typeErreur(rec('M2', []), { juste: true }), null);
});

test('facette d’une question : lue dans l’état de consolidation, sans exception', () => {
  const facets = { 'kf:quiz~1#G-COMP': { state: 'M2' } };
  assert.equal(facetteDe(facets, { element: 'quiz~1', facette: 'G-COMP' }).state, 'M2');
  assert.equal(facetteDe(facets, { element: 'autre', facette: 'G-COMP' }), undefined);
  assert.equal(facetteDe(facets, { element: 'x', facette: 'INCONNUE' }), undefined);
  assert.equal(facetteDe(facets, { id: 'sans-facette' }), undefined);
});

test('regroupement par module puis leçon, ordonné', () => {
  const e = (lecon) => ({ q: { lecon } });
  const g = regrouperParModule([e(30), e(2), e(31), e(2), e(99)], (n) => (n < 10 ? 0 : n < 50 ? 1 : undefined));
  assert.deepEqual(g.map((x) => [x.module, x.lecons.map((l) => [l.lecon, l.entrees.length])]), [[0, [[2, 2]]], [1, [[30, 1], [31, 1]]], [undefined, [[99, 1]]]]);
});

test('fiche d’erreurs : absente sans question manquée ; priorités (oubli ou récidive, jamais retenu, hésitation), 3 au plus, une par leçon', () => {
  const justes = new Map();
  const items = [];
  const ajout = (id, lecon, ok, extra = {}) => { items.push(q(id, { lecon, element: id, facette: 'G-COMP', ...extra })); justes.set(id, ok); };
  ajout('ok', 1, true);
  assert.equal(ficheErreurs(classerQuestions(items, { justes }), {}), null);

  ajout('jam', 2, false);   // jamais retenu
  ajout('oub', 3, false);   // oubli
  ajout('rec', 4, false);   // récidive
  ajout('iso', 5, false);   // isolée : jamais une priorité
  ajout('lent', 6, true);   // hésitation
  ajout('jam2', 2, false);  // même leçon que « jam » : une seule priorité par leçon
  const facets = {
    'kf:jam#G-COMP': rec('M0', ['echec-avant']), 'kf:jam2#G-COMP': rec('M0', ['echec-avant']),
    'kf:oub#G-COMP': rec('MF', [{ ev: 'reussite', state: 'M3' }, { ev: 'echec', state: 'MF' }]),
    'kf:rec#G-COMP': rec('M2', [{ ev: 'entree', state: 'M2' }, { ev: 'echec', state: 'M2' }, { ev: 'echec', state: 'M2' }]),
    'kf:iso#G-COMP': rec('M2', [{ ev: 'entree', state: 'M2' }, { ev: 'echec', state: 'M2' }]),
  };
  const durees = new Map([['ok', 1000], ['jam', 1000], ['oub', 1000], ['rec', 1000], ['iso', 1000], ['lent', 9000], ['jam2', 1000]]);
  const f = ficheErreurs(classerQuestions(items, { justes, durees }), { facets, moduleDe: (n) => (n < 4 ? 0 : 1) });
  assert.equal(f.manquees, 5);
  assert.deepEqual(f.types.map((t) => [t.cle, t.n]), [['oubli', 1], ['recidive', 1], ['jamais', 2], ['hesitation', 1], ['isolee', 1]]);
  assert.equal(f.priorites.length, MAX_PRIORITES);
  assert.deepEqual(f.priorites.map((p) => [p.q.id, p.type]), [['oub', 'oubli'], ['rec', 'recidive'], ['jam', 'jamais']]);
  assert.deepEqual(f.modules.map((m) => [m.module, m.lecons.map((l) => l.lecon)]), [[0, [2, 3]], [1, [4, 5, 6]]]);
});

test('série de reprise : questions manquées seulement, 10 au plus, dans l’ordre des parties', () => {
  const part = (cle, n) => ({ cle, titre: cle, items: Array.from({ length: n }, (_, i) => q(`${cle}${i}`)) });
  const parties = [part('a', 8), part('b', 6), part('c', 3)];
  const justes = new Map(parties.flatMap((p) => p.items.map((it, i) => [it.id, i === 0]))); // la première de chaque partie est juste
  justes.delete('c2'); // non abordée : ni juste ni fausse
  const s = serieReprise(parties, justes);
  assert.equal(s.reduce((t, p) => t + p.items.length, 0), MAX_REPRISE);
  assert.deepEqual(s.map((p) => [p.cle, p.items.length]), [['a', 7], ['b', 3]]);
  assert.ok(s.every((p) => p.items.every((it) => justes.get(it.id) === false)));
  assert.deepEqual(serieReprise([part('c', 3)], new Map([['c0', true], ['c1', true], ['c2', true]])), []);
});

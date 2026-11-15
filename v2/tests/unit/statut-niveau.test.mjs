import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusOf, label, FORBIDDEN, applyOverlay, familyOf, STATUSES, LEVELS } from '../../src/core/statut-niveau.js';

const R = (source, niveau, extra = {}) => ({ source, niveau, licence: 'verifiee', date: '2026-11-15', ...extra });
const W1 = R('liste-communautaire-a', 'N3', { derive: 'waller' }), W2 = R('tanos.co.uk', 'N3'), W3 = R('Waller 2009', 'N3');
// Règle 2 (décision utilisateur) : un repère ne compte comme famille indépendante que si son origine est déclarée.
// Fixtures adaptées en conséquence : X et KANJIDIC2 déclarent leur origine.
const KD = R('KANJIDIC2', 'N3', { origine: 'edrdg' }), X = R('repere-independant-x', 'N3', { origine: 'x' });

test('plusieurs listes dérivées de Waller comptent comme une seule source', () => {
  assert.equal(new Set([W1, W2, W3].map(familyOf)).size, 1);
  const s = statusOf({ nouveau: true, reperes: [W1, W2, W3] });
  assert.equal(s.statut, 'estime-un-repere'); assert.equal(s.familles, 1);
});
test('vérifié : deux familles indépendantes concordantes', () => {
  assert.equal(statusOf({ nouveau: true, reperes: [W1, X] }).statut, 'verifie');
  assert.equal(statusOf({ v1: 'N3', reperes: [W2, KD] }).statut, 'verifie');
});
test('licence non vérifiée ou consultation non datée : repère écarté, jamais compté', () => {
  const s = statusOf({ nouveau: true, reperes: [W1, R('y', 'N3', { licence: 'inconnue' }), R('z', 'N3', { date: undefined })] });
  assert.equal(s.statut, 'estime-un-repere'); assert.deepEqual(s.ecartes, ['y', 'z']);
});
test('divergence : le niveau concordant le plus prudent est retenu et la divergence notée', () => {
  const s = statusOf({ nouveau: true, reperes: [W1, X, R('p', 'N2', { origine: 'p' }), R('q', 'N2', { origine: 'q' })] });
  assert.equal(s.statut, 'verifie'); assert.equal(s.niveau, 'N3'); assert.deepEqual(s.divergences, ['N3', 'N2']);
});
test('corpus V1 : statut par défaut estime-v1 ; le niveau V1 n’est jamais remplacé par déduction', () => {
  assert.deepEqual([statusOf({ v1: 'N4' }).statut, statusOf({ v1: 'N4' }).niveau], ['estime-v1', 'N4']);
  const div = statusOf({ v1: 'N4', reperes: [W1] });
  assert.equal(div.statut, 'estime-v1'); assert.equal(div.niveau, 'N4', 'repère unique divergent : V1 conservé');
  const two = statusOf({ v1: 'N4', reperes: [W1, X] });
  assert.equal(two.statut, 'estime-v1'); assert.equal(two.niveau, 'N4'); assert.match(two.note, /arbitrage/);
  assert.equal(statusOf({ v1: 'N3', reperes: [W1] }).statut, 'estime-un-repere');
});
test('cinquième statut : seulement si D-55-a est adopté, justification complète et recherche datée', () => {
  const el = { nouveau: true, propose: 'N4', derniereRecherche: '2026-11-15', justification: { utilite: 'u', frequence: 'BCCWJ interne', progression: 'unité 12' } };
  assert.equal(statusOf(el).statut, 'non-disponible', 'D-55-a non adopté : le statut n’existe pas');
  assert.equal(statusOf(el, { d55a: true }).statut, 'estime-editorial-nouveau');
  assert.equal(statusOf({ ...el, justification: { utilite: 'u', frequence: ' ' } }, { d55a: true }).statut, 'non-disponible');
  assert.equal(statusOf({ ...el, derniereRecherche: undefined }, { d55a: true }).statut, 'non-disponible');
  assert.equal(statusOf({ ...el, reperes: [X] }, { d55a: true }).statut, 'estime-un-repere', 'un repère disponible prime');
});
test('un élément est du corpus V1 ou nouveau, jamais les deux', () => {
  assert.throws(() => statusOf({ v1: 'N3', nouveau: true }));
});
test('libellés : aucun terme interdit ; le statut est dit en texte', () => {
  for (const s of ['verifie', 'estime-v1', 'estime-un-repere', 'estime-editorial-nouveau', 'non-disponible']) {
    const l = label({ statut: s, niveau: 'N3' }); assert.ok(l && !FORBIDDEN.test(l), s);
  }
  assert.ok(FORBIDDEN.test('liste JLPT officielle')); assert.ok(!FORBIDDEN.test('liste JLPT estimée'));
});
test('surcouche en ajout seul : sans surcouche, V1 à l’identique ; le niveau V1 n’est jamais écrit', () => {
  const v1 = { 'kc:w.a': { niveau: 'N4' }, 'kc:w.b': { niveau: 'N3' } };
  assert.deepEqual(applyOverlay(v1, []), v1);
  const o = applyOverlay(v1, [{ id: 'kc:w.a', date: '2026-12-01', statut: 'estime-un-repere', niveau: 'N4' }, { id: 'kc:w.a', date: '2026-11-20', statut: 'estime-v1', niveau: 'N4' }]);
  assert.equal(o['kc:w.a'].statut, 'estime-un-repere', 'la plus récente l’emporte');
  assert.equal(o['kc:w.a'].niveau, 'N4'); assert.deepEqual(v1['kc:w.a'], { niveau: 'N4' }, 'entrée d’origine intacte');
  assert.throws(() => applyOverlay(v1, [{ id: 'kc:w.zz', date: '2026-12-01' }]));
});

// ——— Règles utilisateur ajoutées (Q-12, version 2 du prototype) ———
const U = (source, niveau) => R(source, niveau);           // repère sans origine déclarée
const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };

test('règle 2 : un repère d’origine inconnue n’est jamais une famille indépendante', () => {
  assert.equal(familyOf(U('liste-anonyme', 'N3')), null);
  const s = statusOf({ nouveau: true, reperes: [W1, U('liste-anonyme', 'N3')] });
  assert.equal(s.statut, 'estime-un-repere', 'Waller + origine inconnue : jamais vérifié');
  assert.equal(s.familles, 1); assert.deepEqual(s.origineInconnue, ['liste-anonyme']);
  assert.notEqual(statusOf({ nouveau: true, reperes: [U('a', 'N3'), U('b', 'N3'), U('c', 'N3')] }).statut, 'verifie', 'trois origines inconnues : jamais vérifié');
  assert.equal(statusOf({ nouveau: true, reperes: [U('a', 'N3'), U('b', 'N3')] }).familles, 0);
  assert.equal(statusOf({ v1: 'N3', reperes: [W1, U('a', 'N3')] }).statut, 'estime-un-repere', 'V1 : une seule famille connue');
  assert.equal(statusOf({ nouveau: true, reperes: [W1, R('x', 'N3', { origine: 'x' })] }).statut, 'verifie', 'témoin : même repère avec origine déclarée');
  assert.equal(familyOf(R('liste', 'N3', { origine: 'Waller (2009)' })), 'waller', 'origine déclarée Waller : famille Waller');
});

test('règle 5 : incertitude entre plusieurs niveaux, le niveau le plus facile', () => {
  const s = statusOf({ nouveau: true, reperes: [R('a', 'N2', { origine: 'a' }), R('b', 'N3', { origine: 'b' }), R('c', 'N4', { derive: 'waller' })] });
  assert.equal(s.statut, 'estime-un-repere'); assert.equal(s.niveau, 'N4'); assert.deepEqual(s.divergences, ['N4', 'N3', 'N2']);
  assert.match(label(s), /non concordantes/); assert.ok(!FORBIDDEN.test(label(s)));
  const w = statusOf({ nouveau: true, reperes: [R('w1', 'N2', { derive: 'waller' }), R('tanos', 'N3')] });
  assert.equal(w.niveau, 'N3', 'une famille, deux niveaux : le plus facile');
  const v = statusOf({ nouveau: true, reperes: [R('a', 'N2', { origine: 'a' }), R('b', 'N2', { origine: 'b' }), R('c', 'N4', { origine: 'c' }), R('d', 'N4', { origine: 'd' })] });
  assert.equal(v.statut, 'verifie'); assert.equal(v.niveau, 'N4', 'deux niveaux concordants : le plus facile');
});

test('règle 3 : le niveau V1 n’est jamais écrasé, quels que soient les repères', () => {
  for (const reperes of [[], [W1], [W1, X], [R('a', 'N1', { origine: 'a' }), R('b', 'N1', { origine: 'b' })], [U('a', 'N5'), U('b', 'N5')]]) {
    for (const d55a of [false, true]) assert.equal(statusOf({ v1: 'N2', reperes }, { d55a }).niveau, 'N2');
  }
});

test('règle 6 : statut de provenance et niveau JLPT sont deux champs distincts, jamais fusionnés', () => {
  const cas = [{ v1: 'N4' }, { nouveau: true, reperes: [W1, X] }, { nouveau: true, reperes: [W1] }, { nouveau: true },
    { nouveau: true, propose: 'N4', derniereRecherche: '2026-11-15', justification: { utilite: 'u', frequence: 'f', progression: 'p' } }];
  for (const el of cas) for (const d55a of [false, true]) {
    const s = statusOf(el, { d55a });
    assert.ok(STATUSES.includes(s.statut), s.statut);
    assert.ok(!/N[1-5]/.test(s.statut), 'aucun niveau dans le statut');
    assert.ok(s.niveau === null || LEVELS.includes(s.niveau), 'niveau seul dans son champ');
  }
  const v1 = { a: { niveau: 'N4' } };
  assert.throws(() => applyOverlay(v1, [{ id: 'a', date: '2026-12-01', statut: 'verifie-N4', niveau: 'N4' }]), /statut invalide/);
  assert.throws(() => applyOverlay(v1, [{ id: 'a', date: '2026-12-01', statut: 'estime-v1', niveau: 'estime-N4' }]), /niveau invalide/);
  const o = applyOverlay(v1, [{ id: 'a', date: '2026-12-01', statut: 'estime-un-repere', niveau: 'N4' }]);
  assert.deepEqual(o.a, { niveau: 'N4', statut: 'estime-un-repere', niveauAffiche: 'N4' });
});

test('règle 4 : la surcouche est retirable sans altérer le corpus', () => {
  const v1 = deepFreeze({ 'kc:w.a': { niveau: 'N4', sens: 'x' }, 'kc:w.b': { niveau: 'N3' } });
  const snapshot = JSON.stringify(v1);
  const o = applyOverlay(v1, [{ id: 'kc:w.a', date: '2026-12-01', statut: 'verifie', niveau: 'N4' }]); // corpus gelé : aucune écriture
  assert.equal(JSON.stringify(v1), snapshot);
  assert.deepEqual(applyOverlay(v1, []), v1, 'surcouche retirée : corpus à l’identique');
  assert.equal(o['kc:w.a'].niveau, 'N4');
});

test('règles 7 et 11 : D-55-a signale son origine éditoriale et ne produit jamais verifie', () => {
  const just = { utilite: 'u', frequence: 'f', progression: 'p' };
  const el = { nouveau: true, propose: 'N3', derniereRecherche: '2026-11-15', justification: just };
  const s = statusOf(el, { d55a: true });
  assert.equal(s.statut, 'estime-editorial-nouveau'); assert.equal(s.origine, 'editoriale'); assert.match(label(s), /choix éditorial/);
  assert.equal(statusOf(el).statut, 'non-disponible', 'défaut d55a = false');
  const panel = [[], [W1], [W1, U('a', 'N3')], [W1, X], [U('a', 'N3'), U('b', 'N3')], [R('a', 'N2', { origine: 'a' }), R('b', 'N3', { origine: 'b' })]];
  for (const reperes of panel) {
    const sans = statusOf({ ...el, reperes }), avec = statusOf({ ...el, reperes }, { d55a: true });
    assert.equal(avec.statut === 'verifie', sans.statut === 'verifie', 'D-55-a ne change jamais l’accès à verifie');
    if (sans.statut !== 'non-disponible') assert.deepEqual(avec, sans, 'hors branche sans repère, D-55-a est sans effet');
  }
  assert.equal(statusOf({ v1: 'N3', justification: just, derniereRecherche: '2026-11-15', propose: 'N3' }, { d55a: true }).statut, 'estime-v1', 'jamais pour le corpus V1');
});

test('D-55-a adopté : le cinquième statut est activé par l’appelant, sans jamais produire « verifie »', async () => {
  const { D55A_ADOPTE } = await import('../../src/core/statut-niveau.js');
  assert.equal(D55A_ADOPTE, true);
  const el = { nouveau: true, propose: 'N3', justification: { utilite: 'u', frequence: 'f', progression: 'p' }, derniereRecherche: '2026-11-15' };
  assert.equal(statusOf(el, { d55a: D55A_ADOPTE }).statut, 'estime-editorial-nouveau');
  assert.equal(statusOf({ ...el, reperes: [] }, { d55a: D55A_ADOPTE }).statut === 'verifie', false);
});

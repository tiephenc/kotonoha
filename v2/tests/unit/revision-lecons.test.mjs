import test from 'node:test';
import assert from 'node:assert/strict';
import { etatsRevision, phase, leconsAReviser, bilanRevision, trierParNouveaute, dernieresReponses, consigneProduction, sujetRevision, HORIZON_VALIDATION } from '../../src/core/revision-lecons.js';

const J = 864e5, dayOf = (t) => Math.floor(t / J);
const lecon = (numero, extra = {}) => ({ numero, ordreChamps: ['grammar'], grammaire: [{ motif: '〜ている', exemples: [{ jp: '読んでいる。' }] }], vocabulaire: [], kanji: [], champs: {}, ...extra });
let k = 0;
const pref = (jour, subject, v = true) => ({ op: `op${k++}`, type: 'pref', subject, t: jour * J + 1000, payload: { v } });
const rev = (jour, n, ok, aid) => ({ op: `op${k++}`, type: 'answer', subject: sujetRevision(n), t: jour * J + 2000, payload: { ok, ...(aid ? { aid } : {}) } });
const der = (sorted, neutralized = []) => ({ sorted, neutralized });

test('une leçon étudiée entre en révision le lendemain ; une leçon non étudiée n’y est pas', () => {
  const e = etatsRevision(der([pref(10, 'etude.l1.grammar'), pref(10, 'etude.l2.grammar', false)]), [lecon(1), lecon(2)], { dayOf });
  assert.equal(e.size, 1);
  assert.equal(e.get(1).due, 11);
  assert.equal(phase(e.get(1), 10), 'a-consolider');
  assert.equal(phase(e.get(1), 11), 'a-reviser');
  assert.equal(phase(e.get(2), 11), 'non-etudiee');
});

test('la validation exige une réussite espacée d’au moins l’horizon', () => {
  const ops = [pref(0, 'etude.l1'), rev(1, 1, true), rev(4, 1, true), rev(14, 1, true)];
  let e = etatsRevision(der(ops), [lecon(1)], { dayOf }).get(1);
  assert.equal(e.validee, false);
  assert.ok(e.due > 14);
  ops.push(rev(14 + HORIZON_VALIDATION, 1, true));
  e = etatsRevision(der(ops), [lecon(1)], { dayOf }).get(1);
  assert.equal(e.validee, true);
  assert.equal(e.ecartMax, HORIZON_VALIDATION);
  assert.equal(phase(e, 14 + HORIZON_VALIDATION), 'validee');
});

test('un oubli retire la validation et ramène la révision au lendemain ; réviser tôt ne valide pas', () => {
  const ops = [pref(0, 'etude.l1'), rev(30, 1, true), rev(31, 1, false)];
  const e = etatsRevision(der(ops), [lecon(1)], { dayOf }).get(1);
  assert.equal(e.validee, false);
  assert.equal(e.due, 32);
  const tot = etatsRevision(der([pref(0, 'etude.l1'), rev(1, 1, true), rev(2, 1, true), rev(3, 1, true)]), [lecon(1)], { dayOf }).get(1);
  assert.equal(tot.validee, false);
});

test('une leçon démarquée sort de la révision ; une opération neutralisée est ignorée', () => {
  const a = pref(0, 'etude.l1'), b = pref(5, 'etude.l1', false);
  assert.equal(etatsRevision(der([a, b]), [lecon(1)], { dayOf }).size, 0);
  assert.equal(etatsRevision(der([a, b], [b.op]), [lecon(1)], { dayOf }).size, 1);
});

test('difficile (aide partielle) espace moins que correct', () => {
  const base = [pref(0, 'etude.l1'), rev(1, 1, true)];
  const dur = etatsRevision(der([...base, rev(4, 1, true, 'partielle')]), [lecon(1)], { dayOf }).get(1);
  const bon = etatsRevision(der([...base, rev(4, 1, true)]), [lecon(1)], { dayOf }).get(1);
  assert.ok(dur.due < bon.due);
});

test('leçons à réviser : les plus en retard d’abord', () => {
  const e = etatsRevision(der([pref(5, 'etude.l2'), pref(3, 'etude.l7'), pref(5, 'etude.l1')]), [lecon(1), lecon(2), lecon(7)], { dayOf });
  assert.deepEqual(leconsAReviser(e, 10), [7, 1, 2]);
  assert.deepEqual(leconsAReviser(e, 4), [7]);
});

test('bilan : parts absentes ignorées, seuils d’oubli et de difficulté', () => {
  assert.deepEqual(bilanRevision({ rappel: 1, questions: 1, production: null }), { score: 1, ok: true, note: 3 });
  assert.equal(bilanRevision({ rappel: 0.5, questions: 0.6 }).note, 2);
  assert.equal(bilanRevision({ rappel: 0, questions: 0.5 }).ok, false);
  assert.throws(() => bilanRevision({}));
});

test('questions inédites d’abord, puis les moins récemment vues', () => {
  const vues = dernieresReponses(der([{ op: 'a', type: 'answer', subject: 'kc:x', t: 5, payload: { ok: true, item: 'kc:q2' } }, { op: 'b', type: 'answer', subject: 'kc:x', t: 9, payload: { ok: true, item: 'kc:q1' } }]));
  const r = trierParNouveaute([{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }], vues);
  assert.deepEqual(r.inedites.map((x) => x.id), ['q3']);
  assert.deepEqual(r.dejaVues.map((x) => x.id), ['q2', 'q1']);
});

test('consigne de production : phrases de la leçon en rotation, sinon emploi d’un point de grammaire', () => {
  const l = lecon(1, { champs: { prod: [['Je lis.', '読みます。'], ['Je mange.', '食べます。']] } });
  assert.equal(consigneProduction(l, 3).consigne, 'Je mange.');
  const g = consigneProduction(lecon(2), 0);
  assert.equal(g.forme, '〜ている');
  assert.deepEqual(g.modeles, ['読んでいる。']);
  assert.equal(consigneProduction(lecon(3, { grammaire: [] }), 0), null);
});

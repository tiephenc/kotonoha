// Positionnement adaptatif : blocs par niveau, montée et descente, arrêt quand le niveau est encadré, niveau conseillé et
// raison ; échec en évaluation sans reprise ni carnet (élément jamais enseigné).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocsParNiveau, creerTestAdaptatif, ORDRE } from '../../src/core/positionnement-adaptatif.js';
import { consolidate, facetSubject } from '../../src/core/consolidation.js';
import { preparerRevision } from '../../src/core/revision.js';
import { etatQuestion } from '../../src/core/suivi.js';

const questions = ORDRE.flatMap((niveau) => [['quiz', 'G-COMP'], ['vocabulaire', 'V-SEN'], ['kanji', 'K-SEN']].flatMap(([source, facette]) =>
  Array.from({ length: 6 }, (_, i) => ({ id: `${niveau}-${source}-${i}`, niveau, lecon: `${niveau}-${i}`, source, facette, options: ['a', 'b', 'c', 'd'], reponse: 0 }))));
const blocs = blocsParNiveau(questions, { graine: 1 });
/** Passe le test : `sait(niveau)` = nombre de bonnes réponses données par bloc. */
function passer(sait) {
  const t = creerTestAdaptatif(blocs);
  const parcours = [];
  while (!t.fini) { const n = t.niveau; if (!parcours.includes(n)) parcours.push(n); const k = t.position.question - 1; t.repondre(k < sait[n] ? 0 : k % 3 === 0 ? null : 1); }
  return { parcours, ...t.conseil() };
}

test('blocs : 12 questions par niveau, 4 par compétence, de leçons différentes, sans support', () => {
  for (const n of ORDRE) {
    assert.equal(blocs[n].length, 12);
    for (const c of ['grammaire', 'vocabulaire', 'kanji']) {
      const b = blocs[n].filter((q) => q.competence === c);
      assert.equal(b.length, 4); assert.equal(new Set(b.map((q) => q.lecon)).size, 4);
    }
  }
  assert.ok(!blocsParNiveau(questions.filter((q) => !(q.niveau === 'N2' && q.source === 'kanji'))).N2, 'bloc incomplet : niveau absent');
});

test('adaptatif : départ N4, montée, descente, arrêt quand le niveau est encadré, conseil et raison', () => {
  let r = passer({ N5: 12, N4: 12, N3: 4, N2: 0, N1: 0 });
  assert.deepEqual(r.parcours, ['N4', 'N3']); assert.equal(r.niveau, 'N3'); assert.match(r.raison, /réussi le N4 et pas encore le N3/);
  r = passer({ N5: 12, N4: 2, N3: 0, N2: 0, N1: 0 });
  assert.deepEqual(r.parcours, ['N4', 'N5']); assert.equal(r.niveau, 'N4');
  r = passer({ N5: 2, N4: 0, N3: 0, N2: 0, N1: 0 });
  assert.deepEqual(r.parcours, ['N4', 'N5']); assert.equal(r.niveau, 'N5'); assert.equal(r.debutant, true); assert.match(r.raison, /kana/);
  r = passer({ N5: 12, N4: 8, N3: 0, N2: 0, N1: 0 });
  assert.deepEqual(r.parcours, ['N4']); assert.equal(r.niveau, 'N4');
  r = passer({ N5: 12, N4: 12, N3: 12, N2: 12, N1: 12 });
  assert.deepEqual(r.parcours, ['N4', 'N3', 'N2', 'N1']); assert.equal(r.niveau, 'N1'); assert.match(r.raison, /tous les niveaux/);
  r = passer({ N5: 12, N4: 12, N3: 10, N2: 8, N1: 0 });
  assert.equal(r.niveau, 'N2');
  assert.ok(r.resultats.every((x) => x.total === 12));
});

test('« Je ne sais pas » compte comme non su ; choix invalide refusé', () => {
  const t = creerTestAdaptatif(blocs);
  assert.deepEqual(t.repondre(null), { juste: false, nsp: true, changement: null });
  assert.throws(() => t.repondre(9), RangeError);
});

test('échec en évaluation avant tout enseignement : ni reprise le lendemain ni carnet d’erreurs ; réussite : entrée prudente', () => {
  const t0 = Date.UTC(2026, 0, 5, 10), a = facetSubject('kc:x.a', 'V-SEN'), b = facetSubject('kc:x.b', 'V-SEN');
  const sorted = [
    { op: 'o1', type: 'answer', subject: a, t: t0, payload: { ok: false, ctx: 'evaluation', item: 'kc:q1', fmt: 'qcm', prv: 2 } },
    { op: 'o2', type: 'answer', subject: b, t: t0, payload: { ok: true, ctx: 'evaluation', item: 'kc:q2', fmt: 'qcm', prv: 2 } },
  ];
  const { facets } = consolidate({ sorted, neutralized: [] });
  assert.equal(facets[a].state, 'M0'); assert.equal(facets[a].history.at(-1).ev, 'echec-diag');
  assert.equal(etatQuestion(facets[a]), null);
  assert.equal(facets[b].state, 'M2');
  const banque = [{ id: 'q1', element: 'x.a', facette: 'V-SEN', statut: 'verifie', question: 'q', options: ['a', 'b'], reponse: 0 }];
  const r = preparerRevision({ derived: { sorted, neutralized: [] }, banque, maintenant: t0 + 2 * 864e5 });
  assert.equal(r.reprises, 0); assert.equal(r.demain, 0);
});

test('options mélangées par le test : la réponse affichée comme juste compte juste, l’index d’origine ne compte pas d’office', () => {
  // Répondre toujours l’option juste de la question AFFICHÉE (t.courant) : tous les niveaux réussis, 12 sur 12 chacun.
  const t = creerTestAdaptatif(blocs, undefined, { graine: 'session|pos-niv' });
  let melangees = 0;
  while (!t.fini) { const q = t.courant; if (q.reponse !== 0) melangees++; t.repondre(q.reponse); }
  assert.ok(melangees > 0, 'le mélange déplace au moins une bonne réponse');
  for (const x of t.resultats) assert.deepEqual([x.niveau, x.justes, x.total, x.issue], [x.niveau, 12, 12, 'reussi']);
  assert.deepEqual(t.resultats.map((x) => x.niveau), ['N4', 'N3', 'N2', 'N1']);
  // Cliquer toujours la première option affichée : seules comptent les questions où elle est la bonne (pas 12 sur 12 partout).
  const u = creerTestAdaptatif(blocs, undefined, { graine: 'session|pos-niv' });
  const attendu = [];
  while (!u.fini) { attendu.push(u.courant.reponse === 0); u.repondre(0); }
  assert.equal(u.resultats.reduce((s, x) => s + x.justes, 0), attendu.filter(Boolean).length);
});

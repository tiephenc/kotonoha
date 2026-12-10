// Suivi des acquis (F-A02), vérification de fin de leçon (F-C04) et carnet d'erreurs (F-M01), sur un vrai journal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { consolidate, facetSubject } from '../../src/core/consolidation.js';
import { suiviApprentissage, etatQuestion, leconVerifiee, competenceDe, MIN_VERIFIEE } from '../../src/core/suivi.js';

const T0 = Date.UTC(2026, 10, 28, 9);
const item = (lecon, k, source = 'quiz', niveau = 'N5') => ({ id: `v2:${source}:${lecon}#${k}`, element: `v2:${source}:${lecon}~${k}`, facette: 'G-COMP', lecon, niveau, source, question: 'Q', options: ['a', 'b'], reponse: 0 });
const sujet = (it) => facetSubject(`kc:${it.element}`, it.facette);

async function journalAvec(reponses) {
  let t = T0; const j = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  for (const [it, ok, decalageJours = 0] of reponses) { t = T0 + decalageJours * 864e5 + (t % 864e5 - T0 % 864e5); await j.record('answer', sujet(it), { ok, ms: 4000 }); }
  return consolidate(j.derived).facets;
}

test('question jamais répondue : non travaillée ; juste : réussie ; fausse : à revoir', async () => {
  const [a, b, c] = [item(211, 0), item(211, 1), item(211, 2)];
  const f = await journalAvec([[a, true], [b, false]]);
  assert.equal(etatQuestion(f[sujet(a)]), 'reussie');
  assert.equal(etatQuestion(f[sujet(b)]), 'a-revoir');
  assert.equal(etatQuestion(f[sujet(c)]), null);
  const s = suiviApprentissage(f, [a, b, c]);
  assert.deepEqual(s.parLecon.get(211), { total: 3, travaillees: 2, reussies: 1, aRevoir: 1 });
  assert.deepEqual(s.parNiveau.N5, { total: 3, travaillees: 2, reussies: 1, aRevoir: 1 });
  assert.equal(s.erreurs.length, 1);
  assert.equal(s.erreurs[0].item.id, b.id);
});

test('une question manquée puis réussie le lendemain quitte le carnet', async () => {
  const a = item(212, 0);
  const f = await journalAvec([[a, false, 0], [a, true, 1]]);
  assert.equal(etatQuestion(f[sujet(a)]), 'reussie');
  assert.equal(suiviApprentissage(f, [a]).erreurs.length, 0);
});

test('leçon vérifiée : au moins 5 questions travaillées et 80 % réussies', async () => {
  assert.equal(leconVerifiee({ travaillees: MIN_VERIFIEE, reussies: 4 }), true);
  assert.equal(leconVerifiee({ travaillees: MIN_VERIFIEE, reussies: 3 }), false);
  assert.equal(leconVerifiee({ travaillees: 4, reussies: 4 }), false, 'trop peu de questions pour conclure');
  const its = [0, 1, 2, 3, 4].map((k) => item(213, k));
  const f = await journalAvec(its.map((it, k) => [it, k !== 4]));
  assert.equal(leconVerifiee(suiviApprentissage(f, its).parLecon.get(213)), true);
});

test('compétences : lecture, écoute, construction de phrases distinguées ; carnet trié du plus récent', async () => {
  const [l, e, o] = [item(214, 0, 'lecture'), item(214, 1, 'ecoute'), item(214, 2, 'ordonner')];
  assert.equal(competenceDe(l), 'Compréhension écrite');
  assert.equal(competenceDe(e), 'Compréhension orale');
  assert.equal(competenceDe(o), 'Construction de phrases');
  const f = await journalAvec([[l, false, 0], [e, false, 2], [o, true, 1]]);
  const s = suiviApprentissage(f, [l, e, o]);
  assert.deepEqual(s.erreurs.map((x) => x.item.id), [e.id, l.id]);
  assert.equal(s.parCompetence['Construction de phrases'].reussies, 1);
});

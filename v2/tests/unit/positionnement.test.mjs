// PH-4 : test de positionnement (PX-02). Q-12, « Je ne sais pas », résultat par compétence avec confiance faible, routes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerPositionnement, creerTest, COMPETENCES } from '../../src/core/positionnement.js';
import { analyser, hashPour, entreeCourante } from '../../src/ui/app/routeur.js';

const it = (id, competence, statut = 'verifie') => ({ id, competence, statut, question: 'Q', options: ['A', 'B', 'C'], reponse: 1 });
const banque = [...['g1', 'g2', 'g3', 'g4'].map((i) => it(i, 'grammaire')), ...['v1', 'v2'].map((i) => it(i, 'vocabulaire'))];

test('sans banque : indisponible ; items estimés : jamais servis (Q-12)', () => {
  assert.equal(preparerPositionnement([]).disponible, false);
  for (const s of ['estime-v1', 'estime-un-repere', 'estime-editorial-nouveau', 'non-disponible', 'inconnu']) assert.equal(preparerPositionnement([it('a', 'grammaire', s)]).disponible, false, s);
  const p = preparerPositionnement(banque);
  assert.equal(p.disponible, true);
  assert.deepEqual(p.sections.map((s) => [s.cle, s.nb]), [['grammaire', 3], ['vocabulaire', 2]]);   // trois par compétence au plus, ordre des compétences
  assert.equal(p.items.length, 5); assert.equal(p.minutes, 3);
});

test('« Je ne sais pas » : ni juste ni échec ; compétence sans preuve non évaluée ; confiance toujours faible', () => {
  const p = preparerPositionnement(banque), t = creerTest(p.items);
  const r = [];
  for (const q of p.items) r.push(t.repondre(q.competence === 'vocabulaire' ? null : q.reponse));
  assert.equal(t.fini, true);
  assert.ok(r.filter((x) => x.nsp).length === 2);
  const res = Object.fromEntries(t.resultat().map((c) => [c.cle, c]));
  assert.deepEqual([res.grammaire.repondues, res.grammaire.justes, res.grammaire.confiance], [3, 3, 'faible']);
  assert.deepEqual([res.vocabulaire.repondues, res.vocabulaire.nsp, res.vocabulaire.confiance], [0, 2, 'non-evaluee']);
  assert.equal(res.lecture, undefined);                         // aucune question prévue : pas de ligne inventée
  assert.throws(() => t.repondre(0), /terminé/);
  assert.throws(() => creerTest(p.items).repondre(9), RangeError);
  assert.ok(Object.keys(COMPETENCES).length === 5);
});

test('routes positionnement et compte', () => {
  assert.deepEqual(analyser('#/positionnement'), { vue: 'positionnement' });
  assert.deepEqual(analyser('#/compte'), { vue: 'compte' });
  assert.equal(analyser('#/compte/x').vue, 'introuvable');
  assert.equal(analyser(hashPour('compte')).vue, 'compte'); assert.equal(analyser(hashPour('positionnement')).vue, 'positionnement');
  assert.equal(entreeCourante({ vue: 'compte' }), 'reglages'); assert.equal(entreeCourante({ vue: 'positionnement' }), 'accueil');
});

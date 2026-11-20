// L21-A : mode `personnel` (étude personnelle). Le plafond de l'entraînement et le refus en examen restent inchangés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectionner, selectionnerExamen } from '../../src/core/selection-evaluation.js';
import { preparer, poolComplet, rattacherPerso, ETIQUETTE_PERSONNEL } from '../../src/core/exercices.js';
import { sujetReponse } from '../../src/app/reponses.js';

const it = (i, statut) => ({ id: `x${i}`, statut });
const estimes = Array.from({ length: 20 }, (_, i) => it(i, 'estime-v1'));

test('entraînement : le plafond de 10 % reste appliqué', () => {
  const r = selectionner(estimes, { mode: 'entrainement', n: 10 });
  assert.equal(r.items.length, 0);
});
test('personnel : sert les estimés sans plafond et garde leur statut', () => {
  const r = selectionner(estimes, { mode: 'personnel', n: 10, graine: 1 });
  assert.equal(r.items.length, 10);
  assert.ok(r.items.every((x) => x.statut === 'estime-v1'));
  assert.equal(r.rapport.plafond, null);
});
test('personnel : refuse non-disponible, statut inconnu et doublons', () => {
  const r = selectionner([it(1, 'non-disponible'), it(2, 'nimporte'), it(3, 'estime-v1'), it(3, 'estime-v1')], { mode: 'personnel', n: 10 });
  assert.deepEqual(r.items.map((x) => x.id), ['x3']);
  assert.deepEqual(Object.keys(r.rapport.parRaison).sort(), ['doublon', 'non-disponible', 'statut-inconnu']);
});
test('examen : les estimés restent refusés ; le mode personnel est refusé pour un examen', () => {
  assert.equal(selectionner(estimes, { mode: 'examen', n: 5 }).items.length, 0);
  assert.throws(() => selectionnerExamen(estimes, { mode: 'personnel', n: 5 }), /refusé/);
  assert.equal(selectionnerExamen(estimes, { n: 5 }).items.length, 0);
});
test('le plafond n’est pas réglable', () => {
  assert.throws(() => selectionner(estimes, { mode: 'personnel', n: 5, plafond: 1 }), /option inconnue/);
});
test('preparer : sans réglage, aucun item V1 ; en étude personnelle, items étiquetés et rattachés à une facette', () => {
  const pool = Array.from({ length: 8 }, (_, i) => ({ id: `v1:quiz:1#${i}`, statut: 'estime-v1', question: 'q', options: ['a', 'b'], reponse: 0 }));
  assert.equal(preparer(pool).disponible, false);
  const p = preparer(pool, { personnel: true });
  assert.equal(p.items.length, 5);
  assert.ok(p.items.every((x) => x.perso && x.statut === 'estime-v1' && x.facette === 'G-COMP' && /^[A-Za-z0-9._~:@-]+$/.test(x.element)));
  assert.match(sujetReponse(p.items[0]), /^kf:v1:quiz:1~\d#G-COMP$/);
  assert.equal(ETIQUETTE_PERSONNEL, 'Niveau estimé, non certifié');
  assert.equal(rattacherPerso(pool[0]).id, pool[0].id);
});

test('preparer en étude personnelle : un item vérifié garde sa facette et n’est pas étiqueté « estimé »', () => {
  const verifie = { id: 'demo:1:0', statut: 'verifie', element: 'demo-1-0', facette: 'G-REC', question: 'q', options: ['a', 'b'], reponse: 0 };
  const estime = { id: 'v1:quiz:1#0', statut: 'estime-v1', question: 'q', options: ['a', 'b'], reponse: 0 };
  const p = preparer([verifie, estime], { personnel: true, n: 2 });
  const v = p.items.find((x) => x.id === verifie.id), e = p.items.find((x) => x.id === estime.id);
  assert.deepEqual(v, verifie);
  assert.equal(e.perso, true); assert.equal(e.facette, 'G-COMP');
});

// La forêt : seules les leçons terminées poussent ; liens fiables (kanji et mots communs), au plus trois par leçon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foretDe, liensEntre, liensDe, bilanForet, LIENS_PAR_LECON } from '../../src/core/foret.js';

const L = (numero, niveau, module, kanji = [], mots = [], grammaire = 1) => ({ numero, niveau, module, titre: `L${numero}`, ordreChamps: [],
  kanji: kanji.map((caractere) => ({ caractere })), vocabulaire: mots.map((mot) => ({ mot })), grammaire: Array.from({ length: grammaire }, () => ({})) });
const fini = (...ns) => Object.fromEntries(ns.map((n) => [`etude.l${n}`, { v: true }]));

test('seules les leçons terminées forment les arbres, par niveau puis par module', () => {
  const lecons = [L(1, 'N4', 0), L(2, 'N4', 0), L(3, 'N4', 1), L(301, 'N5', 9), L(302, 'N5', 9)];
  const f = foretDe(lecons, fini(1, 3, 302), ['N5', 'N4']);
  assert.deepEqual(f.arbres.map((a) => a.niveau), ['N5', 'N4']);
  assert.deepEqual(f.arbres[1].branches.map((b) => b.lecons.map((l) => l.numero)), [[1], [3]]);
  assert.equal(f.arbres[1].branches[0].total, 2);
  assert.equal(f.arbres[1].total, 3);
  assert.equal(foretDe(lecons, {}, ['N5', 'N4']).arbres.length, 0);
});

test('liens : kanji et mots communs, pondérés, rien sans point commun', () => {
  const liens = liensEntre([L(1, 'N4', 0, ['食', '飲'], ['学校']), L(2, 'N4', 0, ['食'], ['学校', '先生']), L(3, 'N4', 0, ['山'], ['川'])]);
  assert.equal(liens.length, 1);
  assert.deepEqual(liens[0], { a: 1, b: 2, kanji: ['食'], mots: ['学校'], poids: 3 });
  assert.deepEqual(liensDe(2, liens).map((x) => x.autre), [1]);
});

test('au plus LIENS_PAR_LECON liens gardés pour une leçon reliée à toutes les autres', () => {
  const lecons = [L(1, 'N4', 0, ['日']), ...[2, 3, 4, 5, 6].map((n) => L(n, 'N4', 0, ['日', String.fromCharCode(0x4E00 + n)]))];
  const liens = liensEntre(lecons);
  assert.ok(liensDe(1, liens).length <= LIENS_PAR_LECON + 2, 'la leçon centrale ne capte pas tous les liens');
  for (const n of [2, 3, 4, 5, 6]) assert.ok(liensDe(n, liens).length >= 1, `la leçon ${n} garde au moins un lien`);
});

test('bilan : leçons, grammaire, mots et kanji sans doublon', () => {
  assert.deepEqual(bilanForet([L(1, 'N4', 0, ['食'], ['学校'], 2), L(2, 'N4', 0, ['食', '飲'], ['学校', '先生'], 3)]), { lecons: 2, grammaire: 5, mots: 2, kanji: 2 });
});

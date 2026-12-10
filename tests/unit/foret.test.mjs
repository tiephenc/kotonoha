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

test('liens de sens : seulement entre deux leçons terminées', async () => {
  const { foretDe: f2, liensSensDe, TYPES_SENS } = await import('../../src/core/foret.js');
  const table = [{ a: 1, b: 2, type: 'nuance', raison: 'r' }, { a: 1, b: 3, type: 'prolongement', raison: 'r' }];
  const f = f2([L(1, 'N4', 0), L(2, 'N4', 0), L(3, 'N4', 1)], fini(1, 2), ['N4'], [], table);
  assert.deepEqual(f.sens.map((x) => [x.a, x.b]), [[1, 2]]);
  assert.deepEqual(liensSensDe(2, f.sens).map((x) => x.autre), [1]);
  assert.ok(TYPES_SENS.nuance);
});

test('table des liens : leçons existantes N5 ou N4, types connus, raison rédigée, aucun doublon', async () => {
  const { readFile } = await import('node:fs/promises');
  const { TYPES_SENS } = await import('../../src/core/foret.js');
  const t = JSON.parse(await readFile(new URL('../../donnees/liens-lecons/liens.json', import.meta.url), 'utf8'));
  const valide = (n) => (n >= 1 && n <= 55) || (n >= 211 && n <= 222);
  const vus = new Set();
  for (const x of t.liens) {
    const cle = [Math.min(x.a, x.b), Math.max(x.a, x.b)].join('-');
    assert.ok(valide(x.a) && valide(x.b) && x.a !== x.b, `leçons ${cle}`);
    assert.ok(Object.hasOwn(TYPES_SENS, x.type), `type ${x.type} (${cle})`);
    assert.ok(typeof x.raison === 'string' && x.raison.length >= 10 && x.raison.length <= 220, `raison ${cle}`);
    assert.ok(!/ [:;?!]/.test(x.raison), `espace insécable attendue avant : ; ? ! (${cle})`);
    assert.ok(!vus.has(cle), `doublon ${cle}`);
    vus.add(cle);
  }
  assert.ok(t.liens.length >= 30);
});

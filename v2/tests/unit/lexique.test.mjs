// Rappel du vocabulaire et des kanji : items tirés des seules données de la leçon, réponses justes, leurres distincts,
// facettes propres (sens, lecture), sujets des exercices existants inchangés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poolLexique } from '../../src/core/lexique.js';
import { rattacherPerso, poolComplet } from '../../src/core/exercices.js';
import { sujetReponse } from '../../src/app/reponses.js';
import { readFileSync } from 'node:fs';
import { chargerCatalogue } from '../../src/core/catalogue.js';

const DIR = new URL('../../donnees/catalogue-v1/', import.meta.url);

const lecon = {
  numero: 1, niveau: 'N4', statutNiveau: 'estime-v1',
  vocabulaire: ['起きる|おきる|se lever', '寝る|ねる|dormir', '食べる|たべる|manger', '飲む|のむ|boire', '走る|はしる|courir']
    .map((x, i) => { const [mot, lecture, sens] = x.split('|'); return { loc: `v1:vocab:1#${i}`, mot, lecture, sens }; }),
  kanji: ['起|se lever', '寝|dormir', '食|manger', '飲|boire'].map((x, i) => { const [caractere, sens] = x.split('|'); return { loc: `v1:kanji:1#${i}`, caractere, sens, on: 'キ', kun: '', exemples: '' }; }),
};

test('items de rappel : bonne réponse = donnée de la leçon, 3 leurres distincts tirés de la leçon, facettes V-SEN, V-LEC, K-SEN', () => {
  const p = poolLexique(lecon);
  assert.equal(p.filter((x) => x.facette === 'V-SEN').length, 5);
  assert.equal(p.filter((x) => x.facette === 'V-LEC').length, 5);
  assert.equal(p.filter((x) => x.facette === 'K-SEN').length, 4);
  const q = p.find((x) => x.id === 'v1:vocab:1#0#sens');
  assert.equal(q.options[q.reponse], 'se lever');
  assert.equal(new Set(q.options).size, 4);
  assert.ok(q.options.every((o) => lecon.vocabulaire.some((v) => v.sens === o)));
  assert.equal(q.element, 'v1:vocab:1~0');
  assert.equal(p.find((x) => x.id === 'v1:vocab:1#0#lecture').options[0], 'おきる');
  // même élément, deux facettes : deux sujets distincts
  const [a, b] = p.filter((x) => x.element === 'v1:vocab:1~0').map((x) => sujetReponse(rattacherPerso(x)));
  assert.notEqual(a, b);
  assert.equal(a, 'kf:v1:vocab:1~0#V-SEN');
});

test('rattacherPerso garde la facette déclarée et ne change pas les sujets des exercices existants', () => {
  assert.equal(rattacherPerso({ id: 'v1:quiz:1#0' }).facette, 'G-COMP');
  assert.equal(rattacherPerso({ id: 'v1:quiz:1#0' }).element, 'v1:quiz:1~0');
  assert.equal(rattacherPerso({ id: 'x#sens', element: 'x', facette: 'V-SEN' }).facette, 'V-SEN');
});

test('catalogue réel : chaque leçon produit ses items, identifiants uniques, sans collision avec les exercices existants', async () => {
  const cat = await chargerCatalogue(async (n) => readFileSync(new URL(n, DIR), 'utf8'));
  const lex = cat.lecons().flatMap((l) => poolLexique(l)), exo = cat.lecons().flatMap((l) => poolComplet(l));
  const ids = new Set(lex.map((x) => x.id));
  assert.equal(ids.size, lex.length);
  assert.ok(exo.every((x) => !ids.has(x.id)));
  const sujets = new Set(exo.map((x) => sujetReponse(rattacherPerso(x))));
  assert.ok(lex.every((x) => !sujets.has(sujetReponse(rattacherPerso(x)))));
  for (const it of lex) { assert.equal(new Set(it.options).size, 4, it.id); assert.ok(it.question && it.explication, it.id); }
  console.log(`items de rappel : ${lex.length} (${lex.filter((x) => x.source === 'vocabulaire').length} vocabulaire, ${lex.filter((x) => x.source === 'kanji').length} kanji)`);
  assert.ok(lex.length > 5000);
});

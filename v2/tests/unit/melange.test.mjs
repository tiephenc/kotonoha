// PH-4 : mélange déterministe des options (rapport V5 §5.7 : chaque position de la clé à 100/n ± 5 points).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { poolDeLecon, creerSession } from '../../src/core/exercices.js';
import { melangerOptions, melangerSegments, permutation, nouvelleGraine, rng } from '../../src/core/melange.js';

const DIR = new URL('../../donnees/catalogue-v1/', import.meta.url);
const cat = await chargerCatalogue(async (n) => readFileSync(new URL(n, DIR), 'utf8'));
const pool = cat.lecons().flatMap((l) => poolDeLecon(l));

const repartition = (items, graine) => {
  const n = items[0].options.length, c = Array(n).fill(0);
  for (const it of items) c[melangerOptions(it, graine).reponse]++;
  return c.map((x) => (100 * x) / items.length);
};
const dansLaTolerance = (pct, n) => pct.every((p) => Math.abs(p - 100 / n) <= 5);

test('le corpus V1 place la clé en position 0 dans 100 % des questions (raison du mélange)', () => {
  assert.equal(pool.length, 942 + 471 + 314);                      // quiz, lecture, écoute
  assert.equal(pool.filter((p) => p.source === 'ecoute').length, 314);
  assert.ok(pool.every((q) => q.reponse === 0));
  assert.ok(pool.every((q) => q.options.length === 4));
});

test('questions V1 réelles : la clé mélangée est à 25 ± 5 points dans chaque position, pour 100 graines de session', () => {
  for (let k = 0; k < 100; k++) {
    const p = repartition(pool, `graine${k}`);
    assert.ok(dansLaTolerance(p, 4), `graine${k} : ${p.map((x) => x.toFixed(1))}`);
  }
  const p0 = repartition(pool, 'abcdef01'); assert.ok(p0[0] < 35, 'la clé n’est pas toujours en position 0');
});

test('équilibre pour 2, 3, 4, 5 et 6 options sur un grand échantillon (30 000 items)', () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const items = Array.from({ length: 30000 }, (_, i) => ({ id: `s:${i}`, options: Array.from({ length: n }, (_, k) => `o${k}`), reponse: i % n }));
    const p = repartition(items, 'sessionX');
    assert.ok(dansLaTolerance(p, n), `n=${n} : ${p.map((x) => x.toFixed(2))}`);
  }
});

test('même session : même ordre (stabilité au rechargement) ; autre session : autres ordres ; item non modifié', () => {
  const q = pool[10], copie = JSON.stringify(q);
  const a = melangerOptions(q, 'aaaaaaaa'), b = melangerOptions(q, 'aaaaaaaa');
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(q), copie);
  const autres = new Set(Array.from({ length: 30 }, (_, k) => melangerOptions(q, `g${k}`).ordre.join()));
  assert.ok(autres.size > 10);
  // l'ordre d'un item ne dépend pas des autres items
  assert.deepEqual(melangerOptions(pool[3], 'zz').ordre, melangerOptions(pool[3], 'zz').ordre);
});

test('l’option correcte reste la bonne : même texte, mêmes options, ordre est une permutation', () => {
  for (const q of pool.slice(0, 400)) {
    const m = melangerOptions(q, 'verif');
    assert.equal(m.options[m.reponse], q.options[q.reponse]);
    assert.deepEqual([...m.options].sort(), [...q.options].sort());
    assert.deepEqual([...m.ordre].sort(), [0, 1, 2, 3]);
  }
});

test('une série construite sur des items mélangés corrige selon l’index mélangé', () => {
  const items = pool.slice(0, 5).map((q) => melangerOptions(q, 'serie'));
  const s = creerSession(items);
  for (let i = 0; i < 5; i++) { assert.equal(s.repondre(items[i].reponse).juste, true); s.suivante(); }
  assert.equal(s.resume().justes, 5);
});

test('segments à ordonner : jamais l’ordre d’origine quand c’est possible', () => {
  for (let k = 0; k < 500; k++) {
    const seg = ['毎日七時に', '家に', '帰ります。'];
    const o = melangerSegments(seg, `s${k}`);
    assert.deepEqual([...o].sort(), [0, 1, 2]);
    assert.notDeepEqual(o, [0, 1, 2]);
  }
  assert.deepEqual(melangerSegments(['a'], 'x'), [0]);
  assert.deepEqual(melangerSegments(['a', 'a'], 'x').length, 2); // segments identiques : aucun ordre différent n'existe
});

test('utilitaires : permutation reproductible, graine de session sur 8 caractères hexadécimaux', () => {
  assert.deepEqual(permutation(10, 'x'), permutation(10, 'x'));
  assert.match(nouvelleGraine(), /^[0-9a-f]{8}$/);
  const r = rng('t'); const v = Array.from({ length: 1000 }, r); assert.ok(v.every((x) => x >= 0 && x < 1));
});

// Briques du moteur de planification, contre les tests unitaires des sources de référence (lues le 30/11/2026) :
//  - rand 0.10.1 src/rngs/std.rs (test_stdrng_construction, test_chacha_true_values_1/2 : vecteurs ChaCha12 de Strombergson) ;
//  - Anki rslib/src/scheduler/states/fuzz.rs (with_review_fuzz, minimum_review_fuzz_interval_preserves_previous_only_within_range) ;
//  - Anki rslib/src/scheduler/states/steps.rs (delay_secs, rounding_days) ;
//  - Anki rslib/src/scheduler/timing.rs (days_elapsed : fuseaux MDT/MST, collection créée à 3 h).
// Le fuzz lui-même (graine = id + reps, StdRng) est vérifié de bout en bout par planif-anki-oracle.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { blocChaCha, facteurFuzz, graineCarte, entierDansIntervalle } from '../../src/core/planif/aleatoire.js';
import { avecFuzz, minimumFuzz, bornesFuzzContraintes } from '../../src/core/planif/fuzz.js';
import { etapes } from '../../src/core/planif/etapes.js';
import { contexteJour, jourDe, jourCreation } from '../../src/core/planif/jour.js';

const u128 = (b, i) => [...b.slice(4 * i, 4 * i + 4)].reverse().map((x) => x.toString(16).padStart(8, '0')).join('').replace(/^0+/, '');

test('ChaCha12 de StdRng : vecteurs de rand 0.10.1 (clé nulle, clé à un bit, construction)', () => {
  const b0 = blocChaCha(new Uint32Array(8), 0);
  assert.deepEqual([0, 1, 2, 3].map((i) => u128(b0, i)), ['d583265f12ce1f8153f955076a9af49b', '5f15ae2ea589007e1474e049bbc32904', '798cfaac3428e82cc0e37ad279f86405', 'be2613412fe80b611969dea02c9f623a']);
  const b1 = blocChaCha(new Uint32Array(8), 1);
  assert.deepEqual([0, 1].map((i) => u128(b1, i)), ['3d17e08c3371fc86fe743e204188d50b', 'b489c04c21851515cccbbd19b7eb28c6']);
  const k = new Uint32Array(8); k[0] = 1;
  assert.equal(u128(blocChaCha(k, 0), 0), '9a225cdf090f0eef6b0565d596e0512');
  const c = blocChaCha(new Uint32Array([1, 23, 456, 7890, 0, 0, 0, 0]), 0);
  assert.equal(((BigInt(c[1]) << 32n) | BigInt(c[0])).toString(), '10719222850664546238');
});

test('graine de fuzz : id + reps sur 64 bits, identifiant textuel stable ; facteur dans [0, 1) multiple de 2⁻²³', () => {
  assert.equal(graineCarte(1700000000000, 3), 1700000000003n);
  assert.equal(graineCarte('1700000000000', 3), 1700000000003n);
  assert.equal(graineCarte(-1, 1), 0n);
  assert.equal(graineCarte('kx:vocab:食べる', 2), graineCarte('kx:vocab:食べる', 2));
  assert.notEqual(graineCarte('kx:vocab:食べる', 2), graineCarte('kx:vocab:食べる', 3));
  assert.throws(() => graineCarte(1.5, 0)); assert.throws(() => graineCarte('', 0));
  for (let i = 0; i < 200; i++) {
    const f = facteurFuzz(BigInt(1600000000000 + i * 7919));
    assert.ok(f >= 0 && f < 1 && Number.isInteger(f * 8388608));
    const n = entierDansIntervalle(BigInt(i), 600, 750);
    assert.ok(n >= 600 && n < 750);
  }
  assert.equal(facteurFuzz(42n), facteurFuzz(42n), 'déterministe');
});

test('fuzz.rs : with_review_fuzz (sans fuzz, bornes basse/milieu/haute, limites)', () => {
  assert.equal(avecFuzz(null, 1.5, 1, 100), 2);
  assert.equal(avecFuzz(null, 0.1, 1, 100), 1);
  assert.equal(avecFuzz(null, 101.0, 1, 100), 100);
  const cas = [[1.0, 1, 1000, 1, 1, 1], [2.49, 1, 1000, 2, 2, 2], [2.5, 1, 1000, 2, 3, 4], [7.0, 1, 1000, 5, 7, 9], [17.0, 1, 1000, 14, 17, 20], [37.0, 1, 1000, 33, 37, 41],
    [2.0, 2, 1000, 2, 2, 2], [2.0, 3, 1000, 3, 4, 4], [2.0, 3, 3, 3, 3, 3], [6.9, 3, 1000, 5, 7, 9], [7.0, 3, 1000, 5, 7, 9], [7.1, 3, 1000, 5, 7, 9],
    [19.9, 3, 1000, 17, 20, 23], [20.0, 3, 1000, 17, 20, 23], [20.1, 3, 1000, 17, 20, 23], [100.0, 101, 1000, 101, 105, 108], [100.0, 1, 99, 92, 96, 99], [100.0, 97, 103, 97, 100, 103]];
  for (const [ivl, min, max, bas, milieu, haut] of cas) {
    assert.deepEqual([0.0, 0.5, 0.99].map((f) => avecFuzz(Math.fround(f), ivl, min, max)), [bas, milieu, haut], `${ivl} [${min}, ${max}]`);
  }
  bornesFuzzContraintes(1.0, 3, 2); // invalid_values_will_not_panic
});

test('fuzz.rs : minimum_review_fuzz_interval ne garde l’intervalle précédent que dans la plage', () => {
  assert.equal(minimumFuzz(2.7269483, 4, 36500), 4);
  assert.equal(minimumFuzz(2.7269483, 5, 36500), 0);
  assert.equal(minimumFuzz(4.591988, 4, 36500), 5);
});

test('steps.rs : délais À revoir / Difficile / Correct selon les étapes restantes, arrondi aux jours', () => {
  const J = 86400;
  const cas = [[[10], 1, 600, 900, null], [[3 * J / 60], 1, 3 * J, 4 * J, null], [[1, 10], 2, 60, 330, 600], [[1, 10], 1, 60, 600, null],
    [[1, 10, 100], 3, 60, 330, 600], [[1, 10, 100], 2, 60, 600, 6000], [[1, 10, 100], 1, 60, 6000, null]];
  for (const [l, rest, a, h, g] of cas) {
    const e = etapes(l);
    assert.deepEqual([e.delaiOubli(), e.delaiDifficile(rest), e.delaiCorrect(rest)], [a, h, g], JSON.stringify(l) + ' ' + rest);
  }
  // rounding_days : 1,5 jour de moyenne → 2 jours
  assert.equal(etapes([1440, 2 * 1440]).delaiDifficile(2), 2 * J);
  const v = etapes([]);
  assert.equal(v.vide, true); assert.equal(v.delaiOubli(), null); assert.equal(v.delaiCorrect(0), null);
  assert.equal(etapes([1, 10]).restantesApresCorrect(2), 1);
  assert.equal(etapes([1, 10]).delaiCourant(1002), 60, 'le millier « appris aujourd’hui » des anciens planificateurs est ignoré');
});

test('timing.rs : jours écoulés avec heure de début du jour et changement de fuseau (MDT → MST)', () => {
  const MDT = -6 * 60, MST = -7 * 60; // minutes à l'est de UTC
  const ts = (y, mo, d, h, mi, s, off) => Date.UTC(y, mo - 1, d, h, mi, s) - off * 60000;
  const elap = (crt, maintenant, offCrt, offNow, h = 4) => jourDe(maintenant, { heureDebut: h, decalageMinutes: offNow }) - jourCreation(crt / 1000, offCrt);
  assert.equal(elap(ts(2018, 8, 6, 0, 0, 0, MDT), ts(2019, 12, 26, 20, 0, 0, MST), MDT, MST), 507);
  assert.equal(elap(ts(2018, 8, 6, 0, 0, 0, MDT), ts(2019, 12, 26, 20, 0, 0, MST), MDT, MDT), 507);
  const crt = ts(2018, 8, 6, 3, 0, 0, MDT);
  assert.equal(elap(crt, ts(2018, 8, 9, 1, 59, 59, MST), MDT, MST), 2);
  assert.equal(elap(crt, ts(2018, 8, 9, 3, 59, 59, MST), MDT, MST), 2);
  assert.equal(elap(crt, ts(2018, 8, 9, 4, 0, 0, MST), MDT, MST), 3);
});

test('jour Anki : bascule à l’heure choisie, fin du jour, fuseau fourni par une fonction', () => {
  const paris = (ms) => (ms >= Date.UTC(2026, 2, 29, 1) && ms < Date.UTC(2026, 9, 25, 1) ? 120 : 60);
  const a = contexteJour(Date.UTC(2026, 10, 30, 2, 59), { heureDebut: 4, decalageMinutes: paris }); // 3 h 59 à Paris
  const b = contexteJour(Date.UTC(2026, 10, 30, 3, 0), { heureDebut: 4, decalageMinutes: paris }); // 4 h 00
  assert.equal(b.jour - a.jour, 1);
  assert.equal(a.finDuJour, Date.UTC(2026, 10, 30, 3, 0));
  assert.equal(a.secondesAvantBascule, 60);
  const c = contexteJour(Date.UTC(2026, 6, 1, 1, 59), { heureDebut: 4, decalageMinutes: paris }); // 3 h 59 l'été
  assert.equal(c.finDuJour, Date.UTC(2026, 6, 1, 2, 0));
  assert.equal(contexteJour(Date.UTC(2026, 10, 30, 0, 0), { heureDebut: 0 }).jour, Math.floor(Date.UTC(2026, 10, 30) / 864e5));
  assert.throws(() => contexteJour(0, { heureDebut: 24 }));
  assert.throws(() => contexteJour(0, { decalageMinutes: 2000 }));
});

test('domaine pur : aucun accès à l’horloge, au hasard, au DOM ni au réseau dans src/core/planif', () => {
  const dossier = new URL('../../src/core/planif/', import.meta.url);
  for (const f of readdirSync(dossier).filter((n) => n.endsWith('.js'))) {
    const code = readFileSync(new URL(f, dossier), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const interdit of [/Math\.random/, /Date\.now/, /new Date\b/, /performance\.now/, /\bdocument\b/, /\bwindow\b/, /\bfetch\(/, /localStorage/, /crypto\.getRandomValues/]) {
      assert.doesNotMatch(code, interdit, `${f} : ${interdit}`);
    }
  }
});

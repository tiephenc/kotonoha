// core/generation-items : génération déterministe, mélange par graine, contrôle §5.7 (positions 100/n ± 5, options distinctes, clé unique).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateur, melanger, genererBanque, controlerBanque, positionsEquilibrees } from '../../src/core/generation-items.js';

const cibles = (k, pool = 'abcdefghij') => Array.from({ length: k }, (_, i) => ({
  id: `t${i}`, enonce: `question ${i}`, reponse: `r${i}`,
  candidats: [{ raison: 'proche', valeurs: [`p${i}a`, `p${i}b`] }, { raison: 'reste', valeurs: [...pool].map((c) => c + i) }],
}));

test('générateur : même graine, même suite ; graines différentes, suites différentes', () => {
  const a = generateur('g'), b = generateur('g'), c = generateur('h');
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b), sc = Array.from({ length: 5 }, c);
  assert.deepEqual(sa, sb); assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
});
test('mélange : permutation, entrée intacte, reproductible', () => {
  const l = [1, 2, 3, 4, 5, 6]; const m = melanger(l, generateur(1));
  assert.deepEqual([...m].sort(), l); assert.deepEqual(l, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(m, melanger(l, generateur(1)));
});
test('positions équilibrées : chaque position à une unité près', () => {
  for (const [k, n] of [[10, 4], [37, 4], [100, 3], [7, 5]]) {
    const c = Array(n).fill(0); for (const p of positionsEquilibrees(k, n, generateur(k))) c[p]++;
    assert.ok(Math.max(...c) - Math.min(...c) <= 1, `${k}/${n}`);
  }
});
test('banque : déterministe pour une graine, différente pour une autre', () => {
  const a = genererBanque({ cibles: cibles(40), graine: 'x' }), b = genererBanque({ cibles: cibles(40), graine: 'x' }), c = genererBanque({ cibles: cibles(40), graine: 'y' });
  assert.deepEqual(a, b); assert.notDeepEqual(a, c);
});
test('banque : 4 options, clé unique, aucun doublon, distracteurs justifiés, paliers respectés', () => {
  const items = genererBanque({ cibles: cibles(40), graine: 's' });
  for (const it of items) {
    assert.equal(it.options.length, 4); assert.equal(it.options[it.cle], it.reponse);
    assert.equal(new Set(it.options).size, 4); assert.equal(it.distracteurs.length, 3);
    assert.ok(it.distracteurs.every((d) => d.raison));
    assert.equal(it.distracteurs.filter((d) => d.raison === 'proche').length, 2, 'les deux proches passent avant le reste');
  }
  const r = controlerBanque(items); assert.equal(r.ok, true); assert.equal(r.effectif, 40);
});
test('banque : réponse ou valeur déjà retenue jamais redonnée comme distracteur', () => {
  const [it] = genererBanque({ cibles: [{ id: 'a', enonce: 'q', reponse: 'x', candidats: [{ raison: 'p', valeurs: ['x', ' x ', 'y', 'y', 'z', 'w'] }] }], graine: 1 });
  assert.equal(new Set(it.options.map((o) => o.trim())).size, 4);
});
test('banque : pas assez de distracteurs, n invalide, cible en double : refusés', () => {
  assert.throws(() => genererBanque({ cibles: [{ id: 'a', enonce: 'q', reponse: 'x', candidats: [{ raison: 'p', valeurs: ['y'] }] }], graine: 1 }), /requis/);
  assert.throws(() => genererBanque({ cibles: cibles(2), n: 1, graine: 1 }), /entier/);
  assert.throws(() => genererBanque({ cibles: [...cibles(1), ...cibles(1)], graine: 1 }), /double/);
});
test('contrôle : une banque équilibrée est conforme ; positions rapportées en chiffres', () => {
  const r = controlerBanque(genererBanque({ cibles: cibles(100), graine: 'e' }));
  assert.equal(r.positions.equilibre, true); assert.deepEqual(r.positions.comptes, [25, 25, 25, 25]); assert.equal(r.positions.cible, 25);
});
test('contrôle : clé toujours en première position = déséquilibre refusé (100/n ± 5)', () => {
  const items = genererBanque({ cibles: cibles(40), graine: 'e' }).map((it) => { const o = it.options.filter((_, i) => i !== it.cle); o.unshift(it.reponse); return { ...it, options: o, cle: 0 }; });
  const r = controlerBanque(items); assert.equal(r.ok, false); assert.equal(r.positions.equilibre, false);
  assert.ok(r.echecs.some((e) => e.id === '(banque)' && /hors de 25/.test(e.motif)));
});
test('contrôle : limite à 100/n + 5 points acceptée, au-delà refusée', () => {
  const mk = (cles) => cles.map((cle, i) => ({ id: `i${i}`, enonce: `q${i}`, options: ['a', 'b', 'c', 'd'], cle, reponse: 'abcd'[cle] }));
  const ok = [...Array(30).fill(0), ...Array(24).fill(1), ...Array(23).fill(2), ...Array(23).fill(3)];   // 30 % : écart exactement 5
  assert.equal(controlerBanque(mk(ok)).positions.equilibre, true);
  const ko = [...Array(31).fill(0), ...Array(23).fill(1), ...Array(23).fill(2), ...Array(23).fill(3)];  // 31 % : écart 6
  assert.equal(controlerBanque(mk(ko)).positions.equilibre, false);
});
test('contrôle : doublon d’options, clé non unique, clé hors options, mauvais nombre, énoncé en double, banque vide', () => {
  const base = { enonce: 'q', options: ['a', 'b', 'c', 'd'], cle: 0, reponse: 'a' };
  const motifs = (it) => controlerBanque([{ id: 'x', ...base, ...it }]).echecs.filter((e) => e.id === 'x').map((e) => e.motif).join('|');
  assert.match(motifs({ options: ['a', 'b', 'b ', 'd'] }), /options en double/);
  assert.match(motifs({ options: ['a', 'a', 'c', 'd'], cle: 1 }), /options en double/);
  assert.match(motifs({ options: ['a', 'a', 'c', 'd'], cle: 0 }), /clé non unique/);
  assert.match(motifs({ cle: 4 }), /clé hors des options/);
  assert.match(motifs({ options: ['a', 'b', 'c'] }), /nombre d'options/);
  assert.match(motifs({ reponse: 'b' }), /ne désigne pas la réponse/);
  assert.match(controlerBanque([{ id: 'x', ...base }, { id: 'y', ...base }]).echecs.map((e) => e.motif).join('|'), /énoncé en double/);
  assert.equal(controlerBanque([]).ok, false);
});

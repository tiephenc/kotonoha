// Jeux de détente : rizières toujours solubles, ricochets, souffle (logique pure).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genererRizieres, eauAtteinte, resolu, pivoter, aider, tourner, nbCanaux, simulerLancer, etatSouffle, dureeCycle, MOTIFS_SOUFFLE, TAILLES_RIZIERES } from '../../src/ui/app/espaces/detente/jeux-logique.js';

const graine = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

test('tourner : quatre quarts de tour = identité, un canal reste un canal', () => {
  for (let m = 0; m < 16; m++) { assert.equal(tourner(m, 4), m); assert.equal(nbCanaux(tourner(m, 1)), nbCanaux(m)); }
  assert.equal(tourner(1, 1), 2);
});
test('rizières : toujours solubles (arbre couvrant), jamais résolues au départ, le coup de pouce converge', () => {
  for (const n of TAILLES_RIZIERES) for (let s = 1; s <= 25; s++) {
    let g = genererRizieres(n, graine(s * 7 + n));
    assert.equal(g.base.reduce((t, m) => t + nbCanaux(m), 0), 2 * (n * n - 1));
    assert.equal(resolu({ ...g, rot: g.base.map(() => 0) }), true);
    assert.equal(resolu(g), false);
    for (let k = 0; k < n * n * 4 && !resolu(g); k++) { const r = aider(g); if (!r) break; g = r.grille; }
    assert.equal(resolu(g), true);
  }
});
test('rizières : pivoter une case ne change que cette case', () => {
  const g = genererRizieres(4, graine(3)), p = pivoter(g, 5);
  assert.equal(p.rot[5], (g.rot[5] + 1) % 4);
  assert.deepEqual(p.rot.filter((_, i) => i !== 5), g.rot.filter((_, i) => i !== 5));
  assert.ok(eauAtteinte(g).has(g.source));
});
test('ricochets : un angle rasant rebondit plus qu’un angle raide ; résultat déterministe', () => {
  const a = simulerLancer(0.12, 0.8), b = simulerLancer(0.8, 0.8);
  assert.ok(a.rebonds > b.rebonds); assert.deepEqual(simulerLancer(0.12, 0.8), a);
  assert.ok(['plouf', 'rive'].includes(a.fin)); assert.ok(a.points.length > 5);
  assert.doesNotThrow(() => simulerLancer(-5, -5)); assert.doesNotThrow(() => simulerLancer(9, 9));
});
test('souffle : phases et échelle bornées, cycle périodique', () => {
  for (const id of Object.keys(MOTIFS_SOUFFLE)) {
    const c = dureeCycle(id) * 1000;
    for (let ms = 0; ms < c * 2; ms += 250) { const e = etatSouffle(id, ms); assert.ok(e.echelle >= 0 && e.echelle <= 1); assert.ok(e.restant >= 1); assert.deepEqual(etatSouffle(id, ms + c), e); }
    assert.equal(etatSouffle(id, 0).libelle, 'Inspirez'); assert.ok(etatSouffle(id, 0).echelle < 0.01);
  }
  assert.equal(etatSouffle('4-4', 4000).libelle, 'Expirez'); assert.ok(etatSouffle('4-4', 3999).echelle > 0.99);
  assert.doesNotThrow(() => etatSouffle('inconnu', 100));
});

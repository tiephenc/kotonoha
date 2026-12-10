// KOTONOHA 2 · les escales et les trajets mis en scène : positions des lanternes et des promeneurs, trajets connus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guirlande, promeneurs } from '../../src/ui/app/espaces/maison/escales.js';
import { TRAJETS_MIS_EN_SCENE } from '../../src/ui/app/espaces/maison/trajets.js';
import { LIEUX_ESCALE } from '../../src/ui/app/espaces/maison/voyages.js';
import { W } from '../../src/ui/app/espaces/maison/geometrie.js';

test('les guirlandes restent dans le ciel, et seulement dans les lieux de fête', () => {
  const fetes = LIEUX_ESCALE.filter((l) => guirlande(l).length);
  assert.ok(fetes.length >= 5 && fetes.length < LIEUX_ESCALE.length);
  for (const l of fetes) for (const [x, y] of guirlande(l)) assert.ok(x > 0 && x < W && y >= 0 && y < 40, `${l} ${x},${y}`);
});

test('les promeneurs passent sans quitter le cadre de plus de leur largeur, et marchent à pas alternés', () => {
  for (const t of [0, 3.7, 120, 9999]) for (const p of promeneurs(t)) { assert.ok(p.x >= -31 && p.x <= W + 31, `${t} ${p.x}`); assert.ok(p.pas === 0 || p.pas === 1); }
  assert.notDeepEqual(promeneurs(0).map((p) => p.x), promeneurs(5).map((p) => p.x));
});

test('chaque trajet du moteur a sa mise en scène', () => {
  assert.deepEqual([...TRAJETS_MIS_EN_SCENE].sort(), ['avion', 'bus', 'taxi', 'train', 'velo']);
});

// KOTONOHA 2.0 · cycle de finalisation : révisions annoncées après une erreur, point final des corrections.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { preparerRevision, jourLocal } from '../../src/core/revision.js';
import { pointFinal } from '../../src/core/exercices.js';

const t = Date.UTC(2026, 10, 28, 10);
const op = (n, subject, ok) => ({ op: `o${n}`, type: 'answer', subject, t: t + n, at: t + n, payload: { ok, ctx: 'pratique', item: 'kc:x', fmt: 'qcm', prv: 2 } });

test('révisions : une question manquée aujourd’hui est annoncée pour demain ; une réussie donne une prochaine échéance', () => {
  const rate = preparerRevision({ derived: { sorted: [op(1, 'kf:v2:quiz:211~0#G-COMP', false), op(2, 'kf:v2:quiz:211~1#G-COMP', false)], neutralized: [] }, maintenant: t });
  assert.equal(rate.etat, 'vide'); assert.equal(rate.demain, 2); assert.equal(rate.prochaine, null);
  const reussie = preparerRevision({ derived: { sorted: [op(1, 'kf:v2:quiz:211~0#G-COMP', true)], neutralized: [] }, maintenant: t });
  assert.equal(reussie.demain, 0); assert.ok(reussie.prochaine > jourLocal(t));
  // le lendemain, la question manquée n'est plus « pour demain » : elle est à reprendre
  const lendemain = preparerRevision({ derived: { sorted: [op(1, 'kf:v2:quiz:211~0#G-COMP', false)], neutralized: [] }, maintenant: t + 864e5 });
  assert.equal(lendemain.demain, 0);
});

test('point final : aucun point ajouté après une ponctuation qui termine déjà la phrase', async () => {
  for (const s of ['マリーさんはフランス人です。', '行きたいけど、', 'なぜ？', 'Oui.', '「はい」']) assert.equal(pointFinal(s), '', s);
  for (const s of ['きれい', 'Oui', '五本']) assert.equal(pointFinal(s), '.', s);
});

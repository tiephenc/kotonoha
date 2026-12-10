// Tests du noyau : identifiants (T-ID-01, T-ID-02), horloge, opérations. node --test v2/tests/unit/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { uuidv7, uuidv7Time, isUuidv7, newId, isId, setReserved } from '../../src/core/ids.js';
import { Clock, cmpHlc } from '../../src/core/hlc.js';
import { canonical, round } from '../../src/core/canon.js';
import { makeOp, validate, readOp, cmpOps, SCHEMA } from '../../src/core/ops.js';

test('T-ID-01 unicité et forme : 200 000 UUIDv7, monotones dans une même milliseconde', () => {
  const seen = new Set(); let prev = '';
  for (let i = 0; i < 200_000; i++) {
    const u = uuidv7(1_794_000_000_000 + Math.floor(i / 5000)); // 5 000 identifiants par milliseconde
    assert.ok(isUuidv7(u), u);
    assert.ok(u > prev, 'ordre de création');
    prev = u; seen.add(u);
  }
  assert.equal(seen.size, 200_000);
  assert.equal(uuidv7Time(uuidv7(1_794_000_123_456)) >= 1_794_000_123_456, true);
});

test('T-ID-01 une horloge qui recule ne produit ni doublon ni identifiant antérieur', () => {
  const a = uuidv7(1_794_000_500_000), b = uuidv7(1_794_000_000_000);
  assert.ok(b > a);
});

test('T-ID-02 les espaces anki: et v1: ne sont jamais générés ; un identifiant réservé n’est jamais rendu', () => {
  assert.throws(() => newId('anki'), /jamais généré/);
  assert.throws(() => newId('v1'), /jamais généré/);
  assert.throws(() => newId('ku'), /type/);
  let calls = 0; const refused = [];
  setReserved({ has: (id) => { if (calls++ < 3) { refused.push(id); return true; } return false; } });
  try {
    const id = newId('op');
    assert.equal(calls, 4);
    assert.ok(!refused.includes(id));
    assert.ok(isId(id, 'op'));
  } finally { setReserved([]); }
  assert.ok(isId(newId('ku', 'doc'), 'ku', 'doc'));
  assert.ok(!isId('ku:doc:pas-un-uuid', 'ku', 'doc'));
});

test('HLC : monotone malgré une horloge qui recule ; causalité à la réception ; horloge gelée', () => {
  let p = 1000; const c = new Clock([0, 0], () => p);
  const a = c.tick(); p = 500; const b = c.tick();
  assert.ok(cmpHlc(b, a) > 0);
  const r = [5000, 7]; const after = c.recv(r); const next = c.tick();
  assert.ok(cmpHlc(after, r) > 0 && cmpHlc(next, after) > 0);
  assert.equal(c.checkDrift(p + 2 * 3600_000), 'gelee');
  p = 9_000_000; const f = c.tick();
  assert.equal(f[0], next[0], 'gelée : seul le compteur avance');
  assert.equal(c.checkDrift(p), 'ok');
});

test('forme canonique : clés triées, exacte pour l’identité, arrondie pour les vues, -0 normalisé', () => {
  // Identité (opérations, objets, sauvegardes) : forme exacte ; deux valeurs distinctes ne se confondent jamais (M3).
  assert.equal(canonical({ b: 1, a: [0.1 + 0.2, -0] }), '{"a":[0.30000000000000004,0],"b":1}');
  assert.notEqual(canonical({ a: 0.1 + 0.2 }), canonical({ a: 0.3 }));
  // Empreinte de vue : forme arrondie, stable d'un moteur à l'autre.
  assert.equal(canonical({ b: 1, a: [0.1 + 0.2, -0] }, true), '{"a":[0.3,0],"b":1}');
  assert.equal(round(1 / 3), 0.333333);
  assert.throws(() => canonical({ a: NaN }));
});

const base = () => ({ dev: newId('dev'), hlc: [1, 0], t: 1_794_000_000_000 });

test('opérations : validation stricte, aucun texte libre, schéma plus récent refusé', () => {
  const o = makeOp({ type: 'answer', subject: 'kc:item:demo', payload: { ok: true, ms: 1200 }, ...base() });
  assert.deepEqual(validate(o), []);
  assert.ok(validate({ ...o, extra: 1 }).some((e) => e.includes('champ inconnu')));
  assert.ok(validate({ ...o, payload: { ok: true, texte: 'réponse libre' } }).includes('contenu invalide'));
  assert.ok(validate({ ...o, subject: 'x'.repeat(201) }).includes('sujet invalide'));
  // m6 : aucune phrase par les sujets ni par les valeurs de préférence ou de plan
  assert.ok(validate({ ...o, subject: 'ma réponse en clair' }).includes('sujet invalide'));
  assert.ok(validate({ ...o, subject: 'kc:item:ma réponse' }).includes('sujet invalide'));
  const pref = (v) => validate(makeOpRaw('pref', 'theme', { v }));
  const makeOpRaw = (type, subject, payload) => ({ ...o, type, subject, payload });
  assert.deepEqual(pref('nuit'), []); assert.deepEqual(pref(3), []); assert.deepEqual(pref(true), []);
  assert.ok(pref('Je préfère le thème sombre').includes('contenu invalide'));
  assert.ok(pref(0.5).includes('contenu invalide'));
  assert.ok(validate(makeOpRaw('plan', '2026-11-14|kc:item:demo', { v: 'fait' })).length === 0);
  assert.ok(validate(makeOpRaw('plan', '2026-11-14|une note libre', { v: 'fait' })).includes('sujet invalide'));
  assert.throws(() => readOp({ ...o, s: SCHEMA + 1 }), (e) => e.code === 'schema-newer');
  assert.throws(() => makeOp({ type: 'doc.rev', subject: newId('ku', 'doc'), payload: { obj: { id: newId('ku', 'obj'), h: 'court' }, parent: null }, ...base() }));
  const cut = { type: 'cut', subject: newId('ku', 'cut'), payload: { kind: 'restart', ops: [o.op], part: 1, parts: 1 }, ...base() };
  assert.ok(makeOp(cut));
  assert.throws(() => makeOp({ ...cut, payload: { ...cut.payload, part: 2 } }));
  assert.throws(() => makeOp({ ...cut, payload: { kind: 'date', ops: [o.op], part: 1, parts: 1 } }), 'date exige cats et since');
});

test('ordre total (HLC, appareil, opération)', () => {
  const x = { hlc: [5, 0], dev: 'dev:b', op: 'op:1' }, y = { hlc: [5, 0], dev: 'dev:a', op: 'op:2' }, z = { hlc: [4, 9], dev: 'dev:z', op: 'op:3' };
  assert.deepEqual([x, y, z].sort(cmpOps), [z, y, x]);
});

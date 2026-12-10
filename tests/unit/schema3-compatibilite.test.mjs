// Schéma 3 des opérations (lot B+D1) : note à quatre niveaux, gestion des fiches, options ; compatibilité avec le schéma 2.
// Un « appareil de schéma 2 » est le code de cette application, copié à part, avec `SCHEMA = 2` : c'est exactement ce qu'exécute
// un appareil encore en cache de la version précédente (les champs et types du schéma 3 ne font qu'AJOUTER).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { verifyBackup, planRestore, applyRestore, backupJournal } from '../../src/infra/backup.js';
import { validate, makeOp, SCHEMA, TYPES, categoryOf } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { derive } from '../../src/core/derive.js';
import { SCHEMA_IMPORT_V1 } from '../../src/core/migration-v1.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
const SRC = fileURLToPath(new URL('../../src/', import.meta.url));
const dossier = mkdtempSync(join(tmpdir(), 'kx-schema2-'));
after(() => rmSync(dossier, { recursive: true, force: true }));

/** Code de l'application tel qu'un appareil de schéma 2 l'exécute. */
async function clientSchema2() {
  cpSync(SRC, join(dossier, 'src'), { recursive: true });
  const f = join(dossier, 'src', 'core', 'ops.js');
  const s = readFileSync(f, 'utf8');
  assert.match(s, /export const SCHEMA = 3;/);
  writeFileSync(f, s.replace('export const SCHEMA = 3;', 'export const SCHEMA = 2;'));
  const imp = (p) => import(pathToFileURL(join(dossier, 'src', p)).href);
  const [journal, sync, backup, ops, store] = await Promise.all([imp('app/journal.js'), imp('infra/sync.js'), imp('infra/backup.js'), imp('core/ops.js'), imp('infra/store-memory.js')]);
  assert.equal(ops.SCHEMA, 2);
  return { openJournal: journal.openJournal, createSync: sync.createSync, backupJournal: backup.backupJournal, verifyBackup: backup.verifyBackup, memoryStore: store.memoryStore };
}
const ancien = await clientSchema2();

const base = { dev: newId('dev', undefined, T0), hlc: [T0, 0], t: T0 };
const op = (type, subject, payload) => ({ op: newId('op', undefined, T0), type, s: SCHEMA, ...base, subject, payload, origin: 'v2' });

test('schéma 3 : `g` de 1 à 4, toujours cohérent avec `ok` ; une réponse sans `g` reste valide', () => {
  assert.equal(SCHEMA, 3);
  const S = 'kf:vocab:l1-0#V-SEN';
  for (const g of [1, 2, 3, 4]) assert.deepEqual(validate(op('answer', S, { ok: g > 1, g, ms: 1200 })), [], `g = ${g}`);
  assert.ok(validate(op('answer', S, { ok: true, g: 1 })).length, 'À revoir avec ok vrai : refusé');
  assert.ok(validate(op('answer', S, { ok: false, g: 3 })).length, 'Correct avec ok faux : refusé');
  for (const g of [0, 5, 2.5, '3', null]) assert.ok(validate(op('answer', S, { ok: true, g })).length, `g = ${g}`);
  assert.deepEqual(validate(op('answer', S, { ok: true })), [], 'sans g');
  assert.deepEqual(validate({ ...op('answer', S, { ok: false, ms: 900 }), s: 2 }), [], 'schéma 2');
  assert.ok(validate({ ...op('answer', S, { ok: true, g: 3 }), s: SCHEMA + 1 }).some((e) => e.startsWith('schéma plus récent')));
});

test('schéma 3 : gestion des fiches (suspendre, enfouir, drapeau, oublier) et options, en liste blanche stricte', () => {
  const A = 'anki:0190aaaa-0000-7000-8000-000000000000:1780000000001', K = 'kf:kanji:u65e5#K-SEN';
  for (const s of [A, K]) {
    assert.deepEqual(validate(op('card.suspend', s, { on: true })), []); assert.deepEqual(validate(op('card.suspend', s, { on: false })), []);
    assert.deepEqual(validate(op('card.bury', s, { j: 20777, on: true })), []);
    for (const f of [0, 1, 7]) assert.deepEqual(validate(op('card.flag', s, { f })), []);
    assert.deepEqual(validate(op('card.forget', s, {})), []);
  }
  assert.ok(validate(op('card.flag', A, { f: 8 })).length, 'drapeau 8 inconnu');
  assert.ok(validate(op('card.suspend', 'kc:w.keiken', { on: true })).length, 'sujet : carte Anki ou fiche native seulement');
  assert.ok(validate(op('card.bury', A, { j: -1, on: true })).length);
  assert.ok(validate(op('card.forget', A, { compteurs: true })).length, 'champ inconnu');
  assert.ok(validate(op('card.suspend', A, { on: 'oui' })).length);
  const P = 'anki:0190aaaa-0000-7000-8000-000000000000#1780928975152';
  assert.deepEqual(validate(op('fiches.opt', 'fiches', { k: 'nouvellesJour', v: 15 })), []);
  assert.deepEqual(validate(op('fiches.opt', 'fiches.kanji', { k: 'etapes', v: [1, 10, 60] })), []);
  assert.deepEqual(validate(op('fiches.opt', P, { k: 'retention', v: 92 })), []);
  assert.deepEqual(validate(op('fiches.opt', P, { k: 'retention', v: null })), [], 'null retire le réglage');
  assert.deepEqual(validate(op('fiches.opt', 'fiches', { k: 'melange', v: 'apres' })), []);
  for (const [s, p] of [['fiches', { k: 'retention', v: 0.9 }], ['fiches', { k: 'inconnue', v: 1 }], ['fiches', { k: 'etapes', v: [0] }], ['paquet', { k: 'nouvellesJour', v: 1 }], ['fiches', { k: 'melange', v: 'Une phrase' }], ['fiches.contexte', { k: 'nouvellesJour', v: 1 }]]) assert.ok(validate(op('fiches.opt', s, p)).length, JSON.stringify([s, p]));
  assert.equal(categoryOf('card.suspend'), 'DC-2'); assert.equal(categoryOf('fiches.opt'), 'DC-4');
  assert.ok(['card.suspend', 'card.bury', 'card.flag', 'card.forget', 'fiches.opt'].every((t) => TYPES[t]));
});

test('dérivation : les opérations du schéma 3 n’altèrent ni les règles ni la vue des opérations antérieures', () => {
  const d1 = derive([op('answer', 'kf:vocab:l1-0#V-SEN', { ok: true })]);
  const d2 = derive([op('answer', 'kf:vocab:l1-0#V-SEN', { ok: true }), { ...op('card.flag', 'kf:vocab:l1-0#V-SEN', { f: 2 }), op: newId('op', undefined, T0 + 1) }]);
  assert.deepEqual(d2.view.learn, d1.view.learn); assert.equal(d2.view.n, 2); assert.equal(d2.view.s, 3);
});

test('migration V1 : schéma des opérations d’import figé à 2 (même import, mêmes opérations, quelle que soit la version)', () => {
  assert.equal(SCHEMA_IMPORT_V1, 2);
});

test('sauvegarde faite par un appareil de schéma 2 : vérifiée à blanc et restaurée à l’identique par le schéma 3', async () => {
  let t = T0; const j2 = await ancien.openJournal({ store: ancien.memoryStore(), now: () => (t += 1000) });
  await j2.record('answer', 'kf:vocab:l1-0#V-SEN', { ok: true, ms: 1500 });
  await j2.record('answer', 'anki:0190aaaa-0000-7000-8000-000000000000:17', { ok: false });
  await j2.record('pref', 'rythme', { v: 30 });
  await j2.revise(newId('ku', 'doc', t), 'note de l’apprenant');
  const { text } = await ancien.backupJournal(j2, t + 5000);
  const b = JSON.parse(text);
  assert.equal(b.header.schema, 2); assert.ok(b.ops.every((o) => o.s === 2));
  const v = await verifyBackup(text);
  assert.equal(v.ok, true, v.errors.join(' ; ')); assert.deepEqual(v.notes, [], 'mêmes règles : dérivation à blanc comparée, sans note');
  // altération toujours détectée sur une sauvegarde de schéma 2
  const alt = JSON.parse(text); alt.parts.derived.stateHash = '0'.repeat(64);
  const { hashOf } = await import('../../src/core/canon.js'); alt.sha256 = await hashOf({ header: alt.header, parts: alt.parts });
  assert.equal((await verifyBackup(JSON.stringify(alt))).code, 'altere');
  let u = T0 + 1e6; const j3 = await openJournal({ store: memoryStore(), now: () => (u += 1000) });
  const plan = await planRestore(j3, text);
  assert.equal(plan.ok, true, plan.message);
  await applyRestore(j3, plan, u + 1);
  for (const o of b.ops) assert.deepEqual(j3.ops.find((x) => x.op === o.op), o, `opération ${o.op} identique`);
  // et dans l'autre sens : un appareil de schéma 2 refuse une sauvegarde de schéma 3, sans rien écrire
  await j3.record('answer', 'kf:vocab:l1-0#V-SEN', { ok: true, g: 4 });
  const { text: t3 } = await backupJournal(j3, u + 5000);
  const r = await ancien.verifyBackup(t3);
  assert.equal(r.ok, false); assert.equal(r.code, 'schema-newer');
});

test('synchronisation : un appareil de schéma 2 refuse proprement un lot de schéma 3, sans rien perdre ; relu après la mise à jour', async () => {
  const server = fakeServer();
  let ta = T0, tb = T0 + 500;
  const nowA = () => (ta += 1000), nowB = () => (tb += 1000);
  const sa = memoryStore(), sb = ancien.memoryStore();
  const A = await openJournal({ store: sa, now: nowA }), syncA = createSync({ journal: A, remote: server.login('u1').remote, now: nowA });
  const B = await ancien.openJournal({ store: sb, now: nowB }), syncB = ancien.createSync({ journal: B, remote: server.login('u1').remote, now: nowB });
  // 1. l'appareil de schéma 2 écrit et envoie : le schéma 3 le lit
  await B.record('answer', 'kf:vocab:l1-0#V-SEN', { ok: true });
  await B.record('answer', 'kf:vocab:l1-0#V-LEC', { ok: false });
  assert.equal((await syncB.cycle()).state, 'a-jour');
  assert.equal((await syncA.cycle()).state, 'a-jour');
  assert.equal(A.ops.length, 2);
  // 2. l'appareil à jour écrit du schéma 3 (quatre évaluations, gestion, options) et l'envoie
  await A.record('answer', 'kf:vocab:l1-0#V-SEN', { ok: true, g: 4, ms: 2000 });
  await A.record('card.suspend', 'kf:vocab:l1-0#V-LEC', { on: true });
  await A.record('fiches.opt', 'fiches', { k: 'nouvellesJour', v: 12 });
  assert.equal((await syncA.cycle()).state, 'a-jour');
  // 3. l'appareil de schéma 2 : « mise à jour requise », rien d'appliqué, ses nouvelles actions gardées en file, rien envoyé
  await B.record('answer', 'kf:vocab:l1-0#V-FOR', { ok: true });
  const avant = server.admin.lots('u1').size;
  assert.equal((await syncB.cycle()).state, 'mise-a-jour-requise');
  assert.equal(B.ops.length, 3, 'le lot de schéma 3 n’est pas appliqué');
  assert.ok(B.ops.every((o) => o.s === 2));
  assert.deepEqual((await sb.pendingIds()).length, 1, 'l’action locale reste en file');
  assert.equal(server.admin.lots('u1').size, avant, 'rien n’est envoyé tant que la mise à jour n’est pas faite');
  // 4. mise à jour de l'application sur cet appareil : même base, code du schéma 3 ; tout est reçu et envoyé
  const B2 = await openJournal({ store: sb, now: nowB }), syncB2 = createSync({ journal: B2, remote: server.login('u1').remote, now: nowB });
  assert.equal((await syncB2.cycle()).state, 'a-jour');
  assert.equal(B2.ops.length, 6);
  assert.equal((await syncA.cycle()).state, 'a-jour');
  assert.equal(A.ops.length, 6);
  assert.equal(A.hash, B2.hash, 'même état sur les deux appareils');
});

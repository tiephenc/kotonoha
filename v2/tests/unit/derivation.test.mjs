// Tests de la dérivation, des coupures (B2), des documents (FU-06, B1), des instantanés et de la
// convergence (T-SYNC-14, partie locale), et de l'échec d'écriture (T-SYNC-17).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive, deriveFrom, viewHash, makeSnapshot, snapshotCompatible } from '../../src/core/derive.js';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { runConvergence } from '../lib/convergence.mjs';

const T0 = 1_794_000_000_000;
async function device(o = {}) { let t = T0 + (o.skew || 0); const store = o.store || memoryStore(o); const j = await openJournal({ store, now: () => (t += 1000) }); return { j, store, at: (x) => { t = x; } }; }
const share = async (a, b) => b.j.receive(a.j.ops, await a.j.objects());

test('FU-04 préférences : registre par clé, la plus récente dans l’ordre total', async () => {
  const a = await device(), b = await device({ skew: 5000 });
  await a.j.record('pref', 'theme', { v: 'jour' });
  await b.j.record('pref', 'theme', { v: 'nuit' });
  await a.j.record('pref', 'rythme', { v: 40 });
  await share(a, b); await share(b, a);
  assert.equal(a.j.hash, b.j.hash);
  assert.equal(a.j.view.prefs.theme.v, 'nuit');
  assert.equal(a.j.view.prefs.rythme.v, 40);
});

test('B2 « recommencer » : seules les opérations d’apprentissage listées sont neutralisées ; opération tardive conservée et signalée', async () => {
  const a = await device(), b = await device();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  await a.j.record('pref', 'theme', { v: 'nuit' });
  await share(a, b);
  const late = await b.j.record('answer', 'kc:item:2', { ok: false }); // hors ligne sur B, avant la coupure dans l'ordre ? non : après
  a.at(T0 - 10_000_000); // l'horloge de A est en retard : la coupure de A peut être ordonnée après une réponse de B qu'elle ignore
  const c = await a.j.restart();
  assert.equal(c.parts, 1);
  await share(b, a); await share(a, b);
  assert.equal(a.j.hash, b.j.hash);
  assert.deepEqual(a.j.derived.neutralized.length, 1);
  assert.equal(a.j.view.prefs.theme.v, 'nuit', 'préférence intacte');
  assert.equal(a.j.view.learn['kc:item:2'].n, 1, 'réponse non listée : active');
  assert.ok(!a.j.view.learn['kc:item:1']);
  assert.ok(late.op);
});

test('B2 annulation reçue avant la coupure ; coupure en parties active seulement complète', async () => {
  const a = await device();
  const ans = [];
  for (let i = 0; i < 3; i++) ans.push((await a.j.record('answer', `kc:item:${i}`, { ok: true })).op);
  const dev = a.j.dev, cutId = newId('ku', 'cut');
  const mk = (type, subject, payload, l) => makeOp({ type, subject, payload, dev, hlc: [T0 + 1e9 + l, 0], t: T0 + 1e9 + l });
  const p1 = mk('cut', cutId, { kind: 'restart', ops: [ans[0].op, ans[1].op], part: 1, parts: 2 }, 1);
  const p2 = mk('cut', cutId, { kind: 'restart', ops: [ans[2].op], part: 2, parts: 2 }, 2);
  const un = mk('uncut', cutId, {}, 3);
  assert.equal(derive([...ans, p1]).neutralized.length, 0, 'partie 1 seule : inactive');
  assert.equal(derive([...ans, p1, p2]).neutralized.length, 3);
  assert.equal(derive([...ans, un, p2, p1]).neutralized.length, 0, 'annulation arrivée avant');
});

test('B2 « revenir à une date » : catégories cochées seulement', async () => {
  const a = await device();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  a.at(T0 + 100_000);
  await a.j.record('answer', 'kc:item:2', { ok: true });
  await a.j.record('pref', 'theme', { v: 'nuit' });
  await a.j.record('plan', '2026-11-20|kc:lecon:1', { v: 'repos' });
  await a.j.backToDate(T0 + 50_000, ['DC-2']);
  assert.ok(a.j.view.learn['kc:item:1'] && !a.j.view.learn['kc:item:2']);
  assert.equal(a.j.view.prefs.theme.v, 'nuit');
  assert.equal(a.j.view.plan['2026-11-20|kc:lecon:1'].v, 'repos');
});

test('FU-06 et B1 : deux révisions concurrentes conservées ; corbeille sans « dernier gagnant » ; effacement masqué (E2)', async () => {
  const a = await device(), b = await device({ skew: 3000 });
  const docId = a.j.newDocId();
  const r0 = await a.j.revise(docId, 'premier jet');
  await share(a, b);
  await a.j.revise(docId, 'version A', r0.obj.id);
  await b.j.revise(docId, 'version B', r0.obj.id);
  await share(a, b); await share(b, a);
  const v = a.j.view.docs[docId];
  assert.equal(v.revs, 3); assert.equal(v.heads.length, 2); assert.equal(v.conflict, true);
  assert.equal(a.j.hash, b.j.hash);
  // corbeille : B annule le trash qu'il connaît ; un trash inconnu de B reste actif
  const t1 = await a.j.trash(docId); await share(a, b);
  const t2 = await a.j.trash(docId);
  await b.j.untrash(docId, [t1.op.op]);
  await share(a, b); await share(b, a);
  assert.deepEqual(a.j.view.docs[docId].trash, [t2.op.op]);
  // effacement : la tête effacée est masquée ; le texte reste stocké (E2, rien n'est détruit)
  const head = a.j.view.docs[docId].heads[0];
  await a.j.erase([head]);
  assert.ok(a.j.view.docs[docId].masked.includes(head));
  assert.ok(!a.j.view.docs[docId].heads.includes(head));
  assert.ok((await a.j.objects()).some((o) => o.id === head));
  assert.ok(!JSON.stringify(a.j.ops).includes('version A'), 'aucun texte dans le journal');
});

test('identifiant d’opération en double avec deux contenus : anomalie signalée, choix déterministe', () => {
  const dev = newId('dev');
  const x = makeOp({ type: 'pref', subject: 'theme', payload: { v: 'a' }, dev, hlc: [1, 0], t: T0 });
  const y = { ...x, payload: { v: 'b' } };
  const d1 = derive([x, y]), d2 = derive([y, x]);
  assert.deepEqual(d1.anomalies, [x.op]);
  assert.deepEqual(d1.view, d2.view);
});

test('instantanés : chemin incrémental identique ; invalidés par une opération tardive ou une coupure ; altération refusée', async () => {
  const a = await device();
  for (let i = 0; i < 20; i++) await a.j.record('answer', `kc:item:${i % 4}`, { ok: i % 3 > 0 });
  const snap = await makeSnapshot(a.j.derived, T0);
  for (let i = 0; i < 5; i++) await a.j.record('pref', 'theme', { v: `v${i}` });
  const inc = await deriveFrom(snap, a.j.ops);
  assert.ok(inc && inc.fresh === 5);
  assert.equal(await viewHash(inc.view), a.j.hash);
  const late = makeOp({ type: 'answer', subject: 'kc:item:0', payload: { ok: true }, dev: newId('dev'), hlc: [1, 0], t: T0 });
  assert.equal(await deriveFrom(snap, [...a.j.ops, late]), null, 'opération tardive');
  await a.j.restart();
  assert.equal(await deriveFrom(snap, a.j.ops), null, 'coupure reçue');
  assert.equal(await deriveFrom({ ...snap, acc: { ...snap.acc, n: 999 } }, a.j.ops), null, 'empreinte');
  assert.equal(snapshotCompatible(snap, a.j.ops), false, 'instantané calculé sans la coupure active');
});

test('T-SYNC-17 (S8) : échec d’écriture jamais silencieux, tampon, blocage d’une nouvelle activité, reprise', async () => {
  let failing = false;
  const store = memoryStore({ fail: () => (failing ? Object.assign(new Error('quota dépassé'), { name: 'QuotaExceededError' }) : null) });
  const { j } = await device({ store });
  await j.record('answer', 'kc:item:1', { ok: true });
  const events = []; j.on((e) => events.push(e.type));
  failing = true;
  const r1 = await j.record('answer', 'kc:item:2', { ok: true });
  const r2 = await j.record('answer', 'kc:item:3', { ok: false }); // l'activité en cours se termine
  assert.equal(r1.saved, false); assert.equal(r2.saved, false);
  assert.equal(j.status.buffer, 2);
  assert.equal(j.status.lastError.code, 'QuotaExceededError');
  assert.ok(events.includes('write-failed'));
  assert.equal(j.canStartActivity(), false);
  assert.equal((await store.allOps()).length, 1, 'journal intact');
  const exp = JSON.parse(j.exportBuffer());
  assert.equal(exp.ops.length, 2);
  j.bufferExported(); assert.equal(j.canStartActivity(), true, 'export du tampon');
  failing = false;
  assert.equal(await j.retry(), true);
  assert.equal(j.status.buffer, 0);
  assert.equal((await store.allOps()).length, 3);
  assert.equal(j.view.learn['kc:item:3'].n, 1);
});

// Graines notées (09 : générateur à graine fixe). 40 graines × 160 étapes.
const SEEDS = Array.from({ length: 40 }, (_, i) => 20261114 + i * 7919);
test(`T-SYNC-14 (local) convergence sur ${SEEDS.length} graines`, async () => {
  const deps = { openJournal, memoryStore, derive, viewHash, deriveFrom };
  const tot = { ops: 0, cuts: 0, uncuts: 0, erases: 0, restarts: 0, neutralized: 0, conflicts: 0, late: 0 };
  for (const seed of SEEDS) {
    const r = await runConvergence(deps, seed, 160);
    assert.ok(r.ok, JSON.stringify(r));
    for (const k of Object.keys(tot)) tot[k] += r.stats[k];
  }
  // La propriété n'est probante que si les cas difficiles sont réellement exercés.
  for (const k of Object.keys(tot)) assert.ok(tot[k] > 0, `cas non exercé : ${k}`);
  console.log('T-SYNC-14 local', JSON.stringify(tot));
});

test('C-13 tampon confié à un autre onglet à la fermeture : validé, écrit une seule fois, retiré du tampon', async (ctx) => {
  let refuse = true;
  const shared = memoryStore();
  // Onglet A : même base, écritures refusées (quota, base bloquée…). Onglet B : écritures possibles.
  const failing = { ...shared, name: shared.name, get closed() { return false; }, async appendOps(...a) { if (refuse) { const e = new Error('quota'); e.code = 'QuotaExceededError'; throw e; } return shared.appendOps(...a); } };
  const chA = new BroadcastChannel('kotonoha-v2-essai'), chB = new BroadcastChannel('kotonoha-v2-essai');
  ctx.after(() => { chA.close(); chB.close(); }); // fermés même en cas d'échec : le processus ne reste pas suspendu
  let t = T0;
  const A = await openJournal({ store: failing, now: () => (t += 1000), channel: chA });
  const B = await openJournal({ store: shared, now: () => (t += 1000), channel: chB });
  const doc = A.newDocId(); const r = await A.revise(doc, 'texte non enregistré');
  assert.equal(r.saved, false); assert.equal(A.status.buffer, 1); assert.equal(A.status.bufferObjs, 1);
  assert.equal(A.handOff(), true);
  const wait = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((res) => setTimeout(res, 10)); };
  await wait(() => B.ops.length === 1);
  assert.equal(B.ops.length, 1); assert.equal((await B.objects()).length, 1, 'le texte suit l’opération');
  // l'écriture de B est annoncée à A, qui relit le magasin et vide son tampon
  await wait(() => A.status.buffer === 0);
  assert.equal(A.status.buffer, 0); assert.equal(A.status.bufferObjs, 0); assert.equal(A.ops.length, 1); assert.equal(A.canStartActivity(), true);
  // un second envoi (doublon) ne crée rien
  refuse = false; assert.equal(A.handOff(), false);
  assert.equal((await shared.allOps()).length, 1);
});

test('C-13 et T-MT-01 : un onglet en lecture seule n’enregistre aucun tampon reçu et refuse tout effacement', async (ctx) => {
  const shared = memoryStore();
  const failing = { ...shared, name: shared.name, get closed() { return false; }, async appendOps() { const e = new Error('quota'); e.code = 'QuotaExceededError'; throw e; } };
  const chA = new BroadcastChannel('kotonoha-v2-essai-ls'), chB = new BroadcastChannel('kotonoha-v2-essai-ls');
  ctx.after(() => { chA.close(); chB.close(); });
  let t = T0;
  const A = await openJournal({ store: failing, now: () => (t += 1000), channel: chA });
  let copies = 0;
  const B = await openJournal({ store: shared, now: () => (t += 1000), channel: chB, beforeRisky: async () => { copies++; } });
  B.setReadOnly('version');
  const r = await A.revise(A.newDocId(), 'texte non enregistré');
  assert.equal(r.saved, false);
  assert.equal(A.handOff(), true);
  await new Promise((res) => setTimeout(res, 300));
  assert.equal((await shared.allOps()).length, 0, 'l’onglet en lecture seule n’a rien écrit');
  assert.equal(A.status.buffer, 1, 'le tampon reste chez l’onglet qui l’a produit');
  await assert.rejects(B.erase([r.obj.id]), /lecture seule/);
  assert.equal((await shared.allOps()).length, 0);
  assert.equal(copies, 0, 'aucune copie de sécurité inutile avant le refus');
});

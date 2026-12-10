// ANO-016, correctif n° 3 · un texte effacé sur l'appareil A ne part jamais à cause d'écritures d'un tiers du même compte
// (`unerase/` non demandé, `erase` reçue ou restaurée au `dev` de A) ; l'annulation d'un effacement étranger reste possible.
// SERVEUR FACTICE : les règles y sont imitées, jamais éprouvées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, lotBody } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { planRestore, applyRestore, buildBackup, serialize } from '../../src/infra/backup.js';
import { makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 1900;
async function device(server, uid, skew = 0, store = memoryStore()) {
  let t = T0 + skew;
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function posterLot(remote, ops, dev = 'dev:forge') {
  const { body, sha256 } = await lotBody(ops);
  return remote.createLot({ id: newId('lot'), dev, schema: SCHEMA, n: ops.length, sha256, body });
}
async function scenario() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret : himitsu'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  return { server, uid, A, C, obj, era };
}
const rec = (A, id) => A.store.getMeta('eff:e:' + id);

test('U-a : unerase/ non demandé AVANT le lot : le texte ne part pas, état annulé à distance à confirmer', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await server.login(uid).remote.createUnerase(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE');
  const r = await rec(A, era.subject);
  assert.equal(r.status, 'annule'); assert.equal(r.distant, true);
  assert.equal(A.j.ops.some((o) => o.type === 'erase.cancel'), false, 'aucune annulation publiée');
  assert.equal((await A.er.annulationsDistantes()).length, 1);
  assert.equal((await A.er.decrire(era.subject)).sub, 'annule-a-distance');
  assert.equal((await A.er.etatObjet(obj)).phase, 'E2', 'toujours en préparation : rien n’est levé');
  assert.equal((await A.er.masque()).has(obj), true);
  assert.equal((await A.j.objects()).some((x) => x.id === obj), true, 'le texte reste lisible localement');
});

test('U-a1 : lot figé, puis unerase/ non demandé : le texte ne part pas', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await A.er.steps.freeze();
  await server.login(uid).remote.createUnerase(era.subject);
  await A.er.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE');
});

test('U-a2 : effacement suspendu + unerase/ non demandé : le texte ne part pas', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const X = server.login(uid).remote;
  const forged = makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10000, 0], t: era.t + 10000 });
  await posterLot(X, [forged], A.j.dev);
  await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  await X.createUnerase(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE malgré la suspension');
});

test('U-b : unerase/ non demandé en E3 : le texte ne part pas', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await A.er.cycle();
  server.advance(48 * 3600000);
  await server.login(uid).remote.createUnerase(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE');
  assert.equal((await rec(A, era.subject)).distant, true);
});

test('U-b2 : unerase/ après le terme refusé, le texte ne part pas', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await A.er.cycle();
  server.advance(D_MS + 1);
  await assert.rejects(server.login(uid).remote.createUnerase(era.subject), (e) => e.code === 'denied');
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('annulation légitime depuis A (annuler) : le texte repart', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await A.er.cycle();
  await A.er.annuler(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true);
  assert.equal((await rec(A, era.subject)).requested, true);
});

test('flux légitime : annulé depuis un autre appareil, puis confirmé sur A : le texte repart seulement après confirmation', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await A.cycle(); await C.cycle();
  await C.er.annuler(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'pas de départ sans confirmation');
  assert.equal((await A.er.annulationsDistantes()).length, 1);
  await A.er.confirmerAnnulationDistante(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true, 'confirmé : renvoyé');
  assert.equal((await A.er.annulationsDistantes()).length, 0);
  assert.equal(A.j.derived.acc.eras.find((e) => e.id === era.subject).cancelled, true);
});

test('D-1 : erase reçue au dev de A (nouveau sujet) : non adoptée par A, aucun lot, rien détruit', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  const r = await A.j.revise(A.j.newDocId(), 'texte légitime'); const obj = r.obj.id;
  await A.cycle(); await C.cycle();
  const X = server.login(uid).remote, sub = newId('ku', 'era');
  const forged = makeOp({ type: 'erase', subject: sub, payload: { objs: [obj] }, dev: A.j.dev, hlc: [T0 + 50000, 0], t: T0 + 50000 });
  await posterLot(X, [forged], A.j.dev);
  await A.cycle(); await C.cycle();
  assert.equal(server.admin.eraseLots(uid).has(sub), false, 'A n’a pas créé de lot');
  assert.equal(await A.store.getMeta('eff:l:' + sub), undefined);
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await C.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true, 'DESTRUCTION');
  assert.equal((await A.j.objects()).some((x) => x.id === obj), true);
  assert.equal(A.j.status.foreignErases.some((f) => f.subject === sub), true, 'signalée');
});

test('R-1 : restauration contenant une erase au dev de A absente du journal : isolée, marque non étendue', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle(); await C.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  const forged = makeOp({ type: 'erase', subject: era.subject, payload: { objs: [o2] }, dev: A.j.dev, hlc: [era.hlc[0] + 1, 0], t: era.t + 1 });
  const b = await buildBackup({ account: A.j.account, dev: 'dev:x', ops: [...A.j.ops, forged], objs: [], aliases: [], t: T0 + 1e6, kind: 'complete' });
  const plan = await planRestore(A.j, serialize(b));
  assert.equal(plan.isolated.some((o) => o.op === forged.op), true);
  await applyRestore(A.j, { ...plan, add: [...plan.add, forged], isolated: [] }, T0 + 2e6); // plan fabriqué : revérifié à l’application
  assert.equal(A.j.ops.some((o) => o.op === forged.op), false, 'jamais stockée');
  assert.deepEqual(await A.j.suspendedErases(), [], 'un rejet d’erase ne suspend pas l’effacement');
  assert.deepEqual((await A.store.getMeta('eff:l:' + era.subject)).objs, [obj]);
  await A.cycle();
  assert.equal(server.admin.eraseLots(uid).get(era.subject)?.objIds.includes(o2), false);
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await C.cycle();
  assert.equal(server.admin.objs(uid).has(o2), true);
  assert.equal((await A.j.objects()).some((x) => x.id === o2), true);
});

test('D-3 : erase forgée (nouveau sujet, dev inconnu) sur un objet légitime : annulable par unerase/ puis erase.revoke, partout', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle(); await C.cycle();
  const X = server.login(uid).remote, sub = newId('ku', 'era');
  const forged = makeOp({ type: 'erase', subject: sub, payload: { objs: [o2] }, dev: newId('dev'), hlc: [T0 + 50000, 0], t: T0 + 50000 });
  await posterLot(X, [forged], forged.dev);
  await A.cycle(); await C.cycle();
  assert.ok((await A.er.masque()).has(o2));
  await A.er.annuler(sub);
  assert.equal((await A.er.masque()).has(o2), false, 'levé sur A');
  assert.ok(A.j.ops.some((o) => o.type === 'erase.revoke' && o.subject === sub));
  await A.cycle(); await C.cycle();
  assert.equal((await C.er.masque()).has(o2), false, 'levé sur C');
  assert.equal(server.admin.unerase(uid).has(sub), true);
});

test('S-1 : après resumeErase, un nouveau rejet sur ce sujet ne suspend plus', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const X = server.login(uid).remote;
  const f = (i) => makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10000 * i, 0], t: era.t + 10000 * i });
  await posterLot(X, [f(1)], A.j.dev); await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  await A.j.resumeErase(era.subject);
  await posterLot(X, [f(2)], A.j.dev); await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [], 'plus de suspension');
  await A.cycle();
  assert.equal(server.admin.eraseLots(uid).has(era.subject), true, 'le lot part');
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('write() d’une erase au dev de A qui n’a pas été créée par op() (transfert, restauration) : aucune marque d’origine locale', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid);
  const r = await A.j.revise(A.j.newDocId(), 'texte'); const obj = r.obj.id;
  const sub = newId('ku', 'era');
  const ext = makeOp({ type: 'erase', subject: sub, payload: { objs: [obj] }, dev: A.j.dev, hlc: [T0 + 50000, 0], t: T0 + 50000 });
  await A.j.write([ext]);
  assert.equal(await A.store.getMeta('eff:l:' + sub), undefined);
  assert.deepEqual(A.j.pendingErases(), []);
  await A.j.reload(); // l'opération est dans la file d'envoi, mais la migration a eu lieu : jamais adoptée
  assert.equal(await A.store.getMeta('eff:l:' + sub), undefined);
});

test('migration unique : une erase prouvée locale (file d’envoi) d’une base antérieure est adoptée une fois ; une erase reçue ensuite au dev de A ne l’est jamais', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid);
  const r1 = await A.j.revise(A.j.newDocId(), 'un'); const { op: e1 } = await A.j.erase([r1.obj.id]);
  const vieux = memoryStore(); await vieux.setMeta('dev', A.j.dev);
  await vieux.appendOps(A.j.ops, await A.j.objects(), { queue: true }); // base antérieure : pas de marque, opérations en file
  const etr = newId('ku', 'era'), fo = makeOp({ type: 'erase', subject: etr, payload: { objs: [r1.obj.id] }, dev: A.j.dev, hlc: [T0 + 70000, 0], t: T0 + 70000 });
  await vieux.appendOps([fo], [], { queue: false }); // reçue avant le correctif : ni en file ni dans un lot
  const A2 = await device(server, uid, 2000, vieux);
  assert.deepEqual(A2.j.pendingErases().map((p) => p.id), [e1.subject], 'prouvée locale : adoptée, la reçue non');
  assert.equal(await vieux.getMeta('eff:l:' + etr), undefined);
  assert.equal(await vieux.getMeta('eff:l-migre'), true, 'drapeau durable');
  const sub = newId('ku', 'era'), r2 = await A2.j.revise(A2.j.newDocId(), 'deux');
  const forged = makeOp({ type: 'erase', subject: sub, payload: { objs: [r2.obj.id] }, dev: A2.j.dev, hlc: [T0 + 90000, 0], t: T0 + 90000 });
  await A2.j.receive([forged]);
  await A2.j.reload();
  assert.equal(await vieux.getMeta('eff:l:' + sub), undefined, 'reçue après la migration : étrangère');
  assert.equal(A2.j.status.foreignErases.some((f) => f.subject === sub), true);
});

test('annuler sur un effacement annulé à distance, non confirmé : vaut demande locale (le texte repart)', async () => {
  const { server, uid, A, obj, era } = await scenario();
  await server.login(uid).remote.createUnerase(era.subject);
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  await A.er.annuler(era.subject);
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true);
});

test('resumeErase mémorisé durablement dans la marque : un nouvel appareil de lecture du magasin ne suspend plus', async () => {
  const { server, uid, A, era } = await scenario();
  const f = makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10000, 0], t: era.t + 10000 });
  await posterLot(server.login(uid).remote, [f], A.j.dev); await A.sync.cycle();
  await A.j.resumeErase(era.subject);
  assert.equal((await A.store.getMeta('eff:l:' + era.subject)).resumed, true);
  const r2 = await A.j.revise(A.j.newDocId(), 'second'); await A.j.record('erase', era.subject, { objs: [r2.obj.id] });
  assert.equal((await A.store.getMeta('eff:l:' + era.subject)).resumed, true, 'conservé quand la marque s’étend');
});

test('M14/M15 : base écrite par le correctif n° 2 (rejet marqué repris, marque sans resumed) : pas de suspension ; resumeErase marque aussi les rejets', async () => {
  const { server, uid, A, era } = await scenario();
  const f = makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10000, 0], t: era.t + 10000 });
  await posterLot(server.login(uid).remote, [f], A.j.dev); await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  await A.j.resumeErase(era.subject);
  const rejs = await A.store.listMeta('eff:rej:');
  assert.equal(rejs.length > 0 && rejs.every((r) => r.resumed === true), true, 'rejets marqués repris');
  // ancienne base : marque sans resumed, rejet repris
  const l = await A.store.getMeta('eff:l:' + era.subject); delete l.resumed; await A.store.setMeta('eff:l:' + era.subject, l);
  await A.j.reload();
  assert.deepEqual(await A.j.suspendedErases(), [], 'le rejet repris ne suspend pas');
  // rejet non repris : suspendu
  const l2 = await A.store.getMeta('eff:l:' + era.subject);
  for (const r of rejs) await A.store.setMeta('eff:rej:' + r.op, { ...r, resumed: false });
  await A.j.reload();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject], 'rejet non repris : suspendu');
  assert.ok(l2);
});

test('confirmation : sans objet local, les objets sont redemandés puis récupérés ; sans annulation à distance en attente, la confirmation est sans effet', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const r = await C.j.revise(C.j.newDocId(), 'texte de C'); const obj = r.obj.id;
  await C.cycle();
  await A.j.receive([r.op]); // l'opération seule : A n'a pas l'objet
  assert.equal((await A.j.objects()).some((x) => x.id === obj), false);
  const { op: era } = await A.j.erase([obj]);
  await A.cycle();
  assert.equal(await A.er.confirmerAnnulationDistante(era.subject), null, 'rien à confirmer');
  assert.equal((await A.er.masque()).has(obj), true);
  await server.login(uid).remote.createUnerase(era.subject);
  await A.cycle();
  assert.deepEqual((await A.store.getMeta('sync:objets-manquants')) ?? [], [], 'rien de redemandé avant confirmation');
  await A.er.confirmerAnnulationDistante(era.subject);
  assert.equal(((await A.store.getMeta('sync:objets-manquants')) || []).some((x) => x.id === obj), true, 'redemandé après confirmation');
  await A.cycle(); await A.cycle();
  assert.equal((await A.j.objects()).some((x) => x.id === obj), true, 'récupéré');
});

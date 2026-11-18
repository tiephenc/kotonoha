// ANO-016, correctif n° 4 · troisième revue : transfert handOff sans marque (H-1), liste forgée à la confirmation (C-1), variante
// D-1b sur le sujet de l'appareil (H-3), demande antérieure au n° 3 (H-2), marques du n° 2 non prouvées (résidu de migration),
// sauvegarde forgée (R-1, garde de non-régression). SERVEUR FACTICE : les règles y sont imitées, jamais éprouvées.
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
let uidN = 7700;
async function device(server, uid, skew = 0, store = memoryStore(), channel = null) {
  let t = T0 + skew;
  const journal = await openJournal({ store, now: () => (t += 1000), channel });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function posterLot(remote, ops, dev = 'dev:forge') {
  const { body, sha256 } = await lotBody(ops);
  return remote.createLot({ id: newId('lot'), dev, schema: SCHEMA, n: ops.length, sha256, body });
}
/** Paire de canaux façon BroadcastChannel : un message posté par l'un est remis à l'autre ; `flush` attend les traitements. */
function pair() {
  const mk = () => ({ ls: [], peer: null, pending: [], addEventListener(_t, f) { this.ls.push(f); }, postMessage(m) { const p = this.peer; for (const f of p.ls) p.pending.push(f({ data: structuredClone(m) })); } });
  const a = mk(), b = mk(); a.peer = b; b.peer = a;
  const flush = async () => { for (let i = 0; i < 5; i++) { const ps = [...a.pending, ...b.pending]; a.pending = []; b.pending = []; await Promise.all(ps); } };
  return { a, b, flush };
}
const rec = (A, id) => A.store.getMeta('eff:e:' + id);
/** Annulation forgée prétendant venir de A, posée par un tiers : suspend l'effacement de A. */
async function suspendre(A, X, era) {
  const f = makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10000, 0], t: era.t + 10000 });
  await posterLot(X, [f], A.j.dev);
  await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
}
/** Effacement forgé au dev de A (lot ordinaire d'un tiers), sans marque locale. */
async function erasureForgee(A, X, objs) {
  const subject = newId('ku', 'era', T0);
  const forged = makeOp({ type: 'erase', subject, payload: { objs }, dev: A.j.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
  await posterLot(X, [forged], A.j.dev);
  return subject;
}

test('H-1 : erase transférée par handOff : marque posée, unerase/ forgé ne publie aucune annulation, le texte ne part pas', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  let failing = false;
  const store = memoryStore({ fail: () => (failing ? Object.assign(new Error('quota'), { code: 'quota' }) : null) });
  const { a, b, flush } = pair();
  const A1 = await device(server, uid, 0, store, a);
  const A2 = await device(server, uid, 0, store, b); // second onglet, même base
  await A1.cycle();
  const r = await A1.j.revise(A1.j.newDocId(), 'secret : himitsu'); const obj = r.obj.id;
  await flush();
  failing = true;
  const { op: era, saved } = await A1.j.erase([obj]);
  assert.equal(saved, false, 'écriture échouée : tampon');
  failing = false;
  assert.equal(A1.j.handOff(), true);
  await flush();
  const m = await store.getMeta('eff:l:' + era.subject);
  assert.ok(m && m.objs.includes(obj), 'marque d’origine locale posée pour l’erase transférée');
  assert.deepEqual(A2.j.status.foreignErases, []);
  await A2.cycle();
  await server.login(uid).remote.createUnerase(era.subject); // tiers du compte : aucun erase-lot n'existe, c'est permis
  await A2.cycle(); await A2.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE : le texte est parti');
  assert.equal(A2.j.ops.some((o) => o.type === 'erase.cancel' && o.subject === era.subject), false, 'aucune annulation publiée');
  const r2 = await rec(A2, era.subject);
  assert.equal(r2.status, 'annule'); assert.equal(r2.distant, true);
});

test('H-1 (profondeur) : erase au dev de l’appareil SANS marque (lot forgé), puis unerase/ : à confirmer, rien publié', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  await A.cycle();
  const X = server.login(uid).remote;
  const subject = await erasureForgee(A, X, [obj]);
  await A.sync.cycle();
  assert.equal(await A.store.getMeta('eff:l:' + subject), undefined, 'aucune marque : étrangère');
  await X.createUnerase(subject);
  await A.cycle(); await A.cycle();
  const r2 = await rec(A, subject);
  assert.equal(r2.status, 'annule'); assert.equal(r2.distant, true); assert.equal(r2.confirmed, false);
  assert.equal(A.j.ops.some((o) => o.type === 'erase.cancel' && o.subject === subject), false, 'aucune annulation publiée');
  assert.equal((await A.er.annulationsDistantes()).length, 1);
});

test('H-1 (profondeur, via erase-lot adopté) : même cas avec un erase-lot forgé : à confirmer, rien publié', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  await A.cycle();
  const X = server.login(uid).remote;
  const subject = await erasureForgee(A, X, [obj]);
  await X.createEraseLot({ id: subject, objIds: [obj] });
  await X.createUnerase(subject);
  await A.cycle(); await A.cycle();
  const r2 = await rec(A, subject);
  assert.equal(r2.status, 'annule'); assert.equal(r2.distant, true);
  assert.equal(A.j.ops.some((o) => o.type === 'erase.cancel' && o.subject === subject), false, 'aucune annulation publiée');
});

test('H-2 : demande d’annulation d’une base antérieure (wantUnerase sans requested) : annulation normale, pas « à confirmer »', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'texte'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.cycle();
  const k = 'eff:e:' + era.subject, rec0 = await A.store.getMeta(k);
  assert.equal(rec0.status, 'marques');
  await A.store.setMeta(k, { ...rec0, wantUnerase: true }); // état laissé par `annuler` interrompu avant le n° 3
  await A.er.cycle();
  const rec1 = await A.store.getMeta(k);
  assert.equal(rec1.status, 'annule'); assert.notEqual(rec1.distant, true);
  assert.equal((await A.er.annulationsDistantes()).length, 0);
  assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
});

test('H-3 : D-1b sur le sujet de A (effacement suspendu, erase-lot forgé avec un objet en plus) : O2 gardé sur A et sur le serveur', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  const X = server.login(uid).remote;
  await suspendre(A, X, era);
  await X.createEraseLot({ id: era.subject, objIds: [obj, o2] });
  await A.cycle();
  assert.equal(await rec(A, era.subject), undefined, 'lot forgé non adopté');
  assert.ok(A.er.anomalies.some((a) => a.type === 'lot-different' && a.lot === era.subject), 'anomalie lot-different');
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await A.cycle();
  assert.equal((await A.j.objects()).some((x) => x.id === o2), true, 'O2 gardé sur A');
  assert.equal(server.admin.objs(uid).has(o2), true, 'O2 gardé sur le serveur');
});

test('C-1 : erase-lot forgé (liste différente) + unerase/ : lot non adopté, la liste montrée à la confirmation est celle de l’appareil', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'anodin O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  const X = server.login(uid).remote;
  await suspendre(A, X, era);
  await X.createEraseLot({ id: era.subject, objIds: [o2] });
  await X.createUnerase(era.subject);
  await A.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.equal(await rec(A, era.subject) !== undefined && (await rec(A, era.subject)).objs.includes(o2), false, 'lot forgé jamais adopté : o2 absent de l’enregistrement');
  const shown = await A.er.annulationsDistantes();
  assert.deepEqual(shown.map((d) => d.objs), [[obj]], 'la liste montrée à la confirmation est exactement celle de l’appareil (jamais celle du lot forgé)');
});

test('C-1 (liste enregistrée) : annulation à distance sur un effacement de l’appareil : la liste montrée est la marque locale', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'anodin O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.er.steps.freeze();
  const k = 'eff:e:' + era.subject, rec0 = await A.store.getMeta(k);
  await A.store.setMeta(k, { ...rec0, objs: [o2] }); // enregistrement dont la liste a été altérée
  await server.login(uid).remote.createUnerase(era.subject);
  await A.er.cycle();
  const shown = await A.er.annulationsDistantes();
  assert.equal(shown.length, 1);
  assert.deepEqual(shown[0].objs, [obj], 'liste = marque locale, jamais rec.objs');
});

test('Migration : marque du n° 2 non prouvée locale : signalée, objets exclus du lot et de la destruction, toujours masqués', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle(); // erase envoyée : prouvée locale pour [obj]
  const lk = 'eff:l:' + era.subject, m0 = await A.store.getMeta(lk);
  await A.store.setMeta(lk, { ...m0, objs: [obj, o2].sort() }); // marque du n° 2 étendue par un transfert ou une restauration
  await A.store.setMeta('eff:l-migre', false);
  const store = A.store;
  const j2 = await openJournal({ store, now: () => T0 + 9e6 });
  assert.deepEqual(j2.status.unprovenMarks, [{ id: era.subject, objs: [o2] }], 'signalée, pas supprimée');
  assert.ok((await store.getMeta(lk)).objs.includes(o2), 'la marque n’est pas supprimée silencieusement');
  const er2 = createErasure({ journal: j2, remote: A.remote }), sync2 = createSync({ journal: j2, remote: A.remote });
  await sync2.cycle(); await er2.cycle();
  const lot = server.admin.eraseLots(uid).get(era.subject);
  assert.deepEqual(lot.objIds, [obj], 'o2 non envoyé dans le lot');
  assert.equal((await er2.masque()).has(o2), true, 'o2 reste masqué');
  server.advance(D_MS + M_MS + 1);
  await sync2.cycle(); await er2.cycle(); await er2.cycle();
  assert.equal((await j2.objects()).some((x) => x.id === o2), true, 'o2 jamais détruit sur A');
  assert.equal(server.admin.objs(uid).has(o2), true, 'o2 jamais détruit sur le serveur');
  assert.equal((await j2.objects()).some((x) => x.id === obj), false, 'le secret prouvé est détruit');
});

for (const devKind of ['A', 'autre']) test(`R-1 (non-régression) : sauvegarde forgée, erase dev ${devKind} sur le sujet de A + O2 : O2 gardé`, async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  const forged = makeOp({ type: 'erase', subject: era.subject, payload: { objs: [o2] }, dev: devKind === 'A' ? A.j.dev : newId('dev'), hlc: [era.hlc[0] - 1, 0], t: era.t - 1 });
  const b = await buildBackup({ account: A.j.account, dev: 'dev:x', ops: [...A.j.ops, forged], objs: [], aliases: [], t: T0 + 1e6, kind: 'complete' });
  const plan = await planRestore(A.j, serialize(b));
  await applyRestore(A.j, plan, T0 + 2e6);
  await A.cycle();
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await A.cycle();
  assert.equal((await A.j.objects()).some((x) => x.id === o2), true, 'O2 gardé sur A');
  assert.equal(server.admin.objs(uid).has(o2), true, 'O2 gardé sur le serveur');
});

/** Marque du n° 2 étendue par `o2` (non prouvé) ; la base est rouverte avec le rattrapage unique à refaire. */
async function marqueNonProuvee(server, uid, { seul = false } = {}) {
  const A = await device(server, uid);
  const r2 = await A.j.revise(A.j.newDocId(), 'légitime O2'); const o2 = r2.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  const lk = 'eff:l:' + era.subject, m0 = await A.store.getMeta(lk);
  await A.store.setMeta(lk, { ...m0, objs: seul ? [o2] : [obj, o2].sort() });
  await A.store.setMeta('eff:l-migre', false);
  const j2 = await openJournal({ store: A.store, now: () => T0 + 9e6 });
  return { A, j2, o2, obj, era, lk, er2: createErasure({ journal: j2, remote: A.remote }), sync2: createSync({ journal: j2, remote: A.remote }) };
}

test('Migration : marque dont TOUS les objets sont non prouvés : jamais figée, aucun lot, objets masqués', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const { A, j2, o2, era, er2, sync2 } = await marqueNonProuvee(server, uid, { seul: true });
  assert.deepEqual(j2.status.unprovenMarks, [{ id: era.subject, objs: [o2] }]);
  await sync2.cycle(); await er2.cycle();
  assert.equal(await rec(A, era.subject), undefined, 'aucun enregistrement : jamais figé');
  assert.equal(server.admin.eraseLots(uid).has(era.subject), false, 'aucun lot');
  assert.equal((await er2.masque()).has(o2), true, 'o2 reste masqué');
});

test('Migration : un lot du serveur sans enregistrement local est comparé aux seuls objets prouvés de la marque', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const { A, o2, obj, era, er2 } = await marqueNonProuvee(server, uid);
  await server.login(uid).remote.createEraseLot({ id: era.subject, objIds: [obj] });
  await er2.steps.refresh();
  const r = await rec(A, era.subject);
  assert.ok(r && r.status === 'lot', 'lot adopté : mêmes objets prouvés');
  assert.deepEqual(r.objs, [obj]); assert.ok(!r.objs.includes(o2));
});

test('Migration : la marque qui s’étend par une nouvelle erase garde ses objets non prouvés', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const { j2, o2, obj, era } = await marqueNonProuvee(server, uid);
  const r3 = await j2.revise(j2.newDocId(), 'autre'); 
  await j2.record('erase', era.subject, { objs: [r3.obj.id] });
  const m = await j2.store.getMeta('eff:l:' + era.subject);
  assert.deepEqual(m.unproven, [o2], 'objets non prouvés conservés dans la marque');
  assert.ok(m.objs.includes(obj) && m.objs.includes(r3.obj.id));
  assert.deepEqual(j2.pendingErases().map((p) => p.unproven), [[o2]], 'toujours exclus du figement');
});

test('Migration : une erase au dev de l’appareil REÇUE (ni file ni lot envoyé) ne prouve pas ses objets', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r3 = await A.j.revise(A.j.newDocId(), 'tiers O3'); const o3 = r3.obj.id;
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  const forged = makeOp({ type: 'erase', subject: era.subject, payload: { objs: [o3] }, dev: A.j.dev, hlc: [era.hlc[0] + 10, 0], t: era.t + 10 });
  await posterLot(server.login(uid).remote, [forged], A.j.dev);
  await A.sync.cycle();
  const lk = 'eff:l:' + era.subject, m0 = await A.store.getMeta(lk);
  await A.store.setMeta(lk, { ...m0, objs: [obj, o3].sort() }); // marque du n° 2 étendue par l'erase reçue
  await A.store.setMeta('eff:l-migre', false);
  const j2 = await openJournal({ store: A.store, now: () => T0 + 9e6 });
  assert.deepEqual(j2.status.unprovenMarks, [{ id: era.subject, objs: [o3] }]);
});

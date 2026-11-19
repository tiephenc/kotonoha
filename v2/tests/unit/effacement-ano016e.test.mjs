// ANO-016, correctif n° 5 · quatrième revue : lot du serveur adopté pour un effacement annulé localement ou suspendu (E-1), tampon de
// restauration confié par handOff et marqué à tort d'origine locale (E-4), garde de non-régression E-2 (contournements de lot-different),
// E-3 documenté (lot forgé sur un sous-ensemble : déni de service, textes laissés sur le serveur). SERVEUR FACTICE : règles imitées.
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

const T0 = 1_794_000_000_000; let uidN = 9100;
async function device(server, uid, store = memoryStore(), channel = null) {
  let t = T0;
  const journal = await openJournal({ store, now: () => (t += 1000), channel });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function posterLot(remote, ops, dev) { const { body, sha256 } = await lotBody(ops); return remote.createLot({ id: newId('lot'), dev, schema: SCHEMA, n: ops.length, sha256, body }); }
function pair() {
  const mk = () => ({ ls: [], peer: null, pending: [], addEventListener(_t, f) { this.ls.push(f); }, postMessage(m) { const p = this.peer; for (const f of p.ls) p.pending.push(f({ data: structuredClone(m) })); } });
  const a = mk(), b = mk(); a.peer = b; b.peer = a;
  const flush = async () => { for (let i = 0; i < 5; i++) { const ps = [...a.pending, ...b.pending]; a.pending = []; b.pending = []; await Promise.all(ps); } };
  return { a, b, flush };
}

test('E-1 : effacement annule localement sur A (E2) + erase-lot forge aux memes objets', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const r = await A.j.revise(A.j.newDocId(), 'texte garde'); const obj = r.obj.id;
  await A.cycle();
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  await A.er.annuler(era.subject);
  assert.equal((await A.store.getMeta('eff:l:' + era.subject)).cancelled, true);
  await A.cycle();
  const X = server.login(uid).remote;
  await X.createEraseLot({ id: era.subject, objIds: [obj] });
  await A.cycle();
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await A.cycle();
  const surA = (await A.j.objects()).some((x) => x.id === obj), surS = server.admin.objs(uid).has(obj);
  assert.equal(surS, true, 'objet toujours sur le serveur');
  assert.ok(A.er.anomalies.some((a) => a.type === 'lot-annule-localement'), 'anomalie signalée');
  assert.equal(A.er.anomalies.filter((a) => a.type === 'lot-annule-localement').length, 1, 'dédoublonnée');
  assert.equal(await A.store.getMeta('eff:e:' + era.subject), undefined, 'lot du serveur non adopté');
  assert.equal(surA, true, 'objet dont l’effacement est annulé détruit sur A');
});

test('E-2 : contournements de lot-different', async () => {
  for (const kind of ['ordre', 'doublon', 'doublon2']) {
    const server = fakeServer(), uid = 'u' + (++uidN);
    const A = await device(server, uid);
    const o1 = (await A.j.revise(A.j.newDocId(), 'un')).obj.id, o2 = (await A.j.revise(A.j.newDocId(), 'deux')).obj.id;
    await A.cycle();
    const { op: era } = await A.j.erase([o1, o2]);
    await A.sync.cycle();
    const X = server.login(uid).remote;
    const ids = kind === 'ordre' ? [o2, o1] : kind === 'doublon' ? [o1, o2, o2] : [o1, o1];
    await X.createEraseLot({ id: era.subject, objIds: ids });
    await A.cycle();
    const rec = await A.store.getMeta('eff:e:' + era.subject);
    // même ensemble d'objets (ordre ou doublons différents) : lot équivalent, adopté sans élargir la liste de l'apprenant ; rien d'autre n'est visé
    assert.deepEqual(rec && rec.objs, [o1, o2].sort(), kind + ' : liste enregistrée = objets de l’apprenant, sans doublon ni ajout');
    assert.equal(server.admin.objs(uid).has(o1) && server.admin.objs(uid).has(o2), true, kind + ' : objets intacts avant le terme');
  }
});

test('E-3 : lot forge (sous-ensemble) avant figement', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  const o1 = (await A.j.revise(A.j.newDocId(), 'un')).obj.id, o2 = (await A.j.revise(A.j.newDocId(), 'deux')).obj.id;
  await A.cycle();
  const { op: era } = await A.j.erase([o1, o2]);
  await A.sync.cycle();
  const X = server.login(uid).remote;
  await X.createEraseLot({ id: era.subject, objIds: [o1] });
  await A.cycle();
  server.advance(D_MS + M_MS + 1); await A.cycle(); await A.cycle();
  const rec = await A.store.getMeta('eff:e:' + era.subject);
  // État documenté (LISEZMOI §6, E-3) : l'effacement légitime est bloqué (déni de service) ; rien n'est détruit, les textes restent sur le serveur.
  assert.ok(rec && rec.status !== 'detruit' && rec.status !== 'definitif', 'effacement légitime bloqué : ' + (rec && rec.status));
  assert.equal(server.admin.objs(uid).has(o1) && server.admin.objs(uid).has(o2), true, 'textes laissés sur le serveur');
});

test('E-4 : handOff tampon de restauration, onglet perime : erase forgee marquee', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const store = memoryStore();
  const realAppend = store.appendOps.bind(store); let failAppend = false;
  store.appendOps = async (...a) => { if (failAppend) { failAppend = false; throw Object.assign(new Error('quota'), { code: 'quota' }); } return realAppend(...a); };
  const { a, b, flush } = pair();
  const A1 = await device(server, uid, store, a), A2 = await device(server, uid, store, b);
  const A3 = await device(server, uid, store, null);
  const victim = (await A1.j.revise(A1.j.newDocId(), 'victime non effacee')).obj.id;
  await flush();
  await A3.j.reload(); await A3.cycle();
  const X = server.login(uid).remote;
  const subject = newId('ku', 'era', T0);
  const E = makeOp({ type: 'erase', subject, payload: { objs: [victim] }, dev: A1.j.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
  await posterLot(X, [E], A1.j.dev);
  await A3.sync.cycle();
  const bk = await buildBackup({ account: A1.j.account, dev: A1.j.dev, ops: [...A3.j.ops], objs: await A3.j.objects(), aliases: [], t: T0 + 6e6, kind: 'complete' });
  const plan = await planRestore(A1.j, serialize(bk));
  failAppend = true;
  const res = await applyRestore(A1.j, plan, T0 + 7e6);
  A1.j.handOff(); await flush();
  const m = await store.getMeta('eff:l:' + subject);
  await A2.cycle();
  server.advance(D_MS + M_MS + 1); await A2.cycle(); await A2.cycle();
  assert.equal((await A2.j.objects()).some((x) => x.id === victim), true, 'victime conservée sur A');
  assert.equal(server.admin.objs(uid).has(victim), true, 'victime conservée sur le serveur');
  assert.equal(m, undefined, 'marque posée sur une erase forgée');
});

test("E-1 bis : effacement SUSPENDU : un lot du serveur aux mêmes objets n’est pas adopté tant que l’apprenant n’a pas tranché", async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid), C = await device(server, uid);
  const obj = (await A.j.revise(A.j.newDocId(), 'texte suspendu')).obj.id;
  await A.cycle();
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  const forged = makeOp({ type: 'erase.cancel', subject: era.subject, payload: {}, dev: A.j.dev, hlc: [era.hlc[0] + 10_000, 0], t: era.t + 10_000 });
  await posterLot(C.remote, [forged], C.j.dev);
  await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  await server.login(uid).remote.createEraseLot({ id: era.subject, objIds: [obj] });
  await A.cycle();
  server.advance(D_MS + M_MS + 1); await A.cycle(); await A.cycle(); await A.cycle();
  assert.equal(await A.store.getMeta('eff:e:' + era.subject), undefined, 'lot non adopté');
  assert.equal(server.admin.objs(uid).has(obj), true, 'objet conservé sur le serveur');
  assert.equal((await A.j.objects()).some((x) => x.id === obj), true, 'objet conservé sur A');
  assert.equal(A.er.anomalies.filter((a) => a.type === 'lot-suspendu').length, 1, 'anomalie unique');
});

test("H-1 (rappel) : handOff d’une erase créée par op() : marque d’origine locale posée par l’onglet récepteur", async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const store = memoryStore();
  const realAppend = store.appendOps.bind(store); let failAppend = false;
  store.appendOps = async (...a) => { if (failAppend) { failAppend = false; throw Object.assign(new Error('quota'), { code: 'quota' }); } return realAppend(...a); };
  const { a, b, flush } = pair();
  const A1 = await device(server, uid, store, a), A2 = await device(server, uid, store, b);
  const obj = (await A1.j.revise(A1.j.newDocId(), 'texte')).obj.id; await flush();
  failAppend = true;
  const { op: era } = await A1.j.erase([obj]);
  assert.equal(A1.j.status.buffer, 1, 'tampon');
  A1.j.handOff(); await flush();
  const m = await store.getMeta('eff:l:' + era.subject);
  assert.deepEqual(m && m.objs, [obj], 'marque posée sur une erase réellement créée par op()');
  void A2;
});

test('E-4 bis : tampon de restauration confié à un onglet qui n’a pas l’opération (autre base, même dev) : écrite, jamais marquée d’origine locale', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const store = memoryStore();
  const realAppend = store.appendOps.bind(store); let failAppend = false;
  store.appendOps = async (...a) => { if (failAppend) { failAppend = false; throw Object.assign(new Error('quota'), { code: 'quota' }); } return realAppend(...a); };
  const { a, b, flush } = pair();
  const A1 = await device(server, uid, store, a);
  const storeB = memoryStore(); await storeB.setMeta('dev', A1.j.dev);
  const A2 = await device(server, uid, storeB, b);
  const A3 = await device(server, uid, store, null);
  const victim = (await A1.j.revise(A1.j.newDocId(), 'victime')).obj.id;
  await flush();
  await A3.j.reload(); await A3.cycle();
  const X = server.login(uid).remote;
  const subject = newId('ku', 'era', T0);
  const E = makeOp({ type: 'erase', subject, payload: { objs: [victim] }, dev: A1.j.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
  await posterLot(X, [E], A1.j.dev);
  await A3.sync.cycle();
  const bk = await buildBackup({ account: A1.j.account, dev: A1.j.dev, ops: [...A3.j.ops], objs: await A3.j.objects(), aliases: [], t: T0 + 6e6, kind: 'complete' });
  const plan = await planRestore(A1.j, serialize(bk));
  failAppend = true;
  await applyRestore(A1.j, plan, T0 + 7e6);
  assert.ok(A1.j.status.buffer >= 1, 'tampon non vide');
  assert.equal(A1.j.handOff(), true); await flush();
  assert.equal((await storeB.allOps()).some((o) => o.op === E.op), true, 'erase écrite par l’onglet récepteur');
  assert.equal(await storeB.getMeta('eff:l:' + subject), undefined, 'aucune marque d’origine locale sur une erase issue d’une restauration');
  void A2;
});

test('E-4 ter : message tampon sans `mine` ou avec `mine` vide : aucune marque ; avec `mine` : marque posée (l’onglet émetteur a créé l’opération)', async () => {
  for (const mode of ['absent', 'vide', 'declare']) {
    const server = fakeServer(), uid = 'u' + (++uidN);
    const { a, b, flush } = pair();
    const storeB = memoryStore();
    const A2 = await device(server, uid, storeB, b);
    const victim = (await A2.j.revise(A2.j.newDocId(), 'texte')).obj.id;
    const subject = newId('ku', 'era', T0);
    const E = makeOp({ type: 'erase', subject, payload: { objs: [victim] }, dev: A2.j.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
    const msg = { type: 'tampon', db: storeB.name, ops: [E], objs: [] };
    if (mode === 'vide') msg.mine = []; if (mode === 'declare') msg.mine = [E.op];
    a.postMessage(msg); await flush();
    assert.equal((await storeB.allOps()).some((o) => o.op === E.op), true, mode + ' : écrite');
    assert.equal(!!(await storeB.getMeta('eff:l:' + subject)), mode === 'declare', mode);
  }
});

test('E-4 quater : opération déjà dans le magasin (écrite par un autre onglet sans marque) : un tampon qui la revendique ne la marque pas', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const { a, b, flush } = pair();
  const storeB = memoryStore();
  const A2 = await device(server, uid, storeB, b);
  const victim = (await A2.j.revise(A2.j.newDocId(), 'texte')).obj.id;
  const subject = newId('ku', 'era', T0);
  const E = makeOp({ type: 'erase', subject, payload: { objs: [victim] }, dev: A2.j.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
  await storeB.appendOps([E], [], { queue: false }); // écrite en dessous de cet onglet (restauration d’un autre onglet) : son journal en mémoire l’ignore encore
  a.postMessage({ type: 'tampon', db: storeB.name, ops: [E], objs: [], mine: [E.op] }); await flush();
  assert.equal(await storeB.getMeta('eff:l:' + subject), undefined, 'déjà présente : pas de marque tardive');
});

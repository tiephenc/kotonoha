// ANO-016, correctif n° 2 · la décision « cet objet peut-il partir ? » ne dépend, sur l'appareil auteur, que de son
// état LOCAL (marque d'origine durable `eff:l:<effacement>`), jamais d'opérations reçues (le `dev`, le `hlc`, les `objs`
// et l'identifiant d'une opération reçue sont des déclarations : les règles du serveur n'inspectent pas le corps d'un lot).
// Modèle de menace : jeton volé ou client modifié du MÊME compte. SERVEUR FACTICE : les règles y sont imitées, jamais éprouvées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, lotBody } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { planRestore, applyRestore, buildBackup, serialize } from '../../src/infra/backup.js';
import { maskedFromStore } from '../../src/infra/effacement-etat.js';
import { derive } from '../../src/core/derive.js';
import { makeObject } from '../../src/core/objects.js';
import { canonical } from '../../src/core/canon.js';
import { makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 300;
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
/** A efface en E2 un texte jamais envoyé ; l'opération `erase` est publiée (sync) mais aucun cycle d'effacement n'a eu lieu. */
async function scenario() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret : 秘密'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  return { server, uid, A, C, obj, era, doc: r.op };
}
const forgedCancel = (era, dev, type = 'erase.cancel') => makeOp({ type, subject: era.subject, payload: {}, dev, hlc: [era.hlc[0] + 10_000, 0], t: era.t + 10_000 });

test('POC-1 : erase concurrente forgée sur le même sujet (HLC antérieur, dev de C, autres objs) : l’objet de l’auteur ne part pas et reste en préparation', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  const decoy = (await makeObject('leurre', T0)).ref.id;
  const forged = makeOp({ type: 'erase', subject: era.subject, payload: { objs: [decoy] }, dev: C.j.dev, hlc: [era.hlc[0] - 1, 0], t: era.t - 1 });
  await posterLot(C.remote, [forged], C.j.dev);
  await A.sync.cycle();
  await A.cycle(); await A.j.revise(A.j.newDocId(), 'autre'); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE : le texte effacé est parti vers le serveur');
  assert.deepEqual(A.j.pendingErases().map((p) => p.id), [era.subject], 'l’effacement de l’auteur reste en préparation');
  assert.ok((await maskedFromStore(A.store, A.j)).has(obj), 'masqué à l’envoi');
  assert.equal([...server.admin.eraseLots(uid).values()].some((l) => l.objIds.includes(obj)), true, 'l’auteur envoie son propre lot d’effacement');
  assert.ok((await A.er.masque()).has(obj));
});

const DA = newId('dev'), DC = newId('dev');
test('fold : deux erase de même sujet ne se remplacent pas (union), dans les deux ordres ; une annulation de l’auteur reste valable', async () => {
  const sub = newId('ku', 'era'), o1 = (await makeObject('un', T0)).ref.id, o2 = (await makeObject('deux', T0)).ref.id;
  const a = makeOp({ type: 'erase', subject: sub, payload: { objs: [o1] }, dev: DA, hlc: [T0 + 200, 0], t: T0 + 200 });
  const b = makeOp({ type: 'erase', subject: sub, payload: { objs: [o2] }, dev: DC, hlc: [T0 + 100, 0], t: T0 + 100 });
  for (const order of [[a, b], [b, a]]) {
    const d = derive(order);
    assert.deepEqual(Object.keys(d.view.erase).sort(), [o1, o2].sort());
  }
  const cancel = makeOp({ type: 'erase.cancel', subject: sub, payload: {}, dev: DA, hlc: [T0 + 300, 0], t: T0 + 300 });
  const d = derive([a, b, cancel]);
  assert.deepEqual(Object.keys(d.view.erase), [], 'l’auteur annule : l’effacement est levé');
});

test('POC-2 : sauvegarde forgée contenant une erase.cancel au dev de l’auteur : isolée dans l’aperçu, jamais écrite, le texte ne part pas', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const cancel = forgedCancel(era, A.j.dev);
  const b = await buildBackup({ account: A.j.account, dev: 'dev:x', ops: [...A.j.ops, cancel], objs: [], aliases: [], t: T0 + 1e6, kind: 'complete' });
  const plan = await planRestore(A.j, serialize(b));
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.isolated?.map((o) => o.op), [cancel.op], 'annulation usurpée isolée et signalée dans l’aperçu');
  assert.equal(plan.add.some((o) => o.op === cancel.op), false);
  await applyRestore(A.j, plan, T0 + 2e6);
  await A.sync.cycle(); await A.cycle();
  assert.equal(A.j.ops.some((o) => o.op === cancel.op), false);
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE : le texte effacé est parti après la restauration');
});

test('POC-2 bis : plan fabriqué à la main contenant l’annulation (aperçu contourné) : applyRestore ne la lève pas non plus, et même écrite elle ne rend rien envoyable', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const cancel = forgedCancel(era, A.j.dev);
  await applyRestore(A.j, { ok: true, mode: 'union', from: 'x', add: [cancel], objs: [], objsRefused: [], neutralized: [], aliases: [] }, T0 + 2e6);
  assert.equal(A.j.ops.some((o) => o.op === cancel.op), false, 'écartée par applyRestore');
  await A.sync.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  // même écrite par la voie locale générale : la décision d'envoi ne dépend pas du journal
  await A.j.write([forgedCancel(era, A.j.dev)]);
  assert.equal(A.j.view.erase[obj], undefined, 'le journal est trompé…');
  await A.sync.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, '…mais la marque d’origine locale garde le texte');
  assert.ok((await A.er.masque()).has(obj), 'masque() suit la marque locale, pas le journal trompé');
  assert.equal((await A.er.etatObjet(obj)).phase, 'E2', 'etatObjet() aussi');
  assert.equal((await A.j.cancelErase(era.subject)).saved, true, 'l’annulation LOCALE de l’auteur reste possible malgré un journal trompé');
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true, 'annulation locale : le texte part');
});

test('POC-2 ter : la restauration trace durablement l’annulation isolée (status.usurped, relue après rechargement)', async () => {
  const { A, era } = await scenario();
  const cancel = forgedCancel(era, A.j.dev);
  const b = await buildBackup({ account: A.j.account, dev: 'dev:x', ops: [...A.j.ops, cancel], objs: [], aliases: [], t: T0 + 1e6, kind: 'complete' });
  const res = await applyRestore(A.j, await planRestore(A.j, serialize(b)), T0 + 2e6);
  assert.deepEqual(res.isolated, [cancel.op]);
  assert.deepEqual(A.j.status.usurped.map((u) => u.op), [cancel.op]);
  const A2 = await device(fakeServer(), 'ux', 9000, A.store);
  assert.deepEqual(A2.j.status.usurped.map((u) => u.op), [cancel.op]);
});

/* POC-3 : magasin factice SANS détection de conflit (une écriture sous un identifiant existant remplace l'opération). */
test('POC-3 : erase.cancel au dev de l’auteur sous l’identifiant d’une opération légitime, magasin sans détection de conflit : écartée, l’opération légitime reste', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const base = memoryStore(), over = new Map();
  const store = {
    ...base,
    get closed() { return base.closed; },
    async appendOps(ops, objs = [], o = {}) {
      const have = new Set((await base.allOps()).map((x) => x.op));
      for (const x of ops) if (have.has(x.op)) over.set(x.op, x);
      return base.appendOps(ops.filter((x) => !have.has(x.op)), objs, o);
    },
    async allOps() { return (await base.allOps()).map((x) => over.get(x.op) ?? x); },
  };
  const A = await device(server, uid, 0, store), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'secret'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  const forged = { ...forgedCancel(era, A.j.dev), op: r.op.op };
  await posterLot(C.remote, [forged], C.j.dev);
  await A.sync.cycle();
  const stored = (await store.allOps()).find((o) => o.op === r.op.op);
  assert.equal(stored.type, 'doc.rev', 'l’opération légitime n’est pas remplacée');
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.ok(A.j.status.usurped.some((u) => u.op === r.op.op), 'signalée');
});

test('POC-3 (non-régression, magasin réel) : même forge refusée, rien de stocké, objet retenu', async () => {
  const { server, uid, A, C, obj, era, doc } = await scenario();
  await posterLot(C.remote, [{ ...forgedCancel(era, A.j.dev), op: doc.op }], C.j.dev);
  await A.sync.cycle();
  assert.equal((await A.store.allOps()).find((o) => o.op === doc.op).type, 'doc.rev');
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('défaut 5 : annulation légitime de l’auteur rejetée (base restaurée plus ancienne, même dev) : l’effacement n’est ni figé ni envoyé, état suspendu signalé ; reprise explicite possible', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const oldOps = [...A.j.ops], oldObjs = await A.j.objects();
  await A.j.cancelErase(era.subject); // annulation légitime, locale
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true, 'annulée : le texte est envoyé');
  // Base restaurée d’une copie plus ancienne : mêmes dev, avant l’annulation.
  const old = memoryStore(); await old.setMeta('dev', A.j.dev); await old.appendOps(oldOps, oldObjs, { queue: true }); // base antérieure : ses opérations sont encore dans la file d'envoi (preuve locale, ANO-016 n° 3)
  const A2 = await device(server, uid, 3000, old);
  await A2.cycle(); await A2.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 0, 'EFFACEMENT FIGÉ ET ENVOYÉ EN SILENCE alors que l’auteur l’avait annulé');
  assert.deepEqual(await A2.j.suspendedErases(), [era.subject], 'état suspendu');
  assert.ok(A2.sync.anomalies.some((x) => x.type === 'operation-usurpee'), 'signalé');
  assert.equal(A2.j.status.usurped.length, 1);
  await A2.j.resumeErase(era.subject); // décision explicite de l’apprenant
  await A2.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 1, 'reprise : le lot part');
});

test('défaut 5 bis : en état suspendu, l’annulation locale de l’auteur reste possible', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await posterLot(C.remote, [forgedCancel(era, A.j.dev)], C.j.dev);
  await A.sync.cycle();
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  await A.j.cancelErase(era.subject);
  await A.cycle();
  assert.equal((await A.j.suspendedErases()).length, 0);
  assert.equal(server.admin.objs(uid).has(obj), true);
});

test('défaut 6 : la trace des rejets est durable (rechargement de la base) et ne se perd pas', async () => {
  const { server, uid, A, C, era } = await scenario();
  const forged = forgedCancel(era, A.j.dev);
  await posterLot(C.remote, [forged], C.j.dev);
  await A.sync.cycle();
  assert.equal(A.j.status.usurped.length, 1);
  const A2 = await device(server, uid, 4000, A.store);
  assert.deepEqual(A2.j.status.usurped.map((u) => u.op), [forged.op], 'trace relue de la base');
  assert.deepEqual(await A2.j.suspendedErases(), [era.subject]);
});

test('défaut 6 bis : synchronisation, seules les opérations acceptées par le journal servent à retrouver des objets à récupérer', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), D = await device(server, uid, 500);
  await A.cycle(); await D.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'texte'); const { op: era } = await A.j.erase([r.obj.id]);
  await A.sync.cycle();                       // lot 1 : doc.rev + erase ; l'objet est retenu
  await D.sync.cycle();                       // D : opérations reçues, objet masqué, non récupéré
  await A.j.cancelErase(era.subject);
  const cancel = A.j.ops.find((o) => o.type === 'erase.cancel');
  await A.sync.cycle();                       // lot 2 : l'annulation ; l'objet part
  const real = D.j.receive.bind(D.j);
  D.j.receive = async (l, o) => { const out = await real(l, o); return { rejected: [...out.rejected, cancel.op] }; }; // le journal dit : cette annulation n'est pas acceptée
  await D.sync.cycle();
  assert.equal((await D.j.objects()).some((x) => x.id === r.obj.id), false, 'une opération rejetée ne déclenche aucune récupération');
  D.j.receive = real;
});

test('migration : une base existante (erase écrite avant la marque d’origine) est marquée au chargement, par défaut masquée', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const store = memoryStore();
  const A = await device(server, uid, 0, store);
  await A.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'ancien texte'); const { op: era } = await A.j.erase([r.obj.id]);
  // Base d'avant le correctif : aucune marque d'origine.
  const metaKeys = (await store.listMeta('eff:l:')).length; assert.equal(metaKeys >= 0, true);
  const vieux = memoryStore(); await vieux.setMeta('dev', A.j.dev); await vieux.appendOps(A.j.ops, await A.j.objects(), { queue: true });
  const A2 = await device(server, uid, 2000, vieux);
  assert.ok((await maskedFromStore(vieux, A2.j)).has(r.obj.id), 'en cas de doute : masqué');
  assert.deepEqual(A2.j.pendingErases().map((p) => p.id), [era.subject]);
  await A2.sync.cycle();
  assert.equal(server.admin.objs(uid).has(r.obj.id), false);
});

test('migration bis : annulation forgée déjà stockée dans une base antérieure (ni en file ni dans un lot de l’appareil) : ne lève pas le masquage ; annulation écrite ici : la lève', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid);
  await A.cycle();
  const r1 = await A.j.revise(A.j.newDocId(), 'premier'); const { op: e1 } = await A.j.erase([r1.obj.id]);
  const r2 = await A.j.revise(A.j.newDocId(), 'second'); const { op: e2 } = await A.j.erase([r2.obj.id]);
  const forged = forgedCancel(e1, A.j.dev); // reçue avant le correctif : stockée, jamais écrite ici
  const legit = forgedCancel(e2, A.j.dev);  // écrite ici, dans la file d'envoi
  const vieux = memoryStore(); await vieux.setMeta('dev', A.j.dev);
  await vieux.appendOps(A.j.ops, await A.j.objects(), { queue: true }); // base antérieure : opérations propres encore dans la file (preuve locale, ANO-016 n° 3)
  await vieux.appendOps([legit], [], { queue: true });
  await vieux.appendOps([forged], [], { queue: false });
  const A2 = await device(server, uid, 2000, vieux);
  const masked = await maskedFromStore(vieux, undefined);
  assert.equal(masked.has(r1.obj.id), true, 'forgée : doute, masqué');
  assert.equal(masked.has(r2.obj.id), false, 'annulation écrite ici (file d’envoi) : levée');
  assert.deepEqual(A2.j.pendingErases().map((p) => p.id), [e1.subject]);
});

test('non-régression : cancelErase local légitime et erase.revoke légitime (autre appareil, après unerase/) continuent de fonctionner', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await A.er.cycle(); // E3
  await A.sync.cycle();
  await C.cycle();
  await C.er.annuler(era.subject); // unerase/ par C
  await C.cycle(); await A.cycle(); await C.cycle(); await A.cycle(); await A.er.confirmerAnnulationDistante(era.subject); // ANO-016 n° 3 : confirmation sur l'auteur
  assert.ok(C.j.ops.some((o) => o.type === 'erase.revoke'));
  assert.deepEqual(A.j.pendingErases(), [], 'plus en préparation : le serveur a confirmé unerase/');
  assert.ok(A.j.ops.some((o) => o.type === 'erase.revoke'), 'une révocation d’un AUTRE appareil (dev différent) est reçue, jamais rejetée comme usurpée');
  assert.equal(A.j.status.usurped.length, 0);
  assert.equal((await maskedFromStore(A.store, A.j)).has(obj), false, 'unerase/ confirmé : libéré');
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true);
});

test('maskedFromStore : la marque locale cesse de masquer sur unerase/ constaté (annule) ou annulation locale d’un lot figé (annule-local), pas sur un lot figé ordinaire', async () => {
  const store = memoryStore();
  await store.setMeta('eff:l:ku:era:a', { id: 'ku:era:a', objs: ['o1'], cancelled: false });
  await store.setMeta('eff:l:ku:era:b', { id: 'ku:era:b', objs: ['o2'], cancelled: false });
  await store.setMeta('eff:l:ku:era:c', { id: 'ku:era:c', objs: ['o3'], cancelled: false });
  await store.setMeta('eff:l:ku:era:d', { id: 'ku:era:d', objs: ['o4'], cancelled: true });
  await store.setMeta('eff:e:ku:era:a', { id: 'ku:era:a', objs: ['o1'], status: 'annule' });
  await store.setMeta('eff:e:ku:era:b', { id: 'ku:era:b', objs: ['o2'], status: 'annule-local' });
  await store.setMeta('eff:e:ku:era:c', { id: 'ku:era:c', objs: ['o3'], status: 'fige' });
  const m = await maskedFromStore(store);
  assert.deepEqual([...m].sort(), ['o3'], 'o1 (unerase/ constaté), o2 (annulé localement), o4 (annulé) libres ; o3 (lot figé) masqué');
});

test('N11 : un effacement d’un AUTRE appareil révoqué par un tiers, sans unerase/ constaté ici, ne libère pas l’objet à l’envoi (le journal seul ne suffit pas)', async () => {
  const server = fakeServer(), uid = 'u' + (++uidN);
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'texte local, jamais envoyé'); const obj = r.obj.id;
  const sub = newId('ku', 'era');
  const era = makeOp({ type: 'erase', subject: sub, payload: { objs: [obj] }, dev: C.j.dev, hlc: [r.op.hlc[0] + 1, 0], t: r.op.t + 1 });
  const rev = makeOp({ type: 'erase.revoke', subject: sub, payload: {}, dev: newId('dev'), hlc: [r.op.hlc[0] + 2, 0], t: r.op.t + 2 });
  await A.j.receive([era]); await A.j.receive([rev]);
  assert.equal(A.j.view.erase[obj], undefined, 'le journal tient la révocation pour acquise');
  await A.sync.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'tant que ce poste n’a pas constaté unerase/, le texte reste retenu');
});

test('U3 : dans un même lot, l’annulation usurpée (dev de l’auteur) est écartée et la révocation d’un autre appareil est reçue', async () => {
  const { A, C, obj, era, server, uid } = await scenario();
  const usurpee = forgedCancel(era, A.j.dev), revoc = forgedCancel(era, C.j.dev, 'erase.revoke');
  const out = await A.j.receive([usurpee, revoc]);
  assert.deepEqual(out.rejected, [usurpee.op]);
  assert.ok(A.j.ops.some((o) => o.op === revoc.op), 'la révocation d’un autre appareil est stockée');
  assert.equal(A.j.ops.some((o) => o.op === usurpee.op), false);
  await A.sync.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'la révocation non confirmée ne libère pas le texte de l’auteur');
});

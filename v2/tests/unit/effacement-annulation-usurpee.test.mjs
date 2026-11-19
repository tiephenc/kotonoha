// ANO-016 · annulation `erase.cancel` portant l'identifiant d'appareil de l'AUTEUR, injectée par un autre appareil du
// compte (jeton volé ou client modifié) AVANT le premier cycle de l'effacement (E2, lot jamais figé). SERVEUR FACTICE :
// les règles (uid seul, `dev` et `body` non inspectés) y sont imitées, jamais éprouvées. Modèle de menace : LISEZMOI §6.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, lotBody } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { D_MS, M_MS, maskedFromStore } from '../../src/infra/effacement-etat.js';
import { makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 100;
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
const forger = (type, subject, dev, ref) => makeOp({ type, subject, payload: {}, dev, hlc: [ref.hlc[0] + 10_000, 0], t: ref.t + 10_000 });

/** A efface en E2 un texte jamais envoyé ; C (même compte) injecte erase.cancel portant le dev de A. */
async function scenario() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle(); // première réception faite partout (démarrage sûr)
  const r = await A.j.revise(A.j.newDocId(), 'texte effacé, jamais synchronisé : 秘密'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]); // E2 : aucun cycle d'effacement encore
  await C.sync.cycle(); // C ne reçoit rien de A : aucun envoi
  assert.equal(server.admin.objs(uid).size, 0);
  return { server, uid, A, C, obj, era };
}

test('ANO-016 : erase.cancel portant le dev de l’auteur, reçu avant le premier cycle d’effacement (E2) : le texte ne part pas vers le serveur', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await posterLot(C.remote, [forger('erase.cancel', era.subject, A.j.dev, era)]);
  await A.sync.cycle(); // l'ordre « réception, envoi » d'un cycle de synchronisation, AVANT le cycle d'effacement
  assert.equal(server.admin.objs(uid).has(obj), false, 'FUITE : le texte effacé est parti vers le serveur');
  await A.er.cycle(); await C.cycle(); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.ok((await A.er.masque()).has(obj));
});

test('ANO-016 : même scénario, effacement suspendu (annulation rejetée) : aucun lot ni texte ne part, l’objet reste masqué chez A et C ; la reprise explicite envoie le lot', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await posterLot(C.remote, [forger('erase.cancel', era.subject, A.j.dev, era)]);
  await A.cycle(); await C.cycle(); await A.cycle(); await C.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.equal(server.admin.eraseLots(uid).size, 0, 'suspendu : une annulation prétendue de l’auteur a été rejetée, l’apprenant tranche (correctif n° 2)');
  assert.deepEqual(await A.j.suspendedErases(), [era.subject]);
  assert.ok((await A.er.masque()).has(obj), 'suspendu : toujours masqué chez l’auteur');
  await A.j.resumeErase(era.subject); await A.cycle(); await C.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 1, 'repris : l’auteur envoie son lot, le serveur seul peut annuler');
  for (const x of [A, C]) assert.ok((await x.er.masque()).has(obj));
  server.advance(D_MS + M_MS + 60_000); await A.cycle(); await C.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('ANO-016 : une annulation légitime de l’auteur (cancelErase local) en E2 reste possible et libère l’objet', async () => {
  const { server, uid, A, obj, era } = await scenario();
  const r = await A.j.cancelErase(era.subject);
  assert.equal(r.saved, true);
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), true, 'annulation locale d’auteur : le texte est envoyé');
  assert.equal((await maskedFromStore(A.store, A.j)).has(obj), false);
});

test('ANO-016 : usurpation, puis rechargement de l’auteur sur la même base (même journal, nouvelle instance) : l’objet reste retenu', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await posterLot(C.remote, [forger('erase.cancel', era.subject, A.j.dev, era)]);
  await A.sync.cycle();
  const A2 = await device(server, uid, 2000, A.store);
  await A2.sync.cycle(); await A2.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.ok((await A2.er.masque()).has(obj));
});

test('ANO-016 : l’usurpation est signalée (status.usurped, anomalie de synchronisation, événement) et rien n’est stocké', async () => {
  const { A, C, era } = await scenario();
  const events = []; A.j.on((e) => { if (e.type === 'operation-usurpee') events.push(e.detail); });
  const forged = forger('erase.cancel', era.subject, A.j.dev, era);
  await posterLot(C.remote, [forged]);
  await A.sync.cycle();
  assert.deepEqual(A.j.status.usurped.map((u) => u.op), [forged.op]);
  assert.equal(events.length, 1);
  assert.ok(A.sync.anomalies.some((x) => x.type === 'operation-usurpee' && x.op === forged.op));
  assert.equal(A.j.ops.some((o) => o.op === forged.op), false);
  assert.equal((await A.store.allOps()).some((o) => o.op === forged.op), false, 'jamais stockée');
});

test('ANO-016 : erase.revoke prétendant venir de l’auteur : rejetée de même (sujet et dev de l’auteur)', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  await posterLot(C.remote, [forger('erase.revoke', era.subject, A.j.dev, era)]);
  await A.sync.cycle();
  assert.equal(A.j.status.usurped.length, 1);
  assert.equal(server.admin.objs(uid).has(obj), false);
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('ANO-016 : rejeu de la VRAIE annulation de l’auteur (déjà dans son journal) : acceptée, sans rejet', async () => {
  const { server, uid, A, C, obj, era } = await scenario();
  const real = (await A.j.cancelErase(era.subject)).op;
  await A.cycle(); await C.cycle();
  const r = await A.j.receive([real]);
  assert.deepEqual(r.rejected, []);
  assert.equal(A.j.status.usurped.length, 0);
  assert.equal(server.admin.objs(uid).has(obj), true);
});

test('modèle de menace : le serveur (règles imitées) accepte un lot d’un autre appareil du compte portant le dev d’un tiers ; un autre COMPTE n’atteint rien', async () => {
  const { server, uid, A, C, era } = await scenario();
  await posterLot(C.remote, [forger('erase.cancel', era.subject, A.j.dev, era)], A.j.dev); // dev du lot = dev de A : accepté
  assert.equal([...server.admin.lots(uid)].length >= 1, true);
  const intrus = server.login(`u${++uidN}`).remote;
  await posterLot(intrus, [forger('erase.cancel', era.subject, A.j.dev, era)], A.j.dev);
  await A.sync.cycle();
  assert.equal(A.j.status.usurped.length, 1, 'seul le lot du MÊME compte atteint A ; celui de l’autre compte reste dans son espace');
});

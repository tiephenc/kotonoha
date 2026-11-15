// PH-2 · suppression différée du compte (08 §19.11), côté client. SERVEUR FACTICE : une simulation des règles de
// firebase/firestore.rules (V-REG-02, V-REG-05, V-REG-07 et V-AUTH-02 restent à mener sur le projet de test réel).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { createAccountDeletion } from '../../src/infra/suppression-compte.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let n = 0;
/** Un appareil avec ses services ; `halt` branché sur le gel du compte. */
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const del = createAccountDeletion({ remote: o.remote || remote });
  const sync = createSync({ journal, remote, halt: () => del.gele() }), er = createErasure({ journal, remote, halt: () => del.gele() });
  return { j: journal, store, sync, er, del, remote };
}
const seed = async (A, texte = 'texte') => { const d = A.j.newDocId(), r = await A.j.revise(d, texte); return r.obj.id; };
const WRITES = ['createLot', 'createObj', 'createEraseLot', 'createUnerase', 'createErased', 'replaceErased', 'deleteObj'];
const writes = (server) => server.calls.filter((c) => WRITES.includes(c)).length;

async function compteRempli() {
  const server = fakeServer(), uid = `u${++n}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 400 });
  const o1 = await seed(A, 'texte un'), o2 = await seed(A, 'texte deux');
  await A.sync.cycle(); await B.sync.cycle(); await A.sync.cycle();
  const { op: era } = await A.j.erase([o2]);
  await A.sync.cycle(); await A.er.cycle();
  return { server, uid, A, B, o1, o2, era };
}

test('demande, bannière, gel, refus de l’annulation après le terme, ouverture à T + M, suppression dans l’ordre', async () => {
  const { server, uid, A, B } = await compteRempli();
  assert.deepEqual(await A.del.status(), { phase: 'aucune' });
  const st = await A.del.demander();
  assert.equal(st.phase, 'differee'); assert.match(st.texte, /^Suppression du compte prévue le \d{4}-\d{2}-\d{2} à /);
  assert.equal((await B.del.status()).phase, 'differee', 'l’autre appareil voit la bannière');
  assert.equal((await A.del.demander()).requestedAt, st.requestedAt, 'redemander ne crée rien de nouveau');
  assert.equal(await A.del.gele(), false);
  assert.equal((await A.sync.cycle()).state, 'a-jour', 'avant le terme, tout continue');
  // terme atteint : gel
  server.advance(D_MS + 60_000);
  assert.equal((await A.del.status()).phase, 'gel');
  const w = writes(server);
  assert.equal((await A.sync.cycle()).state, 'suppression-compte');
  assert.equal(await A.sync.label(), 'Suppression du compte en cours');
  assert.equal((await A.er.cycle()).state, 'suppression-compte');
  assert.equal(writes(server), w, 'aucune écriture ne part pendant le gel');
  await assert.rejects(A.remote.createLot({ id: 'lot:00000000-0000-7000-8000-000000000000', dev: 'd', schema: 1, n: 1, sha256: 'a'.repeat(64), body: '[]' }), (e) => e.code === 'denied', 'les règles gèlent aussi un client modifié');
  await assert.rejects(A.del.annuler(), (e) => e.code === 'suppression-definitive' && /devenue définitive le \d{4}-\d{2}-\d{2} à/.test(e.message));
  await assert.rejects(B.del.annuler(), (e) => e.code === 'suppression-definitive');
  assert.ok(server.admin.deletion(uid), 'deletion/{uid} reste');
  // gel : rien n'est encore supprimé
  await assert.rejects(A.del.purger(), (e) => e.code === 'suppression-non-ouverte');
  await assert.rejects(A.remote.purgeDelete('lots', [...server.admin.lots(uid).keys()][0]), (e) => e.code === 'denied');
  assert.ok(server.admin.lots(uid).size > 0 && server.admin.objs(uid).size > 0);
  // T + M : suppression, registre en dernier
  server.advance(M_MS);
  assert.equal((await A.del.status()).phase, 'purgeable');
  const ordre = []; const real = A.remote.purgeDelete;
  const del2 = createAccountDeletion({ remote: { ...A.remote, purgeDelete: async (c, i) => { ordre.push(c); return real(c, i); } } });
  const r = await del2.purger();
  assert.equal(r.done, true);
  const rang = (c) => ordre.indexOf(c), dernier = (c) => ordre.lastIndexOf(c);
  assert.ok(rang('erased') > -1 && rang('erase-lot') > -1, 'le registre est bien supprimé');
  assert.ok(dernier('lots') < rang('erased') && dernier('obj') < rang('erased'), 'registre après les lots et les objets');
  assert.ok(dernier('obj') < rang('erase-lot'), 'registre après les objets');
  for (const m of [server.admin.lots(uid), server.admin.objs(uid), server.admin.eraseLots(uid), server.admin.erased(uid), server.admin.unerase(uid)]) assert.equal(m.size, 0);
  assert.ok(server.admin.deletion(uid), 'le document résiduel reste, seul avec l’identifiant et la date');
  assert.deepEqual(await del2.purger().then((x) => x.supprimes), {}, 'idempotent');
});

test('annulation avant le terme : le compte reprend ; une nouvelle demande reste possible', async () => {
  const { server, uid, A, B } = await compteRempli();
  const first = await A.del.demander();
  server.advance(D_MS - 120_000);
  assert.equal((await B.del.annuler()).phase, 'aucune', 'tout appareil peut annuler avant le terme');
  assert.equal(server.admin.deletion(uid), null);
  assert.equal(await A.del.gele(), false);
  server.advance(5 * 60_000);
  assert.equal((await A.sync.cycle()).state, 'a-jour');
  const second = await A.del.demander();
  assert.ok(second.requestedAt > first.requestedAt);
  await assert.rejects(A.del.purger(), (e) => e.code === 'suppression-non-ouverte');
});

test('annulation croisée avec le terme : refusée par le serveur entre la lecture et l’écriture, jamais acceptée après T', async () => {
  const { server, uid, A } = await compteRempli();
  await A.del.demander();
  server.advance(D_MS - 30_000);
  // le serveur dépasse T entre la lecture de l'état et la demande d'annulation
  const real = A.remote; let calls = 0;
  const stale = { ...real, serverTime: async () => { calls++; return calls === 1 ? (await real.serverTime()) - 120_000 : real.serverTime(); }, deleteDeletion: async () => { server.advance(60_000); return real.deleteDeletion(); } };
  const del = createAccountDeletion({ remote: stale });
  await assert.rejects(del.annuler(), (e) => e.code === 'suppression-definitive');
  assert.ok(server.admin.deletion(uid), 'jamais acceptée après T');
});

test('purge interrompue (coupure) puis reprise après un vrai rechargement : rien n’est doublé, le registre reste en dernier', async () => {
  const { server, uid, A } = await compteRempli();
  await A.del.demander();
  server.advance(D_MS + M_MS + 60_000);
  let ok = 0; const real = A.remote.purgeDelete;
  const flaky = createAccountDeletion({ remote: { ...A.remote, purgeDelete: async (c, i) => { if (ok++ >= 2) throw Object.assign(new Error('réseau'), { code: 'offline' }); return real(c, i); } } });
  await assert.rejects(flaky.purger(), (e) => e.code === 'offline');
  assert.ok(server.admin.lots(uid).size + server.admin.objs(uid).size > 0);
  assert.ok(server.admin.eraseLots(uid).size > 0, 'le registre n’est pas touché tant que lots et objets ne sont pas vides');
  const A2 = await device(server, uid, { store: A.store }); // rechargement
  const r = await A2.del.purger();
  assert.equal(r.done, true);
  for (const m of [server.admin.lots(uid), server.admin.objs(uid), server.admin.eraseLots(uid), server.admin.erased(uid), server.admin.unerase(uid)]) assert.equal(m.size, 0);
});

test('le registre n’est pas supprimé tant qu’un lot ou un objet reste (relu avant chaque collection du registre)', async () => {
  const { server, uid, A } = await compteRempli();
  await A.del.demander();
  server.advance(D_MS + M_MS + 60_000);
  const real = A.remote.listDocIds; let seen = 0;
  const del = createAccountDeletion({ remote: { ...A.remote, listDocIds: async (c) => { const ids = await real(c); if (c === 'obj' && ++seen === 1) return ids; return c === 'obj' && seen > 1 ? ['ku:obj:019a0000-0000-7000-8000-0000000000ee'] : ids; } } });
  const r = await del.purger();
  assert.equal(r.done, false, 'un objet apparu entre-temps : le registre attend');
  assert.ok(server.admin.eraseLots(uid).size > 0);
});

test('le gel arrête aussi la création d’un effacement : aucun lot ne part, la demande reste enregistrée', async () => {
  const { server, uid, A, o1 } = await compteRempli();
  await A.del.demander();
  server.advance(D_MS + 60_000);
  const { op: era2 } = await A.j.erase([o1]);
  assert.equal((await A.er.cycle()).state, 'suppression-compte');
  assert.equal(server.admin.eraseLots(uid).has(era2.subject), false);
  assert.equal((await A.store.getMeta('eff:e:' + era2.subject)), undefined, 'rien n’est figé pendant le gel');
});

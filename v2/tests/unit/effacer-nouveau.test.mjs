// « Effacer à nouveau » : un effacement annulé (ici, ailleurs, ou abandonné) peut être relancé ; les données ciblées sont réellement
// détruites (base locale, registre, sauvegardes, serveur) ; une coupure ne fait jamais dire « détruit » à tort et se reprend.
// SERVEUR FACTICE : une simulation des règles du fournisseur, jamais le fournisseur réel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';
import { autoBackup, verifyBackup } from '../../src/infra/backup.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 100;
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function pair() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  const doc = A.j.newDocId(), obj = (await A.j.revise(doc, 'texte à effacer deux fois : 準備')).obj.id;
  await A.cycle(); await B.cycle(); await A.cycle();
  return { server, uid, A, B, obj, doc };
}
const phase = async (a, id) => { const d = await a.er.decrire(id); return `${d.phase}/${d.sub}`; };
async function rienNeResteLocalement(a, obj, server, uid) {
  assert.equal((await a.store.allObjs()).some((o) => o.id === obj), false, 'objet absent de la base');
  assert.ok((await a.store.erasedIds()).includes(obj), 'registre des objets détruits');
  assert.equal(server.admin.objs(uid).has(obj), false, 'absent du serveur');
  assert.ok((await a.er.masque()).has(obj), 'toujours masqué');
  for (const b of await a.store.listBackups()) {
    if (b.kind === 'auto') { assert.ok(!b.objs.some((o) => o.id === obj)); continue; }
    assert.ok(!JSON.parse(b.text).objs.some((o) => o.id === obj), `copie ${b.kind}`);
    assert.ok((await verifyBackup(b.text)).ok);
  }
}

test('annulé ici puis effacé à nouveau : nouvel effacement, nouveau terme, marqueur remplacé, destruction complète des deux appareils', async () => {
  const { server, uid, A, B, obj } = await pair();
  await autoBackup(A.j, T0 + 9e6);
  const { op: e1 } = await A.j.erase([obj]);
  await A.cycle();
  assert.deepEqual(await A.er.reeffacables(e1.subject), [], 'effacement actif : rien à effacer de nouveau');
  await A.er.annuler(e1.subject);
  assert.equal(await phase(A, e1.subject), 'E0/annule');
  assert.deepEqual(await A.er.reeffacables(e1.subject), [obj]);
  assert.equal((await A.er.masque()).has(obj), false, 'visible entre-temps');
  server.advance(5 * 3600_000);
  const r = await A.er.reeffacer(e1.subject);
  assert.ok(r.saved);
  assert.ok((await A.er.masque()).has(obj), 'masqué tout de suite');
  assert.deepEqual(await A.er.reeffacables(e1.subject), [], 'une seconde demande ne double rien');
  await assert.rejects(A.er.reeffacer(e1.subject), (e) => e.code === 'rien-a-effacer');
  await A.cycle(); await B.cycle();
  const lots = [...server.admin.eraseLots(uid).values()];
  assert.equal(lots.length, 2);
  const e2 = lots.find((l) => l.id !== e1.subject);
  assert.notEqual(e2.createdAt, lots.find((l) => l.id === e1.subject).createdAt, 'nouveau délai');
  assert.equal(server.admin.erased(uid).get(obj).eraseId, e2.id, 'marqueur remplacé');
  assert.equal(await phase(A, e1.subject), 'E0/annule', 'l’ancien reste annulé');
  assert.equal((await A.er.decrire(e2.id)).phase, 'E3');
  server.advance(D_MS - 1000); await A.cycle();
  assert.ok(server.admin.objs(uid).has(obj), 'avant le terme : rien n’est détruit');
  server.advance(2000 + M_MS); await A.cycle();
  assert.equal(await phase(A, e2.id), 'E4/detruit');
  await rienNeResteLocalement(A, obj, server, uid);
  await B.cycle();
  await rienNeResteLocalement(B, obj, server, uid);
  assert.deepEqual(await A.er.reeffacables(e1.subject), [], 'plus rien à effacer une fois détruit');
});

test('annulé depuis un autre appareil : pas de « effacer à nouveau » avant confirmation ; après confirmation, oui', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  await B.er.annuler(e1.subject);
  await A.cycle();
  assert.equal(await phase(A, e1.subject), 'E2/annule-a-distance');
  assert.deepEqual(await A.er.reeffacables(e1.subject), []);
  await assert.rejects(A.er.reeffacer(e1.subject), (e) => e.code === 'rien-a-effacer');
  assert.ok((await A.er.masque()).has(obj), 'toujours masqué, rien réaffiché');
  await A.er.confirmerAnnulationDistante(e1.subject);
  assert.deepEqual(await A.er.reeffacables(e1.subject), [obj]);
  await A.er.reeffacer(e1.subject);
  await A.cycle(); await B.cycle();
  const e2 = [...server.admin.eraseLots(uid).values()].find((l) => l.id !== e1.subject);
  assert.ok(e2, 'nouveau lot');
  server.advance(D_MS + M_MS + 5000); await A.cycle(); await B.cycle();
  assert.equal(await phase(A, e2.id), 'E4/detruit');
  await rienNeResteLocalement(A, obj, server, uid);
  await rienNeResteLocalement(B, obj, server, uid);
});

test('annulé par un autre appareil que l’auteur : l’autre appareil peut effacer de nouveau', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: e1 } = await B.j.erase([obj]);
  await B.cycle(); await A.cycle();
  await A.er.annuler(e1.subject);
  await B.cycle();
  assert.equal(await phase(B, e1.subject), 'E2/annule-a-distance');
  assert.deepEqual(await A.er.reeffacables(e1.subject), [obj]);
  await A.er.reeffacer(e1.subject);
  await A.cycle();
  assert.equal([...server.admin.eraseLots(uid).values()].length, 2);
});

test('coupure : jamais « détruit » à tort ; l’état affiché est l’état confirmé ; reprise après rechargement', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  await A.cycle(); await A.er.annuler(e1.subject);
  await A.er.reeffacer(e1.subject);
  const e2 = A.j.pendingErases().find((p) => p.id !== e1.subject).id;
  server.faults.offline = true;
  const r = await A.cycle().catch((e) => ({ state: 'exception', e }));
  assert.notEqual(r.state, 'a-jour');
  assert.equal(await phase(A, e2), 'E2/fige', 'figé, rien n’a quitté l’appareil');
  assert.ok((await A.er.masque()).has(obj));
  assert.equal(server.admin.objs(uid).has(obj), true);
  server.faults.offline = false;
  server.faults.loseReply = 1; // lot créé, réponse perdue
  await A.er.cycle();
  assert.equal(await phase(A, e2), 'E2/envoye-non-confirme');
  const A2 = await device(server, uid, { store: A.store, skew: 7000 }); // rechargement : même base
  await A2.er.cycle();
  assert.equal((await A2.er.decrire(e2)).phase, 'E3');
  server.advance(D_MS + 1000);
  await A2.er.cycle();
  assert.equal((await A2.er.decrire(e2)).phase, 'E4');
  server.advance(M_MS);
  server.faults.failWrites = 1; // coupure pendant la suppression
  await A2.er.cycle();
  assert.notEqual((await A2.er.decrire(e2)).sub, 'detruit', 'pas « détruit » tant que le serveur ne l’a pas confirmé');
  server.faults.failWrites = 0;
  await A2.er.cycle();
  assert.equal(await phase(A2, e2), 'E4/detruit');
  await rienNeResteLocalement(A2, obj, server, uid);
});

test('un effacement abandonné en préparation (annulé localement) se relance aussi', async () => {
  const { A, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  await A.j.cancelErase(e1.subject);
  assert.deepEqual(await A.er.reeffacables(e1.subject), [obj]);
  await A.er.reeffacer(e1.subject);
  assert.ok((await A.er.masque()).has(obj));
  assert.equal(A.j.pendingErases().length, 1);
});

test('refus : effacement actif ou inconnu, rien d’écrit', async () => {
  const { A, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  const n = A.j.ops.length;
  await assert.rejects(A.er.reeffacer(e1.subject), (e) => e.code === 'rien-a-effacer');
  await assert.rejects(A.er.reeffacer('ku:era:019a0000-0000-7000-8000-000000000000'), (e) => e.code === 'rien-a-effacer');
  assert.equal(A.j.ops.length, n);
});

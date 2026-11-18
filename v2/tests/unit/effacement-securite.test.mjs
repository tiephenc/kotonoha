// PH-2 · sécurité et concurrence de l'effacement et de la suppression du compte (08 §19.11, §19.16) : opérations forgées,
// lots d'un autre compte, annulations forgées, rejeu, horloge de l'appareil truquée. SERVEUR FACTICE : il imite les règles
// (isolement par compte, création seule, termes sur l'heure du serveur) ; il ne prouve rien sur les règles réelles
// (V-REG-01 à 07, `tests/firebase/`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, lotBody } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { createAccountDeletion } from '../../src/infra/suppression-compte.js';
import { D_MS, M_MS, maskedFromStore } from '../../src/infra/effacement-etat.js';
import { makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 0;
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: o.now || (() => (t += 1000)) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote, now: o.now }), er = createErasure({ journal, remote, now: o.now });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function pair() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  const d = A.j.newDocId(), r = await A.j.revise(d, 'texte à effacer : 準備');
  for (const x of [A, B, A]) await x.cycle();
  return { server, uid, A, B, doc: d, obj: r.obj.id };
}
/** Lot posté à la main par un client « modifié » : opérations fabriquées, appareil et horloge de son choix. */
async function posterLot(remote, ops, dev = 'dev:forge') {
  const { body, sha256 } = await lotBody(ops);
  return remote.createLot({ id: newId('lot'), dev, schema: SCHEMA, n: ops.length, sha256, body });
}
const forger = (type, subject, dev, ref) => makeOp({ type, subject, payload: {}, dev, hlc: [ref.hlc[0] + 10_000, 0], t: ref.t + 10_000 });
const kinds = (j) => j.ops.filter((o) => o.type === 'erase.cancel' || o.type === 'erase.revoke').map((o) => o.type);

// ——— un autre compte ———
test('un autre compte ne lit, n’annule ni ne détruit rien : unerase/ de B(compte 2) sur l’identifiant d’un effacement de A(compte 1)', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle();
  const autre = server.login(`u${++uidN}`).remote;
  assert.equal(await autre.getEraseLot(era.subject), null, 'lot d’un autre compte illisible');
  assert.deepEqual(await autre.listEraseLots(), []); assert.deepEqual(await autre.listUnerase(), []);
  await autre.createUnerase(era.subject); // permis chez lui : ne touche que son espace
  assert.equal(server.admin.unerase(uid).size, 0);
  await A.cycle();
  assert.ok((await A.er.masque()).has(obj));
  server.advance(D_MS + M_MS + 60_000); await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'l’effacement de A va à son terme, malgré l’unerase/ étranger');
});

test('lot d’effacement d’un autre compte : créé chez lui, listant des objets de A ; A n’est jamais touché, ni sur le serveur ni en local', async () => {
  const { server, uid, A, obj } = await pair();
  const intrus = await device(server, `u${++uidN}`);
  const forge = intrus.remote;
  await forge.createEraseLot({ id: newId('ku', 'era'), objIds: [obj] }); // l'identifiant d'objet de A, dans l'espace de l'intrus
  await intrus.er.cycle(); server.advance(D_MS + M_MS + 60_000); await intrus.er.cycle();
  assert.ok(server.admin.objs(uid).has(obj), 'objet de A intact');
  assert.equal(server.admin.eraseLots(uid).size, 0);
  await A.cycle();
  assert.equal((await A.store.allObjs()).length, 1); assert.equal((await A.er.masque()).has(obj), false);
});

test('lot forgé dans le même compte : même identifiant d’effacement, autre liste d’objets → signalé, jamais adopté ni détruit', async () => {
  const { server, uid, A, B, obj } = await pair();
  const r2 = await A.j.revise(A.j.newDocId(), 'autre texte'); const o2 = r2.obj.id;
  await A.cycle(); await B.cycle();
  const { op: era } = await A.j.erase([obj]);
  await B.cycle(); // B connaît l'effacement mais A n'a rien envoyé : lot forgé sur le même identifiant, autre liste
  await B.remote.createEraseLot({ id: era.subject, objIds: [o2] });
  await A.cycle();
  assert.ok(A.er.anomalies.some((a) => a.type === 'lot-different'));
  assert.equal(server.admin.eraseLots(uid).get(era.subject).objIds[0], o2, 'le lot du serveur reste ce qu’il est ; A ne l’adopte pas pour son effacement');
  server.advance(D_MS + M_MS + 60_000); await A.cycle();
  assert.ok((await A.store.allObjs()).some((o) => o.id === obj), 'l’objet de A n’est pas détruit sur la foi d’un lot qui ne le liste pas');
});

test('marqueur forgé : un marqueur erased/ pour un objet qu’aucun lot ne liste est refusé par les règles', async () => {
  const { A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  const autre = (await B.remote.listEraseLots())[0];
  await assert.rejects(B.remote.createErased('ku:obj:019a0000-0000-7000-8000-0000000000ff', autre.id), (e) => e.code === 'denied');
  await assert.rejects(B.remote.createErased('ku:obj:019a0000-0000-7000-8000-0000000000fe', 'ku:era:019a0000-0000-7000-8000-0000000000ee'), (e) => e.code === 'denied');
  assert.ok(era);
});

// ——— annulations forgées ———
test('annulation forgée par un appareil non auteur (erase.cancel) : sans effet ; le serveur et les enregistrements décident', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  await posterLot(B.remote, [forger('erase.cancel', era.subject, B.j.dev, B.j.ops.at(-1))]);
  await A.cycle(); await B.cycle();
  assert.equal(A.j.view.erase[obj], era.subject, 'le journal ignore l’annulation d’un non-auteur : l’objet reste masqué dans la vue');
  assert.ok((await A.er.masque()).has(obj)); assert.ok((await B.er.masque()).has(obj));
  assert.equal(server.admin.unerase(uid).size, 0);
  assert.equal((await A.er.decrire(era.subject)).phase, 'E3');
});

test('annulation forgée avec l’identifiant d’appareil de l’auteur (usurpation) : la vue du journal change, pas le masquage ni les envois', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  await posterLot(B.remote, [forger('erase.cancel', era.subject, A.j.dev, B.j.ops.at(-1))]);
  await A.cycle(); await B.cycle();
  assert.ok(A.j.view.erase[obj], 'ANO-016 : le journal de l’auteur rejette l’annulation qui prétend venir de lui sans l’être (status.usurped)');
  assert.equal(A.j.status.usurped.length, 1);
  assert.deepEqual(B.j.view.erase, {}, 'la vue du journal d’un AUTRE appareil reste trompée : limite connue (le journal seul ne prouve rien)');
  for (const x of [A, B]) {
    assert.ok((await x.er.masque()).has(obj), 'masque() suit les enregistrements du serveur');
    assert.ok((await maskedFromStore(x.store)).has(obj), 'les envois et réceptions aussi');
    assert.equal((await x.er.etatObjet(obj)).phase, 'E3');
  }
  assert.equal(server.admin.unerase(uid).size, 0);
  server.advance(D_MS + M_MS + 60_000); await A.cycle(); await B.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'l’effacement va à son terme');
});

test('révocation forgée (erase.revoke sans unerase/) avant l’envoi du lot : l’auteur envoie son lot quand même, le texte neuf ne part pas', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  await A.cycle(); await B.cycle();
  const r = await A.j.revise(A.j.newDocId(), 'texte jamais synchronisé'); const obj = r.obj.id;
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle(); await B.sync.cycle(); // l'opération erase atteint B ; l'objet n'est jamais parti (E2)
  assert.equal(server.admin.objs(uid).size, 0);
  await B.j.record('erase.revoke', era.subject, {}); await B.sync.cycle(); // B n'a observé aucun unerase/ : forgé
  await A.sync.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'le texte masqué ne part pas, même si le journal le dit révoqué');
  await A.er.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 1, 'l’auteur envoie son lot : le serveur seul peut annuler');
  assert.equal((await A.er.decrire(era.subject)).phase, 'E3');
  assert.ok((await A.er.masque()).has(obj));
  await A.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('révocation légitime et révocation forgée du même effacement : la seule légitime (unerase/ au serveur) rend l’objet', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  await B.j.record('erase.revoke', era.subject, {}); // forgée : pas d'unerase/
  await B.sync.cycle(); await A.sync.cycle();
  assert.ok((await maskedFromStore(A.store, A.j)).has(obj));
  await B.remote.createUnerase(era.subject); // le serveur tranche
  await A.er.cycle(); await A.er.confirmerAnnulationDistante(era.subject); // ANO-016 n° 3 : l'auteur confirme sur son appareil
  assert.equal((await maskedFromStore(A.store, A.j)).has(obj), false);
  assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
  assert.ok(server.admin.unerase(uid).has(era.subject));
});

// ——— rejeu ———
test('rejeu : lot, objet, unerase/, marqueur et lot d’effacement renvoyés ne créent rien de nouveau', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  const [lot] = [...server.admin.lots(uid).values()].slice(-1);
  await assert.rejects(A.remote.createLot({ id: lot.id, dev: lot.dev, schema: lot.schema, n: lot.n, sha256: lot.sha256, body: lot.body }), (e) => e.code === 'exists');
  await assert.rejects(A.remote.createEraseLot({ id: era.subject, objIds: [obj] }), (e) => e.code === 'exists');
  await assert.rejects(A.remote.createErased(obj, era.subject), (e) => e.code === 'exists');
  await B.er.annuler(era.subject);
  await assert.rejects(B.remote.createUnerase(era.subject), (e) => e.code === 'exists');
  await assert.rejects(A.remote.createEraseLot({ id: era.subject, objIds: [obj] }), (e) => e.code === 'exists' || e.code === 'denied', 'rejeu du lot après annulation : refusé (existe, ou annulé)');
  await A.cycle(); await B.cycle(); await A.cycle();
  const h = A.j.hash, ops = A.j.ops.length;
  await A.j.receive([...B.j.ops], await B.j.objects()); await A.j.receive([...A.j.ops]);
  assert.equal(A.j.ops.length, ops, 'rejeu des opérations : aucun doublon'); assert.equal(A.j.hash, h);
  assert.ok(kinds(A.j).length >= 1 && kinds(A.j).length <= 2, 'au plus une annulation d’auteur et une révocation, jamais de doublon d’un même genre');
  assert.equal(new Set(kinds(A.j)).size, kinds(A.j).length);
});

test('rejeu d’un lot ancien contenant erase après l’annulation : l’effacement reste annulé', async () => {
  const { server, uid, A, B, obj, doc: d } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  const anciens = [...server.admin.lots(uid).values()];
  await B.er.annuler(era.subject); await B.cycle(); await A.cycle(); await A.er.confirmerAnnulationDistante(era.subject);
  assert.deepEqual(A.j.view.docs[d].heads, [obj]);
  assert.ok(anciens.length >= 1);
  const s2 = createSync({ journal: A.j, remote: A.remote }); await s2.pull({ full: true }); // relecture complète : les anciens lots reviennent
  await A.cycle();
  assert.deepEqual(A.j.view.docs[d].heads, [obj]); assert.deepEqual(B.j.view.docs[d].heads, [obj]);
  assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
});

test('rejeu d’un objet détruit : refusé par les règles (marqueur sans unerase/) et par le journal (registre)', async () => {
  const { server, uid, A, B, obj } = await pair();
  const copie = (await A.store.allObjs()).find((o) => o.id === obj);
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  server.advance(D_MS + M_MS + 60_000); await A.cycle(); await B.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false);
  await assert.rejects(A.remote.createObj(copie), (e) => e.code === 'denied');
  await A.j.receive([], [copie]);
  assert.equal((await A.store.allObjs()).length, 0, 'le journal refuse de stocker un objet du registre des destructions');
  assert.ok(A.j.status.erasedRefused.includes(obj));
  assert.ok(era);
});

// ——— horloge de l'appareil ———
test('horloge de l’appareil dans le futur : E4 et destruction attendent toujours le serveur', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  const reel = Date.now;
  try {
    Date.now = () => reel() + 10 * 365 * 24 * 3600_000;
    const fut = await device(server, uid, { skew: 2000, now: () => Date.now() });
    for (let i = 0; i < 2; i++) await fut.cycle();
    assert.notEqual((await fut.er.decrire(era.subject)).phase, 'E4');
    await A.cycle(); await B.cycle();
    assert.equal(server.admin.objs(uid).has(obj), true, 'aucune suppression avant T + M du serveur');
    assert.equal((await fut.er.decrire(era.subject)).phase, 'E3');
    await fut.er.annuler(era.subject); // l'annulation reste permise : le serveur est avant T
    assert.ok(server.admin.unerase(uid).has(era.subject));
  } finally { Date.now = reel; }
});

test('horloge de l’appareil dans le passé : la destruction a lieu dès T + M du serveur, l’annulation est refusée après T', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  const reel = Date.now;
  try {
    server.advance(D_MS + 60_000);
    Date.now = () => 1_000_000; // 1970
    await assert.rejects(B.er.annuler(era.subject), (e) => e.code === 'erase-definitif');
    assert.equal(server.admin.unerase(uid).size, 0);
    assert.ok((await B.er.decrire(era.subject)).terme > 0, 'terme lu sur createdAt du serveur');
    server.advance(M_MS + 60_000); await A.cycle(); await B.cycle();
    assert.equal(server.admin.objs(uid).has(obj), false); assert.equal((await B.store.allObjs()).length, 0);
  } finally { Date.now = reel; }
});

test('horloge truquée sur l’appareil auteur d’une opération (t et HLC dans le futur) : sans effet sur les termes', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid, { skew: 5 * 365 * 24 * 3600_000 }); // opérations datées de 2031
  const B = await device(server, uid, { skew: 500 });
  const r = await A.j.revise(A.j.newDocId(), 'texte'); const obj = r.obj.id;
  for (const x of [A, B, A]) await x.cycle();
  const { op: era } = await A.j.erase([obj]); await A.cycle(); await B.cycle();
  assert.equal((await B.er.decrire(era.subject)).phase, 'E3');
  server.advance(D_MS - 120_000); await B.cycle(); assert.equal((await B.er.decrire(era.subject)).phase, 'E3', 'T se compte sur createdAt du serveur');
  server.advance(240_000); await B.cycle(); assert.equal((await B.er.decrire(era.subject)).phase, 'E4');
});

test('suppression du compte : la phase se lit sur l’heure du serveur, jamais sur celle de l’appareil', async () => {
  const server = fakeServer(), uid = `u${++uidN}`;
  const { remote } = server.login(uid);
  const del = createAccountDeletion({ remote });
  await del.demander();
  const reel = Date.now;
  try {
    Date.now = () => reel() + 100 * D_MS; assert.equal((await del.status()).phase, 'differee'); assert.equal(await del.gele(), false);
    await del.annuler(); assert.equal((await del.status()).phase, 'aucune');
    Date.now = () => reel(); await del.demander(); server.advance(D_MS + 5_000);
    Date.now = () => 0; assert.equal(await del.gele(), true);
    await assert.rejects(del.annuler(), (e) => e.code === 'suppression-definitive');
    await assert.rejects(del.purger(), (e) => e.code === 'suppression-non-ouverte');
  } finally { Date.now = reel; }
});

test('suppression du compte : un lot forgé après le gel est refusé ; un autre compte ne peut ni la demander, ni l’annuler pour A', async () => {
  const server = fakeServer(), uid = `u${++uidN}`, autre = `u${++uidN}`;
  const A = await device(server, uid);
  const del = createAccountDeletion({ remote: A.remote });
  await del.demander(); server.advance(D_MS + 10_000);
  await assert.rejects(posterLot(A.remote, [makeOp({ type: 'pref', subject: 'a.b', payload: { v: 1 }, dev: A.j.dev, hlc: [T0, 0], t: T0 })]), (e) => e.code === 'denied');
  const intrus = createAccountDeletion({ remote: server.login(autre).remote });
  assert.equal((await intrus.status()).phase, 'aucune');
  await assert.rejects(intrus.annuler(), (e) => e.code === 'suppression-inconnue');
  assert.equal((await del.status()).phase, 'gel');
});

// PH-2 · cycle de vie d'un effacement côté client : E3 (lot accepté), E4 (définitif), annulation par
// `unerase/`, destruction locale (08 §19.16). SERVEUR FACTICE : une simulation des règles de
// firebase/firestore.rules, jamais le fournisseur réel (V-REG-05 et V-REG-07 restent à mener).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { D_MS, M_MS, effKey, maskedFromStore } from '../../src/infra/effacement-etat.js';
import { buildBackup, serialize, backupJournal, planRestore, purgeErasedBackups, verifyBackup, autoBackup, verifyChain, chainOf } from '../../src/infra/backup.js';
import { fakeServer } from '../lib/serveur-factice.mjs';
import { makeObject } from '../../src/core/objects.js';

const T0 = 1_794_000_000_000;
let uidN = 0;
/** Un appareil : base propre (ou partagée = autre onglet), journal, synchronisation, cycle de vie. */
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
const fresh = () => ({ server: fakeServer(), uid: `u${++uidN}` });
async function doc(a, text) { const d = a.j.newDocId(), r = await a.j.revise(d, text); return { doc: d, obj: r.obj.id }; }
const rec = (a, era) => a.store.getMeta(effKey(era));
const refus = async (p, code) => assert.rejects(p, (e) => { assert.equal(e.code, code); assert.match(e.message, /[a-zé’']{3}/i); return true; });
async function snapshotState(a) { return JSON.stringify({ ops: a.j.ops.map((o) => o.op).sort(), recs: await a.store.listMeta('eff:e:'), objs: (await a.store.allObjs()).map((o) => o.id).sort() }); }
/** Deux appareils A et B qui détiennent un document synchronisé (texte sur le serveur). */
async function pair() {
  const { server, uid } = fresh();
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  const d = await doc(A, 'texte à effacer : 準備');
  await A.cycle(); await B.cycle(); await A.cycle();
  return { server, uid, A, B, ...d };
}

test('E2 → E3 → E4 → destruction : états, serveur, copies locales, registre, sauvegardes', async () => {
  const { server, uid, A, B, obj, doc: d } = await pair();
  assert.ok(server.admin.objs(uid).has(obj), 'le texte est sur le serveur avant l’effacement');
  const bak = await backupJournal(A.j, T0 + 9e6, 'complete'); await A.store.putBackup({ id: 'ku:bak:019a0000-0000-7000-8000-00000000000a', kind: 'avant-restauration', at: T0 + 9e6, text: bak.text });
  await autoBackup(A.j, T0 + 9e6);
  const { op: era } = await A.j.erase([obj]);
  assert.deepEqual(await A.er.decrire(era.subject), { phase: 'E2', sub: 'prepare' });
  await A.cycle();
  const lot = server.admin.eraseLots(uid).get(era.subject);
  assert.deepEqual(lot.objIds, [obj]);
  assert.equal(server.admin.erased(uid).get(obj).eraseId, era.subject);
  const T = lot.createdAt + D_MS;
  assert.equal((await A.er.decrire(era.subject)).phase, 'E3');
  assert.ok((await A.er.masque()).has(obj));
  assert.ok(server.admin.objs(uid).has(obj), 'conservé sur le serveur pendant l’attente');
  assert.equal((await A.store.allObjs()).length, 1, 'conservé en local pendant l’attente');
  // l'autre appareil voit le lot (par le serveur) et masque aussi
  await B.cycle();
  assert.equal((await B.er.decrire(era.subject)).phase, 'E3');
  assert.ok((await B.er.masque()).has(obj));
  // avant T : rien ne change
  server.advance(D_MS - 120_000); await A.cycle();
  assert.equal((await A.er.decrire(era.subject)).phase, 'E3');
  // E4 à T, mais rien n'est encore détruit avant T + M
  server.advance(180_000); await A.cycle();
  assert.deepEqual((await A.er.decrire(era.subject)).sub, 'confirme');
  assert.equal((await A.er.decrire(era.subject)).phase, 'E4');
  assert.equal((await A.store.allObjs()).length, 1, 'E4 confirmé, non détruit');
  assert.ok(server.admin.objs(uid).has(obj));
  // à T + M : destruction locale puis suppression serveur
  server.advance(M_MS); await A.cycle();
  assert.deepEqual(await A.er.decrire(era.subject), { phase: 'E4', sub: 'detruit', terme: T });
  assert.equal((await A.store.allObjs()).length, 0);
  assert.deepEqual(await A.store.erasedIds(), [obj]);
  assert.equal(server.admin.objs(uid).has(obj), false, 'détruit sur le serveur');
  assert.deepEqual((await A.er.etatObjet(obj)), { phase: 'E4', sub: 'detruit' });
  // les copies de sécurité et la chaîne ne contiennent plus le texte, et restent vérifiables
  for (const b of await A.store.listBackups()) {
    if (b.kind === 'auto') { assert.ok(!b.objs.some((o) => o.id === obj)); continue; }
    assert.ok(!JSON.parse(b.text).objs.some((o) => o.id === obj), `copie ${b.kind}`);
    assert.ok((await verifyBackup(b.text)).ok, 'empreintes recalculées');
  }
  assert.ok((await verifyChain(chainOf(await A.store.listBackups()))).ok);
  // le second appareil détruit aussi sa copie
  await B.cycle();
  assert.equal((await B.store.allObjs()).length, 0);
  assert.equal(server.admin.objs(uid).has(obj), false);
  assert.ok(d, 'document conservé au journal');
});

test('états intermédiaires : lot figé non envoyé, envoyé non confirmé, confirmé, marqueurs, définitif, détruit', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.er.steps.freeze();
  assert.deepEqual(await A.er.decrire(era.subject), { phase: 'E2', sub: 'fige' });
  assert.equal(server.admin.eraseLots(uid).size, 0, 'figé : rien n’a quitté l’appareil');
  server.faults.loseReply = 1; // le lot est créé, la réponse se perd
  const r1 = await A.er.cycle();
  assert.equal(r1.state, 'hors-ligne');
  assert.equal(server.admin.eraseLots(uid).size, 1);
  assert.deepEqual(await A.er.decrire(era.subject), { phase: 'E2', sub: 'envoye-non-confirme' });
  await A.er.cycle(); // « existe déjà » relu : adopté
  assert.equal((await A.er.decrire(era.subject)).sub, 'marque');
  assert.equal((await rec(A, era.subject)).createdAt, server.admin.eraseLots(uid).get(era.subject).createdAt);
  server.advance(D_MS + 10_000); await A.er.cycle();
  assert.deepEqual([(await A.er.decrire(era.subject)).phase, (await A.er.decrire(era.subject)).sub], ['E4', 'confirme']);
  server.advance(M_MS); await A.er.cycle();
  assert.equal((await A.er.decrire(era.subject)).sub, 'detruit');
});

test('cancelErase refuse sans rien modifier : lot confirmé (E3), envoi incertain, E4, détruit ; y compris après rechargement', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  // envoi incertain : coupure pendant la création du lot
  await A.sync.cycle(); server.faults.failWrites = 1; await A.er.cycle();
  assert.equal((await rec(A, era.subject)).tentative, true);
  let before = await snapshotState(A);
  await refus(A.j.cancelErase(era.subject), 'erase-incertain');
  assert.equal(await snapshotState(A), before, 'rien n’est modifié');
  await A.cycle(); // lot confirmé
  before = await snapshotState(A);
  await refus(A.j.cancelErase(era.subject), 'erase-engage');
  assert.equal(await snapshotState(A), before);
  // rechargement : nouveau journal sur la même base
  const A2 = await device(server, uid, { store: A.store });
  await refus(A2.j.cancelErase(era.subject), 'erase-engage');
  // autre appareil
  await B.cycle();
  await refus(B.j.cancelErase(era.subject), 'not-author');
  // E4 puis détruit
  server.advance(D_MS + 10_000); await A.cycle();
  before = await snapshotState(A);
  await refus(A.j.cancelErase(era.subject), 'erase-definitif');
  assert.equal(await snapshotState(A), before);
  server.advance(M_MS); await A.cycle();
  before = await snapshotState(A);
  await refus(A.j.cancelErase(era.subject), 'erase-definitif');
  const A3 = await device(server, uid, { store: A.store });
  await refus(A3.j.cancelErase(era.subject), 'erase-definitif');
  assert.equal(await snapshotState(A), before);
  assert.equal(A.j.ops.filter((o) => o.type === 'erase.cancel').length, 0, 'aucune annulation écrite au journal');
});

test('cancelErase reste permise en E2 tant que rien n’a été figé ni envoyé, et abandonne un lot figé non envoyé', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  await A.j.cancelErase(e1.subject);
  await A.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 0);
  const { op: e2 } = await A.j.erase([obj]);
  await A.er.steps.freeze();
  assert.equal((await rec(A, e2.subject)).status, 'fige');
  await A.j.cancelErase(e2.subject); // lot figé, jamais envoyé
  assert.equal((await rec(A, e2.subject)).status, 'annule-local');
  await A.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 0, 'le lot abandonné ne part jamais');
  assert.deepEqual([...(await A.er.masque())], []);
});

test('E3 : annulation par unerase/ avant T ; l’auteur publie ensuite son annulation ; l’autre appareil voit E0', async () => {
  const { server, uid, A, B, obj, doc: d } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  await B.er.annuler(era.subject); // l'autre appareil annule : unerase/ accepté
  assert.ok(server.admin.unerase(uid).has(era.subject));
  assert.equal((await B.er.decrire(era.subject)).phase, 'E0');
  assert.equal((await B.er.masque()).has(obj), false);
  assert.equal(B.j.ops.filter((o) => o.type === 'erase.cancel').length, 0, 'B n’est pas l’auteur : pas d’annulation d’auteur');
  assert.equal(B.j.ops.filter((o) => o.type === 'erase.revoke').length, 1, 'B publie une révocation (annulation-autre-appareil.test.mjs)');
  await A.cycle(); // A lit unerase/ : annulation à distance, À CONFIRMER sur A (ANO-016 n° 3)
  assert.equal((await A.er.decrire(era.subject)).sub, 'annule-a-distance');
  await A.er.confirmerAnnulationDistante(era.subject); // confirmée : sa propre annulation entre au journal, après l'acceptation
  assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
  assert.equal(A.j.ops.filter((o) => o.type === 'erase.cancel').length, 1);
  await A.cycle(); await B.cycle(); await A.cycle();
  assert.deepEqual(A.j.view.docs[d].heads, [obj]);
  assert.deepEqual(B.j.view.docs[d].heads, [obj]);
  assert.equal(A.j.hash, B.j.hash);
  // même après le terme : rien n'est détruit
  server.advance(D_MS + M_MS + 10_000); await A.cycle(); await B.cycle();
  assert.equal((await A.store.allObjs()).length, 1); assert.ok(server.admin.objs(uid).has(obj));
  // E3 → E0 puis un nouvel effacement du même objet : le marqueur est remplacé
  const { op: e2 } = await A.j.erase([obj]);
  await A.cycle();
  assert.equal(server.admin.erased(uid).get(obj).eraseId, e2.subject);
  assert.equal((await A.er.decrire(e2.subject)).phase, 'E3');
});

test('annulation après le terme : refusée par le serveur, « devenu définitif le … », rien n’est modifié, aucun unerase', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  server.advance(D_MS + 5_000); // terme atteint, sans que B l'ait observé
  const before = await snapshotState(B);
  await assert.rejects(B.er.annuler(era.subject), (e) => e.code === 'erase-definitif' && /devenu définitif le \d{4}-\d{2}-\d{2} à/.test(e.message));
  assert.equal(server.admin.unerase(uid).size, 0);
  assert.equal((await B.er.decrire(era.subject)).phase, 'E4');
  assert.equal((await rec(B, era.subject)).wantUnerase, false, 'la demande locale est supprimée');
  assert.notEqual(await snapshotState(B), before); // seul l'enregistrement passe en E4
  assert.deepEqual(JSON.parse(await snapshotState(B)).ops, JSON.parse(before).ops);
  await refus(B.er.annuler(era.subject), 'erase-definitif');
});

test('annulation : coupure réseau, demande conservée et rejouée ; réponse perdue ; vrai rechargement entre les étapes', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  server.faults.offline = true;
  await assert.rejects(B.er.annuler(era.subject), (e) => e.code === 'offline');
  assert.equal((await rec(B, era.subject)).wantUnerase, true);
  const B2 = await device(server, uid, { store: B.store }); // rechargement
  server.faults.offline = false;
  server.faults.loseReply = 1; // l'unerase/ est créé, la réponse se perd
  assert.equal((await B2.er.cycle()).state, 'hors-ligne');
  assert.ok(server.admin.unerase(uid).has(era.subject));
  assert.equal((await B2.er.decrire(era.subject)).phase, 'E3', 'pas encore confirmé localement');
  await B2.er.cycle(); // existe déjà : accepté
  assert.equal((await B2.er.decrire(era.subject)).phase, 'E0');
});

test('reprises : coupure à chaque étape et VRAI rechargement (E2→E3, E3→E4) sur la même base', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  let cur = A;
  const reload = async () => { cur = await device(server, uid, { store: A.store }); };
  server.faults.offline = true;
  assert.equal((await cur.er.cycle()).state, 'hors-ligne');
  assert.equal(server.admin.eraseLots(uid).size, 0);
  await reload(); server.faults.offline = false;
  server.faults.failWrites = 1; await cur.er.cycle(); // coupure avant l'écriture du lot
  assert.equal(server.admin.eraseLots(uid).size, 0);
  await reload();
  server.faults.failWrites = 0; server.faults.loseReply = 1; await cur.er.cycle(); // lot créé, réponse perdue
  assert.equal(server.admin.eraseLots(uid).size, 1);
  await reload();
  server.faults.failWrites = 1; await cur.er.cycle(); // lot adopté ; coupure avant le marqueur
  assert.equal((await cur.er.decrire(era.subject)).sub, 'confirme');
  assert.equal(server.admin.erased(uid).size, 0);
  await reload();
  await cur.er.cycle();
  assert.equal((await cur.er.decrire(era.subject)).sub, 'marque');
  assert.equal(server.admin.eraseLots(uid).size, 1, 'un seul lot, jamais doublé');
  // E3 → E4 : l'heure du serveur dépasse T hors ligne, rechargement, reprise
  server.advance(D_MS + M_MS + 10_000);
  await reload(); server.faults.offline = true; assert.equal((await cur.er.cycle()).state, 'hors-ligne');
  assert.equal((await cur.er.decrire(era.subject)).phase, 'E3', 'sans réponse du serveur, rien n’est affirmé');
  assert.equal((await cur.store.allObjs()).length, 1, 'rien n’est détruit sans preuve de l’heure du serveur');
  await reload(); server.faults.offline = false;
  server.faults.failWrites = 1; await cur.er.cycle(); // destruction locale faite, suppression serveur coupée
  const r = await rec(cur, era.subject);
  assert.equal(r.status, 'definitif'); assert.equal(r.localDestroyed, true);
  assert.equal((await cur.store.allObjs()).length, 0);
  assert.ok(server.admin.objs(uid).has(obj));
  await reload(); await cur.er.cycle();
  assert.equal((await cur.er.decrire(era.subject)).sub, 'detruit');
  assert.equal(server.admin.objs(uid).has(obj), false);
});

test('concurrence, deux onglets d’un même appareil : annulation et lot croisés, dans les deux ordres, 40 essais', async () => {
  for (let i = 0; i < 40; i++) {
    const { server, uid } = fresh();
    const tab1 = await device(server, uid), tab2 = await device(server, uid, { store: tab1.store });
    const { obj } = await doc(tab1, `texte ${i}`);
    await tab1.sync.cycle();
    const { op: era } = await tab1.j.erase([obj]);
    const delay = (n) => new Promise((r) => setTimeout(r, n));
    const a = (async () => { await delay(i % 3); return tab1.er.cycle(); })();
    const b = (async () => { await delay((i >> 1) % 3); try { return await tab2.j.cancelErase(era.subject); } catch (e) { return e; } })();
    const [, outcome] = await Promise.all([a, b]);
    await tab1.er.cycle(); await tab2.j.reload(); await tab1.j.reload();
    const lots = server.admin.eraseLots(uid).size, cancelled = tab1.j.ops.some((o) => o.type === 'erase.cancel');
    if (outcome instanceof Error) {
      assert.match(outcome.code, /^(erase-engage|erase-incertain)$/, `essai ${i}`);
      assert.equal(lots, 1); assert.equal(cancelled, false);
    } else { // annulation acceptée AVANT que le lot soit figé : aucun lot ne part
      assert.equal(lots, 0, `essai ${i} : lot parti malgré l’annulation`); assert.equal(cancelled, true);
    }
    assert.ok(!(lots === 1 && cancelled), 'jamais un lot sur le serveur et une annulation au journal');
  }
});

test('concurrence, deux appareils : unerase/ posé avant le lot, puis lot avant unerase/ ; effacement de nouveau après annulation', async () => {
  // (1) unerase/ avant le lot : le lot ne peut plus être créé, l'auteur le constate et reste en E0
  { const { server, uid, A, B, obj } = await pair();
    const { op: era } = await A.j.erase([obj]);
    await A.sync.cycle(); await B.sync.cycle(); // l'opération erase atteint B ; le lot n'existe pas
    await B.remote.createUnerase(era.subject); // client de B (modifié) : permis par les règles, lot absent
    await A.er.cycle();
    assert.equal((await A.er.decrire(era.subject)).sub, 'annule-a-distance'); await A.er.confirmerAnnulationDistante(era.subject); // ANO-016 n° 3
    assert.equal(server.admin.eraseLots(uid).size, 0, 'le lot refusé par les règles n’existe pas');
    assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
    assert.equal(A.j.ops.filter((o) => o.type === 'erase.cancel').length, 1);
    assert.deepEqual([...(await A.er.masque())], []); }
  // (2) lot avant unerase/ : annulation normale ; puis nouvel effacement du même objet par l'autre appareil
  { const { server, uid, A, B, obj } = await pair();
    const { op: e1 } = await A.j.erase([obj]);
    await A.cycle(); await B.cycle();
    await A.er.annuler(e1.subject);
    await B.cycle();
    const { op: e2 } = await B.j.erase([obj]);
    await B.cycle();
    assert.equal(server.admin.erased(uid).get(obj).eraseId, e2.subject, 'marqueur remplacé après annulation');
    assert.equal((await B.er.decrire(e2.subject)).phase, 'E3');
    await A.cycle();
    assert.ok((await A.er.masque()).has(obj), 'A voit le nouvel effacement par le serveur');
    // et l'annuler de nouveau, puis le laisser aller au bout
    server.advance(D_MS + M_MS + 5_000); await A.cycle(); await B.cycle();
    assert.equal((await A.er.decrire(e2.subject)).sub, 'detruit'); assert.equal((await B.er.decrire(e2.subject)).sub, 'detruit'); }
});

test('concurrence autour du terme : unerase/ accepté juste avant T, refusé juste après ; jamais les deux', async () => {
  for (const [dt, accepted] of [[D_MS - 60_000, true], [D_MS + 60_000, false]]) {
    const { server, uid, A, B, obj } = await pair();
    const { op: era } = await A.j.erase([obj]);
    await A.cycle(); await B.cycle();
    server.advance(dt);
    let out; try { out = await B.er.annuler(era.subject); } catch (e) { out = e; }
    assert.equal(!(out instanceof Error), accepted);
    assert.equal(server.admin.unerase(uid).has(era.subject), accepted);
    server.advance(2 * M_MS + 120_000);
    await A.cycle(); await B.cycle();
    assert.equal(server.admin.objs(uid).has(obj), accepted, accepted ? 'annulé : jamais détruit' : 'définitif : détruit');
    assert.equal((await A.store.allObjs()).length, accepted ? 1 : 0);
  }
});

test('un lot dont aucune opération ne parle (appareil perdu, jeton volé) fait autorité : masqué, jamais renvoyé, détruit à T + M', async () => {
  const { server, uid, A, B, obj } = await pair();
  // client forgé : lot et marqueur directement sur le serveur, aucune opération `erase`
  await B.remote.createEraseLot({ id: 'ku:era:019a0000-0000-7000-8000-0000000000ff', objIds: [obj] });
  await A.er.cycle();
  assert.ok((await A.er.masque()).has(obj));
  assert.equal(A.j.view.erase[obj], undefined, 'le journal ne le dit pas : le serveur, si');
  assert.ok((await maskedFromStore(A.store)).has(obj));
  assert.equal(server.admin.erased(uid).get(obj).eraseId, 'ku:era:019a0000-0000-7000-8000-0000000000ff', 'marqueur créé par l’appareil qui lit le lot');
  server.advance(D_MS + M_MS + 5_000); await A.er.cycle();
  assert.equal((await A.store.allObjs()).length, 0);
});

test('aucun texte effacé ne repart vers le serveur ; aucune perte des autres données', async () => {
  const { server, uid } = fresh();
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  const keep = await doc(A, 'texte à garder');
  await A.j.record('answer', 'kc:item:1', { ok: true });
  const gone = await doc(A, 'texte effacé avant toute synchronisation');
  const { op: era } = await A.j.erase([gone.obj]);
  await A.cycle(); await B.cycle();
  const sentObjs = () => [...server.admin.objs(uid).keys()];
  assert.deepEqual(sentObjs(), [keep.obj], 'E3 : l’objet effacé n’a jamais été envoyé');
  server.advance(D_MS + M_MS + 10_000);
  await A.cycle(); await B.cycle(); await A.cycle(); await B.cycle();
  assert.deepEqual(sentObjs(), [keep.obj], 'E4 puis destruction : toujours pas');
  for (const x of [A, B]) {
    assert.deepEqual((await x.store.allObjs()).map((o) => o.id), [keep.obj], 'le texte à garder est intact des deux côtés');
    assert.deepEqual(x.j.view.docs[keep.doc].heads, [keep.obj]);
    assert.equal(x.j.view.learn?.['kc:item:1']?.n ?? x.j.derived.acc.learn['kc:item:1'].n, 1);
    assert.ok(x.j.ops.some((o) => o.op === era.op), 'le journal garde l’effacement');
  }
  assert.equal(A.j.hash, B.j.hash);
  // un objet détruit n'est jamais réintroduit : réception, restauration, écriture, serveur
  const ghost = await makeObject('texte à réintroduire', T0);
  await A.store.destroyObjs([ghost.obj.id]);
  const seen = []; A.j.on((e) => e.type === 'objet-efface-refuse' && seen.push(e.detail.ids));
  await A.j.receive([], [ghost.obj]);
  await A.j.write([], [ghost.obj]);
  assert.equal((await A.store.allObjs()).some((o) => o.id === ghost.obj.id), false);
  assert.equal(seen.length, 2); assert.deepEqual(A.j.status.erasedRefused, [ghost.obj.id, ghost.obj.id]);
  await A.store.appendOps([], [ghost.obj]);
  assert.equal((await A.store.allObjs()).some((o) => o.id === ghost.obj.id), false, 'le magasin refuse aussi, en dernier recours');
  await assert.rejects(B.remote.createObj({ id: gone.obj, salt: 'a'.repeat(32), content: 'x', h: 'b'.repeat(64) }), (e) => e.code === 'denied', 'le serveur refuse la recréation');
  // sauvegarde valide (empreintes justes) qui contient l'objet détruit : jamais rapporté par une restauration
  const withGhost = serialize(await buildBackup({ account: A.j.account, dev: A.j.dev, ops: A.j.ops, objs: [...(await A.j.objects()), ghost.obj], aliases: [], t: T0 + 8e6 }));
  const planGhost = await planRestore(A.j, withGhost);
  assert.equal(planGhost.ok, true);
  assert.deepEqual(planGhost.objsRefused, [ghost.obj.id], 'registre des destructions appliqué avant tout stockage');
  assert.ok(!planGhost.objs.some((o) => o.id === ghost.obj.id));
  const old = await backupJournal(B.j, T0 + 8e6); // B détruit aussi : sauvegarde faite après
  assert.ok(!JSON.parse(old.text).objs.some((o) => o.id === gone.obj));
  const withText = JSON.parse((await backupJournal(A.j, T0 + 8e6)).text);
  withText.objs.push({ ...(await makeObject('x', T0)).obj, id: gone.obj }); // sauvegarde forgée qui contiendrait l'objet détruit
  const plan = await planRestore(A.j, JSON.stringify(withText));
  assert.ok(!plan.ok || !plan.objs.some((o) => o.id === gone.obj), 'jamais rapporté par une restauration');
});

test('plusieurs effacements : un objet déjà masqué par un effacement actif n’entre pas dans un second lot', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: e1 } = await A.j.erase([obj]);
  await A.cycle();
  const { op: e2 } = await A.j.erase([obj]);
  await A.cycle();
  assert.equal((await rec(A, e2.subject)).status, 'refuse');
  assert.equal((await rec(A, e2.subject)).why, 'deja-efface');
  assert.deepEqual([...server.admin.eraseLots(uid).keys()], [e1.subject]);
  assert.equal(server.admin.erased(uid).get(obj).eraseId, e1.subject);
});

test('sauvegardes : la purge retire l’objet des copies de sécurité et des maillons, recalcule les empreintes, laisse le reste', async () => {
  const { A, obj, doc: d } = await pair();
  const other = await doc(A, 'autre texte conservé');
  const full = await backupJournal(A.j, T0 + 7e6, 'avant-restauration');
  await A.store.putBackup({ id: 'ku:bak:019a0000-0000-7000-8000-000000000001', kind: 'avant-restauration', at: T0 + 7e6, text: full.text });
  await A.store.putBackup({ id: 'ku:bak:019a0000-0000-7000-8000-000000000002', kind: 'avant-coupure', at: T0 + 7e6, text: 'pas du JSON' });
  const r = await purgeErasedBackups(A.store, [obj]);
  assert.ok(r.purged >= 1); assert.deepEqual(r.unreadable, ['ku:bak:019a0000-0000-7000-8000-000000000002']);
  const kept = (await A.store.listBackups()).find((b) => b.kind === 'avant-restauration');
  const p = JSON.parse(kept.text);
  assert.deepEqual(p.objs.map((o) => o.id).sort(), [other.obj].sort());
  assert.ok((await verifyBackup(kept.text)).ok);
  assert.equal(p.ops.length, A.j.ops.length, 'les opérations ne sont jamais modifiées');
  assert.ok(d);
});

test('hors ligne : le cycle ne lève jamais, l’état le dit', async () => {
  const { server, uid, A, obj } = await pair();
  await A.j.erase([obj]);
  server.faults.offline = true;
  const r = await A.er.cycle();
  assert.equal(r.state, 'hors-ligne');
  assert.equal(A.er.lastError.code, 'offline');
  server.faults.offline = false;
  assert.equal((await A.er.cycle()).state, 'a-jour');
  assert.equal(server.admin.eraseLots(uid).size, 1);
});

test('lot déjà présent sous le même identifiant mais avec une autre liste : refusé et signalé, rien n’est adopté', async () => {
  const { server, uid, A, B, obj } = await pair();
  const other = (await doc(B, 'autre')).obj;
  const { op: era } = await A.j.erase([obj]);
  await B.remote.createEraseLot({ id: era.subject, objIds: [other] }); // client forgé, même identifiant
  await A.er.cycle();
  assert.equal((await rec(A, era.subject)).status, 'refuse');
  assert.equal((await rec(A, era.subject)).why, 'lot-different');
  assert.ok(A.er.anomalies.some((a) => a.type === 'lot-different'));
  assert.equal(server.admin.erased(uid).size, 0, 'aucun marqueur posé sur la foi d’un lot qui n’est pas le nôtre');
});

test('marqueur créé, réponse perdue : « existe déjà » avec le même effacement n’est pas une erreur', async () => {
  const { server, uid, A, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle(); await A.er.steps.freeze();
  server.faults.loseReply = 0;
  const real = A.remote.createErased; let first = true;
  A.remote.createErased = async (...a) => { const r = await real(...a); if (first) { first = false; throw Object.assign(new Error('réponse perdue'), { code: 'offline' }); } return r; };
  assert.equal((await A.er.cycle()).state, 'hors-ligne');
  assert.equal(server.admin.erased(uid).get(obj).eraseId, era.subject);
  await A.er.cycle();
  const r = await rec(A, era.subject);
  assert.equal(r.status, 'marques'); assert.deepEqual(r.skipped, [], 'pas un objet « d’un autre effacement »');
});

test('destruction : l’annulation est relue au dernier moment, même si l’enregistrement local dit « définitif »', async () => {
  const { server, uid, A, B, obj } = await pair();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  await B.remote.createUnerase(era.subject); // accepté avant T
  server.advance(D_MS + M_MS + 60_000);
  await A.store.setMeta(effKey(era.subject), { ...(await rec(A, era.subject)), status: 'definitif' }); // lecture ancienne : l'annulation n'avait pas été vue
  assert.equal(await A.er.steps.destroy(), 0);
  assert.equal((await A.store.allObjs()).length, 1, 'rien n’est détruit');
  assert.ok(server.admin.objs(uid).has(obj));
  assert.equal((await rec(A, era.subject)).status, 'annule');
});

test('un objet masqué par un lot du serveur (sans opération au journal) ne part jamais, et n’est pas récupéré ; annulé, il revient', async () => {
  const { server, uid } = fresh();
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 });
  const { obj, doc: d } = await doc(A, 'texte pas encore synchronisé');
  await B.remote.createEraseLot({ id: 'ku:era:019a0000-0000-7000-8000-0000000000aa', objIds: [obj] }); // lot forgé
  const tried = []; const realCreate = A.remote.createObj; A.remote.createObj = async (o) => { tried.push(o.id); return realCreate(o); };
  await A.er.cycle(); await A.sync.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false, 'masqué par le serveur : jamais envoyé');
  assert.deepEqual(tried, [], 'et jamais même tenté (le client ne compte pas sur le refus des règles)');
  await B.sync.cycle(); await B.er.cycle(); // B apprend le lot (aucune opération ne le lui annonce) ; l'objet est déjà chez lui
  await B.er.annuler('ku:era:019a0000-0000-7000-8000-0000000000aa');
  await A.er.cycle(); await A.sync.cycle(); await B.sync.cycle();
  assert.ok(server.admin.objs(uid).has(obj), 'annulé : l’objet repart');
  assert.deepEqual((await B.store.allObjs()).map((o) => o.id), [obj], 'et il est redemandé par l’autre appareil');
  assert.deepEqual(B.j.view.docs[d].heads, [obj]);
});

test('un appareil qui connaît déjà le lot du serveur ne récupère pas l’objet masqué ; annulé, il le redemande', async () => {
  const { server, uid, A, B, obj, doc: d } = await pair();
  const C = await device(server, uid, { skew: 900 }); // nouvel appareil : il n'a encore rien reçu
  await B.remote.createEraseLot({ id: 'ku:era:019a0000-0000-7000-8000-0000000000bb', objIds: [obj] }); // lot forgé
  const tried = []; const realGet = C.remote.getObj; C.remote.getObj = async (id) => { tried.push(id); return realGet(id); };
  await C.er.cycle(); await C.sync.cycle();
  assert.equal((await C.store.allObjs()).length, 0, 'masqué par le serveur : non récupéré');
  assert.deepEqual(tried, [], 'et non demandé');
  await C.er.annuler('ku:era:019a0000-0000-7000-8000-0000000000bb');
  await C.sync.cycle();
  assert.deepEqual((await C.store.allObjs()).map((o) => o.id), [obj], 'annulé : redemandé');
  assert.deepEqual(C.j.view.docs[d].heads, [obj]);
  assert.ok(A);
});

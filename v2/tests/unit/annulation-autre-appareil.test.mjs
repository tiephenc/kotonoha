// PH-2 · annulation d'un effacement depuis un AUTRE appareil que l'auteur (08 §19.16) : `unerase/` accepté par le serveur,
// puis opération `erase.revoke` au journal (tout appareil du compte), sans attendre l'auteur. SERVEUR FACTICE : une
// simulation des règles ; V-REG-05 et V-REG-07 (course unerase/delete) restent à mener sur le projet réel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { D_MS, M_MS, effKey, maskedFromStore } from '../../src/infra/effacement-etat.js';
import { validate } from '../../src/core/ops.js';
import { derive, viewHash } from '../../src/core/derive.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let uidN = 0;
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function trio() {
  const server = fakeServer(), uid = `u${++uidN}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 500 }), C = await device(server, uid, { skew: 900 });
  const d = A.j.newDocId(), r = await A.j.revise(d, 'texte à effacer : 準備');
  for (const x of [A, B, C, A]) await x.cycle();
  return { server, uid, A, B, C, doc: d, obj: r.obj.id };
}
const kinds = (j) => j.ops.filter((o) => o.type === 'erase.cancel' || o.type === 'erase.revoke').map((o) => o.type);
const heads = (j, d) => j.view.docs[d].heads;

test('validation : erase.revoke exige un sujet d’effacement et aucun contenu', async () => {
  const { A, obj } = await trio();
  const { op } = await A.j.erase([obj]);
  const ok = await A.j.record('erase.revoke', op.subject, {});
  assert.deepEqual(validate(ok.op), []);
  assert.ok(validate({ ...ok.op, payload: { via: 'unerase' } }).length, 'contenu refusé');
  assert.ok(validate({ ...ok.op, subject: 'ku:obj:019a0000-0000-7000-8000-000000000002' }).length, 'sujet d’un autre genre refusé');
  assert.ok(validate({ ...ok.op, extra: 1 }).length, 'champ inconnu refusé');
});

test('E3 : B annule, B publie erase.revoke ; A (auteur) et C convergent sans écrire d’autre annulation ; mêmes empreintes', async () => {
  const { server, uid, A, B, C, obj, doc: d } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle(); await C.cycle();
  assert.deepEqual(heads(B.j, d), [], 'masqué en E3 sur B');
  await B.er.annuler(era.subject);
  assert.ok(server.admin.unerase(uid).has(era.subject));
  assert.deepEqual(kinds(B.j), ['erase.revoke'], 'B publie une révocation, pas une annulation d’auteur');
  assert.deepEqual(heads(B.j, d), [obj], 'vue de B : visible');
  await B.cycle();
  await A.cycle(); await C.cycle(); await A.cycle(); await B.cycle(); await A.er.confirmerAnnulationDistante(era.subject); // ANO-016 n° 3 : l'auteur confirme
  for (const x of [A, B, C]) { assert.deepEqual(kinds(x.j), ['erase.revoke'], 'une seule annulation au journal'); assert.deepEqual(heads(x.j, d), [obj]); assert.equal((await x.er.decrire(era.subject)).phase, 'E0'); }
  assert.equal(A.j.hash, B.j.hash); assert.equal(B.j.hash, C.j.hash);
  assert.deepEqual(A.j.pendingErases(), []);
  // passé le terme : rien n'est détruit nulle part
  server.advance(D_MS + 2 * M_MS); await A.cycle(); await B.cycle(); await C.cycle();
  for (const x of [A, B, C]) assert.equal((await x.store.allObjs()).length, 1);
  assert.ok(server.admin.objs(uid).has(obj));
});

test('un appareil qui découvre erase et révocation ensemble garde l’objet masqué jusqu’à avoir constaté unerase/ lui-même', async () => {
  const { server, uid, A, B, obj } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  const C = await device(server, uid, { skew: 1300 }); // appareil neuf : première synchronisation après coup
  await B.er.annuler(era.subject); await B.cycle();
  await C.sync.cycle(); // reçoit erase ET erase.revoke
  assert.deepEqual(kinds(C.j), ['erase.revoke']);
  assert.ok((await maskedFromStore(C.store, C.j)).has(obj), 'pas encore constaté ici : l’échange reste fermé');
  assert.equal((await maskedFromStore(C.store)).has(obj), false, 'sans le journal, aucune trace : c’est bien la révocation qui est tenue en réserve');
  await C.er.cycle();
  assert.equal((await maskedFromStore(C.store, C.j)).has(obj), false, 'unerase/ constaté : l’objet est libre');
  assert.equal((await C.store.getMeta(effKey(era.subject))).status, 'annule');
  assert.equal(kinds(C.j).length, 1, 'rien de plus au journal');
});

test('concurrence : A et B annulent en même temps ; un seul unerase/, opérations compatibles, convergence', async () => {
  const { server, uid, A, B, obj, doc: d } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  const res = await Promise.allSettled([A.er.annuler(era.subject), B.er.annuler(era.subject)]);
  assert.ok(res.some((r) => r.status === 'fulfilled'), 'au moins une annulation aboutit');
  assert.equal(server.admin.unerase(uid).size, 1, 'création seule : un seul document');
  for (const x of [A, B, A, B]) await x.cycle();
  assert.equal(A.j.hash, B.j.hash);
  assert.deepEqual(heads(A.j, d), [obj]); assert.deepEqual(heads(B.j, d), [obj]);
  assert.ok(kinds(A.j).length >= 1 && kinds(A.j).length <= 2);
  assert.equal(await viewHash(derive([...A.j.ops].reverse()).view), await viewHash(A.j.view), 'ordre d’arrivée sans effet');
});

test('pendant E3 le texte reste masqué sur B ; après le terme l’annulation est refusée et le journal n’est pas touché', async () => {
  const { server, uid, A, B, obj } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  assert.ok((await B.er.masque()).has(obj));
  server.advance(D_MS + 30_000);
  const avant = B.j.ops.length;
  await assert.rejects(B.er.annuler(era.subject), (e) => e.code === 'erase-definitif' && /définitif/.test(e.message));
  assert.equal(B.j.ops.length, avant, 'aucune opération écrite');
  assert.equal(server.admin.unerase(uid).size, 0);
  assert.equal((await B.er.decrire(era.subject)).phase, 'E4');
  server.advance(M_MS + 30_000); await A.cycle(); await B.cycle();
  assert.equal(server.admin.objs(uid).has(obj), false); assert.equal((await B.store.allObjs()).length, 0);
});

test('course annulation / destruction autour de T et T + M : jamais « annulé ET détruit », 40 entrelacements', async () => {
  for (let i = 0; i < 40; i++) {
    const { server, uid, A, B, obj } = await trio();
    const { op: era } = await A.j.erase([obj]);
    await A.cycle(); await B.cycle();
    server.advance(D_MS + ((i % 5) - 2) * 40_000); // de T - 80 s à T + 80 s
    const taches = [() => B.er.annuler(era.subject).catch(() => null), () => A.cycle(), async () => { server.advance(2 * M_MS); }, () => A.cycle(), () => B.cycle()];
    const ordre = taches.map((t, k) => [t, (k * 7 + i * 3) % 11]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); // entrelacement fixé par la graine i
    await Promise.all(ordre.map((t, k) => new Promise((r) => setTimeout(r, k)).then(t)));
    for (const x of [A, B, A, B]) await x.cycle();
    const annule = server.admin.unerase(uid).has(era.subject), detruit = !server.admin.objs(uid).has(obj);
    assert.notEqual(annule, detruit, `graine ${i} : annulé=${annule} détruit=${detruit}`);
    assert.equal((await A.store.allObjs()).length, annule ? 1 : 0, `graine ${i} : copie locale cohérente`);
    assert.equal(A.j.hash, B.j.hash, `graine ${i} : convergence`);
  }
});

test('reprise : annulation acceptée mais jamais publiée (coupure entre les deux écritures) ; publiée au cycle suivant, une seule fois', async () => {
  const { A, B, obj, doc: d } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.cycle(); await B.cycle();
  await B.remote.createUnerase(era.subject);
  await B.store.setMeta(effKey(era.subject), { ...(await B.store.getMeta(effKey(era.subject))), status: 'annule', wantUnerase: false }); // enregistrement écrit, journal non
  assert.deepEqual(kinds(B.j), []);
  await B.er.cycle();
  assert.deepEqual(kinds(B.j), ['erase.revoke']);
  await B.er.cycle(); assert.deepEqual(kinds(B.j), ['erase.revoke'], 'idempotent');
  for (const x of [B, A, B]) await x.cycle();
  assert.deepEqual(heads(A.j, d), [obj]); assert.equal(A.j.hash, B.j.hash);
});

test('unerase/ posé avant que le lot existe : B inscrit l’annulation et publie, sans lot', async () => {
  const { server, uid, A, B, obj } = await trio();
  const { op: era } = await A.j.erase([obj]);
  await A.sync.cycle(); await B.sync.cycle(); // erase au journal des deux, aucun lot
  await B.remote.createUnerase(era.subject);
  await B.er.cycle();
  assert.equal(server.admin.eraseLots(uid).size, 0);
  assert.equal((await B.store.getMeta(effKey(era.subject))).status, 'annule');
  assert.deepEqual(kinds(B.j), ['erase.revoke']);
  await A.cycle(); await A.er.confirmerAnnulationDistante(era.subject); // ANO-016 n° 3
  assert.equal((await A.er.decrire(era.subject)).phase, 'E0');
  assert.equal(server.admin.eraseLots(uid).size, 0, 'le lot refusé par les règles n’existe toujours pas');
});

test('la révocation n’est pas neutralisée par une coupure et ne touche pas un autre effacement', async () => {
  const { A, obj } = await trio();
  const r2 = await A.j.revise(A.j.newDocId(), 'second texte'); const o2 = r2.obj.id;
  const { op: e1 } = await A.j.erase([obj]); const { op: e2 } = await A.j.erase([o2]);
  await A.j.restart(); // coupure DC-2 : ne doit lever ni un effacement ni une révocation
  await A.j.record('erase.revoke', e1.subject, {});
  await A.j.restart();
  assert.deepEqual(A.j.view.erase, { [o2]: e2.subject });
  assert.equal(derive(A.j.ops).acc.eras.find((e) => e.id === e1.subject).revokedBy, A.j.dev);
});

test('une coupure qui LISTE l’opération erase.revoke ne la neutralise pas (undo-restore)', async () => {
  const { A, obj } = await trio();
  const { op: era } = await A.j.erase([obj]);
  const { op: rev } = await A.j.record('erase.revoke', era.subject, {});
  assert.deepEqual(A.j.view.erase, {});
  await A.j.undoRestore([rev.op, era.op]);
  assert.deepEqual(A.j.view.erase, {}, 'la révocation (et l’effacement) restent appliqués : jamais levés par effet de bord');
  assert.equal(derive(A.j.ops).acc.eras.find((e) => e.id === era.subject).cancelled, true);
});

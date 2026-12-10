// Tests de MOD-11 contre le SERVEUR FACTICE (tests/lib/serveur-factice.mjs). Ils prouvent la logique
// du protocole (08 §7.3, §7.7) ; ils ne valident pas PH-2, qui exige le fournisseur réel (V-REG, T-SYNC
// multi-appareils). Identifiants des tests : T-SYNC de 08 §15 quand ils existent, sinon le paragraphe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, backoff, OVERLAP_MS, RECONCILE_MS } from '../../src/infra/sync.js';
import { fakeServer } from '../lib/serveur-factice.mjs';
import { SCHEMA } from '../../src/core/ops.js';

const T0 = 1_794_000_000_000;
async function device(server, uid, { skew = 0, store = memoryStore() } = {}) {
  let t = T0 + skew;
  const now = () => (t += 1000);
  const j = await openJournal({ store, now });
  const s = server.login(uid);
  const sync = createSync({ journal: j, remote: s.remote, now });
  return { j, store, sync, token: s.token, now, reopen: async (remote = s.remote) => { const j2 = await openJournal({ store, now }); return { j: j2, sync: createSync({ journal: j2, remote, now }) }; } };
}
const ids = (j) => j.ops.map((o) => o.op).sort().join(',');
const answers = async (d, n, tag) => { for (let i = 0; i < n; i++) await d.j.record('answer', `kc:item:${tag}-${i % 3}`, { ok: i % 2 === 0 }); };
const lotsOf = (server, uid) => [...server.admin.lots(uid).values()];

test('démarrage sûr (08 §7.7) : rien n’est envoyé avant la première réception ; afficher ne crée aucune opération', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await answers(a, 3, 'a');
  const n = a.j.ops.length;
  void a.j.view; await a.sync.label(); // T-SYNC-01 (partie locale) : lire la vue et l'état ne produit rien
  assert.equal(a.j.ops.length, n);
  assert.deepEqual(await a.sync.push(), { sent: 0, reason: 'premiere-reception-attendue' });
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 0);
  const r = await a.sync.cycle();
  assert.equal(r.state, 'a-jour');
  const order = server.calls.join(' ');
  assert.ok(order.indexOf('listLots') < order.indexOf('createLot'), 'réception avant envoi');
});

test('aller simple : deux appareils du même compte obtiennent les mêmes opérations, textes compris, et la même empreinte', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1', { skew: 3_600_000 });
  await answers(a, 5, 'a');
  const doc = a.j.newDocId(); await a.j.revise(doc, 'Mon texte : 今日は雨です。');
  await a.sync.cycle(); await b.sync.cycle();
  assert.equal(ids(b.j), ids(a.j)); assert.equal(b.j.hash, a.j.hash);
  assert.equal((await b.j.objects()).length, 1);
  assert.equal(await a.sync.label(), 'Synchronisé');
  assert.equal((await a.store.pendingIds()).length, 0);
});

test('INV-07 réponse perdue après l’écriture : le même lot est renvoyé, reconnu, sans doublon', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await a.sync.cycle();
  await answers(a, 4, 'a');
  server.faults.loseReply = 1;
  assert.equal((await a.sync.cycle()).state, 'hors-ligne');
  assert.equal(lotsOf(server, 'u1').length, 1, 'le serveur a bien reçu le lot');
  assert.equal((await a.store.pendingIds()).length, 4, 'non reconnu : toujours en file');
  assert.equal((await a.sync.cycle()).state, 'a-jour');
  assert.equal(lotsOf(server, 'u1').length, 1, 'aucun second lot');
  assert.equal((await a.store.pendingIds()).length, 0);
});

test('08 §7.3 lot figé avant envoi : après une coupure et un redémarrage, le MÊME lot (identifiant, empreinte) est envoyé', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await a.sync.cycle();
  await answers(a, 3, 'a');
  server.faults.failWrites = 1; // coupure pendant l'envoi : le lot est figé, pas encore écrit
  assert.equal((await a.sync.cycle()).state, 'hors-ligne');
  assert.equal(lotsOf(server, 'u1').length, 0);
  const frozen = (await a.store.listMeta('lot:')).filter((r) => r.status === 'fige');
  assert.equal(frozen.length, 1);
  await answers(a, 2, 'b'); // nouvelles actions pendant la coupure : elles iront dans un autre lot
  const r = await a.reopen();
  assert.equal((await r.sync.cycle()).state, 'a-jour');
  const lots = lotsOf(server, 'u1');
  assert.ok(lots.some((l) => l.id === frozen[0].id && l.sha256 === frozen[0].sha256));
  assert.equal(lots.reduce((k, l) => k + l.n, 0), 5);
});

test('T-SYNC : deux appareils hors ligne, puis reconnectés, convergent ; aucune opération perdue', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1', { skew: -90_000 });
  await a.sync.cycle(); await b.sync.cycle();
  server.faults.offline = true;
  await answers(a, 6, 'a'); await a.j.record('pref', 'theme', { v: 'nuit' });
  await answers(b, 4, 'b'); await b.j.record('pref', 'theme', { v: 'jour' });
  const docB = b.j.newDocId(); await b.j.revise(docB, 'brouillon hors ligne');
  assert.equal((await a.sync.cycle()).state, 'hors-ligne'); assert.equal((await b.sync.cycle()).state, 'hors-ligne');
  assert.match(await a.sync.label(), /^Hors ligne/);
  const all = new Set([...a.j.ops, ...b.j.ops].map((o) => o.op));
  server.faults.offline = false;
  await a.sync.cycle(); await b.sync.cycle(); await a.sync.cycle();
  assert.equal(ids(a.j), ids(b.j)); assert.equal(a.j.hash, b.j.hash);
  assert.equal(a.j.ops.length, all.size);
  assert.equal(a.j.view.prefs.theme.v, b.j.view.prefs.theme.v, 'même préférence partout (FU-04, ordre total)');
  assert.equal((await a.j.objects()).length, 1);
});

test('T-SEC-RULES (logique client) : un compte ne lit ni ne reçoit jamais les données d’un autre', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), c = await device(server, 'u2');
  await answers(a, 5, 'a'); await a.sync.cycle();
  await c.sync.cycle();
  assert.equal(c.j.ops.length, 0);
  assert.equal(lotsOf(server, 'u2').length, 0);
});

test('T-AUTH-03 session expirée : état visible, rien n’est perdu, envoi après reconnexion ; jamais de bascule silencieuse', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await a.sync.cycle();
  await answers(a, 3, 'a');
  server.revoke(a.token);
  assert.equal((await a.sync.cycle()).state, 'session-expiree');
  assert.equal(await a.sync.label(), 'Reconnectez-vous pour envoyer vos 3 actions');
  assert.equal(a.j.ops.length, 3);
  const again = server.login('u1');
  const r = await a.reopen(again.remote);
  assert.equal((await r.sync.cycle()).state, 'a-jour');
  assert.equal(lotsOf(server, 'u1').reduce((k, l) => k + l.n, 0), 3);
});

test('08 §11 lot d’un schéma plus récent : « mise à jour requise », rien d’envoyé, rien de perdu, relu après la mise à jour', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1');
  await answers(a, 2, 'a'); await a.sync.cycle();
  const l = lotsOf(server, 'u1')[0];
  server.admin.tamper('u1', l.id, (d) => { d.schema = SCHEMA + 1; });
  await answers(b, 2, 'b');
  assert.equal((await b.sync.cycle()).state, 'mise-a-jour-requise');
  assert.equal(b.j.ops.length, 2, 'le lot plus récent n’est pas appliqué');
  assert.equal((await b.store.pendingIds()).length, 2, 'les actions locales restent en file');
  server.admin.tamper('u1', l.id, (d) => { d.schema = SCHEMA; }); // « mise à jour » de l'application, simulée
  const r = await b.reopen();
  assert.equal((await r.sync.cycle()).state, 'a-jour');
  assert.equal(r.j.ops.length, 4);
});

test('lot altéré sur le serveur : refusé et signalé ; les autres lots sont reçus', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1');
  await answers(a, 2, 'a'); await a.sync.cycle();
  await answers(a, 2, 'c'); await a.sync.cycle();
  const [first] = lotsOf(server, 'u1');
  server.admin.tamper('u1', first.id, (d) => { d.body = d.body.replace('"ok":true', '"ok":false'); });
  await b.sync.cycle();
  assert.equal(b.j.ops.length, 2);
  assert.ok(b.sync.anomalies.some((x) => x.type === 'lot-refuse' && x.lot === first.id));
});

test('V-REG-04 (logique) : un lot devenu visible en retard est reçu par le recouvrement, ou par la réconciliation complète', async () => {
  let clock = T0;
  const server = fakeServer({ clock: () => clock });
  const a = await device(server, 'u1'), b = await device(server, 'u1');
  await a.sync.cycle(); await b.sync.cycle();
  const step = async (f) => { clock += 1000; await f(); };
  await answers(a, 1, 'x'); server.faults.delayVisible = 120_000; await step(() => a.sync.cycle()); // lot tardif
  server.faults.delayVisible = 0;
  await answers(a, 1, 'y'); await step(() => a.sync.cycle());
  await step(() => b.sync.cycle());
  assert.equal(b.j.ops.length, 1, 'le lot tardif n’est pas encore visible');
  clock += 120_000; // dans le recouvrement
  await b.sync.cycle();
  assert.equal(b.j.ops.length, 2, 'reçu grâce au recouvrement');
  // Au-delà du recouvrement : seule la réconciliation complète le rattrape.
  await answers(a, 1, 'z'); server.faults.delayVisible = OVERLAP_MS * 4; await step(() => a.sync.cycle());
  server.faults.delayVisible = 0;
  clock += OVERLAP_MS * 2; // le lot suivant est daté bien après le lot tardif
  await answers(a, 1, 'w'); await step(() => a.sync.cycle());
  await step(() => b.sync.pull());
  clock += OVERLAP_MS * 3; // le lot tardif devient visible, daté avant (curseur − recouvrement)
  await b.sync.pull();
  assert.equal(b.j.ops.length, 3, 'manqué par la lecture incrémentale');
  await b.sync.reconcile();
  assert.equal(b.j.ops.length, 4, 'rattrapé par la réconciliation complète');
});

test('réconciliation : un lot reconnu puis disparu du serveur (incident) est renvoyé dans un nouveau lot', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await answers(a, 3, 'a'); await a.sync.cycle();
  const [l] = lotsOf(server, 'u1');
  server.admin.lots('u1').delete(l.id);
  const r = await a.sync.reconcile();
  assert.equal(r.requeued, 3);
  await a.sync.push();
  assert.equal(lotsOf(server, 'u1').reduce((k, x) => k + x.n, 0), 3);
  assert.ok(a.sync.anomalies.some((x) => x.type === 'lot-perdu-sur-le-serveur'));
});

test('B1 objets : texte altéré sur le serveur refusé ; texte effacé (E2) jamais envoyé', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1');
  const d1 = a.j.newDocId(); const r1 = await a.j.revise(d1, 'texte gardé');
  const d2 = a.j.newDocId(); const r2 = await a.j.revise(d2, 'texte effacé avant tout envoi');
  await a.j.erase([r2.obj.id]);
  await a.sync.cycle();
  assert.ok(server.admin.objs('u1').has(r1.obj.id));
  assert.ok(!server.admin.objs('u1').has(r2.obj.id), 'un texte effacé ne part jamais');
  server.admin.objs('u1').get(r1.obj.id).content = 'texte remplacé sur le serveur';
  await b.sync.cycle();
  assert.equal(ids(b.j), ids(a.j));
  assert.equal((await b.j.objects()).length, 0);
  assert.ok(b.sync.anomalies.some((x) => x.type === 'objet-altere'));
});

test('libellés de 08 §7.7 et attente croissante', async () => {
  let t = T0;
  const server = fakeServer();
  const store = memoryStore();
  const j = await openJournal({ store, now: () => t });
  const sync = createSync({ journal: j, remote: server.login('u1').remote, now: () => t });
  assert.equal(await sync.label(), 'Mise à jour…');
  await sync.cycle();
  assert.equal(await sync.label(), 'Synchronisé');
  t += RECONCILE_MS + 1;
  assert.equal(await sync.label(), 'Envoyé · vérification en attente');
  assert.equal(await createSync({ journal: j, remote: null }).label(), 'Sur cet appareil seulement');
  const d = [0, 1, 2, 3, 20].map((n) => backoff(n, () => 1));
  assert.deepEqual(d, [2000, 4000, 8000, 16000, 300000]);
});

test(`propriété : 3 appareils, pannes aléatoires (coupure, réponse perdue, redémarrage), convergence sur 12 graines`, async () => {
  for (let seed = 1; seed <= 12; seed++) {
    let x = seed * 2654435761 >>> 0;
    const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
    const server = fakeServer();
    const devs = [];
    for (let i = 0; i < 3; i++) devs.push(await device(server, 'u1', { skew: Math.floor(rnd() * 600_000) - 300_000 }));
    const created = new Set();
    for (let step = 0; step < 60; step++) {
      const d = devs[Math.floor(rnd() * 3)], r = rnd();
      server.faults.offline = rnd() < 0.25;
      if (rnd() < 0.1) server.faults.loseReply = 1;
      if (r < 0.45) { const o = await d.j.record('answer', `kc:item:${Math.floor(rnd() * 5)}`, { ok: rnd() < 0.6 }); created.add(o.op.op); }
      else if (r < 0.55) { const o = await d.j.record('pref', 'theme', { v: rnd() < 0.5 ? 'jour' : 'nuit' }); created.add(o.op.op); }
      else if (r < 0.62) { const o = await d.j.revise(d.j.newDocId(), `texte ${seed}-${step}`); created.add(o.op.op); }
      else if (r < 0.66) { const re = await d.reopen(); d.j = re.j; d.sync = re.sync; }
      else await d.sync.cycle();
    }
    server.faults.offline = false; server.faults.loseReply = 0;
    for (let k = 0; k < 3; k++) for (const d of devs) await d.sync.cycle();
    const sets = devs.map((d) => ids(d.j)), hashes = devs.map((d) => d.j.hash);
    assert.equal(new Set(sets).size, 1, `graine ${seed} : ensembles différents`);
    assert.equal(new Set(hashes).size, 1, `graine ${seed} : empreintes différentes`);
    for (const id of created) assert.ok(sets[0].includes(id), `graine ${seed} : opération perdue`);
    for (const d of devs) assert.equal((await d.store.pendingIds()).length, 0, `graine ${seed} : file non vide`);
    const onServer = lotsOf(server, 'u1').flatMap((l) => JSON.parse(l.body).map((o) => o.op));
    assert.equal(new Set(onServer).size, created.size, `graine ${seed} : serveur incomplet`);
  }
});

test('INV-07 réponse perdue ET lot pas encore visible : « existe déjà », relu, même empreinte, reconnu', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await a.sync.cycle();
  await answers(a, 2, 'a');
  server.faults.loseReply = 1; server.faults.delayVisible = 10 * 60_000_000; // invisible aux lectures de liste
  assert.equal((await a.sync.cycle()).state, 'hors-ligne');
  assert.equal((await a.sync.cycle()).state, 'a-jour');
  assert.equal(server.admin.lots('u1').size, 1);
  assert.ok(server.calls.includes('getLot'), 'le lot existant a été relu');
  assert.equal((await a.store.pendingIds()).length, 0);
});

test('lot figé devenu inutilisable (opération absente) : abandonné et signalé ; les autres opérations repartent', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1');
  await a.sync.cycle();
  await answers(a, 2, 'a');
  const real = a.j.ops.map((o) => o.op);
  await a.store.setMeta('lot:lot:00000000-0000-7000-8000-000000000000', { id: 'lot:00000000-0000-7000-8000-000000000000', dev: a.j.dev, ops: [real[0], 'op:00000000-0000-7000-8000-000000000001'], sha256: '0'.repeat(64), n: 2, status: 'fige', at: 0 });
  await a.sync.cycle();
  assert.ok(a.sync.anomalies.some((x) => x.type === 'lot-incomplet'));
  const sent = [...server.admin.lots('u1').values()].flatMap((l) => JSON.parse(l.body).map((o) => o.op)).sort();
  assert.deepEqual(sent, [...real].sort(), 'les deux opérations réelles sont envoyées');
  assert.equal((await a.store.pendingIds()).length, 0);
});

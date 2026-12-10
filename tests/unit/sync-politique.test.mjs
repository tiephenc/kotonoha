// Politique d'économie des quotas (offre gratuite Spark) de la synchronisation réelle : regroupement des envois, cycles espacés,
// réconciliation légère par comptage, envoi forcé (page masquée, « Synchroniser maintenant »). Plus : configuration publique du
// projet V2 (projets interdits refusés), rotation du dossier de sauvegarde local. Contre le SERVEUR FACTICE (logique seulement ;
// la preuve sur le projet réel est tools/essai-sync-reel.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, LOT_MAX_OPS } from '../../src/infra/sync.js';
import { firestoreRemote, POLITIQUE_SPARK } from '../../src/infra/remote-firestore.js';
import { configValide, CONFIG_COMPTE, PROJETS_INTERDITS } from '../../src/infra/config-compte.js';
import { datesGardees } from '../../src/app/sauvegarde-dossier.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
/** Appareil dont le port porte une politique (comme le port Firestore réel) et sait compter les lots. */
async function device(server, uid, politique, horloge) {
  const now = () => horloge.t;
  const j = await openJournal({ store: memoryStore(), now });
  const base = server.login(uid).remote;
  const remote = { ...base, politique, async countLots() { server.calls.push('countLots'); return server.admin.lots(uid).size; } };
  return { j, sync: createSync({ journal: j, remote, now }), remote };
}
const answers = async (d, n, tag) => { for (let i = 0; i < n; i++) await d.j.record('answer', `kc:item:${tag}-${i}`, { ok: true }); };
const POL = { intervalleMs: 0, regroupementMs: 20_000, reconciliationCompleteMs: 7 * 864e5 };

test('regroupement : des opérations récentes attendent (rien de perdu, reprise demandée) ; mûres ou forcées, elles partent en un lot', async () => {
  const server = fakeServer(), h = { t: T0 };
  const a = await device(server, 'u1', POL, h);
  assert.equal((await a.sync.cycle()).state, 'a-jour'); // première réception
  await answers(a, 3, 'a');
  const r = await a.sync.cycle();
  assert.equal(r.state, 'en-attente');
  assert.equal(r.retryIn, POL.regroupementMs, 'un nouveau cycle est demandé : rien n’attend une autre action');
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 0);
  await answers(a, 2, 'b');
  h.t += POL.regroupementMs; // la plus ancienne a l'âge voulu
  assert.equal((await a.sync.cycle()).state, 'a-jour');
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 1, 'cinq opérations, un seul lot (une écriture)');
  await answers(a, 1, 'c');
  assert.equal((await a.sync.flush()).state, 'a-jour', 'envoi forcé : sans attendre');
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 2);
});

test('regroupement : un lot plein part sans attendre', async () => {
  const server = fakeServer(), h = { t: T0 };
  const a = await device(server, 'u1', POL, h);
  await a.sync.cycle();
  await answers(a, LOT_MAX_OPS, 'plein');
  assert.equal((await a.sync.cycle()).state, 'a-jour');
});

test('réconciliation légère : un comptage au lieu de la liste quand rien ne diffère ; complète si les comptes diffèrent ou périodiquement', async () => {
  const server = fakeServer(), h = { t: T0 };
  const a = await device(server, 'u1', POL, h), b = await device(server, 'u1', POL, h);
  await a.sync.cycle(); await answers(a, 2, 'a'); await a.sync.flush();
  await b.sync.cycle(); // reçoit le lot de A
  server.calls.length = 0;
  const r1 = await b.sync.reconcile();
  assert.equal(r1.light, true); assert.equal(r1.count, 1);
  assert.ok(!server.calls.includes('listLotIds'), 'aucune liste complète');
  // un lot que B ne connaît pas encore : les comptes diffèrent, réconciliation complète, le lot est reçu
  await answers(a, 2, 'a2'); await a.sync.flush();
  server.calls.length = 0;
  const r2 = await b.sync.reconcile();
  assert.ok(!r2.light); assert.equal(r2.unknown, 1); assert.ok(server.calls.includes('listLotIds'));
  assert.deepEqual(b.j.ops.map((o) => o.op).sort(), a.j.ops.map((o) => o.op).sort());
  // au-delà de reconciliationCompleteMs : complète même si les comptes sont égaux
  h.t += POL.reconciliationCompleteMs + 1;
  const r3 = await b.sync.reconcile();
  assert.ok(!r3.light);
  // forcée
  assert.ok(!(await b.sync.reconcile({ complete: true })).light);
});

test('cycles espacés : un cycle demandé trop tôt est reporté (un seul report), un cycle forcé passe', async () => {
  const server = fakeServer(), h = { t: T0 };
  const a = await device(server, 'u1', { ...POL, intervalleMs: 60_000, regroupementMs: 0 }, h);
  await a.sync.cycle();
  await answers(a, 1, 'x');
  const r = await a.sync.cycle();
  assert.equal(r.deferred, true);
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 0);
  assert.equal((await a.sync.cycle({ force: true })).state, 'a-jour');
  assert.equal(server.calls.filter((c) => c === 'createLot').length, 1);
  // le report programmé est annulé par le cycle forcé : rien ne reste en suspens qui empêcherait la fin du test
});

test('sans politique (serveur factice, émulateur) : comportement d’origine, envoi immédiat', async () => {
  const server = fakeServer(), h = { t: T0 };
  const a = await device(server, 'u1', null, h);
  await a.sync.cycle(); await answers(a, 1, 'x');
  assert.equal((await a.sync.cycle()).state, 'a-jour');
  assert.equal(a.sync.politique, null);
});

test('configuration publique : projet de la V2 seulement ; V1 et autres projets refusés, même par le port Firestore', () => {
  assert.equal(configValide().projectId, 'kotonoha-v2-sync');
  assert.ok(Object.isFrozen(CONFIG_COMPTE));
  for (const p of PROJETS_INTERDITS) {
    assert.equal(configValide({ ...CONFIG_COMPTE, projectId: p }), null);
    assert.throws(() => firestoreRemote({ projectId: p, uid: 'u1', getToken: async () => 't', fetch: async () => { throw new Error('aucun appel attendu'); } }), /refusé/);
  }
  assert.equal(configValide({ ...CONFIG_COMPTE, apiKey: 'x' }), null);
  assert.equal(POLITIQUE_SPARK.regroupementMs > 0 && POLITIQUE_SPARK.intervalleMs > 0, true);
});

test('dossier de sauvegarde : rotation 7 jours, 4 semaines, 6 mois, toujours la plus récente', () => {
  const J = 864e5, base = Date.UTC(2026, 10, 30, 12);
  const dates = Array.from({ length: 300 }, (_, i) => new Date(base - i * J).toISOString().slice(0, 10));
  const g = datesGardees(dates);
  for (let i = 0; i < 7; i++) assert.ok(g.has(dates[i]));
  assert.ok(g.size <= 17 && g.size >= 13);
  assert.ok([...g].some((d) => base - Date.parse(`${d}T12:00:00Z`) > 150 * J), 'un fichier de plus de 5 mois reste');
  assert.deepEqual([...datesGardees(['2026-01-01'])], ['2026-01-01']);
  assert.equal(datesGardees([]).size, 0);
});

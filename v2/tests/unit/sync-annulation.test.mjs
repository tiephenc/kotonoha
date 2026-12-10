// Portage de R5 dans PH-2 : un effacement en préparation (E2) annulé APRÈS une synchronisation.
// Contre le serveur factice : logique du protocole seulement, pas une validation du fournisseur réel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
async function device(server, uid, skew = 0) {
  let t = T0 + skew; const now = () => (t += 1000);
  const j = await openJournal({ store: memoryStore(), now });
  return { j, sync: createSync({ journal: j, remote: server.login(uid).remote, now }) };
}
const objIds = async (j) => (await j.objects()).map((o) => o.id).sort();

test('E2 synchronisé puis annulé : le texte n’est envoyé qu’après l’annulation et l’autre appareil le récupère', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1', 3_600_000);
  const doc = a.j.newDocId();
  const { obj } = await a.j.revise(doc, 'texte effacé puis gardé');
  const { op: era } = await a.j.erase([obj.id]);
  await a.sync.cycle(); await b.sync.cycle();
  assert.ok(!server.admin.objs('u1').has?.(obj.id) && !(obj.id in Object(server.admin.objs('u1'))), 'E2 : jamais envoyé');
  assert.deepEqual(b.j.view.docs[doc].heads, [], 'B : masqué');
  assert.deepEqual(await objIds(b.j), []);
  await a.j.cancelErase(era.subject);
  await a.sync.cycle(); await b.sync.cycle();
  assert.deepEqual(a.j.view.docs[doc].heads, [obj.id]);
  assert.deepEqual(b.j.view.docs[doc].heads, [obj.id], 'B voit de nouveau le texte');
  assert.deepEqual(await objIds(b.j), [obj.id], 'B a récupéré le texte');
  assert.equal(b.j.hash, a.j.hash);
});

test('annulation forgée par un autre appareil : le texte reste masqué, jamais envoyé ni demandé', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1', 3_600_000);
  const doc = a.j.newDocId();
  const { obj } = await a.j.revise(doc, 'texte à garder effacé');
  const { op: era } = await a.j.erase([obj.id]);
  await a.sync.cycle(); await b.sync.cycle();
  await b.j.record('erase.cancel', era.subject, {}); // forme valide, auteur différent : sans effet (R5)
  await b.sync.cycle(); await a.sync.cycle(); await b.sync.cycle();
  assert.ok(a.j.view.erase[obj.id] && b.j.view.erase[obj.id]);
  assert.deepEqual(await objIds(b.j), []);
  assert.equal(b.j.hash, a.j.hash);
});

test('chevauchement : annuler un effacement n’envoie pas un texte encore masqué par un autre', async () => {
  const server = fakeServer();
  const a = await device(server, 'u1'), b = await device(server, 'u1', 3_600_000);
  const d1 = a.j.newDocId(), d2 = a.j.newDocId();
  const { obj: o1 } = await a.j.revise(d1, 'premier'), { obj: o2 } = await a.j.revise(d2, 'second');
  const { op: e1 } = await a.j.erase([o1.id, o2.id]); await a.j.erase([o2.id]);
  await a.sync.cycle(); await b.sync.cycle();
  await a.j.cancelErase(e1.subject);
  await a.sync.cycle(); await b.sync.cycle();
  assert.deepEqual(await objIds(b.j), [o1.id], 'o1 revient ; o2 reste masqué par le second effacement');
  assert.ok(b.j.view.erase[o2.id]);
  assert.equal(b.j.hash, a.j.hash);
});

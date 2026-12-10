// R5 (décision du 15/11/2026) : annulation locale d'un effacement en préparation, dès PH-1.
// 08 §19.16, ligne E2 : « masqué sur l'appareil auteur ; rien n'est détruit ; annulable localement ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive, deriveFrom, viewHash, makeSnapshot, RULES } from '../../src/core/derive.js';
import { backupJournal, planRestore, applyRestore, riskyBackupHook, verifyBackup } from '../../src/infra/backup.js';

const T0 = 1_794_000_000_000;
async function device(o = {}) {
  let t = T0 + (o.skew || 0), j;
  const store = o.store || memoryStore();
  j = await openJournal({ store, now: () => (t += 1000), beforeRisky: o.risky ? riskyBackupHook(() => j, () => t) : null });
  return { get j() { return j; }, store };
}
async function withDoc(o) {
  const a = await device(o);
  const doc = a.j.newDocId();
  const r = await a.j.revise(doc, 'texte à effacer puis à garder');
  return { ...a, doc, obj: r.obj.id };
}
const head = (j, doc) => j.view.docs[doc].heads;

test('R5 E2 → E0 : l’annulation rend l’objet visible ; rien n’est supprimé du journal ni de la base', async () => {
  const a = await withDoc();
  const { op: era } = await a.j.erase([a.obj]);
  assert.deepEqual(head(a.j, a.doc), [], 'masqué en E2');
  assert.deepEqual(a.j.pendingErases(), [{ id: era.subject, objs: [a.obj] }]);
  const n = a.j.ops.length;
  const r = await a.j.cancelErase(era.subject);
  assert.ok(r.saved);
  assert.deepEqual(head(a.j, a.doc), [a.obj], 'visible de nouveau');
  assert.deepEqual(a.j.view.erase, {});
  assert.deepEqual(a.j.pendingErases(), []);
  assert.equal(a.j.ops.length, n + 1, 'l’annulation s’ajoute');
  assert.ok(a.j.ops.some((o) => o.op === era.op), 'l’effacement reste au journal');
  assert.deepEqual((await a.store.allObjs()).map((o) => o.id), [a.obj], 'l’objet n’a jamais quitté la base');
});

test('R5 la copie « avant-effacement » est conservée telle quelle après l’annulation', async () => {
  const a = await withDoc({ risky: true });
  const { op: era } = await a.j.erase([a.obj]);
  const before = (await a.store.listBackups()).filter((b) => b.kind === 'avant-effacement');
  assert.equal(before.length, 1);
  await a.j.cancelErase(era.subject);
  const after = (await a.store.listBackups()).filter((b) => b.kind === 'avant-effacement');
  assert.deepEqual(after.map((b) => [b.id, b.text]), before.map((b) => [b.id, b.text]));
  assert.ok((await verifyBackup(after[0].text)).ok);
});

test('R5 refus : effacement inconnu, déjà annulé, autre appareil, onglet en lecture seule', async () => {
  const a = await withDoc();
  const { op: era } = await a.j.erase([a.obj]);
  await assert.rejects(a.j.cancelErase('ku:era:019a0000-0000-7000-8000-000000000000'), (e) => e.code === 'unknown-erase');
  const b = await device({ skew: 500 });
  await b.j.receive(a.j.ops, await a.j.objects());
  await assert.rejects(b.j.cancelErase(era.subject), (e) => e.code === 'not-author');
  assert.deepEqual(b.j.pendingErases(), [], 'B ne voit pas comme siens les effacements de A');
  a.j.setReadOnly('autre onglet');
  await assert.rejects(a.j.cancelErase(era.subject), (e) => e.code === 'read-only');
  const c = await device({ store: a.store });
  await c.j.cancelErase(era.subject);
  await assert.rejects(c.j.cancelErase(era.subject), (e) => e.code === 'already-cancelled');
});

test('R5 une annulation venue d’un autre appareil est sans effet (seul l’auteur annule en E2)', async () => {
  const a = await withDoc();
  const { op: era } = await a.j.erase([a.obj]);
  const b = await device({ skew: 500 });
  await b.j.receive(a.j.ops, await a.j.objects());
  await b.j.record('erase.cancel', era.subject, {}); // opération forgée, valide en forme
  assert.ok(b.j.view.erase[a.obj], 'reste masqué chez B');
  await a.j.receive(b.j.ops, []);
  assert.ok(a.j.view.erase[a.obj], 'reste masqué chez l’auteur');
  assert.equal(await viewHash(a.j.view), await viewHash(b.j.view), 'même vue sur les deux appareils');
});

test('R5 les coupures ne rétablissent ni ne lèvent une annulation', async () => {
  const a = await withDoc();
  const since = a.j.ops[a.j.ops.length - 1].t;
  const { op: era } = await a.j.erase([a.obj]);
  await a.j.cancelErase(era.subject);
  await a.j.backToDate(since, ['DC-6']);
  await a.j.restart();
  const cancel = a.j.ops.find((o) => o.type === 'erase.cancel');
  assert.ok(!a.j.derived.neutralized.includes(cancel.op));
  assert.ok(!a.j.derived.neutralized.includes(era.op));
  assert.deepEqual(a.j.view.erase, {}, 'l’annulation reste en vigueur');
});

test('R5 effacer de nouveau après une annulation ; un second effacement actif reprend l’objet', async () => {
  const a = await withDoc();
  const { op: e1 } = await a.j.erase([a.obj]);
  await a.j.cancelErase(e1.subject);
  const { op: e2 } = await a.j.erase([a.obj]);
  assert.equal(a.j.view.erase[a.obj], e2.subject, 'nouvel effacement en vigueur');
  // deux effacements qui listent le même objet : le premier le marque, le second le reprend à l'annulation
  const b = await withDoc();
  const { op: f1 } = await b.j.erase([b.obj]);
  const { op: f2 } = await b.j.erase([b.obj]);
  assert.equal(b.j.view.erase[b.obj], f1.subject);
  await b.j.cancelErase(f1.subject);
  assert.equal(b.j.view.erase[b.obj], f2.subject, 'toujours masqué : un effacement actif le liste encore');
  await b.j.cancelErase(f2.subject);
  assert.deepEqual(b.j.view.erase, {});
});

test('R5 restauration par union : une sauvegarde antérieure à l’annulation ne rétablit pas l’effacement', async () => {
  const a = await withDoc();
  const { op: era } = await a.j.erase([a.obj]);
  const { backup: old } = await backupJournal(a.j, T0 + 5e6); // contient l'effacement, pas l'annulation
  await a.j.cancelErase(era.subject);
  await applyRestore(a.j, await planRestore(a.j, old), T0 + 6e6);
  assert.deepEqual(a.j.view.erase, {}, 'annulation conservée après l’union');
  // sauvegarde postérieure à l'annulation, restaurée sur un appareil vierge : objet accepté et visible
  const { backup } = await backupJournal(a.j, T0 + 7e6);
  const c = await device({ skew: 900 });
  const plan = await planRestore(c.j, backup);
  assert.deepEqual(plan.objsRefused, []);
  await applyRestore(c.j, plan, T0 + 8e6);
  assert.deepEqual(head(c.j, a.doc), [a.obj]);
});

test('R5 instantané : l’état dérivé depuis un instantané égale le recalcul ; un instantané des anciennes règles est refusé', async () => {
  const a = await withDoc();
  const { op: era } = await a.j.erase([a.obj]);
  const snap = await makeSnapshot(a.j.derived, T0 + 1e6);
  await a.j.cancelErase(era.subject);
  const full = derive(a.j.ops), inc = await deriveFrom(snap, a.j.ops);
  assert.ok(inc, 'instantané utilisable');
  assert.equal(await viewHash(inc.view), await viewHash(full.view));
  assert.deepEqual(inc.view.erase, {});
  assert.equal(RULES, 3);
  const { id, hash, ...body } = snap;
  const { hashOf } = await import('../../src/core/canon.js');
  const oldBody = { ...body, rules: 1 };
  const old = { id, ...oldBody, hash: await hashOf(oldBody) };
  assert.equal(await deriveFrom(old, a.j.ops), null, 'règles 1 : recalcul complet');
});

test('R5 un second effacement sous le même identifiant s’ajoute au premier (union, ANO-016) et ne survit pas à l’annulation', async () => {
  const a = await withDoc();
  const other = (await a.j.revise(a.j.newDocId(), 'autre texte')).obj.id;
  const { op: era } = await a.j.erase([a.obj]);
  await a.j.record('erase', era.subject, { objs: [a.obj, other] }); // même identifiant, liste plus longue
  assert.equal(a.j.view.erase[other], era.subject, 'union : une opération concurrente ne fait disparaître aucun objet du premier effacement ; l’objet ajouté est masqué (sens sûr)');
  assert.equal(a.j.view.erase[a.obj], era.subject);
  assert.deepEqual(a.j.pendingErases().map((p) => p.objs), [[a.obj, other].sort()], 'écrite ici (journal.write local) : la marque d’origine locale porte l’union de ce que CET appareil a écrit');
  await a.j.cancelErase(era.subject);
  assert.deepEqual(a.j.view.erase, {});
});

test('R5 convergence : mêmes opérations dans deux ordres différents, même vue', async () => {
  const a = await withDoc();
  const { op: e1 } = await a.j.erase([a.obj]);
  await a.j.cancelErase(e1.subject);
  await a.j.erase([a.obj]);
  const ops = a.j.ops;
  const h1 = await viewHash(derive(ops).view), h2 = await viewHash(derive([...ops].reverse()).view);
  assert.equal(h1, h2);
});

// R5, vérification complète du passage E2 → E0 (décision 9 du 15/11/2026) : chevauchements,
// annulations successives, restaurations, coupures, onglets et tampons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive, viewHash } from '../../src/core/derive.js';
import { backupJournal, planRestore, applyRestore } from '../../src/infra/backup.js';

const T0 = 1_794_000_000_000;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function device(o = {}) { let t = T0 + (o.skew || 0); const store = o.store || memoryStore(); const j = await openJournal({ store, now: () => (t += 1000), channel: o.channel || null }); return { j, store }; }
async function texts(j, n) { const out = []; for (let i = 0; i < n; i++) out.push((await j.revise(j.newDocId(), `texte ${i}`)).obj.id); return out; }
const masked = (j) => Object.keys(j.view.erase).sort();

test('chevauchement partiel : chaque objet suit l’effacement actif qui le liste', async () => {
  const { j } = await device();
  const [a, b, c] = await texts(j, 3);
  const { op: e1 } = await j.erase([a, b]);
  const { op: e2 } = await j.erase([b, c]);
  assert.deepEqual(j.view.erase, { [a]: e1.subject, [b]: e1.subject, [c]: e2.subject });
  await j.cancelErase(e1.subject);
  assert.deepEqual(j.view.erase, { [b]: e2.subject, [c]: e2.subject }, 'b reste masqué par e2');
  await j.cancelErase(e2.subject);
  assert.deepEqual(masked(j), []);
  // l'ordre inverse des annulations donne le même état final
  const { j: k } = await device();
  const [x, y, z] = await texts(k, 3);
  const { op: f1 } = await k.erase([x, y]); const { op: f2 } = await k.erase([y, z]);
  await k.cancelErase(f2.subject);
  assert.deepEqual(k.view.erase, { [x]: f1.subject, [y]: f1.subject });
  await k.cancelErase(f1.subject);
  assert.deepEqual(masked(k), []);
});

test('annulations successives : effacer, annuler, effacer, annuler, effacer', async () => {
  const { j } = await device();
  const [a] = await texts(j, 1);
  const ids = [];
  for (let i = 0; i < 3; i++) {
    const { op } = await j.erase([a]); ids.push(op.subject);
    assert.equal(j.view.erase[a], op.subject);
    if (i < 2) { await j.cancelErase(op.subject); assert.deepEqual(masked(j), []); }
  }
  assert.deepEqual(j.pendingErases().map((e) => e.id), [ids[2]]);
  assert.equal(j.ops.filter((o) => o.type === 'erase').length, 3, 'aucun effacement retiré du journal');
  assert.equal(j.ops.filter((o) => o.type === 'erase.cancel').length, 2);
  assert.equal(await viewHash(derive([...j.ops].reverse()).view), await viewHash(j.view));
});

test('restauration partielle (DC-6) et restauration d’une annulation seule', async () => {
  const a = await device();
  const [o] = await texts(a.j, 1);
  const { op: era } = await a.j.erase([o]);
  await a.j.cancelErase(era.subject);
  const { backup } = await backupJournal(a.j, T0 + 5e6);
  // appareil vierge, restauration partielle limitée à DC-6 : effacement et annulation arrivent ensemble
  const b = await device({ skew: 700 });
  await applyRestore(b.j, await planRestore(b.j, backup, { mode: 'partielle', cats: ['DC-6'] }), T0 + 6e6);
  assert.deepEqual(masked(b.j), []);
  // l'annulation reçue AVANT l'effacement qu'elle vise : sans effet seule, puis effective
  const c = await device({ skew: 900 });
  const cancel = a.j.ops.find((x) => x.type === 'erase.cancel'), erase = a.j.ops.find((x) => x.type === 'erase');
  await c.j.receive([cancel], []);
  assert.deepEqual(masked(c.j), []);
  assert.deepEqual(c.j.pendingErases(), []);
  await c.j.receive([erase], []);
  assert.deepEqual(masked(c.j), [], 'l’ordre total place l’annulation après l’effacement');
});

test('annuler une restauration n’annule ni l’effacement ni son annulation', async () => {
  const a = await device();
  const [o] = await texts(a.j, 1);
  const { op: era } = await a.j.erase([o]);
  await a.j.cancelErase(era.subject);
  const { backup } = await backupJournal(a.j, T0 + 5e6);
  const b = await device({ skew: 700 });
  const plan = await planRestore(b.j, backup);
  await applyRestore(b.j, plan, T0 + 6e6);
  await b.j.undoRestore(plan.add.map((x) => x.op));
  const cancel = b.j.ops.find((x) => x.type === 'erase.cancel');
  assert.ok(!b.j.derived.neutralized.includes(cancel.op));
  assert.deepEqual(masked(b.j), [], 'état E0 conservé');
});

test('onglets : une annulation faite dans un onglet est vue par l’autre ; l’effacement réémis reste annulé', async (ctx) => {
  const store = memoryStore();
  const chA = new BroadcastChannel('kotonoha-r5-onglets'), chB = new BroadcastChannel('kotonoha-r5-onglets');
  ctx.after(() => { chA.close(); chB.close(); });
  const A = (await device({ store, channel: chA })).j;
  const B = (await device({ store, channel: chB, skew: 300 })).j;
  const [o] = await texts(A, 1);
  const { op: era } = await A.erase([o]);
  await wait(200);
  assert.equal(B.view.erase[o], era.subject, 'B voit l’effacement');
  await B.cancelErase(era.subject); // même base, donc même appareil auteur
  await wait(200);
  assert.deepEqual(masked(A), [], 'A voit l’annulation');
  await A.receive([era], []); // l'effacement réémis (même identifiant d'opération) ne crée rien
  assert.deepEqual(masked(A), []);
  assert.equal((await store.allOps()).filter((x) => x.type === 'erase').length, 1);
});

test('tampon : une annulation non enregistrée n’est pas en vigueur ; confiée à un autre onglet, elle s’applique', async (ctx) => {
  const shared = memoryStore();
  let refuse = false;
  const flaky = new Proxy(shared, { get(t, k) { if (k === 'appendOps') return async (...a) => { if (refuse) { const e = new Error('quota'); e.code = 'QuotaExceededError'; throw e; } return t.appendOps(...a); }; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const chA = new BroadcastChannel('kotonoha-r5-tampon'), chB = new BroadcastChannel('kotonoha-r5-tampon');
  ctx.after(() => { chA.close(); chB.close(); });
  const A = (await device({ store: flaky, channel: chA })).j;
  const B = (await device({ store: shared, channel: chB, skew: 300 })).j;
  const [o] = await texts(A, 1);
  const { op: era } = await A.erase([o]);
  refuse = true;
  const r = await A.cancelErase(era.subject);
  assert.equal(r.saved, false, 'écriture refusée : l’annulation reste dans le tampon');
  assert.equal(A.view.erase[o], era.subject, 'toujours masqué : aucune annulation affichée comme faite');
  assert.equal(A.handOff(), true);
  await wait(300);
  assert.deepEqual(masked(B), [], 'B a enregistré l’annulation confiée');
  refuse = false;
  await A.reload();
  assert.deepEqual(masked(A), []);
  assert.equal(A.status.buffer, 0, 'tampon vidé : l’annulation est enregistrée');
});

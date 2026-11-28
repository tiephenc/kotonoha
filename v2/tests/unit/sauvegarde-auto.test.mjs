// Sauvegardes automatiques planifiées (D-08) et rappel d'export : un point par jour, vérifié, restaurable par union.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { verifyBackup, planRestore, applyRestore, serialize, chainOf } from '../../src/infra/backup.js';
import { sauvegardeAutoSiBesoin, pointsAuto, sauvegardeDuPoint, rappelExport, RAPPEL_EXPORT_JOURS } from '../../src/app/sauvegarde-auto.js';

const T0 = new Date(2026, 10, 28, 9, 0).getTime();
const JOUR = 864e5;
async function appareil() { let t = T0; const store = memoryStore(); const j = await openJournal({ store, now: () => (t += 1000) }); return { j, store }; }

test('journal vide : aucun point créé', async () => {
  const a = await appareil();
  assert.equal((await sauvegardeAutoSiBesoin(a.j, T0)).etat, 'vide');
  assert.equal(chainOf(await a.store.listBackups()).length, 0);
});

test('un point par jour au plus, chaîne vérifiée ; un nouveau jour en ajoute un', async () => {
  const a = await appareil();
  await a.j.record('answer', 'kc:item:1', { ok: true, ms: 900 });
  assert.equal((await sauvegardeAutoSiBesoin(a.j, T0)).etat, 'faite');
  await a.j.record('answer', 'kc:item:2', { ok: false, ms: 900 });
  assert.equal((await sauvegardeAutoSiBesoin(a.j, T0 + 3 * 3600e3)).etat, 'a-jour', 'même jour : pas de second point');
  assert.equal((await sauvegardeAutoSiBesoin(a.j, T0 + JOUR)).etat, 'faite');
  const pts = await pointsAuto(a.j);
  assert.equal(pts.length, 2);
  assert.ok(pts[0].at > pts[1].at, 'du plus récent au plus ancien');
  assert.equal(pts[0].operations, a.j.ops.length);
});

test('restaurer un point dans un appareil qui a perdu des opérations : elles reviennent, rien n’est retiré', async () => {
  const a = await appareil();
  for (let i = 0; i < 5; i++) await a.j.record('answer', `kc:item:${i}`, { ok: i % 2 === 0, ms: 800 });
  await sauvegardeAutoSiBesoin(a.j, T0);
  const point = (await pointsAuto(a.j))[0];
  const v = await verifyBackup(serialize(await sauvegardeDuPoint(a.j, point.index)));
  assert.ok(v.ok, v.errors.join());
  // appareil vierge (base perdue), qui a déjà une réponse propre
  const b = await appareil();
  await b.j.record('answer', 'kc:item:autre', { ok: true, ms: 700 });
  const plan = await planRestore(b.j, v.backup);
  assert.equal(plan.add.length, 5);
  const r = await applyRestore(b.j, plan, T0 + 1e6);
  assert.ok(r.ok);
  const sujets = new Set(b.j.ops.filter((o) => o.type === 'answer').map((o) => o.subject));
  for (let i = 0; i < 5; i++) assert.ok(sujets.has(`kc:item:${i}`));
  assert.ok(sujets.has('kc:item:autre'), 'la donnée propre à l’appareil est conservée');
});

test('erreur de stockage : état « echec », sans exception', async () => {
  const a = await appareil();
  await a.j.record('answer', 'kc:item:1', { ok: true, ms: 900 });
  a.store.listBackups = async () => { throw new Error('quota'); };
  const r = await sauvegardeAutoSiBesoin(a.j, T0);
  assert.equal(r.etat, 'echec');
  assert.match(r.message, /quota/);
});

test('rappel d’export : jamais exporté, trop ancien, récent, synchronisé, rien à protéger', () => {
  const now = T0;
  assert.deepEqual(rappelExport({ operations: 3, dernier: null, now }), { jours: null });
  assert.deepEqual(rappelExport({ operations: 3, dernier: now - RAPPEL_EXPORT_JOURS * JOUR, now }), { jours: RAPPEL_EXPORT_JOURS });
  assert.equal(rappelExport({ operations: 3, dernier: now - JOUR, now }), null);
  assert.equal(rappelExport({ operations: 3, dernier: null, now, synchronise: true }), null);
  assert.equal(rappelExport({ operations: 0, dernier: null, now }), null);
});

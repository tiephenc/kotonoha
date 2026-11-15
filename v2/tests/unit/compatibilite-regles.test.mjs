// R5 : passage des règles de dérivation de 1 à 2 sans perte. La sauvegarde de référence a été fabriquée
// par le lot PH-1 d'origine (RULES 1) ; elle doit rester vérifiable et restaurable, à l'identique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { verifyBackup, planRestore, applyRestore, backupJournal } from '../../src/infra/backup.js';
import { hashOf } from '../../src/core/canon.js';
import { RULES } from '../../src/core/derive.js';

const dir = new URL('./donnees/', import.meta.url);
const text = readFileSync(new URL('sauvegarde-regles-1.json', dir), 'utf8');
const want = JSON.parse(readFileSync(new URL('sauvegarde-regles-1.attendu.json', dir), 'utf8'));
const T0 = 1_794_100_000_000;
const fresh = async () => { let t = T0; return openJournal({ store: memoryStore(), now: () => (t += 1000) }); };
/** Altère l'en-tête puis recalcule l'empreinte générale, comme le ferait un fichier fabriqué. */
async function forge(mut) { const b = JSON.parse(text); mut(b); b.sha256 = await hashOf({ header: b.header, parts: b.parts }); return JSON.stringify(b); }

test('sauvegarde RULES 1 : acceptée, avec une note, sans erreur', async () => {
  assert.equal(RULES, 2);
  const v = await verifyBackup(text);
  assert.equal(v.ok, true, v.errors.join(' ; '));
  assert.equal(v.notes.length, 1);
  assert.match(v.notes[0], /règles 1/);
});

test('sauvegarde RULES 1 restaurée sur un appareil vierge : opérations identiques, même état', async () => {
  const j = await fresh();
  const plan = await planRestore(j, text);
  // les objets effacés (E2) restent hors de la base : le registre d'effacement les refuse (INV-09)
  assert.deepEqual([...plan.objsRefused].sort(), Object.keys(want.erase).sort());
  await applyRestore(j, plan, T0 + 1e6);
  const b = JSON.parse(text);
  for (const o of b.ops) assert.equal(await hashOf(j.ops.find((x) => x.op === o.op)), await hashOf(o), `opération ${o.op} inchangée`);
  assert.deepEqual(want.ops.every((id) => j.ops.some((x) => x.op === id)), true);
  assert.deepEqual(j.view.erase, want.erase, 'mêmes objets masqués qu’avec les règles 1');
  assert.deepEqual(j.view.docs, want.docs);
  assert.equal(j.pendingErases().length, 0, 'effacements d’un autre appareil : non annulables ici');
});

test('règles plus récentes, absentes ou invalides : refus ; altération du contenu : refus malgré RULES 1', async () => {
  assert.equal((await verifyBackup(await forge((b) => { b.header.rules = RULES + 1; }))).code, 'schema-newer');
  assert.equal((await verifyBackup(await forge((b) => { delete b.header.rules; }))).code, 'format');
  assert.equal((await verifyBackup(await forge((b) => { b.header.rules = 0; }))).code, 'format');
  const b = JSON.parse(text); b.ops[0].t += 1;
  const v = await verifyBackup(JSON.stringify(b));
  assert.equal(v.ok, false);
  assert.equal(v.code, 'altere');
});

test('règles actuelles : un état dérivé déclaré faux est refusé (dérivation à blanc toujours faite)', async () => {
  const j = await fresh();
  await j.record('pref', 'rythme', { v: 40 });
  const { text: cur } = await backupJournal(j, T0 + 5e6);
  assert.equal((await verifyBackup(cur)).notes.length, 0, 'aucune note sous les règles actuelles');
  const b = JSON.parse(cur); b.parts.derived.stateHash = '0'.repeat(64);
  b.sha256 = await hashOf({ header: b.header, parts: b.parts });
  const v = await verifyBackup(JSON.stringify(b));
  assert.equal(v.ok, false);
  assert.deepEqual(v.errors, ['dérivation à blanc différente']);
});

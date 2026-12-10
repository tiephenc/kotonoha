// Alias V1 typés (D-64, 08 §5.4) : familles distinguées, ajout seul, sauvegardés et restaurés.
// Identifiants V1 SYNTHÉTIQUES, de la forme décrite en 08 §5.2 : aucune donnée V1 n'est lue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyOf, makeAlias, isKc } from '../../src/core/alias.js';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { backupJournal, verifyBackup, planRestore, applyRestore } from '../../src/infra/backup.js';

test('familles V1 : g<unité>-<i> et g<hex> ne se confondent pas', () => {
  assert.equal(familyOf('g12-3'), 'carte-unite');
  assert.equal(familyOf('v7-1'), 'carte-unite');
  assert.equal(familyOf('g4a3f'), 'kanji-importe');
  assert.equal(familyOf('@1342697561'), 'ankid');
  assert.equal(familyOf('m:食べる'), 'mes-mots');
  assert.equal(familyOf('j1358280'), 'jmdict');
  assert.equal(familyOf('x99'), null);
  assert.ok(isKc('kc:lexeme:taberu-1')); assert.ok(!isKc('kc:lexeme:'));
  assert.ok(isKc('kc:v1:vocab:1~0')); assert.ok(!isKc('kc:v1:vocab 1')); assert.ok(!isKc('kc:v1:a#b'));
});

test('alias : traçabilité exigée, identifiant d’origine conservé, ajout seul, sauvegarde et restauration', async () => {
  let t = 1_794_000_000_000;
  const j = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  assert.throws(() => makeAlias({ famille: 'ankid', idLu: 'g12-3', cible: null, appareil: j.dev, source: 'essai', regle: 'r1' }), /hors de la famille/);
  // m7 : un identifiant V2, Anki ou d'opération n'est jamais lu comme un identifiant V1
  for (const idLu of ['kc:item:demo', 'anki:123', 'op:x', 'v1:k1']) assert.throws(() => makeAlias({ famille: 'carte-unite', idLu, cible: null, appareil: j.dev, source: 'essai', regle: 'r1' }), /alias refusé/);
  assert.throws(() => makeAlias({ famille: 'ankid', idLu: '@12', cible: null, appareil: j.dev, source: '', regle: '' }), /traçabilité/);
  const a1 = makeAlias({ famille: 'carte-unite', idLu: 'g12-3', idOrigine: 'g12-03', cible: 'kc:item:demo', appareil: j.dev, source: 'essai synthétique', regle: 'unite→item v1' });
  const a2 = makeAlias({ famille: 'kanji-importe', idLu: 'g4a3f', cible: null, appareil: j.dev, source: 'essai synthétique', regle: 'non rattaché' });
  assert.equal(a2.statut, 'non-rattache'); assert.equal(a1.idOrigine, 'g12-03');
  await j.addAliases([a1, a2]);
  await j.addAliases([a1]); // identique : sans effet
  await assert.rejects(j.addAliases([{ ...a1, cible: 'kc:item:autre' }]), /déjà enregistré/);
  assert.equal((await j.aliases()).length, 2);
  const { text } = await backupJournal(j, t);
  const v = await verifyBackup(text); assert.ok(v.ok, v.errors.join());
  const k = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  const plan = await planRestore(k, v.backup);
  assert.equal(plan.aliases.length, 2);
  await applyRestore(k, plan, t);
  assert.deepEqual((await k.aliases()).map((x) => x.k).sort(), [a1.k, a2.k].sort());
  const bad = JSON.parse(text); bad.aliases[0].cible = 'kc:item:pirate';
  assert.equal((await verifyBackup(JSON.stringify(bad))).ok, false);
});

// L20-14, constat F2 (revue L20-13) : un effacement écrit au `dev` de l'appareil SANS marque locale, puis un `unerase/` du serveur :
// l'objet reste masqué tant que l'annulation n'est pas confirmée explicitement ; la carte n'affirme pas « vous aviez effacé ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync, lotBody } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { presenter } from '../../src/ui/app/effacement-etats.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;

async function scenario() {
  let t = T0;
  const server = fakeServer(), uid = 'uX1';
  const journal = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  const r = await journal.revise(journal.newDocId(), 'secret'); const obj = r.obj.id;
  await sync.cycle(); await er.cycle();
  const X = server.login(uid).remote;
  const subject = newId('ku', 'era', T0);
  const forged = makeOp({ type: 'erase', subject, payload: { objs: [obj] }, dev: journal.dev, hlc: [T0 + 5e6, 0], t: T0 + 5e6 });
  const { body, sha256 } = await lotBody([forged]);
  await X.createLot({ id: newId('lot'), dev: journal.dev, schema: SCHEMA, n: 1, sha256, body });
  await sync.cycle(); await er.cycle();
  return { journal, sync, er, X, obj, subject };
}

test('F2 : lot forgé puis unerase forgé, sans marque locale : l\'objet reste masqué jusqu\'à confirmation', async () => {
  const { sync, er, X, obj, subject, journal } = await scenario();
  assert.equal((await er.masque()).has(obj), true, 'masqué après le lot forgé');
  await X.createUnerase(subject);
  await sync.cycle(); await er.cycle(); await er.cycle();
  assert.equal((await er.masque()).has(obj), true, 'toujours masqué après le unerase forgé');
  assert.notEqual((await er.etatObjet(obj)).phase, 'E0', 'l\'état de l\'objet n\'est pas « visible »');
  const att = await er.annulationsDistantes();
  assert.equal(att.length, 1);
  assert.equal(att[0].origineLocale, false, 'aucune marque locale : rien ne prouve que cet appareil ait effacé');
  const desc = await er.decrire(subject);
  assert.equal(desc.origineLocale, false);
  assert.equal(presenter(desc, await journal.store.getMeta('eff:e:' + subject)).detail.includes('quel appareil'), true);
});

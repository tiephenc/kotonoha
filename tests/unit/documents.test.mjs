// Documents personnels typés (app/documents.js) : création, modification, corbeille, conflit entre deux appareils, résolution.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { documents } from '../../src/app/documents.js';

let t = 1_794_000_000_000;
const ouvrir = () => openJournal({ store: memoryStore(), now: () => (t += 1000) });
/** Échange complet A → B (comme une synchronisation) : opérations et objets. */
async function envoyer(a, b) { await b.receive(a.ops, await a.objects()); }

test('créer, lister par type, modifier, corbeille et restauration', async () => {
  const j = await ouvrir(), docs = documents(j);
  const { id } = await docs.creer('note', { titre: 'は et が', texte: 'Thème ou sujet.', etiquettes: ['grammaire'] });
  await docs.creer('texte', { titre: 'Un conte', texte: 'むかしむかし' });
  let notes = await docs.lister('note');
  assert.equal(notes.length, 1); assert.equal(notes[0].data.titre, 'は et が'); assert.deepEqual(notes[0].conflits, []);
  await docs.modifier(id, { ...notes[0].data, texte: 'Thème (は) ou sujet (が).' }, { depuis: notes[0].obj });
  notes = await docs.lister('note');
  assert.equal(notes[0].data.texte, 'Thème (は) ou sujet (が).'); assert.equal(notes[0].revisions, 2);
  await docs.corbeille(id);
  assert.equal((await docs.lister('note')).length, 0);
  assert.equal((await docs.lister('note', { corbeille: true })).length, 1);
  await docs.restaurer(id);
  assert.equal((await docs.lister('note')).length, 1);
  assert.equal((await docs.lister('texte')).length, 1);
});

test('deux appareils modifient hors ligne : conflit visible, aucune version perdue, résolution explicite', async () => {
  const a = await ouvrir(), b = await ouvrir(), da = documents(a), db = documents(b);
  const { id } = await da.creer('note', { texte: 'v0' });
  await envoyer(a, b);
  const surA = await da.lire(id), surB = await db.lire(id);
  await da.modifier(id, { texte: 'version PC' }, { depuis: surA.obj });
  await db.modifier(id, { texte: 'version iPhone' }, { depuis: surB.obj });
  await envoyer(a, b); await envoyer(b, a);
  for (const d of [da, db]) {
    const x = await d.lire(id);
    assert.equal(x.conflits.length, 1, 'le conflit est signalé');
    assert.deepEqual([x.data.texte, x.conflits[0].data.texte].sort(), ['version PC', 'version iPhone']);
  }
  // les deux appareils voient la même version principale (ordre déterministe)
  assert.equal((await da.lire(id)).data.texte, (await db.lire(id)).data.texte);
  await da.resoudre(id, { texte: 'version PC + iPhone' });
  await envoyer(a, b);
  for (const d of [da, db]) { const x = await d.lire(id); assert.equal(x.data.texte, 'version PC + iPhone'); assert.equal(x.conflits.length, 0); assert.equal(x.revisions, 4); }
});

test('modifier depuis une version périmée ne remplace pas la version plus récente', async () => {
  const j = await ouvrir(), d = documents(j);
  const { id } = await d.creer('production', { texte: 'premier jet' });
  const v1 = (await d.lire(id)).obj;
  await d.modifier(id, { texte: 'deuxième jet' }, { depuis: v1 });
  await d.modifier(id, { texte: 'jet écrit depuis un écran resté ouvert' }, { depuis: v1 });
  const x = await d.lire(id);
  assert.equal(x.conflits.length, 1);
  assert.deepEqual([x.data.texte, x.conflits[0].data.texte].sort(), ['deuxième jet', 'jet écrit depuis un écran resté ouvert']);
});

test('types et tailles contrôlés', async () => {
  const d = documents(await ouvrir());
  await assert.rejects(d.creer('Note libre', {}), /type de document invalide/);
  await assert.rejects(d.creer('note', { texte: 'x'.repeat(210_000) }), /trop long/);
});

// PH-4 : enregistrement des réponses aux exercices (une réponse = une opération `answer` du journal, tampon d'échec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { enregistrerReponse, sujetReponse, formatDe } from '../../src/app/reponses.js';
import { validate, categoryOf } from '../../src/core/ops.js';
import { consolidate, facetSubject } from '../../src/core/consolidation.js';

const T0 = Date.UTC(2026, 10, 15, 10);
const ouvrir = (o = {}) => openJournal({ store: memoryStore(o), now: () => T0 });
const quiz = { id: 'v1:quiz:1#0', source: 'quiz' };
const lecture = { id: 'v1:lecture:1#q0', source: 'lecture' };
const facette = { id: 'demo:1:0', source: 'demo', element: 'demo.mot1', facette: 'V-LEC' };

test('une réponse devient une opération `answer` valide (DC-2), sans type nouveau, avec ses preuves en jetons', async () => {
  const j = await ouvrir();
  const { op, saved } = await enregistrerReponse(j, quiz, { ok: true, ms: 4200 });
  assert.equal(saved, true);
  assert.equal(op.type, 'answer'); assert.equal(categoryOf('answer'), 'DC-2');
  assert.deepEqual(validate(op), []);
  assert.equal(op.subject, 'kc:v1:quiz:1#0');
  assert.deepEqual(op.payload, { ok: true, ctx: 'pratique', item: 'kc:v1:quiz:1#0', fmt: 'qcm', prv: 2, ms: 4200 });
  assert.equal(j.ops.length, 1);
  assert.deepEqual(j.view.learn['kc:v1:quiz:1#0'].n, 1);
  // question de lecture : preuve PRV-3
  const r2 = await enregistrerReponse(j, lecture, { ok: false });
  assert.equal(r2.op.payload.prv, 3); assert.equal(r2.op.payload.fmt, 'qcm-texte'); assert.equal('ms' in r2.op.payload, false);
  assert.equal(j.view.learn['kc:v1:lecture:1#q0'].ok, 0);
});

test('un item à facette alimente le moteur de consolidation ; un item V1 sans facette n’en alimente aucune', async () => {
  const j = await ouvrir();
  await enregistrerReponse(j, facette, { ok: true });
  await enregistrerReponse(j, quiz, { ok: true });
  const c = consolidate(j.derived);
  const sujet = facetSubject('kc:demo.mot1', 'V-LEC');
  assert.equal(sujetReponse(facette), sujet);
  assert.equal(c.facets[sujet].state, 'M2');
  assert.equal(Object.keys(c.facets).length, 1);   // l'item V1 n'a créé aucune facette
  assert.deepEqual(c.anomalies, []);
  assert.equal(c.facets[sujet].lastItem, 'kc:demo:1:0');
});

test('l’état est conservé au rechargement (même magasin, nouveau journal)', async () => {
  const store = memoryStore();
  const j = await openJournal({ store, now: () => T0 });
  await enregistrerReponse(j, facette, { ok: true });
  await enregistrerReponse(j, quiz, { ok: false });
  const h = j.hash;
  const j2 = await openJournal({ store, now: () => T0 });
  assert.equal(j2.ops.length, 2); assert.equal(j2.hash, h);
  assert.equal(j2.view.learn['kc:v1:quiz:1#0'].n, 1);
  assert.equal(consolidate(j2.derived).facets[sujetReponse(facette)].state, 'M2');
});

test('échec d’écriture : l’opération reste au tampon, toute nouvelle réponse est refusée tant que rien n’est exporté ou enregistré', async () => {
  let panne = false;
  const j = await ouvrir({ fail: () => (panne ? Object.assign(new Error('quota'), { code: 'quota' }) : null) });
  panne = true;
  const r = await enregistrerReponse(j, quiz, { ok: true });
  assert.equal(r.saved, false);
  assert.equal(j.status.buffer, 1); assert.equal(j.ops.length, 0);
  assert.equal(j.canStartActivity(), false);
  await assert.rejects(() => enregistrerReponse(j, lecture, { ok: true }), (e) => e.code === 'blocked');
  assert.equal(j.status.buffer, 1);                     // la réponse refusée n'a pas été ajoutée
  panne = false;
  assert.equal(await j.retry(), true);
  assert.equal(j.ops.length, 1); assert.equal(j.canStartActivity(), true);
  assert.equal((await enregistrerReponse(j, lecture, { ok: true })).saved, true);
});

test('échec d’écriture puis export du tampon : l’activité redevient possible, la réponse n’est pas perdue', async () => {
  let panne = false;
  const j = await ouvrir({ fail: () => (panne ? Object.assign(new Error('plein'), { code: 'quota' }) : null) });
  panne = true;
  await enregistrerReponse(j, quiz, { ok: true });
  assert.equal(j.canStartActivity(), false);
  const exp = JSON.parse(j.exportBuffer()); assert.equal(exp.ops.length, 1); assert.equal(exp.ops[0].type, 'answer');
  j.bufferExported();
  assert.equal(j.canStartActivity(), true);
});

test('formats de preuve et refus d’un facette inconnue', () => {
  assert.equal(formatDe({ type: 'ordonner', id: 'x' }).fmt, 'ordonner');
  assert.equal(formatDe({ source: 'ecoute', id: 'x' }).prv, 3);
  assert.throws(() => sujetReponse({ id: 'x', element: 'e', facette: 'X-XXX' }));
});

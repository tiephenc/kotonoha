// MOD-12 : port Firestore REST du registre des effacements, avec un `fetch` FACTICE (forme des requêtes
// seulement). Le comportement réel du fournisseur (V-REG-01, 03, 05, 07) n'est PAS éprouvé ici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firestoreRemote } from '../../src/infra/remote-firestore.js';

function fakeFetch(handler) {
  const calls = [];
  const f = async (url, init = {}) => { const c = { url, method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null }; calls.push(c); const r = await handler(c); return { ok: r.status < 400, status: r.status, json: async () => r.json ?? {} }; };
  return { f, calls };
}
const mk = (f) => firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'abcUID123', getToken: async () => 'JETON', fetch: f });
const ERA = 'ku:era:019a0000-0000-7000-8000-000000000001', OBJ = 'ku:obj:019a0000-0000-7000-8000-000000000002';

test('lot d’effacement : création seule, liste d’objets, horodatage serveur createdAt (et non receivedAt)', async () => {
  const { f, calls } = fakeFetch(() => ({ status: 200, json: { writeResults: [{ transformResults: [{ timestampValue: '2026-11-15T10:00:00Z' }] }] } }));
  const out = await mk(f).createEraseLot({ id: ERA, objIds: [OBJ] });
  assert.deepEqual(out, { createdAt: Date.parse('2026-11-15T10:00:00Z') });
  const w = calls[0].body.writes[0];
  assert.deepEqual(w.currentDocument, { exists: false });
  assert.deepEqual(w.updateTransforms, [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }]);
  assert.deepEqual(Object.keys(w.update.fields), ['objIds'], 'les seuls champs permis par les règles : createdAt (serveur) et objIds');
  assert.deepEqual(w.update.fields.objIds, { arrayValue: { values: [{ stringValue: OBJ }] } });
  assert.ok(w.update.name.endsWith('/users/abcUID123/erase-lot/' + encodeURIComponent(ERA)));
});

test('unerase/ et marqueur : unerase ne porte que createdAt ; le marqueur que eraseId, sans horodatage ; remplacement par masque de champ', async () => {
  const { f, calls } = fakeFetch(() => ({ status: 200, json: { writeResults: [{}] } }));
  const r = mk(f);
  await r.createUnerase(ERA);
  assert.deepEqual(calls[0].body.writes[0].update.fields, {});
  assert.equal(calls[0].body.writes[0].updateTransforms[0].fieldPath, 'createdAt');
  await r.createErased(OBJ, ERA);
  assert.deepEqual(calls[1].body.writes[0].update.fields, { eraseId: { stringValue: ERA } });
  assert.equal(calls[1].body.writes[0].updateTransforms, undefined);
  await r.replaceErased(OBJ, ERA);
  assert.deepEqual(calls[2].body.writes[0].currentDocument, { exists: true });
  assert.deepEqual(calls[2].body.writes[0].updateMask, { fieldPaths: ['eraseId'] });
});

test('suppression d’un objet : un delete ; refusé par les règles → code denied ; heure du serveur = readTime', async () => {
  let mode = 'ok';
  const { f, calls } = fakeFetch((c) => (c.url.includes(':runQuery') ? { status: 200, json: [{ readTime: '2026-11-18T10:00:00.5Z' }] } : mode === 'ok' ? { status: 200, json: { writeResults: [{}] } } : { status: 403, json: { error: { status: 'PERMISSION_DENIED' } } }));
  const r = mk(f);
  await r.deleteObj(OBJ);
  assert.ok(calls[0].body.writes[0].delete.endsWith('/users/abcUID123/obj/' + encodeURIComponent(OBJ)));
  mode = 'refuse';
  await assert.rejects(r.deleteObj(OBJ), (e) => e.code === 'denied');
  assert.equal(await r.serverTime(), Date.parse('2026-11-18T10:00:00.5Z'));
});

test('lecture d’un lot et du registre : tableau décodé, horodatage en ms', async () => {
  const doc = (name, fields) => ({ name: `projects/p/databases/(default)/documents/users/abcUID123/erase-lot/${encodeURIComponent(name)}`, fields });
  const { f } = fakeFetch(() => ({ status: 200, json: { documents: [doc(ERA, { objIds: { arrayValue: { values: [{ stringValue: OBJ }] } }, createdAt: { timestampValue: '2026-11-15T10:00:00Z' } })] } }));
  const lots = await mk(f).listEraseLots();
  assert.deepEqual(lots, [{ objIds: [OBJ], createdAt: Date.parse('2026-11-15T10:00:00Z'), id: ERA }]);
});

test('suppression du compte : deletion/{uid} en création seule, requestedAt posé par le serveur ; annulation = un delete ; suppressions par collection', async () => {
  const { f, calls } = fakeFetch((c) => (c.method === 'GET' ? { status: 200, json: { documents: [{ name: 'projects/p/databases/(default)/documents/users/abcUID123/lots/lot%3Aa', fields: {} }] } } : { status: 200, json: { writeResults: [{ transformResults: [{ timestampValue: '2026-11-15T10:00:00Z' }] }] } }));
  const r = mk(f);
  assert.deepEqual(await r.createDeletion(), { requestedAt: Date.parse('2026-11-15T10:00:00Z') });
  const w = calls[0].body.writes[0];
  assert.ok(w.update.name.endsWith('/databases/(default)/documents/deletion/abcUID123'), 'document du compte, hors de users/{uid}');
  assert.deepEqual(w.currentDocument, { exists: false });
  assert.deepEqual(w.updateTransforms, [{ fieldPath: 'requestedAt', setToServerValue: 'REQUEST_TIME' }]);
  assert.deepEqual(w.update.fields, {});
  await r.deleteDeletion();
  assert.ok(calls[1].body.writes[0].delete.endsWith('/documents/deletion/abcUID123'));
  assert.deepEqual(await r.listDocIds('lots'), ['lot:a']);
  await r.purgeDelete('erase-lot', ERA);
  assert.ok(calls[3].body.writes[0].delete.endsWith('/users/abcUID123/erase-lot/' + encodeURIComponent(ERA)));
});

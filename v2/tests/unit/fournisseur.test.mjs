// Tests de MOD-12 (adaptateur Firestore REST) et MOD-13 (comptes) avec un `fetch` FACTICE : forme des
// requêtes, traduction des erreurs, règles de jetons. Le comportement réel du fournisseur relève de
// tools/verif-fournisseur.mjs sur le projet de test (P-11) ; ces tests ne le valident pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firestoreRemote } from '../../src/infra/remote-firestore.js';
import { firebaseAuth, checkPassword, MIN_PASSWORD } from '../../src/infra/auth.js';

const KEY = 'AIzaSyFAKEKEYFORTESTS000000000000000';
function fakeFetch(handler) {
  const calls = [];
  const f = async (url, init = {}) => { const c = { url, method: init.method || 'GET', headers: init.headers || {}, body: init.body ? (init.headers?.['Content-Type']?.includes('json') ? JSON.parse(init.body) : init.body) : null }; calls.push(c); const r = await handler(c); return { ok: r.status < 400, status: r.status, json: async () => r.json ?? {} }; };
  return { f, calls };
}

test('MOD-12 création d’un lot : commit, précondition « inexistant », horodatage REQUEST_TIME, jeton dans l’en-tête seulement', async () => {
  const { f, calls } = fakeFetch(() => ({ status: 200, json: { writeResults: [{ transformResults: [{ timestampValue: '2026-11-14T10:00:00.123456Z' }] }] } }));
  const r = firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'abcUID123', getToken: async () => 'JETON', fetch: f });
  const out = await r.createLot({ id: 'lot:0192aaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee', dev: 'dev:x', schema: 1, n: 2, sha256: 'a'.repeat(64), body: '[]' });
  assert.equal(out.receivedAt, Date.parse('2026-11-14T10:00:00.123Z'));
  const c = calls[0];
  assert.equal(c.url, 'https://firestore.googleapis.com/v1/projects/kotonoha-v2-test/databases/(default)/documents:commit');
  assert.equal(c.headers.Authorization, 'Bearer JETON');
  assert.ok(!c.url.includes('JETON'), 'aucun jeton dans l’adresse (T-AUTH-08)');
  const w = c.body.writes[0];
  assert.deepEqual(w.currentDocument, { exists: false });
  assert.deepEqual(w.updateTransforms, [{ fieldPath: 'receivedAt', setToServerValue: 'REQUEST_TIME' }]);
  assert.ok(w.update.name.endsWith('/users/abcUID123/lots/lot%3A0192aaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee'));
  assert.deepEqual(Object.keys(w.update.fields).sort(), ['body', 'dev', 'n', 'schema', 'sha256']);
  assert.deepEqual(w.update.fields.n, { integerValue: '2' });
});

test('MOD-12 traduction des erreurs : existe, refus ambigu levé par lecture, jeton, réseau, service', async () => {
  const mk = (h) => firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'u1', getToken: async () => 't', fetch: fakeFetch(h).f });
  const lot = { id: 'lot:x', dev: 'd', schema: 1, n: 1, sha256: 'a'.repeat(64), body: '[]' };
  await assert.rejects(mk(() => ({ status: 409, json: { error: { status: 'ALREADY_EXISTS' } } })).createLot(lot), (e) => e.code === 'exists');
  // Refus des règles sur un document existant : la lecture tranche.
  await assert.rejects(mk((c) => (c.method === 'GET' ? { status: 200, json: { name: '.../lots/lot%3Ax', fields: { n: { integerValue: '1' } } } } : { status: 403, json: { error: { status: 'PERMISSION_DENIED' } } })).createLot(lot), (e) => e.code === 'exists');
  await assert.rejects(mk((c) => (c.method === 'GET' ? { status: 404 } : { status: 403, json: { error: { status: 'PERMISSION_DENIED' } } })).createLot(lot), (e) => e.code === 'denied');
  await assert.rejects(mk(() => ({ status: 401, json: { error: { status: 'UNAUTHENTICATED' } } })).getLot('lot:x'), (e) => e.code === 'auth');
  await assert.rejects(mk(() => ({ status: 503 })).getLot('lot:x'), (e) => e.code === 'offline');
  await assert.rejects(firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'u1', getToken: async () => 't', fetch: async () => { throw new TypeError('failed to fetch'); } }).getLot('x'), (e) => e.code === 'offline');
  assert.equal(await mk(() => ({ status: 404 })).getLot('lot:x'), null);
  assert.throws(() => firestoreRemote({ projectId: '../autre', uid: 'u1', getToken: async () => 't', fetch: fakeFetch(() => ({ status: 200 })).f }));
  assert.throws(() => firestoreRemote({ projectId: 'kotonoha-v2-test', uid: '../u2', getToken: async () => 't', fetch: fakeFetch(() => ({ status: 200 })).f }), 'chemin d’un autre compte impossible');
});

test('MOD-12 lecture des lots après un curseur : requête ordonnée, pagination, décodage', async () => {
  const doc = (i) => ({ document: { name: `projects/p/databases/(default)/documents/users/u1/lots/lot%3A${i}`, fields: { dev: { stringValue: 'd' }, schema: { integerValue: '1' }, n: { integerValue: '1' }, sha256: { stringValue: 's' }, body: { stringValue: '[]' }, receivedAt: { timestampValue: new Date(1_794_000_000_000 + i).toISOString() } } } });
  let page = 0;
  const { f, calls } = fakeFetch(() => ({ status: 200, json: page++ === 0 ? Array.from({ length: 300 }, (_, i) => doc(i)) : [doc(300), { readTime: 'x' }] }));
  const r = firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'u1', getToken: async () => 't', fetch: f });
  const lots = await r.listLots({ since: 1_794_000_000_000 });
  assert.equal(lots.length, 301);
  assert.deepEqual(lots[5], { dev: 'd', schema: 1, n: 1, sha256: 's', body: '[]', receivedAt: 1_794_000_000_005, id: 'lot:5' });
  const q = calls[0].body.structuredQuery;
  assert.equal(q.where.fieldFilter.op, 'GREATER_THAN_OR_EQUAL');
  assert.equal(q.orderBy[0].field.fieldPath, 'receivedAt');
  assert.ok(calls[1].body.structuredQuery.startAt, 'page suivante après le dernier document');
  assert.ok(calls[0].url.endsWith('/documents/users/u1:runQuery'));
});

test('MOD-13 mot de passe : 15 caractères au moins (D-108), comptés en caractères et non en octets', () => {
  assert.equal(MIN_PASSWORD, 15);
  assert.ok(checkPassword('a'.repeat(14)));
  assert.equal(checkPassword('a'.repeat(15)), null);
  assert.ok(checkPassword('言'.repeat(14)), '14 caractères japonais : refusé');
  assert.equal(checkPassword('言'.repeat(15)), null);
});

test('MOD-13 connexion, renouvellement avant expiration, échec : session close sans bascule silencieuse', async () => {
  let t = 1_000_000, refreshOk = true;
  const stored = [];
  const { f, calls } = fakeFetch((c) => {
    if (c.url.includes('signInWithPassword')) return { status: 200, json: { localId: 'u1', email: 'a@b.c', idToken: 'ID1', refreshToken: 'R1', expiresIn: '3600' } };
    if (c.url.includes('securetoken')) return refreshOk ? { status: 200, json: { id_token: 'ID2', refresh_token: 'R2', expires_in: '3600' } } : { status: 400, json: { error: { message: 'TOKEN_EXPIRED' } } };
    if (c.url.includes('signUp')) return { status: 400, json: { error: { message: 'EMAIL_EXISTS' } } };
    return { status: 500 };
  });
  const auth = firebaseAuth({ apiKey: KEY, fetch: f, now: () => t, storage: { get: async () => stored.at(-1), set: async (s) => { stored.push(s); }, clear: async () => { stored.push(null); } } });
  assert.deepEqual(await auth.signIn('a@b.c', 'x'.repeat(16)), { uid: 'u1', email: 'a@b.c' });
  assert.equal(await auth.getToken(), 'ID1');
  t += 3600_000 - 30_000; // moins d'une minute avant l'expiration
  assert.equal(await auth.getToken(), 'ID2');
  assert.ok(calls.every((c) => !c.url.includes('ID1') && !c.url.includes('R1')), 'jetons jamais dans une adresse');
  assert.ok(calls.find((c) => c.url.includes('securetoken')).body.includes('refresh_token=R1'));
  refreshOk = false; t += 3600_000;
  await assert.rejects(auth.getToken(), (e) => e.code === 'auth');
  assert.deepEqual(await auth.restore(), { uid: 'u1', email: 'a@b.c', expired: true });
  await assert.rejects(auth.getToken(), (e) => e.code === 'auth');
  await assert.rejects(auth.signUp('a@b.c', 'x'.repeat(14)), (e) => e.code === 'refused' && /15/.test(e.message));
  await assert.rejects(auth.signUp('a@b.c', 'x'.repeat(15)), (e) => e.message === 'Impossible de créer ce compte avec cette adresse.');
  await auth.signOut();
  assert.equal(stored.at(-1), null);
});

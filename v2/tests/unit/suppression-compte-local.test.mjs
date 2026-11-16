// PH-2 · suppression du compte, suite côté client (08 §19.11) : démarrage et gel, suppression du compte d'authentification
// derrière un port (REST accounts:delete, `fetch` FACTICE : forme des requêtes seulement), suppression des données de l'appareil.
// SERVEUR FACTICE et FABRIQUE IndexedDB FACTICE : des simulations. Rien ne contacte un service réel ; V-AUTH-02 reste à mener.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { createAccountDeletion, demarrerSuppression, supprimerDonneesLocales, terminer } from '../../src/infra/suppression-compte.js';
import { firestoreRemote } from '../../src/infra/remote-firestore.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';
import { dbName } from '../../src/infra/store-idb.js';
import { POINTER_KEY } from '../../src/infra/storage.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

const T0 = 1_794_000_000_000;
let n = 0;

// ——— fabriques factices ———
function fakeIdb(names, { blocked = false, fail = false } = {}) {
  const set = new Set(names), asked = [];
  return {
    asked, set,
    deleteDatabase(name) {
      asked.push(name);
      const req = {};
      queueMicrotask(() => { if (fail) req.onerror?.(); else if (blocked) req.onblocked?.(); else { set.delete(name); req.onsuccess?.(); } });
      return req;
    },
    async databases() { return [...set].map((name) => ({ name })); },
  };
}
const fakeStorage = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, m }; };
function fakeFetch(handler) {
  const calls = [];
  const f = async (url, init = {}) => { const c = { url, method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null }; calls.push(c); const r = await handler(c); if (r instanceof Error) throw r; return { ok: r.status < 400, status: r.status, json: async () => r.json ?? {} }; };
  return { f, calls };
}
const mk = (f, o = {}) => firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'abcUID123', getToken: async () => 'JETON-ID', fetch: f, ...o });

// ——— démarrage et gel ———
async function device(server, uid, o = {}) {
  const store = o.store || memoryStore();
  let t = T0 + (o.skew || 0);
  const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const dem = await demarrerSuppression({ remote });
  const sync = createSync({ journal, remote, halt: dem.halt }), er = createErasure({ journal, remote, halt: dem.halt });
  return { j: journal, store, sync, er, remote, dem };
}

test('démarrage : phase lue sur l’heure du serveur ; halt branché sur la synchronisation et les effacements', async () => {
  const server = fakeServer(), uid = `u${++n}`;
  let A = await device(server, uid);
  assert.deepEqual(A.dem.etat, { phase: 'aucune', gele: false });
  assert.equal((await A.sync.cycle()).state, 'a-jour');
  await A.dem.deletion.demander();
  A = await device(server, uid); // redémarrage de l'application
  assert.equal(A.dem.etat.phase, 'differee'); assert.equal(A.dem.etat.gele, false); assert.match(A.dem.etat.texte, /^Suppression du compte prévue le /);
  server.advance(D_MS + 60_000);
  A = await device(server, uid);
  assert.equal(A.dem.etat.phase, 'gel'); assert.equal(A.dem.etat.gele, true);
  const w = server.calls.filter((c) => c === 'createLot' || c === 'createObj').length;
  assert.equal((await A.sync.cycle()).state, 'suppression-compte');
  assert.equal((await A.er.cycle()).state, 'suppression-compte');
  assert.equal(server.calls.filter((c) => c === 'createLot' || c === 'createObj').length, w);
  server.advance(M_MS);
  A = await device(server, uid); assert.equal(A.dem.etat.phase, 'purgeable'); assert.equal(await A.dem.halt(), true);
});

test('démarrage hors ligne : phase inconnue, jamais une exception ; halt relit le serveur au cycle (le gel dépend du serveur, pas de l’appareil)', async () => {
  const server = fakeServer(), uid = `u${++n}`;
  const A0 = await device(server, uid);
  await A0.dem.deletion.demander(); server.advance(D_MS + 10_000);
  server.faults.offline = true;
  const { remote } = server.login(uid);
  const dem = await demarrerSuppression({ remote });
  assert.deepEqual(dem.etat, { phase: 'inconnue', gele: false, erreur: 'offline' });
  server.faults.offline = false;
  assert.equal(await dem.halt(), true, 'revenu en ligne : le gel est constaté');
});

test('démarrage avec l’horloge de l’appareil truquée : seul le serveur décide', async () => {
  const server = fakeServer(), uid = `u${++n}`;
  const A = await device(server, uid);
  await A.dem.deletion.demander();
  const reel = Date.now;
  try {
    Date.now = () => reel() + 10 * D_MS; // appareil « dans le futur »
    assert.equal((await demarrerSuppression({ remote: A.remote })).etat.phase, 'differee');
    Date.now = () => reel() - 10 * D_MS; // appareil « dans le passé » après le terme du serveur
    server.advance(D_MS + 10_000);
    assert.equal((await demarrerSuppression({ remote: A.remote })).etat.phase, 'gel');
  } finally { Date.now = reel; }
});

// ——— suppression des données de l'appareil ———
test('données locales : seule la base du compte et son entrée de pointeur disparaissent ; fermeture du journal d’abord', async () => {
  const mine = dbName('u-1'), other = dbName('u-2'), local = dbName(null);
  const idb = fakeIdb([mine, other, local, 'base-etrangere']);
  const storage = fakeStorage({ [POINTER_KEY]: JSON.stringify({ [mine]: { db: mine, n: 3, at: 1 }, [other]: { db: other, n: 1, at: 1 } }), 'kotonoha.v1': 'x' });
  const ordre = [];
  const r = await supprimerDonneesLocales({ account: 'u-1', indexedDB: idb, storage, closeJournal: () => ordre.push('ferme') });
  assert.deepEqual(ordre, ['ferme']);
  assert.deepEqual(idb.asked, [mine]);
  assert.deepEqual([...idb.set].sort(), [other, local, 'base-etrangere'].sort());
  assert.deepEqual(r, { base: mine, supprimee: true, pointeur: true, restantes: [] });
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(POINTER_KEY))), [other]);
  assert.equal(storage.getItem('kotonoha.v1'), 'x', 'aucune clé de la V1 n’est touchée');
  // dernier compte : la clé du pointeur disparaît
  await supprimerDonneesLocales({ account: 'u-2', indexedDB: idb, storage });
  assert.equal(storage.getItem(POINTER_KEY), null);
});

test('données locales : refus sans compte ; base bloquée ou en erreur signalée, rien d’autre n’est supprimé', async () => {
  const idb = fakeIdb([dbName(null)]);
  await assert.rejects(supprimerDonneesLocales({ account: null, indexedDB: idb, storage: fakeStorage() }), (e) => e.code === 'compte-requis');
  await assert.rejects(supprimerDonneesLocales({ account: '', indexedDB: idb, storage: fakeStorage() }), (e) => e.code === 'compte-requis');
  assert.deepEqual(idb.asked, [], 'la base sans compte n’est jamais supprimée ici');
  const bloque = fakeIdb([dbName('u-3')], { blocked: true });
  await assert.rejects(supprimerDonneesLocales({ account: 'u-3', indexedDB: bloque, storage: fakeStorage(), delaiMs: 20 }), (e) => e.code === 'base-bloquee' && /onglets/.test(e.message));
  assert.ok(bloque.set.has(dbName('u-3')), 'rien n’est supprimé tant que la base est bloquée');
  await assert.rejects(supprimerDonneesLocales({ account: 'u-3', indexedDB: fakeIdb([dbName('u-3')], { fail: true }), storage: fakeStorage() }), (e) => e.code === 'base-erreur');
});

test('données locales : stockage indisponible ou illisible, la base est quand même supprimée', async () => {
  const idb = fakeIdb([dbName('u-4')]);
  const cassé = { getItem() { throw new Error('bloqué'); }, setItem() { throw new Error('bloqué'); }, removeItem() { throw new Error('bloqué'); } };
  const r = await supprimerDonneesLocales({ account: 'u-4', indexedDB: idb, storage: cassé });
  assert.equal(r.supprimee, true); assert.equal(r.pointeur, false);
  const r2 = await supprimerDonneesLocales({ account: 'u-4', indexedDB: fakeIdb([dbName('u-4')]), storage: fakeStorage({ [POINTER_KEY]: '{pas du json' }) });
  assert.equal(r2.supprimee, true);
});

// ——— compte d'authentification : requête REST (fetch factice) ———
test('supprimerCompteAuth : un POST accounts:delete avec le seul jeton d’identité ; le port n’existe pas sans clé d’API', async () => {
  const { f, calls } = fakeFetch(() => ({ status: 200, json: { kind: 'identitytoolkit#DeleteAccountResponse' } }));
  const remote = mk(f, { apiKey: 'CLE-PUBLIQUE-API' });
  assert.deepEqual(await remote.supprimerCompteAuth(), { deja: false });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, 'https://identitytoolkit.googleapis.com/v1/accounts:delete?key=CLE-PUBLIQUE-API');
  assert.deepEqual(calls[0].body, { idToken: 'JETON-ID' });
  assert.equal(mk(f).supprimerCompteAuth, undefined);
});

test('supprimerCompteAuth : connexion récente requise, compte déjà supprimé, jeton refusé, réseau, service indisponible', async () => {
  const r = (status, message) => mk(fakeFetch(() => ({ status, json: { error: { message } } })).f, { apiKey: 'K'.repeat(25) });
  await assert.rejects(r(400, 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN').supprimerCompteAuth(), (e) => e.code === 'reauth');
  assert.deepEqual(await r(400, 'USER_NOT_FOUND').supprimerCompteAuth(), { deja: true });
  await assert.rejects(r(400, 'INVALID_ID_TOKEN : détail').supprimerCompteAuth(), (e) => e.code === 'auth');
  await assert.rejects(r(401, '').supprimerCompteAuth(), (e) => e.code === 'auth');
  await assert.rejects(r(503, 'UNAVAILABLE').supprimerCompteAuth(), (e) => e.code === 'offline');
  await assert.rejects(r(400, 'AUTRE_ERREUR').supprimerCompteAuth(), (e) => e.code === 'invalid');
  const coupe = mk(fakeFetch(() => new Error('réseau')).f, { apiKey: 'K'.repeat(25) });
  await assert.rejects(coupe.supprimerCompteAuth(), (e) => e.code === 'offline');
  const sansJeton = firestoreRemote({ projectId: 'kotonoha-v2-test', uid: 'abcUID123', getToken: async () => { throw Object.assign(new Error('x'), { code: 'auth' }); }, fetch: fakeFetch(() => ({ status: 200 })).f, apiKey: 'K'.repeat(25) });
  await assert.rejects(sansJeton.supprimerCompteAuth(), (e) => e.code === 'auth');
});

// ——— procédure complète ———
async function compte() {
  const server = fakeServer(), uid = `u${++n}`;
  const A = await device(server, uid), B = await device(server, uid, { skew: 400 });
  const d = A.j.newDocId(); await A.j.revise(d, 'texte');
  await A.sync.cycle(); await B.sync.cycle();
  await A.dem.deletion.demander();
  return { server, uid, A, B };
}

test('terminer : serveur, puis compte d’authentification, puis appareil ; refusé avant T + M', async () => {
  const { server, uid, A, B } = await compte();
  const account = `compte-${uid}`, idb = fakeIdb([dbName(account), dbName(null)]), storage = fakeStorage({ [POINTER_KEY]: JSON.stringify({ [dbName(account)]: { n: 1, at: 1 } }) });
  await assert.rejects(terminer({ remote: A.remote, account, indexedDB: idb, storage }), (e) => e.code === 'suppression-non-ouverte');
  server.advance(D_MS + 60_000);
  await assert.rejects(terminer({ remote: A.remote, account, indexedDB: idb, storage }), (e) => e.code === 'suppression-non-ouverte', 'pendant le gel');
  assert.deepEqual(idb.asked, []); assert.equal(server.admin.authDeleted(uid), false);
  server.advance(M_MS);
  const ordre = [];
  const fermer = () => ordre.push('journal-ferme'), auth = { signOut: async () => { ordre.push('deconnecte'); } };
  const r = await terminer({ remote: A.remote, account, closeJournal: fermer, auth, indexedDB: idb, storage });
  assert.equal(r.done, true); assert.equal(r.etape, 'fini');
  assert.ok(r.supprimes.lots >= 1);
  assert.equal(server.admin.lots(uid).size, 0); assert.equal(server.admin.objs(uid).size, 0);
  assert.ok(server.admin.deletion(uid), 'deletion/{uid} reste');
  assert.equal(server.admin.authDeleted(uid), true);
  assert.deepEqual(ordre, ['deconnecte', 'journal-ferme']);
  assert.deepEqual(idb.asked, [dbName(account)]); assert.ok(idb.set.has(dbName(null)));
  assert.equal(storage.getItem(POINTER_KEY), null);
  // l'autre appareil : jetons révoqués, plus aucun accès
  await assert.rejects(B.remote.getDeletion(), (e) => e.code === 'auth');
});

test('terminer : connexion récente requise → rien de local n’est supprimé ; reprise après reconnexion ; reprise après réponse perdue', async () => {
  const { server, uid, A } = await compte();
  const account = `compte-${uid}`, idb = fakeIdb([dbName(account)]), storage = fakeStorage();
  server.advance(D_MS + M_MS + 60_000);
  server.faults.reauth = true;
  const r1 = await terminer({ remote: A.remote, account, indexedDB: idb, storage });
  assert.equal(r1.done, false); assert.equal(r1.etape, 'authentification'); assert.equal(r1.erreur.code, 'reauth'); assert.match(r1.erreur.message, /Reconnectez-vous/);
  assert.deepEqual(idb.asked, [], 'le compte d’authentification existe encore : on garde les données de l’appareil');
  assert.equal(server.admin.lots(uid).size, 0, 'les documents du serveur, eux, sont déjà supprimés');
  server.faults.reauth = false; server.faults.loseAuthReply = 1; // suppression acceptée, réponse perdue
  const r2 = await terminer({ remote: A.remote, account, indexedDB: idb, storage });
  assert.equal(r2.etape, 'authentification'); assert.equal(r2.erreur.code, 'offline'); assert.equal(server.admin.authDeleted(uid), true);
  assert.deepEqual(idb.asked, []);
  // reprise : le compte n'existe plus, les jetons sont morts ('auth') ; la procédure ne peut plus lire le serveur, l'application
  // propose alors la suppression des données de l'appareil seule (les documents du serveur ont été supprimés avant le compte)
  await assert.rejects(terminer({ remote: A.remote, account, indexedDB: idb, storage }), (e) => e.code === 'auth');
  assert.deepEqual(idb.asked, []);
  const r3 = await supprimerDonneesLocales({ account, indexedDB: idb, storage });
  assert.equal(r3.supprimee, true); assert.deepEqual(idb.asked, [dbName(account)]);
});

test('terminer : sans port supprimerCompteAuth, l’étape est signalée et rien de local n’est supprimé', async () => {
  const { server, uid, A } = await compte();
  server.advance(D_MS + M_MS + 60_000);
  const { supprimerCompteAuth, ...sans } = A.remote;
  const idb = fakeIdb([dbName('x')]);
  const r = await terminer({ remote: sans, account: 'x', indexedDB: idb, storage: fakeStorage() });
  assert.equal(r.etape, 'authentification'); assert.equal(r.erreur.code, 'port-absent'); assert.deepEqual(idb.asked, []);
  assert.equal(server.admin.authDeleted(uid), false);
});

test('terminer : un registre des effacements non vide reste en dernier ; la procédure s’arrête avant le compte d’authentification', async () => {
  const server = fakeServer(), uid = `u${++n}`;
  const A = await device(server, uid);
  const d = A.j.newDocId(), r0 = await A.j.revise(d, 'à effacer');
  await A.sync.cycle(); await A.j.erase([r0.obj.id]); await A.sync.cycle(); await A.er.cycle();
  await A.dem.deletion.demander(); server.advance(D_MS + M_MS + 60_000);
  let echecs = 1;
  const remote = { ...A.remote, purgeDelete: async (c, id) => { if (c === 'obj' && echecs-- > 0) throw Object.assign(new Error('coupure'), { code: 'offline' }); return A.remote.purgeDelete(c, id); } };
  await assert.rejects(terminer({ remote, account: 'a', indexedDB: fakeIdb([dbName('a')]), storage: fakeStorage() }), (e) => e.code === 'offline');
  assert.equal(server.admin.authDeleted(uid), false); assert.ok(server.admin.eraseLots(uid).size >= 1, 'le registre est intact');
  const idb = fakeIdb([dbName('a')]);
  const r = await terminer({ remote: A.remote, account: 'a', indexedDB: idb, storage: fakeStorage() });
  assert.equal(r.done, true); assert.equal(server.admin.eraseLots(uid).size, 0);
});

test('terminer : des lots ou objets qui réapparaissent (écriture concurrente) arrêtent la procédure avant le compte d’authentification', async () => {
  const { server, uid, A } = await compte();
  server.advance(D_MS + M_MS + 60_000);
  const remote = { ...A.remote, listDocIds: async (c) => (c === 'lots' ? ['lot:reste'] : A.remote.listDocIds(c)) };
  const idb = fakeIdb([dbName('x')]);
  const r = await terminer({ remote, account: 'x', indexedDB: idb, storage: fakeStorage() });
  assert.equal(r.done, false); assert.equal(r.etape, 'serveur');
  assert.equal(server.admin.authDeleted(uid), false); assert.deepEqual(idb.asked, []);
});

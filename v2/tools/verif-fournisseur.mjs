// KOTONOHA 2 · vérifications du fournisseur sur le PROJET DE TEST RÉEL (P-11) : V-REG-01, 03, 04
// (mesure), 05 et 07 (partie client), V-AUTH-01 et 02, T-SEC-RULES, puis un essai de synchronisation
// réelle entre deux journaux (T-SYNC, fournisseur réel, sous Node). V-REG-02 (terme de 72 h) se
// constate en phase 2, plus de 73 h après la phase 1. V-REG-06 et V-AUTH-03 se constatent dans la console.
//
// Usage, depuis la racine du dépôt (aucune sortie dans le projet) :
//   node v2/tools/verif-fournisseur.mjs --sortie=<dossier hors projet> [--phase=1|2] [--sync]
// Variables d'environnement (jamais écrites dans un fichier, jamais affichées) :
//   KOTONOHA_V2_PROJET, KOTONOHA_V2_CLE_API,
//   KOTONOHA_V2_A_COURRIEL, KOTONOHA_V2_A_MDP, KOTONOHA_V2_B_COURRIEL, KOTONOHA_V2_B_MDP
// Effets : documents de test créés dans le projet de test (non supprimables par construction : lots
// en création seule) ; un compte temporaire créé puis supprimé (V-AUTH-01, V-AUTH-02).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { firebaseAuth } from '../src/infra/auth.js';
import { firestoreRemote } from '../src/infra/remote-firestore.js';
import { createSync, lotBody } from '../src/infra/sync.js';
import { openJournal } from '../src/app/journal.js';
import { memoryStore } from '../src/infra/store-memory.js';
import { newId } from '../src/core/ids.js';
import { makeObject } from '../src/core/objects.js';

const V1_PROJECT = 'kotonoha-8c959';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const env = (k) => { const v = process.env[k]; if (!v) { console.error(`variable manquante : ${k}`); process.exit(2); } return v; };
const out = arg('sortie'); const phase = arg('phase', '1'); const withSync = process.argv.includes('--sync');
if (!out) { console.error('--sortie=<dossier hors projet> est obligatoire'); process.exit(2); }
const dir = resolve(out);
if (existsSync(join(process.cwd(), '.git')) && dir.toLowerCase().startsWith(process.cwd().toLowerCase())) { console.error('refus : la sortie doit être hors du projet'); process.exit(2); }
const PROJECT = env('KOTONOHA_V2_PROJET'), KEY = env('KOTONOHA_V2_CLE_API');
if (PROJECT === V1_PROJECT) { console.error('refus : projet de la V1 (Q-36 : projet dédié à la V2 seulement)'); process.exit(2); }
mkdirSync(dir, { recursive: true });

const API = 'https://firestore.googleapis.com/v1', DB = `projects/${PROJECT}/databases/(default)/documents`;
const results = [];
const record = (id, name, status, detail = '') => { results.push({ id, name, status, detail, at: new Date().toISOString() }); console.log(`${status.padEnd(10)} ${id} ${name}${detail ? ` — ${detail}` : ''}`); };
async function check(id, name, f) { try { const r = await f(); record(id, name, r === true || r?.ok ? 'réussi' : 'échoué', typeof r === 'object' ? r.detail || '' : ''); } catch (e) { record(id, name, 'impossible', e.message); } }

/** Requête brute, pour les cas que l'adaptateur ne produit pas (écritures interdites). */
async function raw(token, method, path, body) {
  const r = await fetch(`${API}/${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, code: j.error?.status || null, body: j };
}
const commit = (token, writes) => raw(token, 'POST', `${DB}:commit`, { writes });
const refused = (r) => r.status === 403 || r.code === 'PERMISSION_DENIED';
const docOf = (uid, coll, id) => `${DB}/users/${uid}/${coll}/${encodeURIComponent(id)}`;
// Nom d'un document DANS le corps d'une requête `commit` : jamais encodé (un « : » encodé devient « %3A » dans l'identifiant
// créé ; les refus attendus passaient alors pour une mauvaise raison et V-REG-07a échouait à tort).
const nomDoc = (uid, coll, id) => `${DB}/users/${uid}/${coll}/${id}`;
const lotFields = (n, sha, body) => ({ dev: { stringValue: 'dev:verif' }, schema: { integerValue: '1' }, n: { integerValue: String(n) }, sha256: { stringValue: sha }, body: { stringValue: body } });
const ts = [{ fieldPath: 'receivedAt', setToServerValue: 'REQUEST_TIME' }];

async function session(email, password) { const a = firebaseAuth({ apiKey: KEY }); const u = await a.signIn(email, password); return { auth: a, uid: u.uid, token: await a.getToken() }; }

const A = await session(env('KOTONOHA_V2_A_COURRIEL'), env('KOTONOHA_V2_A_MDP'));
const B = await session(env('KOTONOHA_V2_B_COURRIEL'), env('KOTONOHA_V2_B_MDP'));
const remoteA = firestoreRemote({ projectId: PROJECT, uid: A.uid, getToken: () => A.auth.getToken() });
const statePath = join(dir, 'phase1-etat.json');

if (phase === '1') {
  const ops = [{ verif: 1 }]; const { body, sha256 } = await lotBody(ops);
  const lotId = newId('lot');
  await check('V-REG-03', 'horodatage serveur par commit + REQUEST_TIME, accepté par la règle receivedAt == request.time', async () => {
    const r = await remoteA.createLot({ id: lotId, dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    return { ok: Number.isFinite(r.receivedAt), detail: `receivedAt = ${new Date(r.receivedAt).toISOString()}` };
  });
  await check('V-REG-01a', 'recréation d’un lot existant refusée (code observé noté)', async () => {
    const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'lots', lotId), fields: lotFields(1, sha256, body) }, updateTransforms: ts, currentDocument: { exists: false } }]);
    return { ok: r.status >= 400, detail: `HTTP ${r.status} ${r.code}` };
  });
  await check('V-REG-01b', 'modification d’un lot refusée', async () => { const r = await raw(A.token, 'PATCH', `${docOf(A.uid, 'lots', lotId)}?updateMask.fieldPaths=n`, { fields: { n: { integerValue: '2' } } }); return { ok: refused(r), detail: `HTTP ${r.status} ${r.code}` }; });
  await check('V-REG-01c', 'suppression d’un lot refusée', async () => { const r = await raw(A.token, 'DELETE', docOf(A.uid, 'lots', lotId)); return { ok: refused(r), detail: `HTTP ${r.status} ${r.code}` }; });
  await check('V-REG-01d', 'lot avec horodatage fourni par le client refusé', async () => {
    const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'lots', newId('lot')), fields: { ...lotFields(1, sha256, body), receivedAt: { timestampValue: new Date().toISOString() } } }, currentDocument: { exists: false } }]);
    return { ok: refused(r), detail: `HTTP ${r.status} ${r.code}` };
  });
  await check('V-REG-01e', 'lot avec un champ supplémentaire refusé', async () => {
    const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'lots', newId('lot')), fields: { ...lotFields(1, sha256, body), texte: { stringValue: 'libre' } } }, updateTransforms: ts, currentDocument: { exists: false } }]);
    return { ok: refused(r), detail: `HTTP ${r.status} ${r.code}` };
  });
  await check('adaptateur', 'MOD-12 : recréation traduite en « exists »', async () => { try { await remoteA.createLot({ id: lotId, dev: 'dev:verif', schema: 1, n: 1, sha256, body }); return false; } catch (e) { return { ok: e.code === 'exists', detail: e.code }; } });
  await check('T-SEC-RULES-1', 'B ne lit pas un lot de A', async () => { const r = await raw(B.token, 'GET', docOf(A.uid, 'lots', lotId)); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('T-SEC-RULES-2', 'B ne liste pas les lots de A', async () => { const r = await raw(B.token, 'GET', `${DB}/users/${A.uid}/lots?pageSize=1`); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('T-SEC-RULES-3', 'B n’écrit pas chez A', async () => { const r = await commit(B.token, [{ update: { name: nomDoc(A.uid, 'lots', newId('lot')), fields: lotFields(1, sha256, body) }, updateTransforms: ts, currentDocument: { exists: false } }]); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('T-SEC-RULES-4', 'sans jeton : aucun accès', async () => { const r = await fetch(`${API}/${docOf(A.uid, 'lots', lotId)}`); return { ok: r.status === 403 || r.status === 401, detail: `HTTP ${r.status}` }; });
  // Objets et effacement (§19.16), partie vérifiable sans attendre le terme.
  const { obj } = await makeObject('texte de vérification', Date.now());
  await check('B1-obj', 'création d’un objet', async () => { await remoteA.createObj(obj); return true; });
  await check('V-REG-05a', 'suppression d’un objet sans marqueur refusée', async () => { const r = await raw(A.token, 'DELETE', docOf(A.uid, 'obj', obj.id)); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  const eraseId = newId('ku', 'era');
  await check('§19.16a', 'création d’un lot d’effacement (createdAt serveur)', async () => { const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'erase-lot', eraseId), fields: { objIds: { arrayValue: { values: [{ stringValue: obj.id }] } } } }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }]); return { ok: r.status === 200, detail: `HTTP ${r.status} ${r.code || ''}` }; });
  await check('V-REG-07a', 'marqueur erased/ accepté pour un objet listé (opérateur in, get() dans la règle)', async () => { const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'erased', obj.id), fields: { eraseId: { stringValue: eraseId } } }, currentDocument: { exists: false } }]); return { ok: r.status === 200, detail: `HTTP ${r.status} ${r.code || ''}` }; });
  await check('V-REG-07b', 'marqueur refusé pour un objet non listé', async () => { const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'erased', newId('ku', 'obj')), fields: { eraseId: { stringValue: eraseId } } }, currentDocument: { exists: false } }]); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('V-REG-05b', 'suppression d’un objet marqué refusée avant T + M', async () => { const r = await raw(A.token, 'DELETE', docOf(A.uid, 'obj', obj.id)); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('V-REG-02a', 'demande de suppression du compte, puis annulation avant le terme', async () => {
    const c = await commit(A.token, [{ update: { name: `${DB}/deletion/${A.uid}`, fields: {} }, updateTransforms: [{ fieldPath: 'requestedAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }]);
    const d = await raw(A.token, 'DELETE', `${DB}/deletion/${A.uid}`);
    return { ok: c.status === 200 && d.status === 200, detail: `création ${c.status}, annulation ${d.status}` };
  });
  // V-REG-04 : écritures concurrentes de deux sessions ; écart entre horodatage et première visibilité.
  await check('V-REG-04', 'mesure : retard de visibilité des écritures concurrentes', async () => {
    const A2 = await session(env('KOTONOHA_V2_A_COURRIEL'), env('KOTONOHA_V2_A_MDP'));
    const r2 = firestoreRemote({ projectId: PROJECT, uid: A.uid, getToken: () => A2.auth.getToken() });
    const t0 = Date.now(), seen = new Map(), mine = [];
    const writes = Array.from({ length: 20 }, (_, i) => (i % 2 ? r2 : remoteA).createLot({ id: newId('lot'), dev: 'dev:verif', schema: 1, n: 1, sha256, body }).then((x) => mine.push(x.receivedAt)));
    const poll = (async () => { while (Date.now() - t0 < 20_000 && seen.size < 20) { for (const l of await remoteA.listLots({ since: t0 - 5000 })) if (!seen.has(l.id) && l.receivedAt >= t0 - 1000) seen.set(l.id, Date.now() - l.receivedAt); } })();
    await Promise.all(writes); await poll;
    const lags = [...seen.values()];
    return { ok: true, detail: `${seen.size}/20 vus ; retard de visibilité max ${Math.max(...lags)} ms, médian ${lags.sort((a, b) => a - b)[lags.length >> 1]} ms (horloges locale et serveur mêlées)` };
  });
  // V-AUTH-01 et V-AUTH-02 sur un compte temporaire, supprimé à la fin.
  await check('V-AUTH-01', 'mot de passe de 14 caractères refusé PAR LE SERVEUR', async () => {
    const email = `kotonoha-verif-${randomBytes(6).toString('hex')}@example.com`;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'a'.repeat(14), returnSecureToken: true }) });
    const j = await r.json();
    if (r.ok) { await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: j.idToken }) }); return { ok: false, detail: 'accepté : politique de mot de passe non configurée' }; }
    return { ok: true, detail: j.error?.message };
  });
  await check('V-AUTH-02', 'changement de mot de passe : les autres sessions perdent leur jeton de renouvellement', async () => {
    const id = (m, body) => fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${m}?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
    const refresh = (t) => fetch(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t }).toString() });
    const email = `kotonoha-verif-${randomBytes(6).toString('hex')}@example.com`, p1 = randomBytes(18).toString('base64url'), p2 = randomBytes(18).toString('base64url');
    const s1 = await id('signUp', { email, password: p1, returnSecureToken: true });
    const s2 = await id('signInWithPassword', { email, password: p1, returnSecureToken: true }); // seconde « session »
    const before = (await refresh(s2.refreshToken)).ok;
    const up = await id('update', { idToken: s1.idToken, password: p2, returnSecureToken: true });
    const after = await refresh(s2.refreshToken);
    const code = after.ok ? 'accepté' : (await after.json()).error?.message;
    await id('delete', { idToken: up.idToken });
    return { ok: before && !after.ok, detail: `avant : ${before ? 'accepté' : 'refusé'} ; après : ${code}` };
  });
  writeFileSync(statePath, JSON.stringify({ at: new Date().toISOString(), uid: A.uid, obj: obj.id, eraseId }, null, 1));
}

if (phase === '2') {
  const st = JSON.parse(readFileSync(statePath, 'utf8'));
  const age = (Date.now() - Date.parse(st.at)) / 3600_000;
  if (age < 73) { console.error(`phase 2 trop tôt : ${age.toFixed(1)} h depuis la phase 1 (il faut 73 h)`); process.exit(2); }
  await check('V-REG-02b', 'après T + M : suppression de l’objet marqué permise', async () => { const r = await raw(A.token, 'DELETE', docOf(A.uid, 'obj', st.obj)); return { ok: r.status === 200, detail: `HTTP ${r.status}` }; });
  await check('V-REG-02c', 'après T : annulation de l’effacement refusée', async () => { const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'unerase', st.eraseId), fields: {} }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }]); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
  await check('V-REG-02d', 'objet effacé non recréable', async () => { const { obj } = await makeObject('x', Date.now()); const r = await commit(A.token, [{ update: { name: nomDoc(A.uid, 'obj', st.obj), fields: { salt: { stringValue: obj.salt }, content: { stringValue: 'x' }, h: { stringValue: obj.h } } }, updateTransforms: ts, currentDocument: { exists: false } }]); return { ok: refused(r), detail: `HTTP ${r.status}` }; });
}

if (withSync) {
  // Synchronisation réelle entre deux journaux du compte A (deux « appareils » sous Node).
  await check('T-SYNC-réel', 'deux journaux, hors ligne puis reconnectés : mêmes opérations, même empreinte', async () => {
    const mk = async () => { const j = await openJournal({ store: memoryStore() }); return { j, s: createSync({ journal: j, remote: remoteA }) }; };
    const x = await mk(), y = await mk();
    await x.s.cycle(); await y.s.cycle();
    for (let i = 0; i < 5; i++) await x.j.record('answer', `kc:item:verif-${i}`, { ok: true });
    await y.j.revise(y.j.newDocId(), 'texte réel synchronisé');
    await x.s.cycle(); await y.s.cycle(); await x.s.cycle();
    const ids = (j) => j.ops.map((o) => o.op).sort().join();
    return { ok: ids(x.j) === ids(y.j) && x.j.hash === y.j.hash && x.s.state === 'a-jour', detail: `${x.j.ops.length} opérations ; états ${x.s.state}/${y.s.state} ; anomalies ${x.s.anomalies.length + y.s.anomalies.length}` };
  });
}

writeFileSync(join(dir, `verif-fournisseur-phase${phase}.json`), JSON.stringify({ projet: PROJECT, phase, results }, null, 1));
console.log(`\nrapport : ${join(dir, `verif-fournisseur-phase${phase}.json`)}`);
console.log('À constater dans la console (non automatisable) : V-REG-06 (récupération à un instant donné désactivée, aucune sauvegarde planifiée), V-AUTH-03 (région des données d’authentification).');

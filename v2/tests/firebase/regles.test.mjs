// KOTONOHA 2 · tests des RÈGLES FIRESTORE et de l'ADAPTATEUR REST contre un fournisseur RÉEL ou son émulateur.
// Exécutés sur l'ÉMULATEUR le 2026-11-19 (preuves/20261119-emulateur/) ; JAMAIS sur un projet réel : P-11 n'existe pas.
// Un test sur émulateur ne valide pas les règles en conditions réelles. Relance : node v2/tools/emulateur-firebase.mjs
//
// Sans KX_FIREBASE_TEST, tout le fichier est SAUTÉ (motif affiché). Voir v2/tests/firebase/LISEZMOI.md.
//   KX_FIREBASE_TEST=emulateur   émulateur Firestore (FIRESTORE_EMULATOR_HOST, défaut 127.0.0.1:8080 ; KX_FIREBASE_PROJET, défaut demo-kotonoha-v2)
//   KX_FIREBASE_TEST=projet      projet de test dédié à la V2 (mêmes variables que tools/verif-fournisseur.mjs)
// Commande, depuis la racine du dépôt :  node --test v2/tests/firebase/
//
// Limite de l'émulateur : `request.time` est l'heure de la machine ; les termes de 72 h et la marge M ne se simulent pas.
// Ces cas sont sautés avec leur motif ; ils relèvent de tools/verif-fournisseur.mjs --phase=2 (73 h réelles).
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { firestoreRemote } from '../../src/infra/remote-firestore.js';
import { firebaseAuth } from '../../src/infra/auth.js';
import { lotBody } from '../../src/infra/sync.js';
import { newId } from '../../src/core/ids.js';
import { makeObject } from '../../src/core/objects.js';

const MODE = process.env.KX_FIREBASE_TEST || '';
const SKIP = MODE === 'emulateur' || MODE === 'projet' ? false : 'KX_FIREBASE_TEST non définie (valeurs : emulateur, projet) : aucun fournisseur n’est contacté';
const EMU = MODE === 'emulateur', PROJ = MODE === 'projet';
const V1_PROJECT = 'kotonoha-8c959';
const seulementProjet = EMU ? 'émulateur : non représentatif (politique de mot de passe, comptes, délais) ; à constater sur le projet de test' : false;
const horloge = 'l’émulateur et le projet ne permettent pas d’avancer l’heure : exige 73 h réelles (tools/verif-fournisseur.mjs --phase=2)';

const HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const PROJECT = EMU ? (process.env.KX_FIREBASE_PROJET || 'demo-kotonoha-v2') : (process.env.KOTONOHA_V2_PROJET || '');
const API = 'https://firestore.googleapis.com/v1';
const DB = `projects/${PROJECT}/databases/(default)/documents`;

/** `fetch` dirigé vers l'émulateur (même chemin REST, autre hôte) ; inchangé pour le projet réel. */
const realFetch = globalThis.fetch.bind(globalThis);
const f = EMU ? (url, init) => realFetch(String(url).replace(API, `http://${HOST}/v1`), init) : realFetch;
/** Jeton d'identité NON signé accepté par l'émulateur (même principe que @firebase/rules-unit-testing). */
const fauxJeton = (uid) => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'none', typ: 'JWT' })}.${b({ user_id: uid, sub: uid, aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, iat: 1, exp: 4_000_000_000, firebase: { sign_in_provider: 'password' } })}.`; };

/** Deux comptes distincts A et B : `{uid, token, remote}`. */
const acteurs = {};
async function ouvrirActeurs() {
  if (EMU) {
    for (const r of ['A', 'B']) { const uid = `kx${r}${randomBytes(6).toString('hex')}`; acteurs[r] = { uid, token: fauxJeton(uid), remote: null }; }
  } else {
    const env = (k) => { const v = process.env[k]; if (!v) throw new Error(`variable manquante : ${k}`); return v; };
    const key = env('KOTONOHA_V2_CLE_API');
    for (const [r, m, p] of [['A', 'KOTONOHA_V2_A_COURRIEL', 'KOTONOHA_V2_A_MDP'], ['B', 'KOTONOHA_V2_B_COURRIEL', 'KOTONOHA_V2_B_MDP']]) {
      const auth = firebaseAuth({ apiKey: key, fetch: realFetch }); const u = await auth.signIn(env(m), env(p));
      acteurs[r] = { uid: u.uid, auth, get token() { return this._t; }, _t: await auth.getToken(), remote: null };
    }
  }
  for (const a of Object.values(acteurs)) a.remote = firestoreRemote({ projectId: PROJECT, uid: a.uid, getToken: async () => (a.auth ? a.auth.getToken() : a.token), fetch: f, apiKey: process.env.KOTONOHA_V2_CLE_API || 'CLE-PUBLIQUE-API-FICTIVE-12345' });
}

/** Requête brute, pour les écritures que l'adaptateur ne produit jamais. */
async function raw(a, method, path, body) {
  const token = a.auth ? await a.auth.getToken() : a.token;
  const r = await f(`${API}/${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, code: j.error?.status || null, body: j };
}
const commit = (a, writes) => raw(a, 'POST', `${DB}:commit`, { writes });
const refuse = (r) => r.status === 403 || r.code === 'PERMISSION_DENIED';
// Nom de ressource BRUT (corps d'un commit) ; docUrl : le même document dans un chemin d'URL (identifiant encodé).
const docOf = (uid, coll, id) => `${DB}/users/${uid}/${coll}/${id}`;
const docUrl = (uid, coll, id) => `${DB}/users/${uid}/${coll}/${encodeURIComponent(id)}`;
const ts = (champ) => [{ fieldPath: champ, setToServerValue: 'REQUEST_TIME' }];
const str = (v) => ({ stringValue: v });
const liste = (ids) => ({ arrayValue: { values: ids.map(str) } });
const lotChamps = (sha, body) => ({ dev: str('dev:verif'), schema: { integerValue: '1' }, n: { integerValue: '1' }, sha256: str(sha), body: str(body) });
/** Création d'un document de registre par commit, comme le fait l'adaptateur, avec horodatage serveur facultatif. */
const creer = (a, coll, id, fields, stamp) => commit(a, [{ update: { name: docOf(a.uid, coll, id), fields }, ...(stamp ? { updateTransforms: ts(stamp) } : {}), currentDocument: { exists: false } }]);
const ok = (r) => r.status === 200;
const nouvelObjet = async () => (await makeObject(`texte de vérification ${randomBytes(4).toString('hex')}`, Date.now())).obj;

describe(`règles Firestore et adaptateur REST (${MODE || 'sauté'})`, { skip: SKIP }, () => {
  before(async () => {
    if (!PROJECT) throw new Error('KOTONOHA_V2_PROJET (ou KX_FIREBASE_PROJET) est requis');
    if (PROJECT === V1_PROJECT) throw new Error('refus : projet de la V1 (Q-36 : projet dédié à la V2 seulement)');
    if (EMU) {
      const regles = readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8');
      const put = await realFetch(`http://${HOST}/emulator/v1/projects/${PROJECT}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: regles }] } }) });
      assert.equal(put.status, 200, `l’émulateur n’a pas accepté les règles (HTTP ${put.status}) : compilation à relire`);
      await realFetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
    }
    await ouvrirActeurs();
  });

  // ——— lots : création seule (V-REG-01, V-REG-03) ———
  test('V-REG-03 · horodatage serveur par commit + REQUEST_TIME, accepté par la règle receivedAt == request.time', async () => {
    const { body, sha256 } = await lotBody([{ verif: 1 }]);
    const r = await acteurs.A.remote.createLot({ id: newId('lot'), dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    assert.ok(Number.isFinite(r.receivedAt));
  });

  test('V-REG-01 · lot : recréation, modification, suppression, horodatage fourni, champ en trop : tout est refusé', async () => {
    const { body, sha256 } = await lotBody([{ verif: 2 }]);
    const id = newId('lot'), A = acteurs.A;
    await A.remote.createLot({ id, dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    await assert.rejects(A.remote.createLot({ id, dev: 'dev:verif', schema: 1, n: 1, sha256, body }), (e) => e.code === 'exists', 'recréation traduite en « exists » par l’adaptateur');
    const patch = await raw(A, 'PATCH', `${docUrl(A.uid, 'lots', id)}?updateMask.fieldPaths=n`, { fields: { n: { integerValue: '2' } } });
    assert.ok(refuse(patch), `modification : HTTP ${patch.status} ${patch.code}`);
    assert.ok(refuse(await raw(A, 'DELETE', docUrl(A.uid, 'lots', id))), 'suppression refusée avant le terme de suppression du compte');
    const client = await commit(A, [{ update: { name: docOf(A.uid, 'lots', newId('lot')), fields: { ...lotChamps(sha256, body), receivedAt: { timestampValue: new Date().toISOString() } } }, currentDocument: { exists: false } }]);
    assert.ok(refuse(client), 'receivedAt fourni par le client');
    const trop = await commit(A, [{ update: { name: docOf(A.uid, 'lots', newId('lot')), fields: { ...lotChamps(sha256, body), texte: str('libre') } }, updateTransforms: ts('receivedAt'), currentDocument: { exists: false } }]);
    assert.ok(refuse(trop), 'champ supplémentaire');
  });

  // ——— isolement des comptes (T-SEC-RULES) ———
  test('T-SEC-RULES · B ne lit, ne liste ni n’écrit chez A ; sans jeton, aucun accès', async () => {
    const { body, sha256 } = await lotBody([{ verif: 3 }]);
    const id = newId('lot'), A = acteurs.A, B = acteurs.B;
    await A.remote.createLot({ id, dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    assert.ok(refuse(await raw(B, 'GET', docUrl(A.uid, 'lots', id))), 'lecture');
    assert.ok(refuse(await raw(B, 'GET', `${DB}/users/${A.uid}/lots?pageSize=1`)), 'liste');
    const ecriture = await commit(B, [{ update: { name: docOf(A.uid, 'lots', newId('lot')), fields: lotChamps(sha256, body) }, updateTransforms: ts('receivedAt'), currentDocument: { exists: false } }]);
    assert.ok(refuse(ecriture), 'écriture chez A');
    const anonyme = await f(`${API}/${docUrl(A.uid, 'lots', id)}`);
    assert.ok([401, 403].includes(anonyme.status), `sans jeton : HTTP ${anonyme.status}`);
    for (const coll of ['erase-lot', 'erased', 'unerase', 'obj']) assert.ok(refuse(await raw(B, 'GET', `${DB}/users/${A.uid}/${coll}?pageSize=1`)), `liste de ${coll} chez A`);
  });

  // ——— objets et registre des effacements (V-REG-05, V-REG-07) ———
  test('V-REG-05 · suppression d’un objet : refusée sans marqueur, refusée avant T + M avec marqueur ; un autre compte ne supprime rien', async () => {
    const A = acteurs.A, B = acteurs.B, obj = await nouvelObjet(), era = newId('ku', 'era');
    await A.remote.createObj(obj);
    assert.ok(refuse(await raw(A, 'DELETE', docUrl(A.uid, 'obj', obj.id))), 'sans marqueur');
    await A.remote.createEraseLot({ id: era, objIds: [obj.id] });
    await A.remote.createErased(obj.id, era);
    assert.ok(refuse(await raw(A, 'DELETE', docUrl(A.uid, 'obj', obj.id))), 'avec marqueur, avant T + M');
    assert.ok(refuse(await raw(B, 'DELETE', docUrl(A.uid, 'obj', obj.id))), 'autre compte');
    assert.ok(await A.remote.getObj(obj.id), 'l’objet est toujours là');
  });

  test('V-REG-07 · marqueur erased/ : accepté pour un objet listé, refusé pour un objet non listé ou un lot inconnu', async () => {
    const A = acteurs.A, obj = await nouvelObjet(), autre = await nouvelObjet(), era = newId('ku', 'era');
    const lot = await A.remote.createEraseLot({ id: era, objIds: [obj.id] });
    assert.ok(Number.isFinite(lot.createdAt), 'createdAt posé par le serveur');
    await A.remote.createErased(obj.id, era);
    await assert.rejects(A.remote.createErased(autre.id, era), (e) => e.code === 'denied', 'objet non listé (opérateur in)');
    await assert.rejects(A.remote.createErased(autre.id, newId('ku', 'era')), (e) => e.code === 'denied', 'lot inconnu');
    assert.deepEqual((await A.remote.getErased(obj.id)).eraseId, era);
  });

  test('V-REG-07 · unerase/ : accepté avant T ; ensuite plus de lot, plus de marqueur ; remplacement du marqueur permis ; objet recréable', async () => {
    const A = acteurs.A, obj = await nouvelObjet(), e1 = newId('ku', 'era'), e2 = newId('ku', 'era');
    await A.remote.createObj(obj);
    await A.remote.createEraseLot({ id: e1, objIds: [obj.id] });
    await A.remote.createErased(obj.id, e1);
    await assert.rejects(A.remote.createObj(obj), (e) => e.code === 'exists' || e.code === 'denied', 'objet marqué : recréation refusée');
    const u = await A.remote.createUnerase(e1);
    assert.ok(Number.isFinite(u.createdAt));
    assert.ok((await A.remote.listUnerase()).includes(e1));
    await A.remote.createEraseLot({ id: e2, objIds: [obj.id] });
    await A.remote.replaceErased(obj.id, e2);
    assert.equal((await A.remote.getErased(obj.id)).eraseId, e2);
    await assert.rejects(A.remote.createEraseLot({ id: e1, objIds: [obj.id] }), (e) => e.code === 'denied' || e.code === 'exists', 'lot d’un effacement annulé');
    await assert.rejects(A.remote.replaceErased(obj.id, e2), (e) => e.code === 'denied', 'e2 non annulé : pas de second remplacement');
  });

  test('V-REG-07 · unerase/ avant le lot : le lot ne peut plus être créé', async () => {
    const A = acteurs.A, obj = await nouvelObjet(), era = newId('ku', 'era');
    await A.remote.createUnerase(era);
    await assert.rejects(A.remote.createEraseLot({ id: era, objIds: [obj.id] }), (e) => e.code === 'denied');
  });

  test('V-REG-07 · lot d’effacement : liste de 0 ou de plus de 1 000 objets, champ en trop, createdAt fourni : refusés', async () => {
    const A = acteurs.A, ids = Array.from({ length: 1001 }, () => newId('ku', 'obj'));
    assert.ok(refuse(await creer(A, 'erase-lot', newId('ku', 'era'), { objIds: liste([]) }, 'createdAt')), 'liste vide');
    assert.ok(refuse(await creer(A, 'erase-lot', newId('ku', 'era'), { objIds: liste(ids) }, 'createdAt')), '1 001 objets');
    assert.ok(refuse(await creer(A, 'erase-lot', newId('ku', 'era'), { objIds: liste([newId('ku', 'obj')]), extra: str('x') }, 'createdAt')), 'champ en trop');
    assert.ok(refuse(await creer(A, 'erase-lot', newId('ku', 'era'), { objIds: liste([newId('ku', 'obj')]), createdAt: { timestampValue: new Date().toISOString() } }, null)), 'createdAt du client');
    assert.ok(refuse(await raw(A, 'PATCH', `${docUrl(A.uid, 'erase-lot', newId('ku', 'era'))}`, { fields: { objIds: liste([newId('ku', 'obj')]) } })), 'création sans transformation serveur');
  });

  // ——— cas d'autorisation complémentaires (PH-1, émulateur) : chacun a son contrôle positif ———
  test('T-SEC-RULES · sans jeton : écriture et lecture refusées partout ; A lit son propre lot (contrôle positif)', async () => {
    const { body, sha256 } = await lotBody([{ verif: 4 }]);
    const id = newId('lot'), A = acteurs.A;
    await A.remote.createLot({ id, dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    const propre = await raw(A, 'GET', docUrl(A.uid, 'lots', id));
    assert.equal(propre.status, 200, 'A lit son propre lot');
    const nu = await f(`${API}/${DB}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: docOf(A.uid, 'lots', newId('lot')), fields: lotChamps(sha256, body) }, updateTransforms: ts('receivedAt'), currentDocument: { exists: false } }] }) });
    assert.ok([401, 403].includes(nu.status), `écriture sans jeton : HTTP ${nu.status}`);
    const liste0 = await f(`${API}/${DB}/users/${A.uid}/lots?pageSize=1`);
    assert.ok([401, 403].includes(liste0.status), `liste sans jeton : HTTP ${liste0.status}`);
    const racine = await raw(A, 'GET', `${DB}/users`);
    assert.ok(refuse(racine) || racine.status === 404, `liste de la racine users : HTTP ${racine.status}`);
  });

  test('T-SEC-RULES · hors schéma : collection inconnue, identifiant de lot mal formé, objet avec champ en trop ou receivedAt du client, sha256 non hexadécimal', async () => {
    const A = acteurs.A, { body, sha256 } = await lotBody([{ verif: 5 }]);
    const inconnue = await commit(A, [{ update: { name: docOf(A.uid, 'divers', 'x'), fields: { a: str('b') } }, currentDocument: { exists: false } }]);
    assert.ok(refuse(inconnue), 'collection hors schéma');
    const horsUsers = await commit(A, [{ update: { name: `${DB}/autre/${A.uid}`, fields: { a: str('b') } }, currentDocument: { exists: false } }]);
    assert.ok(refuse(horsUsers), 'document hors de users/ et de deletion/');
    const mal = await commit(A, [{ update: { name: docOf(A.uid, 'lots', 'lot:pas-un-uuid'), fields: lotChamps(sha256, body) }, updateTransforms: ts('receivedAt'), currentDocument: { exists: false } }]);
    assert.ok(refuse(mal), 'identifiant de lot mal formé');
    const nonHex = await commit(A, [{ update: { name: docOf(A.uid, 'lots', newId('lot')), fields: lotChamps('z'.repeat(64), body) }, updateTransforms: ts('receivedAt'), currentDocument: { exists: false } }]);
    assert.ok(refuse(nonHex), 'sha256 non hexadécimal');
    const obj = await nouvelObjet(), brut = { salt: str(obj.salt), content: str(obj.content), h: str(obj.h) };
    const bon = await creer(A, 'obj', obj.id, brut, 'receivedAt');
    assert.ok(ok(bon), `contrôle positif : objet bien formé accepté (HTTP ${bon.status} ${bon.code})`);
    const o2 = await nouvelObjet();
    assert.ok(refuse(await creer(A, 'obj', o2.id, { salt: str(o2.salt), content: str(o2.content), h: str(o2.h), extra: str('x') }, 'receivedAt')), 'objet : champ en trop');
    assert.ok(refuse(await creer(A, 'obj', o2.id, { salt: str(o2.salt), content: str(o2.content), h: str(o2.h), receivedAt: { timestampValue: new Date().toISOString() } }, null)), 'objet : receivedAt du client');
  });

  test('T-SEC-RULES · deletion/{uid} : lecture par un autre compte refusée, création pour le compte d’un autre refusée ; confidentialité des objets (B ne lit pas l’objet de A)', async () => {
    const A = acteurs.A, B = acteurs.B;
    assert.ok(refuse(await commit(B, [{ update: { name: `${DB}/deletion/${A.uid}`, fields: {} }, updateTransforms: ts('requestedAt'), currentDocument: { exists: false } }])), 'B demande la suppression du compte de A');
    assert.ok(refuse(await raw(B, 'GET', `${DB}/deletion/${A.uid}`)), 'B lit deletion/A');
    const obj = await nouvelObjet();
    await A.remote.createObj(obj);
    assert.ok(await A.remote.getObj(obj.id), 'A lit son objet (contrôle positif)');
    assert.ok(refuse(await raw(B, 'GET', docUrl(A.uid, 'obj', obj.id))), 'B lit l’objet de A');
    assert.ok(refuse(await raw(B, 'GET', docUrl(A.uid, 'erased', obj.id))), 'B lit le marqueur de A');
  });

  // ——— suppression différée du compte (V-REG-02, partie sans attente) ———
  test('V-REG-02a · deletion/{uid} : création avec requestedAt serveur, refus de l’heure du client, de la modification, annulation avant le terme', { skip: PROJ ? 'projet : ce cas consomme la demande d’un compte ; couvert par tools/verif-fournisseur.mjs (V-REG-02a)' : false }, async () => {
    const uid = `kxC${randomBytes(6).toString('hex')}`, a = { uid, token: fauxJeton(uid) };
    const nom = `${DB}/deletion/${a.uid}`;
    const client = await commit(a, [{ update: { name: nom, fields: { requestedAt: { timestampValue: new Date().toISOString() } } }, currentDocument: { exists: false } }]);
    assert.ok(refuse(client), 'requestedAt fourni par le client');
    const cree = await commit(a, [{ update: { name: nom, fields: {} }, updateTransforms: ts('requestedAt'), currentDocument: { exists: false } }]);
    assert.ok(ok(cree), `création : HTTP ${cree.status}`);
    const maj = await raw(a, 'PATCH', `${nom}?updateMask.fieldPaths=requestedAt`, { fields: { requestedAt: { timestampValue: new Date().toISOString() } } });
    assert.ok(refuse(maj), 'update refusé');
    assert.ok(refuse(await raw(acteurs.B, 'DELETE', nom)), 'un autre compte ne peut pas annuler');
    const annule = await raw(a, 'DELETE', nom);
    assert.ok(ok(annule), `annulation avant le terme : HTTP ${annule.status}`);
  });

  test('V-REG-02b à d · après T : annulation de la suppression et de l’effacement refusées ; après T + M : suppressions permises', { skip: horloge }, () => {});
  test('V-REG-05 (limites) · nombre d’appels get()/exists() par écriture groupée, 500 écritures par commit, repli unitaire', { skip: 'mesure à constater, sans assertion possible ici : tools/verif-fournisseur.mjs (V-REG-05, V-REG-07 partie client)' }, () => {});
  test('V-REG-04 · ordre de visibilité des écritures concurrentes (recouvrement de lecture)', { skip: 'mesure sur le service réel seulement : tools/verif-fournisseur.mjs (V-REG-04)' }, () => {});
  test('V-REG-06 · sauvegardes du fournisseur : récupération à un instant donné, délais de purge', { skip: 'se constate dans la console du projet, non automatisable' }, () => {});

  // ——— authentification (V-AUTH) : projet réel seulement ———
  test('V-AUTH-01 · un mot de passe de 14 caractères est refusé PAR LE SERVEUR', { skip: seulementProjet }, async () => {
    const key = process.env.KOTONOHA_V2_CLE_API;
    const email = `kotonoha-verif-${randomBytes(6).toString('hex')}@example.com`;
    const r = await realFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'a'.repeat(14), returnSecureToken: true }) });
    const j = await r.json();
    if (r.ok) { await realFetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: j.idToken }) }); assert.fail('compte créé avec 14 caractères : politique du serveur non appliquée (D-108)'); }
    assert.ok(j.error?.message, 'refus avec un message');
  });

  test('V-AUTH-02 · changement de mot de passe : les autres sessions perdent leur jeton ; suppression du compte par le port supprimerCompteAuth', { skip: seulementProjet }, async () => {
    const key = process.env.KOTONOHA_V2_CLE_API, id = (m, body) => realFetch(`https://identitytoolkit.googleapis.com/v1/accounts:${m}?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
    const refresh = (t) => realFetch(`https://securetoken.googleapis.com/v1/token?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t }).toString() });
    const email = `kotonoha-verif-${randomBytes(6).toString('hex')}@example.com`, p1 = randomBytes(18).toString('base64url'), p2 = randomBytes(18).toString('base64url');
    const s1 = await id('signUp', { email, password: p1, returnSecureToken: true }), s2 = await id('signInWithPassword', { email, password: p1, returnSecureToken: true });
    assert.ok((await refresh(s2.refreshToken)).ok, 'avant : jeton de la seconde session accepté');
    const up = await id('update', { idToken: s1.idToken, password: p2, returnSecureToken: true });
    assert.equal((await refresh(s2.refreshToken)).ok, false, 'après : jeton de la seconde session refusé');
    // suppression du compte par le port de l'application (connexion récente : on vient de changer le mot de passe)
    const remote = firestoreRemote({ projectId: PROJECT, uid: s1.localId, getToken: async () => up.idToken, fetch: f, apiKey: key });
    assert.deepEqual(await remote.supprimerCompteAuth(), { deja: false });
    const second = await remote.supprimerCompteAuth().catch((e) => ({ code: e.code }));
    assert.ok(second.deja === true || second.code === 'auth', 'second appel : compte absent (succès) ou jeton révoqué (auth)');
  });

  test('V-AUTH-03 · région des données d’authentification', { skip: 'se constate dans la console du projet, non automatisable' }, () => {});
});

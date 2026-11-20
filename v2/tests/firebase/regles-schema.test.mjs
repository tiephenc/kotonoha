// KOTONOHA 2 · règles Firestore RÉELLES (délais de 72 h et de 1 h inchangés) sur l'ÉMULATEUR LOCAL : confidentialité entre comptes sur
// TOUTES les collections, refus de tout ce qui sort du schéma, champs en trop ou manquants, types, formats d'identifiants, tailles.
// Ce n'est ni le service réel (aucun projet réel n'existe : P-11) ni un faux serveur : c'est l'émulateur Firestore, avec le fichier
// v2/firebase/firestore.rules tel quel. Projet de démonstration propre à ce fichier : `demo-kotonoha-v2-schema`.
// Relance : node v2/tools/emulateur-firebase.mjs   (ou KX_FIREBASE_TEST=emulateur node --test v2/tests/firebase/regles-schema.test.mjs)
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { SKIP, contexte, lireRegles, str, entier, liste, hexa, horodatageClient } from './aide-emulateur.mjs';

const X = contexte('demo-kotonoha-v2-schema', lireRegles());
const { creer, creerRacine, commit, raw, docOf, docUrl, ts, lire, lister, supprimer, refuse, ok, champsLot, champsObj, idLot, idObj, idEra, DB } = X;
let A, B;

describe('règles réelles sur émulateur : confidentialité, schéma, formats, tailles', { skip: SKIP }, () => {
  before(async () => { await X.preparer(); A = X.compte('A'); B = X.compte('B'); });

  // ——— confidentialité entre comptes, collection par collection ———
  test('confidentialité · A écrit et lit ses documents (contrôle positif) ; B ne lit, ne liste, ne crée, ne modifie et ne supprime rien chez A, sur les 5 collections', async () => {
    const lot = idLot(), obj = idObj(), era = idEra(), objUn = idObj(), era2 = idEra();
    assert.ok(ok(await creer(A, 'lots', lot, champsLot(), 'receivedAt')), 'lot de A');
    assert.ok(ok(await creer(A, 'obj', obj, champsObj(), 'receivedAt')), 'objet de A');
    assert.ok(ok(await creer(A, 'erase-lot', era, { objIds: liste([obj]) }, 'createdAt')), 'lot d’effacement de A');
    assert.ok(ok(await creer(A, 'erased', obj, { eraseId: str(era) })), 'marqueur de A');
    assert.ok(ok(await creer(A, 'unerase', era2, {}, 'createdAt')), 'annulation de A');
    const docs = [['lots', lot], ['obj', obj], ['erase-lot', era], ['erased', obj], ['unerase', era2]];
    for (const [coll, id] of docs) {
      assert.equal((await lire(A, A.uid, coll, id)).status, 200, `A lit ${coll}`);
      assert.equal((await lister(A, A.uid, coll)).status, 200, `A liste ${coll}`);
      assert.ok(refuse(await lire(B, A.uid, coll, id)), `B lit ${coll} de A`);
      assert.ok(refuse(await lister(B, A.uid, coll)), `B liste ${coll} de A`);
      assert.ok(refuse(await supprimer(B, A.uid, coll, id)), `B supprime ${coll} de A`);
      assert.ok(refuse(await raw(B, 'PATCH', `${docUrl(A.uid, coll, id)}`, { fields: { x: str('y') } })), `B modifie ${coll} de A`);
      assert.ok(refuse(await raw(null, 'GET', docUrl(A.uid, coll, id))) || (await raw(null, 'GET', docUrl(A.uid, coll, id))).status === 401, `sans jeton, ${coll}`);
    }
    // B crée, chez A, des documents PAR AILLEURS VALIDES (même forme que ceux que A vient de créer) : refusés pour l'identité seule.
    assert.ok(refuse(await creer({ ...B, uid: A.uid }, 'lots', idLot(), champsLot(), 'receivedAt')), 'B crée un lot chez A');
    assert.ok(refuse(await creer({ ...B, uid: A.uid }, 'obj', idObj(), champsObj(), 'receivedAt')), 'B crée un objet chez A');
    assert.ok(refuse(await creer({ ...B, uid: A.uid }, 'erase-lot', idEra(), { objIds: liste([obj]) }, 'createdAt')), 'B crée un lot d’effacement chez A');
    assert.ok(refuse(await creer({ ...B, uid: A.uid }, 'erased', objUn, { eraseId: str(era) })), 'B crée un marqueur chez A');
    assert.ok(refuse(await creer({ ...B, uid: A.uid }, 'unerase', idEra(), {}, 'createdAt')), 'B crée une annulation chez A');
    // et les mêmes créations, faites par A lui-même, passent : le refus ne tient donc qu'à l'identité.
    assert.ok(ok(await creer(A, 'obj', objUn, champsObj(), 'receivedAt')), 'contrôle positif : A crée l’objet');
    assert.ok(ok(await creer(A, 'erased', objUn, { eraseId: str(era) })) === false, 'objUn n’est pas dans le lot : refusé aussi pour A (lotLists)');
  });

  test('confidentialité · deletion/ : B ne lit, ne crée, ne supprime ni ne liste celui de A ; personne ne liste la collection', async () => {
    const C = X.compte('C'), D = X.compte('D');
    assert.ok(ok(await creerRacine(C, 'deletion', C.uid, {}, 'requestedAt')), 'C demande la suppression de son compte');
    assert.equal((await raw(C, 'GET', `${DB}/deletion/${C.uid}`)).status, 200, 'C lit sa demande');
    assert.ok(refuse(await raw(D, 'GET', `${DB}/deletion/${C.uid}`)), 'D lit la demande de C');
    assert.ok(refuse(await raw(D, 'DELETE', `${DB}/deletion/${C.uid}`)), 'D annule la demande de C');
    assert.ok(refuse(await creerRacine(D, 'deletion', C.uid, {}, 'requestedAt')), 'D crée la demande au nom de C');
    assert.ok(refuse(await raw(C, 'GET', `${DB}/deletion?pageSize=5`)), 'C liste la collection deletion');
    assert.ok(refuse(await raw(D, 'GET', `${DB}/deletion?pageSize=5`)), 'D liste la collection deletion');
    assert.ok(refuse(await raw(null, 'GET', `${DB}/deletion/${C.uid}`)) || (await raw(null, 'GET', `${DB}/deletion/${C.uid}`)).status === 401, 'sans jeton');
  });

  test('confidentialité · la racine users et le document users/{uid} ne se lisent ni ne s’écrivent, même pour leur propriétaire', async () => {
    assert.ok(refuse(await raw(A, 'GET', `${DB}/users?pageSize=5`)), 'liste de users');
    assert.ok(refuse(await raw(A, 'GET', `${DB}/users/${A.uid}`)), 'lecture de users/{uid}');
    assert.ok(refuse(await creerRacine(A, 'users', A.uid, { x: str('y') })), 'écriture de users/{uid}');
  });

  // ——— hors schéma ———
  test('hors schéma · collection inconnue, sous-collection, racine inconnue : écriture et lecture refusées, même chez soi', async () => {
    assert.ok(refuse(await creer(A, 'notes', 'n1', { x: str('y') })), 'collection inconnue sous users/{uid}');
    assert.ok(refuse(await creer(A, 'lots', 'lot:x', champsLot(), 'receivedAt')), 'identifiant de lot hors format');
    const lot = idLot();
    assert.ok(ok(await creer(A, 'lots', lot, champsLot(), 'receivedAt')));
    assert.ok(refuse(await creer(A, `lots/${lot}/sous`, 'x', { x: str('y') })), 'sous-collection d’un lot');
    assert.ok(refuse(await creerRacine(A, 'secrets', 'x', { x: str('y') })), 'collection racine inconnue');
    assert.ok(refuse(await raw(A, 'GET', `${DB}/secrets/x`)), 'lecture d’une racine inconnue');
    assert.ok(refuse(await lister(A, A.uid, 'notes')), 'liste d’une collection inconnue');
    assert.ok(refuse(await raw(A, 'GET', `${DB}/users/${A.uid}/lots/${encodeURIComponent(lot)}/sous?pageSize=1`)), 'liste d’une sous-collection');
  });

  test('hors schéma · deletion/{uid} : aucun champ en trop, identifiant = uid du jeton, demande jamais modifiable', async () => {
    const E = X.compte('E');
    assert.ok(refuse(await creerRacine(E, 'deletion', E.uid, { motif: str('libre') }, 'requestedAt')), 'champ en trop');
    assert.ok(refuse(await creerRacine(E, 'deletion', 'autre', {}, 'requestedAt')), 'identifiant différent du uid');
    assert.ok(refuse(await creerRacine(E, 'deletion', E.uid, { requestedAt: horodatageClient() })), 'requestedAt du client');
    assert.ok(ok(await creerRacine(E, 'deletion', E.uid, {}, 'requestedAt')), 'contrôle positif');
    assert.ok(refuse(await raw(E, 'PATCH', `${DB}/deletion/${E.uid}?updateMask.fieldPaths=motif`, { fields: { motif: str('x') } })), 'ajout d’un champ après coup');
  });

  // ——— lots : champs, types, formats ———
  test('lots · chaque champ manquant, mal typé ou hors borne est refusé ; la forme valide passe (contrôle positif)', async () => {
    const stamp = 'receivedAt';
    const base = champsLot();
    const sans = (k) => { const o = { ...base }; delete o[k]; return o; };
    for (const k of ['dev', 'schema', 'n', 'sha256', 'body']) assert.ok(refuse(await creer(A, 'lots', idLot(), sans(k), stamp)), `champ manquant : ${k}`);
    assert.ok(refuse(await creer(A, 'lots', idLot(), { ...base }, null)), 'receivedAt absent');
    const cas = {
      'n texte': { n: str('1') }, 'n = 0': { n: entier(0) }, 'n = 501': { n: entier(501) }, 'n négatif': { n: entier(-1) }, 'n décimal': { n: { doubleValue: 1.5 } },
      'schema 0': { schema: entier(0) }, 'schema texte': { schema: str('1') },
      'dev de 65 caractères': { dev: str('d'.repeat(65)) }, 'dev entier': { dev: entier(1) },
      'sha256 majuscules': { sha256: str(hexa(64).toUpperCase()) }, 'sha256 de 63 caractères': { sha256: str(hexa(64).slice(1)) }, 'sha256 hors hexadécimal': { sha256: str('z'.repeat(64)) },
      'body entier': { body: entier(1) }, 'body nul': { body: { nullValue: null } },
    };
    for (const [nom, o] of Object.entries(cas)) assert.ok(refuse(await creer(A, 'lots', idLot(), champsLot(o), stamp)), nom);
    for (const [nom, id] of Object.entries({ 'préfixe obj': idObj(), 'majuscules': idLot().toUpperCase().replace('LOT:', 'lot:'), '35 caractères': idLot().slice(0, -1), '37 caractères': idLot() + 'a', 'sans préfixe': idLot().slice(4) })) assert.ok(refuse(await creer(A, 'lots', id, champsLot(), stamp)), `identifiant : ${nom}`);
    assert.ok(ok(await creer(A, 'lots', idLot(), champsLot({ n: entier(500), dev: str('d'.repeat(64)), schema: entier(7) }), stamp)), 'bornes hautes valides : n = 500, dev de 64 caractères');
    assert.ok(ok(await creer(A, 'lots', idLot(), champsLot({ n: entier(1) }), stamp)), 'forme valide');
  });

  test('lots · taille : corps de 900 000 caractères accepté, de 900 001 refusé ; au-delà de 1 Mio le service lui-même refuse', async () => {
    assert.ok(ok(await creer(A, 'lots', idLot(), champsLot({ body: str('a'.repeat(900000)) }), 'receivedAt')), '900 000 caractères ASCII');
    const trop = await creer(A, 'lots', idLot(), champsLot({ body: str('a'.repeat(900001)) }), 'receivedAt');
    assert.ok(refuse(trop), `900 001 caractères : HTTP ${trop.status} ${trop.code}`);
    // 900 000 caractères de 2 octets : la règle (en caractères) laisse passer, la limite de 1 Mio d'un document est celle du service.
    const lourd = await creer(A, 'lots', idLot(), champsLot({ body: str('é'.repeat(900000)) }), 'receivedAt');
    assert.notEqual(lourd.status, 200, `corps de 1,8 Mo : HTTP ${lourd.status} ${lourd.code} (la limite en octets est celle de Firestore, pas des règles)`);
  });

  // ——— objets ———
  test('obj · chaque champ manquant, en trop, mal formé ou trop long est refusé ; taille maximale du contenu : 200 000 caractères', async () => {
    const stamp = 'receivedAt', base = champsObj();
    const sans = (k) => { const o = { ...base }; delete o[k]; return o; };
    for (const k of ['salt', 'content', 'h']) assert.ok(refuse(await creer(A, 'obj', idObj(), sans(k), stamp)), `champ manquant : ${k}`);
    assert.ok(refuse(await creer(A, 'obj', idObj(), { ...base, texte: str('en trop') }, stamp)), 'champ en trop');
    assert.ok(refuse(await creer(A, 'obj', idObj(), base, null)), 'receivedAt absent');
    assert.ok(refuse(await creer(A, 'obj', idObj(), { ...base, receivedAt: horodatageClient() }, null)), 'receivedAt du client');
    assert.ok(refuse(await creer(A, 'obj', idObj(), champsObj({ salt: str(hexa(30)) }), stamp)), 'sel de 30 caractères');
    assert.ok(refuse(await creer(A, 'obj', idObj(), champsObj({ salt: str('Z'.repeat(32)) }), stamp)), 'sel hors hexadécimal');
    assert.ok(refuse(await creer(A, 'obj', idObj(), champsObj({ h: str(hexa(64).slice(2)) }), stamp)), 'empreinte de 62 caractères');
    assert.ok(refuse(await creer(A, 'obj', idObj(), champsObj({ content: entier(3) }), stamp)), 'contenu entier');
    for (const [nom, id] of Object.entries({ 'préfixe lot': idLot(), 'type era': idEra(), 'sans uuid': 'ku:obj:x', 'majuscules': idObj().toUpperCase().replace('KU:OBJ:', 'ku:obj:') })) assert.ok(refuse(await creer(A, 'obj', id, champsObj(), stamp)), `identifiant : ${nom}`);
    assert.ok(ok(await creer(A, 'obj', idObj(), champsObj({ content: str('c'.repeat(200000)) }), stamp)), '200 000 caractères');
    const trop = await creer(A, 'obj', idObj(), champsObj({ content: str('c'.repeat(200001)) }), stamp);
    assert.ok(refuse(trop), `200 001 caractères : HTTP ${trop.status} ${trop.code}`);
  });

  // ——— registre des effacements ———
  test('erase-lot · liste de 1 000 objets acceptée, de 1 001 refusée ; liste absente, non liste, champ en trop ou manquant : refusés', async () => {
    const mille = Array.from({ length: 1000 }, () => idObj());
    assert.ok(ok(await creer(A, 'erase-lot', idEra(), { objIds: liste(mille) }, 'createdAt')), '1 000 objets');
    assert.ok(refuse(await creer(A, 'erase-lot', idEra(), { objIds: liste([...mille, idObj()]) }, 'createdAt')), '1 001 objets');
    assert.ok(refuse(await creer(A, 'erase-lot', idEra(), {}, 'createdAt')), 'objIds absent');
    assert.ok(refuse(await creer(A, 'erase-lot', idEra(), { objIds: str(idObj()) }, 'createdAt')), 'objIds : texte et non liste');
    assert.ok(refuse(await creer(A, 'erase-lot', idEra(), { objIds: liste([idObj()]), note: str('x') }, 'createdAt')), 'champ en trop');
    assert.ok(refuse(await creer(A, 'erase-lot', idEra(), { objIds: liste([idObj()]) }, null)), 'createdAt absent');
    assert.ok(ok(await creer(A, 'erase-lot', idEra(), { objIds: liste([idObj()]) }, 'createdAt')), 'contrôle positif');
  });

  test('erased · champs : eraseId seul, lot qui le liste ; champ en trop, eraseId absent ou d’un autre compte : refusés', async () => {
    const o1 = idObj(), era = idEra();
    assert.ok(ok(await creer(A, 'erase-lot', era, { objIds: liste([o1]) }, 'createdAt')));
    assert.ok(refuse(await creer(A, 'erased', o1, { eraseId: str(era), extra: str('x') })), 'champ en trop');
    assert.ok(refuse(await creer(A, 'erased', o1, {})), 'eraseId absent');
    assert.ok(refuse(await creer(A, 'erased', o1, { eraseId: entier(3) })), 'eraseId entier');
    assert.ok(refuse(await creer(A, 'erased', o1, { eraseId: str(idEra()) })), 'lot inexistant');
    const lotDeB = idEra(), o2 = idObj();
    assert.ok(ok(await creer(B, 'erase-lot', lotDeB, { objIds: liste([o2]) }, 'createdAt')));
    assert.ok(refuse(await creer(A, 'erased', o2, { eraseId: str(lotDeB) })), 'lot d’effacement d’un autre compte : les règles ne lisent que le registre du propriétaire');
    assert.ok(ok(await creer(A, 'erased', o1, { eraseId: str(era) })), 'contrôle positif');
  });

  test('unerase · champs : createdAt posé par le serveur seulement, aucun champ en trop ; ni modifiable ni recréable', async () => {
    const era = idEra();
    assert.ok(refuse(await creer(A, 'unerase', era, { note: str('x') }, 'createdAt')), 'champ en trop');
    assert.ok(refuse(await creer(A, 'unerase', era, { createdAt: horodatageClient() })), 'createdAt du client');
    assert.ok(refuse(await creer(A, 'unerase', era, {}, null)), 'createdAt absent');
    assert.ok(ok(await creer(A, 'unerase', era, {}, 'createdAt')), 'contrôle positif');
    assert.ok(!ok(await creer(A, 'unerase', era, {}, 'createdAt')), 'recréation refusée (409 : le service rejette la précondition « exists: false » avant les règles ; la modification, elle, est refusée par les règles, ci-dessous)');
    assert.ok(refuse(await raw(A, 'PATCH', `${docUrl(A.uid, 'unerase', era)}?updateMask.fieldPaths=createdAt`, { fields: { createdAt: horodatageClient() } })), 'modification');
  });
});

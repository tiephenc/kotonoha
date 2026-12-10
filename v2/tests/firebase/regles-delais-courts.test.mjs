// KOTONOHA 2 · LOGIQUE TEMPORELLE des règles Firestore (terme T = création + D, marge M, gel du compte) sur l'ÉMULATEUR LOCAL,
// avec des DÉLAIS RACCOURCIS : D = 5 s et M = 3 s au lieu de 72 h et 1 h.
//
// CE QUE CE FICHIER EST ET N'EST PAS. L'émulateur ne sait pas avancer l'heure ; les cas « après T » et « après T + M » (V-REG-02b à d)
// restaient donc sautés. Ici, la MÊME règle est chargée avec deux constantes remplacées mécaniquement (les deux lignes `D()` et `M()`),
// et le test vérifie qu'aucune autre ligne n'a changé. Ce qui est prouvé : la structure des règles (qui peut quoi avant T, entre T et
// T + M, après T + M ; gel ; annulation ; remplacement du marqueur). Ce qui ne l'est PAS : les règles réelles à 72 h / 1 h, ni le
// service Firestore réel (écart d'horloge, `request.time`, limites de get()), ni l'authentification. Projet : `demo-kotonoha-v2-court`.
// Les contrôles « avant T » vérifient d'abord que l'heure du serveur n'a pas dépassé T : une machine trop lente fait échouer le test
// pour cette raison explicite (« mesure trop lente »), jamais pour un faux refus de règle.
import { describe, test, before } from 'node:test';
import assert from 'node:assert/strict';
import { SKIP, contexte, lireRegles, str, dormir } from './aide-emulateur.mjs';
import { createAccountDeletion } from '../../src/infra/suppression-compte.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';

const D = 5000, M = 3000;
const orig = lireRegles();
const court = orig.replace("duration.value(72, 'h')", `duration.value(${D / 1000}, 's')`).replace("duration.value(1, 'h')", `duration.value(${M / 1000}, 's')`);
const X = contexte('demo-kotonoha-v2-court', court);
const { supprimer, refuse, ok, creer, raw, champsLot, champsObj, idLot, idObj, idEra, docOf, DB } = X;
const liste = (ids) => ({ arrayValue: { values: ids.map(str) } });

/** Garde de mesure : l'instant visé n'est pas encore passé (sinon le test ne mesurerait plus ce qu'il prétend). */
const avant = async (a, ms, quoi) => { const t = await a.remote.serverTime(); assert.ok(t < ms - 300, `mesure trop lente avant « ${quoi} » (${ms - t} ms de marge) : relancer, ce n'est pas un défaut des règles`); };
/** Suppression d'un objet par l'adaptateur (le client réel) : renvoie null si acceptée, le code d'erreur sinon. */
const tenter = async (promesse) => { try { await promesse; return null; } catch (e) { return e.code || String(e.message); } };

describe('règles à délais raccourcis (D = 5 s, M = 3 s) : cycle d’effacement, annulation, suppression du compte', { skip: SKIP }, () => {
  before(async () => { await X.preparer(); });

  test('la copie raccourcie ne diffère des règles réelles que par les deux délais', () => {
    const a = orig.split('\n'), b = court.split('\n');
    assert.equal(a.length, b.length);
    const diff = a.map((l, i) => [l, b[i]]).filter(([x, y]) => x !== y);
    assert.equal(diff.length, 2, 'exactement deux lignes changent');
    assert.ok(diff[0][0].includes("function D()") && diff[1][0].includes("function M()"));
    assert.ok(diff[0][1].includes(`duration.value(${D / 1000}, 's')`) && diff[1][1].includes(`duration.value(${M / 1000}, 's')`));
  });

  test('cycle d’effacement complet : lot, marqueurs, refus avant T + M, annulation refusée après T, suppression à T + M, objet non recréable', async () => {
    const A = X.compte('A');
    const o1 = await X.nouvelObjet(), o2 = await X.nouvelObjet(), o3 = await X.nouvelObjet(), era = idEra();
    for (const o of [o1, o2, o3]) await A.remote.createObj(o);
    const { createdAt } = await A.remote.createEraseLot({ id: era, objIds: [o1.id, o2.id, o3.id] });
    const T = createdAt + D, TM = T + M;
    await A.remote.createErased(o1.id, era); await A.remote.createErased(o2.id, era);
    // — avant T —
    await avant(A, T, 'avant T');
    assert.equal(await tenter(A.remote.deleteObj(o1.id)), 'denied', 'objet : suppression refusée avant T + M, marqueur posé');
    for (const coll of ['erase-lot', 'erased', 'unerase', 'lots']) assert.ok(refuse(await supprimer(A, A.uid, coll, coll === 'erase-lot' ? era : o1.id)), `registre ${coll} : suppression refusée`);
    assert.ok((await A.remote.getObj(o1.id)), 'objet toujours là');
    // — après T, avant T + M : l'annulation n'est plus possible ; les marqueurs manquants restent posables ; la suppression n'est pas ouverte —
    await X.attendre(A, T + 300);
    await avant(A, TM, 'entre T et T + M');
    assert.equal(await tenter(A.remote.createUnerase(era)), 'denied', 'annulation refusée après T');
    assert.deepEqual(await A.remote.listUnerase(), [], 'aucune annulation enregistrée');
    assert.equal(await tenter(A.remote.createErased(o3.id, era)), null, 'marqueur manquant posé après T (comme le fait la destruction)');
    assert.equal(await tenter(A.remote.deleteObj(o1.id)), 'denied', 'suppression refusée entre T et T + M');
    // — après T + M —
    await X.attendre(A, TM + 300);
    assert.equal(await tenter(A.remote.deleteObj(o1.id)), null, 'suppression acceptée à T + M, avec marqueur');
    assert.equal(await A.remote.getObj(o1.id), null, 'objet supprimé');
    assert.equal(await tenter(A.remote.deleteObj(o1.id)), null, 'suppression idempotente');
    assert.equal(await tenter(A.remote.createObj(o1)), 'denied', 'un objet effacé ne peut pas être recréé');
    assert.equal(await tenter(A.remote.createUnerase(era)), 'denied', 'annulation toujours refusée');
    for (const coll of ['erase-lot', 'erased', 'unerase']) assert.ok(refuse(await supprimer(A, A.uid, coll, coll === 'erase-lot' ? era : o2.id)), `le registre ${coll} survit à la suppression de l’objet`);
    assert.equal(await tenter(A.remote.deleteObj(o3.id)), null);
    // un objet jamais listé ni marqué n'est pas supprimable : contrôle négatif
    const intact = await X.nouvelObjet(); await A.remote.createObj(intact);
    assert.equal(await tenter(A.remote.deleteObj(intact.id)), 'denied', 'sans marqueur : jamais supprimable avant la suppression du compte');
    // — un autre compte ne profite d'aucun terme —
    const B = X.compte('B');
    assert.ok(refuse(await supprimer(B, A.uid, 'obj', o2.id)), 'B ne supprime pas l’objet de A, même après T + M');
  });

  test('annulation avant T, marqueur obsolète, « effacer à nouveau » : seul le nouveau lot permet la suppression ; un effacement annulé n’autorise jamais la suppression', async () => {
    const A = X.compte('A');
    const o = await X.nouvelObjet(), p = await X.nouvelObjet(), era1 = idEra(), era2 = idEra(), era3 = idEra();
    await A.remote.createObj(o); await A.remote.createObj(p);
    const l1 = await A.remote.createEraseLot({ id: era1, objIds: [o.id, p.id] });
    await A.remote.createErased(o.id, era1); await A.remote.createErased(p.id, era1);
    await avant(A, l1.createdAt + D, 'annulation avant T');
    await A.remote.createUnerase(era1);                                                    // annulation avant T : acceptée
    assert.equal(await tenter(A.remote.createUnerase(era1)), 'exists', 'seconde annulation : « existe déjà »');
    const tard = await X.nouvelObjet(); await A.remote.createObj(tard);
    assert.equal(await tenter(A.remote.createErased(tard.id, era1)), 'denied', 'plus de marqueur pour un lot annulé');
    assert.equal(await tenter(A.remote.replaceErased(o.id, era3)), 'denied', 'remplacement vers un lot inexistant');
    // « effacer à nouveau » : nouveau lot ; le marqueur d'o passe à era2 ; celui de p reste sur l'ancien effacement annulé
    const l2 = await A.remote.createEraseLot({ id: era2, objIds: [o.id] });
    assert.equal(await tenter(A.remote.replaceErased(o.id, era2)), null, 'remplacement après annulation de l’ancien');
    assert.equal((await A.remote.getErased(o.id)).eraseId, era2);
    assert.equal(await tenter(A.remote.replaceErased(o.id, era1)), 'denied', 'retour vers un lot annulé : refusé');
    assert.equal(await tenter(A.remote.replaceErased(p.id, era2)), 'denied', 'remplacement vers un lot qui ne liste pas l’objet');
    // un nouveau marqueur remplaçant un effacement NON annulé est refusé (l'ancien reste actif)
    const l3 = await A.remote.createEraseLot({ id: era3, objIds: [o.id] });
    assert.equal(await tenter(A.remote.replaceErased(o.id, era3)), 'denied', 'ancien effacement (era2) non annulé : remplacement refusé');
    assert.ok(l3.createdAt >= l2.createdAt);
    // suppressions à T + M de era2
    await avant(A, l2.createdAt + D, 'annulation de era1 réutilisée');
    assert.equal(await tenter(A.remote.createUnerase(era2)), null, 'era2 annulé avant T : permis');
    await X.attendre(A, l1.createdAt + D + M + 300);
    assert.equal(await tenter(A.remote.deleteObj(p.id)), 'denied', 'p : son effacement (era1) est annulé : suppression refusée même après T + M');
    assert.equal(await tenter(A.remote.deleteObj(o.id)), 'denied', 'o : era2 aussi annulé : suppression refusée');
    assert.ok(await A.remote.getObj(p.id) && await A.remote.getObj(o.id), 'les deux objets sont intacts');
  });

  test('annulation par un autre appareil du même compte ET course : unerase/ pris avant T interdit ensuite toute suppression, même après T + M', async () => {
    const A = X.compte('A');
    const o = await X.nouvelObjet(), era = idEra();
    await A.remote.createObj(o);
    const { createdAt } = await A.remote.createEraseLot({ id: era, objIds: [o.id] });
    await A.remote.createErased(o.id, era);
    await avant(A, createdAt + D, 'unerase avant T');
    await A.remote.createUnerase(era);
    await X.attendre(A, createdAt + D + M + 300);
    assert.equal(await tenter(A.remote.deleteObj(o.id)), 'denied');
    assert.equal(await tenter(A.remote.createUnerase(era)), 'exists', 'relu : « existe déjà », pas « refusé »');
    assert.deepEqual(await A.remote.listUnerase(), [era]);
  });

  test('suppression différée du compte : demande, annulation avant T, nouvelle demande ; gel à T ; suppressions à T + M ; registre en dernier ; autres comptes intacts', async () => {
    const A = X.compte('A'), B = X.compte('B');
    // annulation avant T puis nouvelle demande
    const r1 = await A.remote.createDeletion();
    assert.ok(Number.isFinite(r1.requestedAt));
    await avant(A, r1.requestedAt + D, 'annulation avant T');
    await A.remote.deleteDeletion();
    assert.equal(await A.remote.getDeletion(), null, 'demande annulée');
    const { body, sha256 } = await (await import('../../src/infra/sync.js')).lotBody([{ verif: 9 }]);
    await A.remote.createLot({ id: idLot(), dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    const r2 = await A.remote.createDeletion();
    assert.ok(r2.requestedAt >= r1.requestedAt, 'nouvelle demande');
    const T = r2.requestedAt + D, TM = T + M;
    // données du compte, créées avant T (non gelé) et pendant la demande
    const o = await X.nouvelObjet(), era = idEra(), lot = idLot();
    await A.remote.createObj(o);
    await A.remote.createLot({ id: lot, dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    await A.remote.createEraseLot({ id: era, objIds: [o.id] });
    await A.remote.createErased(o.id, era);
    await A.remote.createUnerase(idEra());
    await avant(A, T, 'données avant T');
    assert.equal(await tenter(A.remote.purgeDelete('lots', lot)), 'denied', 'purge refusée avant T');
    assert.equal(await tenter(A.remote.purgeDelete('obj', o.id)), 'denied', 'purge refusée avant T (objet sans marqueur valable)');
    // — gel à T —
    await X.attendre(A, T + 300);
    await avant(A, TM, 'gel');
    const nouv = await X.nouvelObjet(), nouvEra = idEra();
    assert.equal(await tenter(A.remote.createLot({ id: idLot(), dev: 'dev:verif', schema: 1, n: 1, sha256, body })), 'denied', 'gel : lot');
    assert.equal(await tenter(A.remote.createObj(nouv)), 'denied', 'gel : objet');
    assert.equal(await tenter(A.remote.createEraseLot({ id: nouvEra, objIds: [nouv.id] })), 'denied', 'gel : lot d’effacement');
    assert.equal(await tenter(A.remote.createUnerase(nouvEra)), 'denied', 'gel : annulation');
    assert.equal(await tenter(A.remote.createErased(nouv.id, era)), 'denied', 'gel : marqueur');
    assert.equal(await tenter(A.remote.replaceErased(o.id, era)), 'denied', 'gel : remplacement de marqueur');
    assert.equal(await tenter(A.remote.deleteDeletion()), 'denied', 'l’annulation de la suppression est refusée après T');
    assert.ok((await A.remote.getLot(lot)) && (await A.remote.getObj(o.id)), 'lecture toujours permise pendant le gel');
    assert.equal(await tenter(A.remote.purgeDelete('lots', lot)), 'denied', 'purge refusée entre T et T + M');
    assert.equal(await tenter(A.remote.purgeDelete('erase-lot', era)), 'denied', 'registre : refusé entre T et T + M');
    // un autre compte n'est pas gelé
    assert.equal(await tenter(B.remote.createLot({ id: idLot(), dev: 'dev:verif', schema: 1, n: 1, sha256, body })), null, 'B n’est pas gelé');
    const Bobj = await X.nouvelObjet(); await B.remote.createObj(Bobj);
    // — à T + M : suppressions permises, y compris du registre ; la demande reste —
    await X.attendre(A, TM + 300);
    for (const [coll, ids] of [['lots', await A.remote.listDocIds('lots')], ['obj', await A.remote.listDocIds('obj')], ['erased', await A.remote.listDocIds('erased')], ['erase-lot', await A.remote.listDocIds('erase-lot')], ['unerase', await A.remote.listDocIds('unerase')]]) {
      assert.ok(ids.length >= 1, `${coll} : au moins un document à supprimer`);
      for (const id of ids) assert.equal(await tenter(A.remote.purgeDelete(coll, id)), null, `purge de ${coll}/${id}`);
      assert.deepEqual(await A.remote.listDocIds(coll), [], `${coll} vide`);
    }
    assert.ok(await A.remote.getDeletion(), 'deletion/{uid} reste (jamais supprimé)');
    assert.equal(await tenter(A.remote.deleteDeletion()), 'denied', 'et reste intouchable');
    assert.equal(await tenter(A.remote.createLot({ id: idLot(), dev: 'dev:verif', schema: 1, n: 1, sha256, body })), 'denied', 'le compte reste gelé après la purge');
    assert.ok(await B.remote.getObj(Bobj.id), 'les données de B sont intactes');
  });

  test('suppression différée : le client réel (createAccountDeletion.purger) fait passer la procédure sous les règles, dans l’ordre, refusée avant T + M', async () => {
    const A = X.compte('A');
    const { body, sha256 } = await (await import('../../src/infra/sync.js')).lotBody([{ verif: 10 }]);
    const o = await X.nouvelObjet(), era = idEra();
    await A.remote.createLot({ id: idLot(), dev: 'dev:verif', schema: 1, n: 1, sha256, body });
    await A.remote.createObj(o);
    await A.remote.createEraseLot({ id: era, objIds: [o.id] });
    await A.remote.createErased(o.id, era);
    await A.remote.createUnerase(idEra());
    const { requestedAt } = await A.remote.createDeletion();
    // Le client suppose D = 72 h et M = 1 h (constantes d'effacement-etat.js). On lui présente une demande « avancée » pour que ses phases
    // coïncident avec celles de la règle raccourcie (purgeable à requestedAt + D + M réels). Seule la lecture de la demande est décalée.
    const decalage = D_MS + M_MS - (D + M);
    const remote = { ...A.remote, getDeletion: async () => { const d = await A.remote.getDeletion(); return d && { ...d, requestedAt: d.requestedAt - decalage }; } };
    const suppression = createAccountDeletion({ remote });
    await avant(A, requestedAt + D + M, 'purger avant T + M');
    assert.equal((await suppression.status()).phase, 'gel');
    assert.equal(await suppression.gele(), true);
    await assert.rejects(suppression.purger(), (e) => e.code === 'suppression-non-ouverte', 'purger refusé avant T + M');
    await assert.rejects(suppression.annuler(), (e) => e.code === 'suppression-definitive', 'annuler refusé : le client voit le terme passé');
    await X.attendre(A, requestedAt + D + M + 300);
    assert.equal((await suppression.status()).phase, 'purgeable');
    const r = await suppression.purger();
    assert.equal(r.done, true);
    assert.deepEqual(r.supprimes, { lots: 1, obj: 1, erased: 1, 'erase-lot': 1, unerase: 1 });
    for (const coll of ['lots', 'obj', 'erased', 'erase-lot', 'unerase']) assert.deepEqual(await A.remote.listDocIds(coll), [], coll);
    assert.deepEqual(await suppression.purger(), { done: true, supprimes: {} }, 'reprise : rien à supprimer, terminé');
  });
});

// Migration V1 → V2 à blanc (PH-5, lot « contrôles ») : contrôle de compatibilité préalable, bilan d'intégrité avant/après
// (comptes, empreintes, GUID Anki, identifiants bloqués), gestion d'erreurs explicite, retour arrière après PANNE,
// idempotence sur état complet, refus d'écriture hors base de test. Jeux SYNTHÉTIQUES seulement (tests/lib/v1-synthetique-ph5.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../../src/infra/store-memory.js';
import { lireExportV1, convertirV1 } from '../../src/core/migration-v1.js';
import { controleCompatibilite, bilanIntegrite, identifiantsV1, SEUILS } from '../../src/core/migration-v1-controle.js';
import { MANIFESTE_SHA256 } from '../../src/core/bloques.js';
import { migrerV1, migrerSecurise, retourArriere, etatDuMagasin } from '../../src/infra/migration-v1.js';
import { genererExportV1, texteExport, catalogueDe, CAS } from '../lib/v1-synthetique.mjs';
import { CAS_PH5, bloquesDeTest, NB_GUID_ANKI } from '../lib/v1-synthetique-ph5.mjs';

const T0 = 1_794_000_000_000;
const BLOQUES = await bloquesDeTest();
const catDe = (texte) => { const j = JSON.parse(texte.replace(/^﻿/, '')); return catalogueDe(j.state ?? j); };
const ecrire = (texte, store, extra = {}) => migrerV1({ entree: texte, catalogue: catDe(texte), mode: 'ecriture', store, now: () => T0, bloques: BLOQUES, ...extra });
const ko = (b) => Object.entries(b.controles).filter(([, c]) => !c.ok).map(([k]) => k);
/** Base V2 de départ non vide : une réponse V2 et une préférence. */
async function baseDepart() {
  const store = memoryStore();
  const { openJournal } = await import('../../src/app/journal.js');
  let t = T0; const j = await openJournal({ store, now: () => (t += 1000) });
  await j.record('answer', 'kc:item:1', { ok: true, ms: 900 }); await j.record('pref', 'theme', { v: 'nuit' });
  return store;
}

// ─────────────────────────── contrôle de compatibilité préalable ───────────────────────────

test('compatibilité : verdict par jeu (compatible, réserves, refus) sans rien convertir ni écrire', async () => {
  const ib = CAS_PH5.identifiantsBloques(BLOQUES);
  const attendu = [
    ['export courant', texteExport(genererExportV1({ graine: 1 })), 'compatible', []],
    ['sauvegarde partielle', CAS_PH5.partielle(), 'compatible', ['sauvegarde-partielle']],
    ['BOM', CAS_PH5.bom(), 'reserves', ['bom-ignore']],
    ['clés spéciales', CAS_PH5.clesSpeciales(), 'reserves', ['cle-speciale', 'cle-vide']],
    ['éléments mal formés', CAS_PH5.elementsMalFormes(), 'reserves', ['elements-forme-invalide', 'section-forme-invalide']],
    ['version ancienne 1', texteExport(CAS.versionAncienne(1)), 'reserves', ['version-ancienne']],
    ['champs inconnus', texteExport(CAS.champsInconnus()), 'reserves', ['champ-inconnu']],
    ['identifiants bloqués', ib.texte, 'compatible', ['identifiants-bloques-presents']],
    ['base vide', texteExport(CAS.vide()), 'compatible', []],
  ];
  for (const [nom, texte, niveau, codes] of attendu) {
    const c = await controleCompatibilite(texte, { bloques: BLOQUES });
    assert.ok(c.ok, nom); assert.equal(c.niveau, niveau, nom);
    for (const code of codes) assert.ok(c.constats.some((x) => x.code === code), `${nom} : ${code} attendu parmi ${c.constats.map((x) => x.code)}`);
  }
  const bl = await controleCompatibilite(ib.texte, { bloques: BLOQUES });
  assert.deepEqual(bl.stats.bloquesPresents, [...ib.poses].sort(), 'les 25 identifiants posés sont retrouvés, ni plus ni moins');
  const sans = await controleCompatibilite(ib.texte);
  assert.deepEqual(sans.stats.bloquesPresents, [], 'sans manifeste, aucun constat sur les identifiants bloqués');
});

test('compatibilité : refus explicites (illisible, tronqué, non reconnu, version future, trop profond, trop gros), jamais d’exception', async () => {
  const cas = [
    ['', 'illisible'], ['{', 'illisible'], [CAS_PH5.tronquee(), 'illisible'], ['null', 'non-reconnu'], ['[]', 'non-reconnu'],
    [CAS_PH5.srsTableau(), 'non-reconnu'], [texteExport(CAS.nonKotonoha()), 'non-reconnu'], [texteExport(CAS.versionFuture()), 'version-future'],
    [CAS_PH5.tropProfond(), 'trop-profond'],
  ];
  for (const [texte, code] of cas) {
    const c = await controleCompatibilite(texte);
    assert.equal(c.ok, false); assert.equal(c.niveau, 'refus'); assert.equal(c.code, code, texte.slice(0, 30));
    assert.ok(c.message.length > 20 && c.constats.at(-1).gravite === 'bloquant');
  }
  const gros = await controleCompatibilite(texteExport(genererExportV1({ graine: 2 })), { seuils: { octetsMax: 1000 } });
  assert.equal(gros.code, 'trop-gros');
  assert.equal(SEUILS.octetsMax, 64 * 1024 * 1024); assert.equal(SEUILS.profondeurMax, 64);
});

test('compatibilité : migrerV1 refuse avant toute écriture avec le même code, et rend le contrôle', async () => {
  for (const [texte, code] of [[CAS_PH5.tronquee(), 'illisible'], [CAS_PH5.tropProfond(), 'trop-profond'], [CAS_PH5.srsTableau(), 'non-reconnu']]) {
    const store = await baseDepart(), avant = await etatDuMagasin(store);
    const r = await migrerV1({ entree: texte, mode: 'ecriture', store, now: () => T0 });
    assert.equal(r.ok, false); assert.equal(r.code, code); assert.equal(r.controle.niveau, 'refus');
    assert.deepEqual(await etatDuMagasin(store), avant); assert.deepEqual(await store.listMeta('v1:'), []);
    assert.equal((await store.listBackups()).length, 0, 'pas même de sauvegarde préalable : la garde précède tout');
  }
});

// ─────────────────────────── défauts corrigés (D-1 BOM, D-2 clés spéciales) ───────────────────────────

test('D-1 marque d’ordre des octets : lisible, mêmes opérations qu’sans BOM, archive octet pour octet avec la marque', async () => {
  const avec = CAS_PH5.bom(), sans = avec.slice(1);
  const a = await migrerV1({ entree: avec, catalogue: catDe(avec) }), b = await migrerV1({ entree: sans, catalogue: catDe(sans) });
  assert.ok(a.ok && b.ok);
  assert.deepEqual(a.ops, b.ops, 'mêmes opérations');
  assert.ok(a.rapport.avertissements.some((x) => x.code === 'bom-ignore'));
  assert.notEqual(a.rapport.archive.sha256, b.rapport.archive.sha256, 'l’archive est le texte exact, marque comprise');
  const lu = await lireExportV1(avec); assert.equal(lu.brut, avec);
});

test('D-2 clés spéciales (__proto__, toString, constructor, clé vide) : aucune exception, aucun élément perdu, tous inventoriés', async () => {
  const texte = CAS_PH5.clesSpeciales();
  const lu = await lireExportV1(texte);
  assert.ok(Object.keys(lu.state.srs).includes('__proto__') && Object.keys(lu.state.units).includes('__proto__'), 'le jeu contient bien __proto__ comme clé propre');
  const conv = await convertirV1(lu, { catalogue: catDe(texte), appareil: 'dev:00000000-0000-7000-8000-000000000000' });
  const inv = new Set(conv.inventaire.map((e) => e.cle));
  for (const k of ['__proto__', 'toString', 'constructor', 'hasOwnProperty', '']) {
    assert.ok(inv.has(`unite:${k}`), `unité « ${k} » inventoriée`);
    assert.ok(inv.has(`carte:${k}`), `carte « ${k} » inventoriée`);
  }
  for (const k of ['toString', 'constructor', 'hasOwnProperty', '']) assert.ok(inv.has(`carte-core:@${k}`), `carte Core « ${k} » inventoriée`);
  const b = bilanIntegrite(lu, conv, { bloques: BLOQUES });
  assert.deepEqual(ko(b), []);
  const store = await baseDepart(), avant = await etatDuMagasin(store);
  const w = await ecrire(texte, store);
  assert.ok(w.ok, w.message);
  const rb = await retourArriere({ sauvegarde: w.sauvegarde, creerMagasin: async () => memoryStore(), magasinMigre: store });
  assert.ok(rb.ok); assert.deepEqual(await etatDuMagasin(rb.store), avant);
});

// ─────────────────────────── intégrité : GUID Anki et identifiants bloqués ───────────────────────────

test('11 041 identifiants Anki : tous conservés à l’identique, aucun inventé, aucune perte après écriture et relecture', async () => {
  const texte = CAS_PH5.guidAnki();
  const c = await controleCompatibilite(texte, { bloques: BLOQUES });
  assert.equal(c.stats.nidAnki + c.stats.guidKanji, NB_GUID_ANKI); assert.equal(c.stats.guidKanji, 2000); assert.equal(c.stats.nidAnki, 9041);
  const store = await baseDepart();
  const w = await ecrire(texte, store);
  assert.ok(w.ok, w.message); assert.deepEqual(ko(w.integrite), []);
  const { nid, guids } = identifiantsV1(c.lu.state);
  const lus = new Set((await store.allAliases()).map((a) => a.idLu));
  assert.equal([...nid, ...guids].filter((k) => !lus.has(k)).length, 0, 'tous retrouvés dans les alias relus du magasin');
  assert.equal(new Set([...nid, ...guids]).size, NB_GUID_ANKI, 'distincts');
  const archive = await store.getMeta(`v1:archive:${w.rapport.archive.sha256}`);
  assert.equal(archive.brut, texte, 'archive octet pour octet');
});

test('identifiants bloqués : présents dans l’export, jamais produits, archive intacte, manifeste inchangé', async () => {
  const ib = CAS_PH5.identifiantsBloques(BLOQUES);
  assert.equal(BLOQUES.size, 1890); assert.match(MANIFESTE_SHA256, /^[0-9a-f]{64}$/);
  const store = await baseDepart();
  const w = await ecrire(ib.texte, store);
  assert.ok(w.ok, w.message); assert.deepEqual(ko(w.integrite), []);
  assert.ok(w.integrite.controles['aucun-identifiant-bloque-produit'].ok);
  const produits = [...w.ops.map((o) => o.subject), ...w.alias.map((a) => a.cible).filter(Boolean), ...w.inventaire.map((e) => e.cible).filter(Boolean)];
  assert.equal(produits.filter((x) => BLOQUES.has(x)).length, 0);
  const archive = (await store.getMeta(`v1:archive:${w.rapport.archive.sha256}`)).brut;
  for (const id of ib.poses) assert.ok(archive.includes(id) || archive.includes(JSON.stringify(id).slice(1, -1)), `${id} dans l’archive`);
  // Les identifiants posés en clés d'unités ou de cartes ne sont pas convertis (ni rattachés à un identifiant bloqué) : inventoriés « non rattaché ».
  const poseCle = w.inventaire.filter((e) => BLOQUES.has(e.id));
  assert.ok(poseCle.length >= 10 && poseCle.every((e) => e.statut === 'non-rattache'), `${poseCle.length} clés bloquées, toutes non rattachées`);
});

test('mutants du bilan d’intégrité : nid perdu, GUID perdu, identifiant bloqué produit, doublon d’inventaire, empreinte altérée', async () => {
  const texte = texteExport(genererExportV1({ graine: 3 }));
  const lu = await lireExportV1(texte), conv = await convertirV1(lu, { catalogue: catDe(texte), appareil: 'dev:00000000-0000-7000-8000-000000000000' });
  assert.ok(bilanIntegrite(lu, conv, { bloques: BLOQUES }).ok, 'le jeu sain passe');
  const nid = conv.alias.find((a) => a.famille === 'ankid'), kj = conv.alias.find((a) => a.famille === 'kanji-importe');
  const sans = (pred) => ({ ...conv, alias: conv.alias.filter((a) => !pred(a)), inventaire: conv.inventaire.filter((e) => !pred({ idLu: e.id })) });
  assert.ok(ko(bilanIntegrite(lu, sans((a) => a.idLu === nid.idLu))).includes('aucun-nid-anki-perdu'));
  assert.ok(ko(bilanIntegrite(lu, sans((a) => a.idLu === kj.idLu))).includes('aucun-guid-kanji-perdu'));
  const bloque = [...BLOQUES][0];
  const promu = { ...conv, alias: conv.alias.map((a, i) => (i === 0 ? { ...a, cible: bloque } : a)) };
  assert.ok(ko(bilanIntegrite(lu, promu, { bloques: BLOQUES })).includes('aucun-identifiant-bloque-produit'));
  const doublon = { ...conv, inventaire: [...conv.inventaire, conv.inventaire[0]] };
  assert.ok(ko(bilanIntegrite(lu, doublon)).includes('inventaire-sans-doublon'));
  const faux = { ...lu, sha256: 'zz' };
  assert.ok(ko(bilanIntegrite(faux, conv)).includes('empreinte-archive'));
  assert.ok(ko(bilanIntegrite(lu, conv, { bloques: new Set(['a']) })).includes('manifeste-bloques-intact'));
});

// ─────────────────────────── retour arrière après PANNE, idempotence, refus hors base de test ───────────────────────────

for (const quoi of ['addAliases', 'setMeta']) {
  test(`retour arrière après panne du magasin (${quoi}) : migrerSecurise rend la base de départ exacte, sans exception`, async () => {
    const texte = texteExport(genererExportV1({ graine: 4 }));
    // base de départ non vide ; panne injectée APRÈS la sauvegarde préalable et l'ajout des opérations (état partiel)
    const depart = await baseDepart(), avant = await etatDuMagasin(depart);
    let enPanne = false;
    const original = depart[quoi].bind(depart);
    depart[quoi] = async (...a) => { if (enPanne && (quoi === 'addAliases' || String(a[0]).startsWith('v1:inventaire:'))) throw Object.assign(new Error(`panne simulée : ${quoi}`), { code: 'panne' }); return original(...a); };
    const appendOriginal = depart.appendOps.bind(depart);
    depart.appendOps = async (...a) => { enPanne = true; return appendOriginal(...a); };   // la panne commence après l'ajout des opérations : état partiel
    const r = await migrerSecurise({ entree: texte, catalogue: catDe(texte), store: depart, now: () => T0, bloques: BLOQUES, creerMagasin: async () => memoryStore() });
    assert.equal(r.ok, false); assert.equal(r.code, 'panne');
    assert.ok(r.restauration.tentee && r.restauration.ok, JSON.stringify({ ...r.restauration, store: undefined }));
    assert.deepEqual(await etatDuMagasin(r.restauration.store), avant, 'journal, objets, alias, file d’envoi, appareil identiques à l’avant');
    const apresPanne = await etatDuMagasin(depart);
    assert.ok(apresPanne.n > avant.n, 'la base en panne est bien dans un état partiel (c’est elle qu’on abandonne)');
  });
}

test('migrerSecurise : refus avant toute écriture (cible réelle, export illisible) : aucune restauration nécessaire, aucune exception', async () => {
  const texte = texteExport(genererExportV1({ graine: 4 }));
  const reel = Object.assign(memoryStore(), { name: 'kotonoha2-local' });
  const r1 = await migrerSecurise({ entree: texte, store: reel, creerMagasin: async () => memoryStore() });
  assert.equal(r1.ok, false); assert.equal(r1.code, 'base-reelle-refusee'); assert.equal(r1.restauration.tentee, false);
  const r2 = await migrerSecurise({ entree: CAS_PH5.tronquee(), store: memoryStore(), creerMagasin: async () => memoryStore() });
  assert.equal(r2.ok, false); assert.equal(r2.code, 'illisible');
  const r3 = await migrerSecurise({ entree: texte, store: null, creerMagasin: async () => memoryStore() });
  assert.equal(r3.code, 'base-reelle-refusee', 'absence de magasin : refusée comme une base non test');
});

for (const [nom, texte] of [['partielle', CAS_PH5.partielle()], ['BOM', CAS_PH5.bom()], ['clés spéciales', CAS_PH5.clesSpeciales()], ['éléments mal formés', CAS_PH5.elementsMalFormes()], ['identifiants bloqués', CAS_PH5.identifiantsBloques(BLOQUES).texte]]) {
  test(`idempotence sur état complet (${nom}) : deux migrations donnent exactement le même état, même après retour arrière puis remigration`, async () => {
    const un = await baseDepart();
    const a = await ecrire(texte, un); assert.ok(a.ok, a.message);
    const apresUne = await etatDuMagasin(un);
    const b = await ecrire(texte, un, { now: () => T0 + 5e6 }); assert.ok(b.ok, b.message);
    assert.deepEqual(b.rapport.ecritures, { operations: 0, alias: 0, archive: 0, inventaire: 0 });
    const apresDeux = await etatDuMagasin(un);
    assert.deepEqual(apresDeux, apresUne, 'la seconde migration ne change rien (journal, objets, alias, file, vue)');
    assert.equal((await un.listMeta('v1:archive:')).length, 1); assert.equal((await un.listMeta('v1:inventaire:')).length, 1);
    // retour arrière, puis remigration dans la base restaurée : même état que la première migration
    const rb = await retourArriere({ sauvegarde: a.sauvegarde, creerMagasin: async () => memoryStore(), magasinMigre: un });
    assert.ok(rb.ok);
    const c = await ecrire(texte, rb.store, { now: () => T0 + 9e6 }); assert.ok(c.ok, c.message);
    const apres = await etatDuMagasin(rb.store);
    assert.equal(apres.alias, apresUne.alias); assert.equal(apres.n, apresUne.n);
  });
}

test('refus d’écrire hors base de test : toute base réelle ou inconnue est refusée avant lecture, avec le code base-reelle-refusee', async () => {
  const texte = texteExport(genererExportV1({ graine: 5 }));
  for (const name of ['kotonoha2-local', 'kotonoha2-u-abc', 'kotonoha-core-media', 'kotonoha2-test-', 'autre', '', undefined]) {
    const s = Object.assign(memoryStore(), { name });
    await assert.rejects(() => migrerV1({ entree: texte, mode: 'ecriture', store: s }), (e) => e.code === 'base-reelle-refusee', String(name));
    assert.equal((await s.allOps()).length, 0);
  }
  for (const name of ['memoire', 'kotonoha2-test-ph5', 'kotonoha2-test-a.b_c-1']) {
    const s = Object.assign(memoryStore(), { name });
    assert.ok((await migrerV1({ entree: texte, catalogue: catDe(texte), mode: 'ecriture', store: s, now: () => T0 })).ok, name);
  }
});

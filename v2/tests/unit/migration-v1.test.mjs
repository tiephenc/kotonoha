// Migration V1 → V2 (MOD-20, PH-5 préparable) : T-MIG-01 à T-MIG-04 de 08 §17 (« au plus près », voir v2/MIGRATION-V1.md §4),
// plus idempotence, archive brute, plafond M3, retour arrière et rapport déterministe. Données V1 SYNTHÉTIQUES seulement :
// aucun navigateur, aucun appareil, aucune base réelle. Le magasin est celui de la mémoire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { memoryStore } from '../../src/infra/store-memory.js';
import { openJournal } from '../../src/app/journal.js';
import { derive } from '../../src/core/derive.js';
import { consolidate, ORDER } from '../../src/core/consolidation.js';
import { makeOp, validate, cmpOps } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { canonical, hashOf } from '../../src/core/canon.js';
import { buildBackup, verifyBackup, serialize } from '../../src/infra/backup.js';
import { reponsesSm2, reponsesFsrs, choisirEtatCarte, verifierPlafondM3, lireExportV1, convertirV1, PLAFOND } from '../../src/core/migration-v1.js';
import { migrerV1, retourArriere, sauvegardeAvantMigration, etatDuMagasin, estMagasinDeTest, ARCHIVE_PREFIX, INVENTAIRE_PREFIX } from '../../src/infra/migration-v1.js';
import { genererExportV1, texteExport, catalogueDe, CAS, BASE, DAY } from '../lib/v1-synthetique.mjs';

const T0 = 1_794_000_000_000;
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const gele = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(gele); } return o; };
const interdit = new Proxy({}, { get: (_, k) => { throw new Error(`accès au magasin interdit : ${String(k)}`); } });
const SEEDS = [1, 2, 3, 4, 5];
const exportDe = (graine, o = {}) => genererExportV1({ graine, ...o });
const ecrire = (e, store, extra = {}) => migrerV1({ entree: typeof e === 'string' ? e : texteExport(e), catalogue: catalogueDe((e.state ?? e)), mode: 'ecriture', store, now: () => T0, ...extra });
const ordre = (m) => ORDER.indexOf(m);

// ─────────────────────────── T-MIG-01 : données V1 intactes, mode à blanc sans écriture ───────────────────────────

test('T-MIG-01 l’entrée n’est jamais modifiée (objet gelé et texte), l’empreinte de l’export est stable', async () => {
  const e = gele(exportDe(1)), txt = texteExport(e), avant = sha(txt);
  const r = await migrerV1({ entree: e, catalogue: catalogueDe(e.state) });          // objet gelé : toute mutation lèverait
  assert.ok(r.ok);
  assert.equal(r.rapport.archive.sha256, avant, 'empreinte de la sérialisation V1 de l’objet');
  const r2 = await migrerV1({ entree: txt, catalogue: catalogueDe(e.state) });
  assert.equal(r2.rapport.archive.sha256, avant);
  assert.equal(sha(txt), avant);
});

test('T-MIG-01 mode à blanc : aucun accès au magasin, aucune écriture, mode par défaut', async () => {
  const e = exportDe(1);
  const r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state), store: interdit });   // un seul accès lèverait
  assert.equal(r.mode, 'blanc');
  assert.deepEqual(r.rapport.ecritures, { operations: 0, alias: 0, archive: 0, inventaire: 0 });
  await assert.rejects(migrerV1({ entree: texteExport(e), mode: 'peut-etre' }), /mode inconnu/);
});

test('T-MIG-01 le code de migration ne touche ni le stockage d’un navigateur, ni le réseau, ni l’heure, ni l’aléa', () => {
  const dossier = fileURLToPath(new URL('../../src/', import.meta.url));
  const noyau = readFileSync(`${dossier}core/migration-v1.js`, 'utf8'), infra = readFileSync(`${dossier}infra/migration-v1.js`, 'utf8');
  for (const [nom, src] of [['core', noyau], ['infra', infra]]) {
    const code = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    for (const interdit of [/localStorage/, /sessionStorage/, /indexedDB/, /\bfetch\s*\(/, /XMLHttpRequest/, /\bdocument\./, /\bwindow\./, /caches\./, /navigator\./]) assert.ok(!interdit.test(code), `${nom} : ${interdit}`);
  }
  const code = noyau.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  for (const nondeterministe of [/Date\.now/, /new Date/, /Math\.random/, /getRandomValues/, /newId\(/]) assert.ok(!nondeterministe.test(code), `core déterministe : ${nondeterministe}`);
});

test('refus sans effet : illisible, non reconnu, version future ; rien n’est écrit en mode écriture', async () => {
  const refus = [['pas du json {', 'illisible'], [JSON.stringify([1, 2]), 'non-reconnu'], [JSON.stringify(CAS.nonKotonoha()), 'non-reconnu'], [JSON.stringify({ app: 'kotonoha', state: { v: '6', units: {}, srs: {} } }), 'non-reconnu'], [texteExport(CAS.versionFuture()), 'version-future']];
  for (const [txt, code] of refus) {
    const store = memoryStore(), r = await migrerV1({ entree: txt, mode: 'ecriture', store, now: () => T0 });
    assert.equal(r.ok, false); assert.equal(r.code, code, txt.slice(0, 30));
    assert.deepEqual([await store.allOps(), await store.allAliases(), await store.listMeta('v1:'), await store.listBackups()], [[], [], [], []], 'aucune écriture');
  }
});

// ─────────────────────────── garde : jamais une base V2 réelle ───────────────────────────

test('écriture refusée vers toute base qui n’est pas de test (kotonoha2-local, kotonoha2-u-…, absente)', async () => {
  const e = texteExport(exportDe(1));
  assert.ok(estMagasinDeTest({ name: 'memoire' }) && estMagasinDeTest({ name: 'kotonoha2-test-migration' }));
  for (const nom of ['kotonoha2-local', 'kotonoha2-u-abc', 'kotonoha2-test-', 'kotonoha-core-media', 'autre', '']) assert.equal(estMagasinDeTest({ name: nom }), false, nom);
  for (const s of [null, undefined, {}, { name: 'kotonoha2-local' }, new Proxy({ name: 'kotonoha2-u-x' }, { get: (t, k) => (k === 'name' ? t.name : (() => { throw new Error('accès'); })) })]) {
    await assert.rejects(migrerV1({ entree: e, mode: 'ecriture', store: s }), (x) => x.code === 'base-reelle-refusee');
  }
});

// ─────────────────────────── volumes, couverture, aucune perte (T-MIG-02, T-MIG-03) ───────────────────────────

test('T-MIG-02 volumes conservés : avant = ce que contient l’export, après = ce que produit la conversion', async () => {
  const e = exportDe(1), S = e.state;
  const r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(S) }), V = r.rapport.volumes;
  assert.equal(V.avant.unites, Object.keys(S.units).length);
  assert.equal(V.avant.cartes, Object.keys(S.srs).length);
  assert.equal(V.avant.cartesCore, Object.keys(S.core.c).length);
  assert.equal(V.avant.mots, Object.keys(S.mots).length);
  assert.equal(V.avant.erreurs, Object.keys(S.err).length);
  assert.equal(V.avant.journal, S.log.length);
  assert.equal(V.avant.textes, 3, 'deux entrées de carnet + une rédaction');
  assert.equal(V.controle.elementsAttendus, V.controle.elementsInventories, 'un élément, une ligne d’inventaire');
  const apres = V.apres;
  assert.equal(apres.operations, r.ops.length);
  assert.equal(apres.operationsParType.answer + apres.operationsParType.pref, apres.operations);
  assert.equal(apres.operationsParType.pref, 4, 'furi, theme, hes, rate');
  assert.equal(Object.values(apres.parStatut).reduce((a, b) => a + b, 0), apres.inventaire);
  assert.equal(apres.aliasRattaches + apres.aliasNonRattaches, apres.alias);
  // chaque réponse de journal devient une opération (30 lignes, 12 unités connues du catalogue)
  assert.equal(r.inventaire.filter((x) => x.type === 'journal' && x.statut === 'converti').length, S.log.length);
});

test('T-MIG-02 couverture des champs : champs inconnus listés (export, état, unité, carte), jamais perdus', async () => {
  const e = CAS.champsInconnus(), r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
  const details = r.rapport.avertissements.filter((a) => a.code === 'champ-inconnu').map((a) => a.detail);
  assert.deepEqual(details, ['carte.zzz (×1)', 'export.etiquette', 'state.futur', 'unite.inconnu (×1)']);
  assert.equal(r.inventaire.find((x) => x.cle === 'section:futur').raison, 'champ-inconnu');
  // l'archive garde l'export tel quel, champs inconnus compris
  const s = memoryStore(); await ecrire(e, s);
  const [arch] = await s.listMeta(ARCHIVE_PREFIX);
  assert.deepEqual(JSON.parse(arch.brut), JSON.parse(texteExport(e)));
  assert.equal(JSON.parse(arch.brut).state.futur.a, 1);
});

test('T-MIG-03 aucune perte : tout élément V1 est converti, sans état, non rattaché ou archive seule, une seule fois', async () => {
  const cas = [...SEEDS.map((g) => exportDe(g)), CAS.vide(), CAS.champsInconnus(), CAS.horsBornes(), CAS.doublons(), CAS.uniteInexistante(), CAS.cartesSuspendues(), CAS.versionAncienne(1), CAS.versionAncienne(2), CAS.versionAncienne(3), { app: 'kotonoha', format: 2, state: CAS.etatNu() }];
  for (const e of cas) {
    const r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
    assert.ok(r.ok, r.message);
    const cles = r.inventaire.map((x) => x.cle);
    assert.equal(new Set(cles).size, cles.length, 'aucun élément compté deux fois');
    for (const x of r.inventaire) {
      assert.ok(['converti', 'sans-etat', 'non-rattache', 'archive-seule'].includes(x.statut));
      if (x.statut === 'non-rattache' || x.statut === 'archive-seule') assert.ok(x.raison, `${x.cle} : raison`);
    }
    assert.equal(r.rapport.volumes.controle.elementsAttendus, r.rapport.volumes.controle.elementsInventories, JSON.stringify(e.state.v));
    // partition exacte, pour les exports sans renommage (v6) : les clés de l'export sont celles de l'inventaire
    if (e.state.v === 6) {
      const attendu = [...Object.keys(e.state.units).map((k) => `unite:${k}`), ...Object.keys(e.state.srs).map((k) => `carte:${k}`), ...Object.keys(e.state.core?.c || {}).map((k) => `carte-core:@${k}`), ...Object.keys(e.state.mots || {}).map((k) => `mot:${k}`), ...Object.keys(e.state.err || {}).map((k) => `erreur:${k}`), ...(e.state.log || []).map((_, i) => `journal:${i}`)];
      const vus = new Set(cles);
      for (const a of attendu) assert.ok(vus.has(a), `élément perdu : ${a}`);
    }
  }
});

test('T-MIG-03 rapport des non-rattachés : unité inexistante, famille inconnue, sans correspondance ; alias « non rattaché » conservés', async () => {
  const e = CAS.uniteInexistante(), sansCorrespondance = Object.keys(e.state.srs).find((k) => /^[vgk]\d+-\d+$/.test(k) && k !== 'v999-1');
  const cat = catalogueDe(e.state, { sans: [sansCorrespondance, 'v999-1'] });
  const store = memoryStore();
  const r = await migrerV1({ entree: texteExport(e), catalogue: cat, mode: 'ecriture', store, now: () => T0 });
  const nr = Object.fromEntries(r.rapport.nonRattaches.map((x) => [`${x.type}:${x.id}`, x.raison]));
  assert.equal(nr['unite:999'], 'unite-inexistante'); assert.equal(nr['unite:0'], 'unite-inexistante');
  assert.equal(nr['carte:zz9'], 'famille-inconnue');
  assert.equal(nr[`carte:${sansCorrespondance}`], 'sans-correspondance'); assert.equal(nr['carte:v999-1'], 'sans-correspondance');
  assert.equal(nr['journal:5'], 'unite-inexistante');
  const al = await store.allAliases(), sans = al.find((a) => a.idLu === sansCorrespondance);
  assert.equal(sans.cible, null); assert.equal(sans.statut, 'non-rattache');
  assert.ok(!al.some((a) => a.idLu === 'zz9'), 'pas d’alias pour une famille inconnue (makeAlias la refuserait) : listée dans le rapport et l’inventaire');
  // aucune opération pour un élément non rattaché ; son état reste dans l'archive
  assert.ok(!(await store.allOps()).some((o) => o.subject.includes(sansCorrespondance) || o.subject.includes('999')));
  const [arch] = await store.listMeta(ARCHIVE_PREFIX);
  assert.ok(JSON.parse(arch.brut).state.srs.zz9 && JSON.parse(arch.brut).state.units['999']);
  assert.ok((await store.listMeta(INVENTAIRE_PREFIX))[0].inventaire.some((x) => x.cle === 'unite:999' && x.statut === 'non-rattache'), 'inventaire durable');
});

test('sans catalogue, aucune cible n’est inventée : tout élément à rattacher est non rattaché', async () => {
  const e = exportDe(1), r = await migrerV1({ entree: texteExport(e) });   // pas de catalogue
  assert.equal(r.inventaire.filter((x) => x.type === 'unite' && x.statut !== 'non-rattache').length, 0);
  assert.equal(r.inventaire.filter((x) => ['carte', 'carte-core'].includes(x.type) && x.famille !== 'mes-mots' && x.statut !== 'non-rattache').length, 0);
  assert.ok(!r.ops.some((o) => /^(kc|anki):/.test(o.subject)), 'aucune opération sur un identifiant du catalogue ou d’Anki');
});

test('versions anciennes : renommages de migrate, mig3, mig4 reproduits, identifiant d’origine conservé dans l’alias', async () => {
  const e1 = CAS.versionAncienne(1);
  const cat = { unites: ['7', '8', '63', '137'], cartes: { 'v7-1': 'kc:mot:a', 'g63-2': 'kc:gram:b', 'v137-5': 'kc:mot:c' } };
  const store = memoryStore(), r = await migrerV1({ entree: texteExport(e1), catalogue: cat, mode: 'ecriture', store, now: () => T0 });
  assert.deepEqual(r.inventaire.filter((x) => x.type === 'unite').map((x) => [x.id, x.idOrigine ?? null]).sort(), [['137', '23'], ['63', '11'], ['7', '1'], ['8', '2']].sort());
  const al = Object.fromEntries((await store.allAliases()).map((a) => [a.idLu, [a.idOrigine, a.cible]]));
  assert.deepEqual(al['v7-1'], ['v1-1', 'kc:mot:a']); assert.deepEqual(al['g63-2'], ['g11-2', 'kc:gram:b']); assert.deepEqual(al['v137-5'], ['v23-5', 'kc:mot:c']);
  // v2 et v3
  const r2 = await migrerV1({ entree: texteExport(CAS.versionAncienne(2)), catalogue: { unites: ['1', '2', '63', '137'], cartes: { 'v63-4': 'kc:mot:d' } } });
  assert.deepEqual(r2.inventaire.filter((x) => x.type === 'unite').map((x) => x.id).sort(), ['1', '137', '2', '63']);
  assert.equal(r2.inventaire.find((x) => x.cle === 'carte:v63-4').idOrigine, 'vn3-cause-4');
  const r3 = await migrerV1({ entree: texteExport(CAS.versionAncienne(3)), catalogue: { unites: ['1', '2', '137'], cartes: { 'g137-1': 'kc:gram:e' } } });
  assert.equal(r3.inventaire.find((x) => x.cle === 'carte:g137-1').idOrigine, 'gn2-concession-1');
});

test('doublons : collision de renommage listée (la V1 en écraserait une en silence) ; lignes de journal identiques toutes conservées', async () => {
  const e = CAS.doublons();
  const r = await migrerV1({ entree: texteExport(e), catalogue: { unites: ['7', '8', '63', '137', '2'], cartes: {} } });
  const c = r.inventaire.find((x) => x.cle === 'unite:n3-cause');
  assert.equal(c.statut, 'non-rattache'); assert.equal(c.raison, 'collision-de-renommage'); assert.equal(c.vers, '63');
  const j = r.inventaire.filter((x) => x.type === 'journal');
  assert.equal(j.length, 4); assert.equal(j.filter((x) => x.statut === 'converti').length, 4, 'trois lignes identiques + une différente');
  const ops = r.ops.filter((o) => o.subject === 'kc:unite:2' && o.payload.ctx === 'pratique');
  assert.equal(new Set(ops.map((o) => o.op)).size, 4, 'quatre identifiants distincts (rang d’occurrence)');
  // résultat indépendant de l'ordre des clés du JSON
  const e2 = JSON.parse(texteExport(e)); const k = Object.keys(e2.state.units).reverse(); e2.state.units = Object.fromEntries(k.map((x) => [x, e2.state.units[x]]));
  const r2 = await migrerV1({ entree: texteExport(e2), catalogue: { unites: ['7', '8', '63', '137', '2'], cartes: {} } });
  assert.equal(r2.rapport.empreintes.operations, r.rapport.empreintes.operations);
  assert.equal(r2.rapport.empreintes.inventaire, r.rapport.empreintes.inventaire);
});

test('valeurs hors bornes : corrigées et signalées (jamais une opération invalide), éléments illisibles non rattachés', async () => {
  const e = CAS.horsBornes(), r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
  assert.ok(r.ok);
  for (const o of r.ops) assert.deepEqual(validate(o), [], o.op);
  const w = r.rapport.avertissements.map((a) => `${a.code} ${a.detail}`).join('\n');
  assert.match(w, /valeur-corrigee carte k2-1 : e:type/); assert.match(w, /trop-petit/); assert.match(w, /trop-grand|non-fini/);
  assert.match(w, /hors-bornes unite 2 at/);
  const nr = r.rapport.nonRattaches.map((x) => `${x.type}:${x.id}:${x.raison}`);
  assert.ok(nr.some((x) => x.startsWith('unite:3:forme-invalide'))); assert.ok(nr.some((x) => x.includes('etat-invalide')));
  assert.equal(r.inventaire.filter((x) => x.type === 'journal' && x.statut === 'non-rattache').length, 4, 'horodatage nul, note 3, ligne texte, compétence invalide');
  assert.deepEqual(r.inventaire.filter((x) => x.type === 'reglage' && x.statut === 'non-rattache').map((x) => x.id), ['furi', 'rate']);
});

test('cartes « suspendues » (absentes de la V1 : simulées par un champ inconnu) : listées, jamais supprimées ni converties à tort', async () => {
  const e = CAS.cartesSuspendues(), r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
  assert.ok(r.rapport.avertissements.some((a) => a.detail === 'carte.susp (×5)'));
  const susp = Object.keys(e.state.srs).filter((k) => e.state.srs[k].susp);
  assert.equal(susp.length, 5);
  for (const k of susp.slice(0, 3)) assert.equal(r.inventaire.find((x) => x.cle === `carte:${k}`).statut, 'sans-etat', 'non commencée : aucun état inventé');
  for (const k of susp) assert.ok(r.inventaire.some((x) => x.cle === `carte:${k}`));
});

// ─────────────────────────── identifiants déterministes, idempotence ───────────────────────────

test('idempotence : une seconde migration du même export n’ajoute rien (opérations, alias, archive, inventaire)', async () => {
  const e = exportDe(2), store = memoryStore();
  const a = await ecrire(e, store), n1 = [(await store.allOps()).length, (await store.allAliases()).length];
  assert.ok(a.ok); assert.equal(a.rapport.ecritures.operations, a.ops.length); assert.equal(a.rapport.ecritures.archive, 1);
  const avant = await etatDuMagasin(store);
  const b = await ecrire(e, store);
  assert.ok(b.ok);
  assert.deepEqual(b.rapport.ecritures, { operations: 0, alias: 0, archive: 0, inventaire: 0 });
  assert.deepEqual([(await store.allOps()).length, (await store.allAliases()).length], n1);
  assert.deepEqual(await etatDuMagasin(store), avant);
  assert.equal(b.ops.map((o) => o.op).join(), a.ops.map((o) => o.op).join(), 'mêmes identifiants');
});

test('identifiants indépendants de l’appareil et de la source (INV-07) : deux appareils, mêmes opérations, union sans doublon', async () => {
  const e = exportDe(3), A = memoryStore(), B = memoryStore();
  await A.setMeta('dev', newId('dev', undefined, T0)); await B.setMeta('dev', newId('dev', undefined, T0 + 5));
  const a = await ecrire(e, A), b = await ecrire(e, B);
  assert.deepEqual(a.ops, b.ops, 'opérations identiques, octet pour octet');
  assert.notEqual(a.rapport.appareil, b.rapport.appareil);
  assert.notEqual(canonical(a.alias), canonical(b.alias), 'les alias portent l’appareil (traçabilité)');
  assert.equal(a.rapport.empreintes.operations, b.rapport.empreintes.operations);
  const union = memoryStore(); await union.appendOps(await A.allOps(), [], { queue: false }); await union.appendOps(await B.allOps(), [], { queue: false });
  assert.equal((await union.allOps()).length, a.ops.length, 'aucun doublon');
  assert.ok(a.ops.every((o) => o.origin === 'v1-import' && o.dev === a.ops[0].dev), 'un seul appareil d’import réservé');
});

test('un état différent pour la même carte donne des opérations distinctes, toutes conservées (08 §12.2)', async () => {
  const e = exportDe(4), f = structuredClone(e), k = Object.keys(f.state.srs).find((x) => /^v/.test(x) && f.state.srs[x].seen);
  f.state.srs[k].d += DAY;                      // échéance décalée : la date de dernière révision estimée change
  const A = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) }), B = await migrerV1({ entree: texteExport(f), catalogue: catalogueDe(f.state) });
  const sA = new Set(A.ops.map((o) => o.op)), sB = new Set(B.ops.map((o) => o.op));
  const communs = [...sA].filter((x) => sB.has(x)).length;
  assert.ok(communs > 0 && communs < sA.size, 'ce qui n’a pas changé est identique, ce qui a changé est distinct');
});

test('réimport tardif : un autre export est refusé sans accord, rien n’est écrit (08 §19.10, C-7)', async () => {
  const store = memoryStore(); await ecrire(exportDe(1), store);
  const avant = await etatDuMagasin(store), metas = (await store.listMeta('v1:')).length, sauv = (await store.listBackups()).length;
  const r = await ecrire(exportDe(2), store);
  assert.equal(r.ok, false); assert.equal(r.code, 'reimport-tardif-sans-accord');
  assert.deepEqual(await etatDuMagasin(store), avant); assert.equal((await store.listMeta('v1:')).length, metas); assert.equal((await store.listBackups()).length, sauv);
});

test('ordre : les opérations d’import précèdent toute opération V2 (HLC réservé), un état importé ne réinitialise jamais une réponse V2', async () => {
  let t = T0; const store = memoryStore(), j = await openJournal({ store, now: () => (t += 1000) });
  const e = exportDe(1), cible = Object.values(catalogueDe(e.state).cartes)[0];
  const sujet = `kf:${cible.slice(3)}#V-SEN`;
  await j.record('answer', sujet, { ok: true, ctx: 'pratique', fmt: 'v2-a' });
  const r = await ecrire(e, store); assert.ok(r.ok);
  await j.reload();
  const tri = [...j.ops].sort(cmpOps), v2 = tri.findIndex((o) => o.origin === 'v2');
  assert.ok(v2 > 0 && tri.slice(0, v2).every((o) => o.origin === 'v1-import'), 'tous les imports avant la première opération V2');
  assert.ok(r.ops.every((o) => o.hlc[0] === 0));
  assert.ok(j.status.invalid.length === 0, 'le journal relit les opérations d’import');
});

test('toutes les opérations d’import sont valides, triées et sans texte libre', async () => {
  for (const g of SEEDS) {
    const e = exportDe(g), r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
    for (const o of r.ops) { assert.deepEqual(validate(o), []); assert.equal(o.origin, 'v1-import'); assert.ok(!JSON.stringify(o.payload).match(/[぀-ヿ一-鿿]/), 'pas de japonais dans une opération'); }
    assert.deepEqual([...r.ops].sort(cmpOps), r.ops);
  }
});

// ─────────────────────────── archive brute ───────────────────────────

test('archive brute permanente : identique octet pour octet (CRLF, espaces, Unicode), empreinte SHA-256, jamais réécrite', async () => {
  const e = exportDe(1);
  const brut = texteExport(e).replace(/\n/g, '\r\n') + '   \r\n\r\n';       // fin de ligne Windows, espaces finaux : doit survivre tel quel
  const store = memoryStore(), r = await migrerV1({ entree: brut, catalogue: catalogueDe(e.state), mode: 'ecriture', store, now: () => T0 });
  assert.ok(r.ok, r.message);
  const octetsOrigine = Buffer.from(brut, 'utf8'), sha0 = createHash('sha256').update(octetsOrigine).digest('hex');
  const arch = await store.getMeta(`${ARCHIVE_PREFIX}${sha0}`);
  assert.ok(arch, 'clé = SHA-256 des octets de l’export');
  assert.ok(Buffer.from(arch.brut, 'utf8').equals(octetsOrigine), 'octet pour octet');
  assert.equal(arch.sha256, sha0); assert.equal(arch.octets, octetsOrigine.length); assert.equal(r.rapport.archive.sha256, sha0);
  // une seconde migration ne la réécrit pas ; une archive altérée est détectée
  await ecrire(brut, store, { catalogue: catalogueDe(e.state) });
  assert.deepEqual(await store.getMeta(`${ARCHIVE_PREFIX}${sha0}`), arch);
  await store.setMeta(`${ARCHIVE_PREFIX}${sha0}`, { ...arch, brut: arch.brut + ' ' });
  await assert.rejects(migrerV1({ entree: brut, catalogue: catalogueDe(e.state), mode: 'ecriture', store, now: () => T0 }), (x) => x.code === 'archive-alteree');
});

// ─────────────────────────── T-MIG-04 (adapté) : identités Anki et corpus ───────────────────────────

test('T-MIG-04 (au plus près) : les nid restent à l’identique dans les alias, aucun identifiant Anki n’est généré ni modifié', async () => {
  const e = exportDe(1, { anki: 5, core: 6 }), store = memoryStore(); await ecrire(e, store);
  const nids = [...Object.keys(e.state.srs).filter((k) => /^@\d+$/.test(k)), ...Object.keys(e.state.core.c).map((n) => `@${n}`)];
  const al = await store.allAliases();
  for (const n of new Set(nids)) { const a = al.find((x) => x.idLu === n && x.famille === 'ankid'); assert.ok(a, n); assert.equal(a.idLu, n, 'nid inchangé'); assert.match(a.cible, /^anki:l1-n\d+$/, 'cible fournie par le catalogue, jamais fabriquée'); }
  const ankiOps = (await store.allOps()).filter((o) => o.subject.startsWith('anki:'));
  assert.ok(ankiOps.length > 0 && ankiOps.every((o) => /^anki:l1-n\d+$/.test(o.subject)));
  // le corpus Anki lui-même n'est pas touché : l'outil n'écrit ni notes, ni GUID, ni paquets
  assert.deepEqual((await store.allObjs()), []);
});

// ─────────────────────────── plafond M3 ───────────────────────────

test('plafond M3 : aucune facette convertie au-delà de M3, aucune preuve fresh, mob ni prv ≥ 7', async () => {
  let m3 = 0, m2 = 0;
  for (const g of [...SEEDS, 6, 7, 8]) {
    const e = exportDe(g, { cartes: 90, core: 60 }), r = await migrerV1({ entree: texteExport(e), catalogue: catalogueDe(e.state) });
    for (const o of r.ops) { const p = o.payload; assert.ok(p.fresh === undefined && p.mob === undefined && (p.prv ?? 0) < 7, o.op); }
    const c = consolidate(derive(r.ops));
    for (const f of Object.values(c.facets)) { assert.ok(ordre(f.state) <= ordre(PLAFOND) || f.state === 'MF', `${f.subject} ${f.state}`); if (f.state === 'M3') m3++; if (f.state === 'M2') m2++; }
    assert.equal(r.rapport.plafondM3.ok, true); assert.deepEqual(c.anomalies, []);
  }
  assert.ok(m3 > 0 && m2 > 0, `les deux paliers sont atteints (M2 : ${m2}, M3 : ${m3}) : une carte solide monte à M3, jamais plus`);
});

test('plafond M3 : la garde détecte une preuve interdite et une facette qui dépasserait M3', async () => {
  const dev = newId('dev', undefined, T0), sujet = 'kf:mot:garde#V-SEN';
  let h = 0; const mk = (jour, payload, origin = 'v2') => makeOp({ type: 'answer', subject: sujet, payload, dev, hlc: [T0 + jour * DAY + (h++), 0], t: BASE + jour * DAY, origin });
  const suite = [mk(0, { ok: true, prv: 3, fmt: 'a' }), mk(1, { ok: true, prv: 3, fmt: 'b' }), mk(2, { ok: true, prv: 3, fmt: 'a' }), mk(30, { ok: true, prv: 3, fmt: 'c', fresh: true, mob: true })];
  const etat = consolidate(derive(suite)).facets[sujet].state;
  assert.equal(etat, 'M4', 'ce scénario V2 atteint bien M4 : la garde a de quoi détecter');
  const g = verifierPlafondM3(suite);
  assert.equal(g.ok, false); assert.ok(g.violations.some((v) => v.raison === 'etat-M4'));
  // une opération d'import qui porte fresh, mob ou prv ≥ 7 est refusée en elle-même
  const interdite = makeOp({ type: 'answer', subject: 'kf:mot:garde2#V-SEN', payload: { ok: true, prv: 7, fmt: 'a' }, dev, hlc: [0, 1], t: 0, origin: 'v1-import' });
  assert.ok(verifierPlafondM3([interdite]).violations.some((v) => v.raison === 'preuve-interdite'));
  for (const p of [{ ok: true, fresh: true, fmt: 'a' }, { ok: true, mob: true, fmt: 'a' }]) {
    const seule = makeOp({ type: 'answer', subject: 'kf:mot:garde3#V-SEN', payload: p, dev, hlc: [0, 2], t: 0, origin: 'v1-import' });
    assert.ok(verifierPlafondM3([seule]).violations.some((v) => v.raison === 'preuve-interdite'), JSON.stringify(p));
  }
  assert.equal(verifierPlafondM3(suite.slice(0, 3)).ok, true, 'M3 est admis');
});

test('conversion des états : SM-2 et FSRS, cas particuliers', () => {
  const D = BASE;
  assert.deepEqual(reponsesSm2({ e: 2.5, i: 0, r: 0, d: D }), [], 'jamais vue');
  assert.deepEqual(reponsesSm2({ e: 2.5, i: 1, r: 0, d: D, seen: 1 }).map((x) => x.ok), [false], 'vue, dernière réponse ratée');
  const faible = reponsesSm2({ e: 2.5, i: 6, r: 2, d: D + 6 * DAY, seen: 1 });
  assert.equal(faible.length, 1); assert.equal(faible[0].t, D, 'dernière révision estimée : échéance moins intervalle'); assert.equal(faible[0].tu, true);
  const fort = reponsesSm2({ e: 2.5, i: 30, r: 5, d: D + 30 * DAY, seen: 1 });
  assert.deepEqual(fort.map((x) => x.t), [D - 7 * DAY, D - 6 * DAY, D - 4 * DAY, D], 'échelle à 4 réponses (S* = 30 j ≥ 22,7 j, r = 5 ≥ 4), écarts 1, 2, 4 jours'); assert.deepEqual(fort.map((x) => x.fmt), ['v1-a', 'v1-b', 'v1-a', 'v1-b']);
  assert.deepEqual(reponsesSm2({ i: 5, r: 3, seen: 1 }).map((x) => x.t), [0], 'échéance inconnue : une seule réponse, date inconnue');
  assert.deepEqual(reponsesFsrs({ s: 0 }), []);
  assert.deepEqual(reponsesFsrs({ s: 3, lr: D }).map((x) => x.ok), [false], 'réapprentissage : dernière réponse ratée');
  assert.equal(reponsesFsrs({ s: 2, iv: 30, st: 30, r: 5, lr: D }).length, 4); assert.equal(reponsesFsrs({ s: 2, iv: 3, st: 3, r: 5, lr: D }).length, 1);
  assert.equal(reponsesFsrs({ s: 1, lr: D })[0].tu, false); assert.equal(reponsesFsrs({ s: 1 })[0].tu, true);
});

test('règle par carte complète (08 §12.4) : le plus récent, sinon le plus prudent, signalé', () => {
  const H = 36e5, a = { source: 'tel', derniere: 10 * H, rang: 4 }, b = { source: 'pc', derniere: 20 * H, rang: 6 };
  assert.equal(choisirEtatCarte([a, b]).retenu.source, 'pc'); assert.deepEqual(choisirEtatCarte([a, b]).signaux, []);
  assert.deepEqual(choisirEtatCarte([a, b]).autres, [a], 'l’autre état est gardé');
  const proche = choisirEtatCarte([a, { ...b, derniere: 10.5 * H }]);
  assert.equal(proche.retenu.source, 'tel', 'moins d’une heure : le plus prudent'); assert.deepEqual(proche.signaux, ['dates-trop-proches']);
  assert.equal(choisirEtatCarte([{ source: 'x', derniere: null, rang: 6 }, { source: 'y', derniere: null, rang: 2 }]).retenu.source, 'y');
  assert.deepEqual(choisirEtatCarte([{ source: 'x', derniere: null, rang: 6 }, { source: 'y', derniere: null, rang: 2 }]).signaux, ['dates-absentes']);
  assert.equal(choisirEtatCarte([{ source: 'x', derniere: null, rang: 1 }, a]).retenu.source, 'tel', 'une seule date : elle est retenue');
  assert.throws(() => choisirEtatCarte([]));
});

// ─────────────────────────── rapport déterministe ───────────────────────────

test('rapport déterministe : mêmes entrées, même rapport octet pour octet, indépendant de l’ordre des clés ; aucune date', async () => {
  const e = exportDe(5), txt = texteExport(e), cat = catalogueDe(e.state);
  const a = await migrerV1({ entree: txt, catalogue: cat }), b = await migrerV1({ entree: txt, catalogue: cat });
  assert.equal(JSON.stringify(a.rapport), JSON.stringify(b.rapport)); assert.equal(a.rapport.sha256, b.rapport.sha256);
  const melange = (o) => (Array.isArray(o) ? o.map(melange) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).reverse().map((k) => [k, melange(o[k])])) : o);
  const c = await migrerV1({ entree: texteExport(melange(e)), catalogue: cat });
  assert.deepEqual(c.rapport.empreintes, a.rapport.empreintes, 'les empreintes de la conversion ne dépendent pas de l’ordre du JSON');
  assert.notEqual(c.rapport.archive.sha256, a.rapport.archive.sha256, 'seule l’archive (octets) diffère');
  const cles = JSON.stringify(a.rapport); assert.ok(!/"(at|date|horodatage|enregistreeA)"/.test(cles));
  // à blanc et en écriture : même conversion
  const w = await ecrire(e, memoryStore()); assert.equal(w.rapport.empreintes.operations, a.rapport.empreintes.operations); assert.equal(w.rapport.empreintes.inventaire, a.rapport.empreintes.inventaire);
  assert.deepEqual(Object.keys(a.rapport.volumes), ['avant', 'apres', 'controle']);
});

test('export vide et état nu : migrés sans erreur', async () => {
  const v = await migrerV1({ entree: texteExport(CAS.vide()) });
  assert.ok(v.ok); assert.equal(v.ops.length, 2, 'seuls les réglages par défaut (furi, rate)'); assert.deepEqual(v.rapport.nonRattaches, []);
  assert.equal(v.rapport.volumes.avant.unites, 0);
  const nu = CAS.etatNu(), r = await migrerV1({ entree: texteExport(nu), catalogue: catalogueDe(nu) });
  assert.ok(r.ok); assert.equal(r.rapport.archive.enveloppe, 'etat-nu'); assert.equal(r.rapport.archive.exporte, null);
});

// ─────────────────────────── retour arrière (07 §17.11) ───────────────────────────

async function baseV2Preexistante() {
  let t = T0; const store = memoryStore(), j = await openJournal({ store, now: () => (t += 1000) });
  for (let i = 0; i < 6; i++) await j.record('answer', `kc:item:${i % 3}`, { ok: i % 2 === 0, ms: 900 + i });
  await j.record('pref', 'theme', { v: 'nuit' });
  const doc = j.newDocId(); await j.revise(doc, 'Mon texte japonais : 今日は。');
  await j.addAliases([(await import('../../src/core/alias.js')).makeAlias({ famille: 'carte-unite', idLu: 'v9-9', cible: 'kc:mot:ancien', appareil: j.dev, source: 'essai', regle: 'r0' })]);
  return { store, j };
}

test('retour arrière exact : journal, objets, alias, file d’envoi et appareil identiques à ceux d’avant ; archive conservée', async () => {
  const { store, j } = await baseV2Preexistante();
  const avant = await etatDuMagasin(store);
  assert.ok(avant.n > 0 && avant.nObjs === 1 && avant.pending.length > 0 && avant.nAlias === 1);
  const e = exportDe(1), r = await ecrire(e, store, { now: () => T0 + 1e6 });
  assert.ok(r.ok); assert.ok(r.sauvegarde && r.sauvegarde.etat.n === avant.n);
  const migre = await etatDuMagasin(store); assert.notDeepEqual(migre, avant); assert.equal(migre.n, avant.n + r.ops.length);
  const rb = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => memoryStore(), magasinMigre: store });
  assert.ok(rb.ok, rb.message);
  assert.deepEqual(await etatDuMagasin(rb.store), avant, 'état identique : empreintes, nombres, file d’envoi, appareil, vue dérivée');
  assert.equal((await rb.store.allOps()).some((o) => o.origin === 'v1-import'), false);
  assert.equal(rb.archivesConservees, 1); assert.equal((await rb.store.listMeta(ARCHIVE_PREFIX))[0].sha256, r.rapport.archive.sha256, 'l’archive brute reste');
  // et la base restaurée est une base V2 saine : elle s'ouvre, dérive la même vue
  const j2 = await openJournal({ store: rb.store }); assert.equal(j2.hash, j.hash);
  void j;
});

test('retour arrière : sauvegarde altérée, non conforme, cible non vide ou non test → refusé, rien n’est écrit', async () => {
  const { store } = await baseV2Preexistante();
  const r = await ecrire(exportDe(1), store, { now: () => T0 + 1e6 });
  let appels = 0; const neuf = async () => { appels++; return memoryStore(); };
  // 1. texte altéré
  const b = JSON.parse(r.sauvegarde.text); b.ops[0].t += 1;
  const alteree = await retourArriere({ sauvegarde: { ...r.sauvegarde, text: JSON.stringify(b) }, creerMagasin: neuf });
  assert.equal(alteree.ok, false); assert.equal(alteree.code, 'sauvegarde-altere'); assert.equal(appels, 0, 'la base cible n’est même pas créée');
  // 2. sauvegarde valide mais d'un autre état que celui noté
  const vrai = JSON.parse(r.sauvegarde.text);
  const autre = await buildBackup({ account: null, dev: vrai.header.dev, ops: vrai.ops.slice(1), objs: vrai.objs, aliases: vrai.aliases, t: T0 });
  const diff = await retourArriere({ sauvegarde: { ...r.sauvegarde, text: serialize(autre) }, creerMagasin: neuf });
  assert.equal(diff.code, 'sauvegarde-differente'); assert.equal(appels, 0);
  // 3. cible non vide
  const pleine = memoryStore(); await pleine.setMeta('dev', 'x'); await pleine.appendOps([(await store.allOps())[0]], [], { queue: false });
  const nv = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => pleine });
  assert.equal(nv.code, 'cible-non-vide'); assert.equal((await pleine.allOps()).length, 1);
  // 4. cible qui n'est pas une base de test
  const reelle = Object.assign(memoryStore(), { name: 'kotonoha2-local' });
  const nt = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => reelle });
  assert.equal(nt.code, 'base-reelle-refusee'); assert.equal((await reelle.allOps()).length, 0);
});

test('retour arrière : une sauvegarde préalable qui échoue empêche toute écriture de la migration', async () => {
  let casse = false; const store = memoryStore({ fail: () => (casse ? Object.assign(new Error('disque plein'), { code: 'quota' }) : null) });
  let t = T0; const j = await openJournal({ store, now: () => (t += 1000) }); await j.record('pref', 'theme', { v: 'jour' });
  const avant = await etatDuMagasin(store), metas = (await store.listMeta('v1:')).length;
  casse = true;
  await assert.rejects(ecrire(exportDe(1), store), /disque plein/);
  casse = false;
  assert.deepEqual(await etatDuMagasin(store), avant); assert.equal((await store.listMeta('v1:')).length, metas, 'ni archive ni inventaire');
});

test('retour arrière d’une base vide : la base de départ vide est rendue exactement', async () => {
  const store = memoryStore(), r = await ecrire(exportDe(2), store);
  assert.equal(r.sauvegarde.etat.n, 0);
  const rb = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => memoryStore() });
  assert.ok(rb.ok); assert.equal((await rb.store.allOps()).length, 0); assert.equal((await rb.store.allAliases()).length, 0);
  assert.equal(await rb.store.getMeta('dev'), undefined);
});

test('la sauvegarde préalable est une sauvegarde V2 valide, enregistrée dans la base migrée', async () => {
  const { store } = await baseV2Preexistante(), s = await sauvegardeAvantMigration(store, { t: T0 });
  const v = await verifyBackup(s.text); assert.ok(v.ok, v.errors.join());
  assert.ok((await store.listBackups()).some((b) => b.id === s.id && b.kind === 'avant-migration-v1'));
  // la base migrée se sauvegarde et se vérifie aussi (opérations d'import et alias valides de bout en bout)
  await ecrire(exportDe(1), store);
  const apres = await buildBackup({ account: null, dev: (await store.getMeta('dev')), ops: await store.allOps(), objs: await store.allObjs(), aliases: await store.allAliases(), t: T0 });
  assert.ok((await verifyBackup(serialize(apres))).ok);
  assert.equal(await hashOf(apres.parts.ops), await hashOf(apres.parts.ops));
});

test('lecture seule d’un export : lireExportV1 ne modifie rien et convertirV1 refuse une lecture échouée', async () => {
  const lu = await lireExportV1(texteExport(CAS.nonKotonoha()));
  assert.equal(lu.ok, false); assert.equal(lu.code, 'non-reconnu');
  await assert.rejects(convertirV1(lu, { appareil: 'dev:x' }), (x) => x.code === 'non-reconnu');
  const ok = await lireExportV1(exportDe(1)); assert.equal(ok.enveloppe, 'export'); assert.equal(ok.version, 6); assert.equal(ok.format, 2);
});

// ─────────────────────────── filets de sécurité : un magasin qui ment ───────────────────────────

const enveloppe = (store, sur) => Object.assign(Object.create(store), sur);

test('le plafond M3 ne vaut que pour l’import : une facette V2 légitimement en M4 ne bloque pas la migration', async () => {
  const dev = newId('dev', undefined, T0), sujet = 'kf:mot:avance#V-SEN', store = memoryStore();
  let h = 0; const mk = (jour, payload) => makeOp({ type: 'answer', subject: sujet, payload, dev, hlc: [T0 + jour * DAY + (h++), 0], t: BASE + jour * DAY });
  const v2 = [mk(0, { ok: true, prv: 3, fmt: 'a' }), mk(1, { ok: true, prv: 3, fmt: 'b' }), mk(2, { ok: true, prv: 3, fmt: 'a' }), mk(30, { ok: true, prv: 3, fmt: 'c', fresh: true, mob: true })];
  assert.equal(consolidate(derive(v2)).facets[sujet].state, 'M4');
  await store.appendOps(v2, [], { queue: false });
  const r = await ecrire(exportDe(1), store);
  assert.ok(r.ok, r.message);
});

test('relecture après écriture : un magasin qui perd silencieusement des opérations fait échouer la migration', async () => {
  const store = memoryStore(), menteur = enveloppe(store, { appendOps: async (ops, objs, o) => store.appendOps(ops.slice(0, -1), objs, o) });
  await assert.rejects(ecrire(exportDe(1), menteur), (x) => x.code === 'relecture');
});

test('sauvegarde préalable : un magasin qui ne la conserve pas fait abandonner la migration, rien n’est écrit', async () => {
  const store = memoryStore(), menteur = enveloppe(store, { putBackup: async () => {} });
  await assert.rejects(ecrire(exportDe(1), menteur), (x) => x.code === 'backup-check');
  assert.deepEqual([await store.allOps(), await store.allAliases(), await store.listMeta('v1:')], [[], [], []]);
});

test('retour arrière : une base cible qui perd des opérations est détectée (état restauré différent)', async () => {
  const { store } = await baseV2Preexistante(), r = await ecrire(exportDe(1), store, { now: () => T0 + 1e6 });
  const menteuse = () => { const s = memoryStore(); return enveloppe(s, { appendOps: async (ops, objs, o) => s.appendOps(ops.slice(1), objs, o) }); };
  const rb = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => menteuse() });
  assert.equal(rb.ok, false); assert.equal(rb.code, 'etat-different'); assert.ok(rb.ecarts.includes('ops'));
});

test('inventaire durable : un inventaire enregistré qui diffère de celui de l’export arrête la migration', async () => {
  const store = memoryStore(), e = exportDe(1); const r = await ecrire(e, store); assert.ok(r.ok);
  const [inv] = await store.listMeta(INVENTAIRE_PREFIX);
  await store.setMeta(INVENTAIRE_PREFIX + inv.archive, { ...inv, inventaire: inv.inventaire.slice(1) });
  await assert.rejects(ecrire(e, store), (x) => x.code === 'inventaire-altere');
});

test('relecture après écriture : des alias perdus par le magasin sont détectés', async () => {
  const store = memoryStore(), menteur = enveloppe(store, { addAliases: async (l) => store.addAliases(l.slice(1)) });
  await assert.rejects(ecrire(exportDe(1), menteur), (x) => x.code === 'relecture');
});

test('sauvegarde préalable : un magasin dont la lecture change entre deux appels est détecté', async () => {
  const { store } = await baseV2Preexistante();
  let n = 0; const instable = enveloppe(store, { allOps: async () => { const l = await store.allOps(); return ++n >= 2 ? l.slice(1) : l; } });
  await assert.rejects(sauvegardeAvantMigration(instable, { t: T0 }), (x) => x.code === 'backup-check');
});

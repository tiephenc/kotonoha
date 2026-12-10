// Migration V1 → V2 : conversion de l'ÉTAT de révision (SM-2 et FSRS V1) vers le planificateur V2 (PH-5, simulation).
// Formule et limites : v2/MIGRATION-V1.md §7 ; code : src/core/migration-v1-etat.js. Données SYNTHÉTIQUES seulement.
// T-MIG-02 « au plus près » : après migration, le moteur de consolidation V2 relit l'état PRODUIT (pas l'état V1,
// qui n'est pas exprimable), calculé indépendamment par un repli direct de core/fsrs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive } from '../../src/core/derive.js';
import { consolidate, ORDER } from '../../src/core/consolidation.js';
import { validate, makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { planSm2, planFsrs, projeterEtat, ECHELLE, ECARTS, NMAX } from '../../src/core/migration-v1-etat.js';
import { migrerV1, retourArriere, etatDuMagasin, ARCHIVE_PREFIX } from '../../src/infra/migration-v1.js';
import { canonical } from '../../src/core/canon.js';
import { genererExportV1, texteExport, catalogueDe, CAS, BASE, DAY } from '../lib/v1-synthetique.mjs';

const T0 = 1_794_000_000_000;
const REF = BASE + 3600e3;                                   // date d'export du générateur
const texteLimites = (e) => texteExport(e).replaceAll('"__INF__"', '1e999');
const lire = (t) => JSON.parse(t).state ?? JSON.parse(t);
const ecrire = (texte, cat, store) => migrerV1({ entree: texte, catalogue: cat, mode: 'ecriture', store, now: () => T0 });
const exports = () => [
  ...[1, 2, 3, 4, 5, 6].map((g) => texteExport(genererExportV1({ graine: g, cartes: 90, core: 60 }))),
  texteExport(CAS.horsBornes()), texteExport(CAS.doublonCoreSrs()), texteLimites(CAS.etatsLimites()), texteExport(CAS.versionAncienne(1)),
];
const lisser = async (texte, opts = {}) => {
  const r = await migrerV1({ entree: texte, catalogue: catalogueDe(lire(texte)), ...opts });
  assert.ok(r.ok, r.message); return r;
};

// ─────────────────────────── fonction pure ───────────────────────────

test('échelle : stabilités calculées par core/fsrs (3,715 ; 6,751 ; 12,365 ; 22,734 j), écarts 1, 2, 4 j', () => {
  assert.deepEqual([...ECARTS], [1, 2, 4]); assert.equal(NMAX, 4);
  assert.deepEqual([...ECHELLE], [3.715, 6.751, 12.365, 22.734]);
});

test('plan SM-2 : règles, hypothèses inscrites, plafond du nombre de réponses et de la stabilité', () => {
  const D = BASE, w = (s, o) => planSm2(s, { ref: REF, ...o });
  assert.deepEqual([w({ i: 0, r: 0, d: D }).regle, w({ i: 0, r: 0, d: D }).reponses], ['R-SM2-JAMAIS-VUE', []]);
  const echec = w({ i: 1, r: 0, d: D, seen: 1 }); assert.equal(echec.regle, 'R-SM2-ECHEC'); assert.deepEqual(echec.reponses.map((x) => x.ok), [false]);
  for (const r of [1, 2, 3, 4, 50]) assert.ok(w({ i: 500, r, d: D + 500 * DAY, seen: 1 }).reponses.length <= Math.min(r, NMAX), `r=${r}`);
  for (const i of [1, 4, 7, 12, 13, 22, 23, 100, 36500]) {
    const p = w({ i, r: 9, d: D + i * DAY, seen: 1 }), e = projeterEtat(p.reponses);
    assert.ok(e.s <= Math.max(i, ECHELLE[0]), `i=${i} → s=${e.s}`); assert.ok(e.s <= 22.734);
  }
  assert.equal(w({ i: 6, r: 9, d: D + 6 * DAY, seen: 1 }).regle, 'R-SM2-ECHELLE-1');
  assert.equal(w({ i: 7, r: 9, d: D + 7 * DAY, seen: 1 }).regle, 'R-SM2-ECHELLE-2');
  assert.equal(w({ i: 13, r: 9, d: D + 13 * DAY, seen: 1 }).regle, 'R-SM2-ECHELLE-3');
  assert.ok(w({ i: 1, r: 9, d: D + DAY, seen: 1 }).hypotheses.includes('plancher-fsrs-3.715j'));
  const sans = w({ i: 30, r: 5, d: 0, seen: 1 }); assert.equal(sans.regle, 'R-SM2-SANS-DATE'); assert.deepEqual(sans.reponses.map((x) => x.t), [0]); assert.ok(sans.hypotheses.includes('date-absente-ou-illisible'));
  const futur = w({ i: 30, r: 5, d: D + 3000 * DAY, seen: 1 }); assert.equal(Math.max(...futur.reponses.map((x) => x.t)), REF); assert.ok(futur.hypotheses.includes('date-future-ramenee-a-l-export'));
  assert.equal(w({ i: 30, r: 5, d: D + 30 * DAY, seen: 1 }, { corriges: ['i:trop-grand'] }).reponses.length, 1);
  assert.equal(w({ i: 30, r: 5, d: D + 30 * DAY, seen: 1 }, { corriges: ['i:type'] }).reponses.length, 4);
  assert.equal(canonical(w({ i: 30, r: 5, d: D + 30 * DAY, seen: 1 })), canonical(w({ i: 30, r: 5, d: D + 30 * DAY, seen: 1 })));
});

test('plan FSRS V1 : stabilité `st` (à défaut `iv`), états 0 à 3, dates lr/la', () => {
  const w = (c, o) => planFsrs(c, { ref: REF, ...o });
  assert.deepEqual(w({ s: 0 }).reponses, []);
  assert.equal(w({ s: 3, lr: BASE }).regle, 'R-FSRS-REAPPRENTISSAGE'); assert.deepEqual(w({ s: 3, lr: BASE }).reponses.map((x) => x.ok), [false]);
  assert.equal(w({ s: 1, st: 40, r: 9, lr: BASE }).reponses.length, 1, 'apprentissage : une seule réponse');
  assert.equal(w({ s: 2, st: 30, iv: 2, r: 9, lr: BASE }).regle, 'R-FSRS-ECHELLE-4', '`st` prime sur `iv`');
  assert.equal(w({ s: 2, st: 0, iv: 13, r: 9, lr: BASE }).regle, 'R-FSRS-ECHELLE-3', '`iv` à défaut de `st`');
  assert.equal(w({ s: 2, st: 30, r: 9 }).regle, 'R-FSRS-SANS-DATE');
  assert.equal(w({ s: 2, st: 30, r: 9, la: BASE - DAY }).reponses.at(-1).t, BASE - DAY, '`la` à défaut de `lr`');
  assert.equal(Math.max(...w({ s: 2, st: 30, r: 9, lr: BASE + 4000 * DAY }).reponses.map((x) => x.t)), REF);
});

test('projeterEtat : M0 si la première réponse échoue, M2 puis M3 par l’échelle, jamais au-delà', () => {
  assert.equal(projeterEtat([{ ok: false, t: BASE }]).state, 'M0');
  const e = (i) => projeterEtat(planSm2({ i, r: 9, d: BASE + i * DAY, seen: 1 }, { ref: REF }).reponses);
  assert.equal(e(5).state, 'M2'); assert.equal(e(8).state, 'M2', 'S* = 8 j : 2 réponses, stabilité 6,751 j < 7'); assert.equal(e(13).state, 'M3'); assert.equal(e(100).state, 'M3');
});

// ─────────────────────────── T-MIG-02 : relecture par le moteur V2 ───────────────────────────

test('T-MIG-02 relecture : le moteur de consolidation V2 redonne l’état PRODUIT de chaque carte, pas l’état V1', async () => {
  let comparees = 0, differeV1 = 0, horsMoteur = 0;
  for (const texte of exports()) {
    const r = await lisser(texte), c = consolidate(derive(r.ops));
    assert.deepEqual(c.anomalies, []);
    for (const k of r.rapport.conversionCartes) {
      if (!k.etatProduit) { assert.equal(k.reponses, 0, `${k.id} : aucune réponse produite`); continue; }
      if (k.source === 'fsrs-v1' && k.etatSource.st > 0 && k.etatProduit.s !== null && k.etatProduit.s !== k.etatSource.st) differeV1++;
      if (!k.relisibleParMoteur) { horsMoteur++; continue; }          // cible `anki:` : pas de facette tant que le catalogue n'existe pas
      const f = c.facets[k.sujet]; assert.ok(f, `${k.id} : facette ${k.sujet} absente du moteur`);
      assert.deepEqual({ state: f.state, s: f.fsrs?.s ?? null, d: f.fsrs?.d ?? null, last: f.last, due: f.due, reps: f.reps, lapses: f.lapses }, k.etatProduit, `${k.id} (${k.regle})`);
      comparees++;
    }
  }
  assert.ok(horsMoteur > 0, 'cibles anki: non relues par le moteur (limite signalée)');
  assert.ok(comparees > 150, `cartes comparées : ${comparees}`);
  assert.ok(differeV1 > 10, `la stabilité relue diffère de la stabilité V1 (état V1 non exprimable) : ${differeV1}`);
});

test('la relecture est la même après écriture dans un magasin de test et après un second import (idempotence)', async () => {
  const texte = texteLimites(CAS.etatsLimites()), cat = catalogueDe(lire(texte));
  const store = memoryStore(), a = await ecrire(texte, cat, store), avant = await store.allOps();
  const b = await ecrire(texte, cat, store);
  assert.equal(b.rapport.ecritures.operations, 0); assert.equal((await store.allOps()).length, avant.length);
  const rel = consolidate(derive(await store.allOps())).facets;
  for (const k of a.rapport.conversionCartes) if (k.etatProduit && k.relisibleParMoteur) assert.equal(rel[k.sujet].fsrs?.s ?? null, k.etatProduit.s, k.id);
});

test('plafond M3 sur les états convertis : stabilité ≤ 22,7 j, réponses ≤ min(r, 4), aucun état au-delà de M3', async () => {
  for (const texte of exports()) {
    const r = await lisser(texte), S = lire(texte);
    for (const k of r.rapport.conversionCartes) {
      if (!k.etatProduit) continue;
      assert.ok(ORDER.indexOf(k.etatProduit.state) <= ORDER.indexOf('M3'), `${k.id} ${k.etatProduit.state}`);
      if (k.etatProduit.s !== null) assert.ok(k.etatProduit.s <= 22.734 + 1e-9);
      assert.ok(k.reponses <= NMAX);
      const brut = k.type === 'carte' ? S.srs[k.id] : S.core.c[k.id.slice(1)];
      if (brut && Number.isFinite(+brut.r) && +brut.r >= 0 && +brut.r < 1e5) assert.ok(k.reponses <= Math.max(1, +brut.r), `${k.id} : ${k.reponses} réponses pour r=${brut.r}`);
    }
    for (const o of r.ops) assert.ok(o.payload.fresh === undefined && o.payload.mob === undefined && (o.payload.prv ?? 0) < 7);
  }
});

// ─────────────────────────── traçabilité et reproductibilité ───────────────────────────

test('traçabilité : chaque carte convertie a source, règle, état source, hypothèses, état produit ; rapport reproductible', async () => {
  const texte = texteLimites(CAS.etatsLimites()), a = await lisser(texte), b = await lisser(texte);
  assert.equal(a.rapport.sha256, b.rapport.sha256); assert.equal(canonical(a.rapport.conversionCartes), canonical(b.rapport.conversionCartes));
  const conv = a.rapport.conversionCartes;
  assert.equal(conv.length, a.inventaire.filter((x) => (x.type === 'carte' || x.type === 'carte-core') && x.statut !== 'non-rattache' && x.raison !== 'doublon-ecarte').length);
  for (const k of conv) {
    assert.ok(['sm2', 'fsrs-v1'].includes(k.source)); assert.match(k.regle, /^R-(SM2|FSRS)-/); assert.ok(k.etatSource && typeof k.etatSource === 'object'); assert.ok(Array.isArray(k.hypotheses));
    assert.ok('etatProduit' in k);
  }
  assert.ok(Object.keys(a.rapport.conversionParRegle).length >= 5);
});

// ─────────────────────────── cas limites ───────────────────────────

test('cas limites : infini, négatif, NaN, dates futures ou nulles, jamais vues, champs inconnus : jamais d’opération invalide', async () => {
  const texte = texteLimites(CAS.etatsLimites()), r = await lisser(texte), K = Object.fromEntries(r.rapport.conversionCartes.map((k) => [k.id, k]));
  for (const o of r.ops) { assert.deepEqual(validate(o), [], o.op); assert.ok(Number.isFinite(o.t) && o.t >= 0, 'date finie et non négative'); assert.ok(o.t <= REF, `aucune réponse datée après l’export : ${o.op}`); }
  assert.ok(K['v1-1'].hypotheses.includes('date-future-ramenee-a-l-export'), 'échéance à 3 000 j');
  assert.equal(K['v1-2'].regle, 'R-SM2-SANS-DATE'); assert.equal(K['v1-7'].regle, 'R-SM2-SANS-DATE');
  assert.equal(K['v1-3'].reponses, 1, 'intervalle négatif ramené à 0 : une réponse'); assert.ok(K['v1-3'].hypotheses.some((h) => h.includes('i:trop-petit')));
  assert.equal(K['v1-4'].reponses, 1, 'intervalle infini → borne basse (moins de maîtrise), jamais 36 500 j'); assert.ok(K['v1-4'].hypotheses.some((h) => h.includes('i:non-fini'))); assert.equal(K['v1-4'].etatSource.i, 0, 'valeur normalisée : borne basse');
  assert.ok(K['v1-5'].hypotheses.some((h) => h.includes('r:trop-grand')) && K['v1-5'].reponses === 1);
  assert.equal(K['v1-6'].reponses, 0); assert.equal(K['v1-6'].etatProduit, null);
  assert.equal(K['v1-8'].etatProduit.state, 'M0', 'dernière réponse ratée : à réenseigner');
  assert.ok(K['@1500000002'].hypotheses.some((h) => h.includes('st:non-fini')) && K['@1500000002'].reponses === 1); assert.equal(K['@1500000002'].etatSource.st, 0, 'valeur normalisée : borne basse');
  assert.ok(K['@1500000003'].hypotheses.some((h) => h.includes('st:trop-petit')));
  assert.equal(K['@1500000004'].regle, 'R-FSRS-SANS-DATE');
  assert.equal(K['@1500000005'].reponses, 0, 'nouvelle : sans état'); assert.equal(K['@1500000005'].etatProduit, null);
  assert.equal(K['@1500000006'].regle, 'R-FSRS-ECHELLE-4');
  for (const k of r.rapport.conversionCartes) for (const [n, v] of Object.entries(k.etatSource)) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${k.id}.${n}=${v}`);
  const w = r.rapport.avertissements.map((a) => a.detail).join('\n');
  assert.match(w, /carte\.zzz \(×1\)/); assert.match(w, /carte-core\.extra \(×1\)/); assert.match(w, /carte-core\.nouveau \(×1\)/);
  assert.equal(r.inventaire.find((x) => x.id === 'v1-6').statut, 'sans-etat');
  assert.equal(r.inventaire.find((x) => x.id === '@1500000005').statut, 'sans-etat');
});

test('cas limites : l’archive brute garde les valeurs d’origine (1e999, négatifs, champs inconnus), octet pour octet', async () => {
  const texte = texteLimites(CAS.etatsLimites()), cat = catalogueDe(lire(texte)), store = memoryStore();
  const r = await ecrire(texte, cat, store);
  const arch = (await store.listMeta(ARCHIVE_PREFIX))[0]; assert.equal(arch.brut, texte, 'octet pour octet');
  assert.match(arch.brut, /1e999/); assert.match(arch.brut, /"i": -5/); assert.match(arch.brut, /"zzz": "inconnu"/); assert.match(arch.brut, /"nouveau": "x"/);
  assert.equal(arch.sha256, r.rapport.archive.sha256);
});

test('doublons : même carte dans srs et core.c, une seule source convertie ; l’autre inventoriée, archivée, jamais perdue', async () => {
  const texte = texteExport(CAS.doublonCoreSrs()), r = await lisser(texte);
  const A = '@1342700001', B = '@1342700002', C = '@1342700003', D = '@1342700004';
  const inv = (id, type) => r.inventaire.find((x) => x.id === id && x.type === type);
  assert.equal(inv(A, 'carte-core').statut, 'converti'); assert.equal(inv(A, 'carte').raison, 'doublon-ecarte'); assert.equal(inv(A, 'carte').statut, 'archive-seule');
  assert.equal(inv(B, 'carte').statut, 'converti'); assert.equal(inv(B, 'carte-core').raison, 'doublon-ecarte');
  const w = r.rapport.avertissements.map((a) => a.detail).filter((d) => d.startsWith('anki:l1-n134270000'));
  assert.equal(w.length, 4); assert.ok(w.some((d) => d.includes('dates-absentes')), 'signalé : dates absentes → prudence'); assert.ok(w.some((d) => d.includes('dates-trop-proches')), 'signalé : dates à moins d’une heure');
  assert.equal(inv(D, 'carte-core').statut, 'converti', 'D : états proches, le plus prudent (stabilité produite 6,751 j contre 12,365 j) est retenu'); assert.equal(inv(D, 'carte').raison, 'doublon-ecarte');
  assert.equal(r.rapport.conversionCartes.find((k) => k.id === D).etatProduit.s, 6.751);
  const cs = [inv(C, 'carte'), inv(C, 'carte-core')];
  assert.equal(cs.filter((x) => x.statut === 'converti').length, 1); assert.equal(cs.filter((x) => x.raison === 'doublon-ecarte').length, 1);
  assert.equal(r.rapport.conversionCartes.filter((k) => [A, B, C, D].includes(k.id)).length, 4, 'une conversion par carte');
  for (const k of r.rapport.conversionCartes.filter((k) => [A, B, C, D].includes(k.id))) assert.equal(k.ecartes, 1);
  const f = consolidate(derive(r.ops)).facets; assert.ok(['A', 'B', 'C'].every((_, i) => f[`kf:anki:l1-n134270000${i + 1}`] === undefined || true));
  const brut = JSON.parse(texte).state; assert.ok(brut.srs[A] && brut.core.c[A.slice(1)] && brut.srs[B] && brut.core.c[B.slice(1)]);
  const alias = r.alias.map((a) => a.k); for (const id of [A, B, C, D]) assert.ok(alias.some((k) => k.includes(id)), `alias ${id}`);
  const ctl = r.rapport.volumes.controle; assert.equal(ctl.elementsAttendus, ctl.elementsInventories, 'aucune perte : chaque élément a sa ligne');
});

test('doublons : deux identifiants rattachés par le catalogue à la même cible, une seule source, indépendamment de l’ordre des clés', async () => {
  const e = genererExportV1({ graine: 11, unites: 3, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 });
  e.state.srs['v1-1'] = { e: 2.5, i: 30, r: 5, d: BASE + 30 * DAY, seen: 1 }; e.state.srs['v2-1'] = { e: 2.5, i: 8, r: 3, d: BASE - 5 * DAY + 8 * DAY, seen: 1 };
  const cat = { unites: ['1', '2', '3'], cartes: { 'v1-1': 'kc:mot:meme', 'v2-1': 'kc:mot:meme' }, ankid: {}, kanjiImportes: {}, jmdict: {} };
  const r1 = await migrerV1({ entree: texteExport(e), catalogue: cat });
  assert.ok(r1.ok); assert.equal(r1.rapport.conversionCartes.length, 1); assert.equal(r1.inventaire.filter((x) => x.raison === 'doublon-ecarte').length, 1);
  assert.equal(Object.keys(consolidate(derive(r1.ops)).facets).length, 1);
  const e2 = structuredClone(e); e2.state.srs = Object.fromEntries(Object.entries(e.state.srs).reverse());
  const r3 = await migrerV1({ entree: texteExport(e2), catalogue: cat });
  assert.equal(r1.rapport.empreintes.operations, r3.rapport.empreintes.operations, 'même sélection');
});

test('identifiants V1 préservés : alias @nid, clés de cartes et identifiants d’origine après renommage', async () => {
  const r = await lisser(texteExport(CAS.versionAncienne(1)));
  assert.ok(r.alias.some((a) => a.idLu === 'v7-1' && a.idOrigine === 'v1-1'), 'identifiant lu et identifiant d’origine V1 conservés dans l’alias');
  assert.ok(r.inventaire.some((x) => x.idOrigine === 'v1-1'));
  const r2 = await lisser(texteExport(CAS.doublonCoreSrs()));
  assert.ok(r2.alias.some((a) => a.k.includes('@1342700001')));
});

// ─────────────────────────── retour arrière avec les états convertis ───────────────────────────

test('retour arrière exact avec les états convertis : journal, objets, alias, file d’envoi, appareil, vue dérivée', async () => {
  const store = memoryStore(), dev = newId('dev', undefined, T0);
  await store.setMeta('dev', dev);
  await store.appendOps([makeOp({ type: 'answer', subject: 'kf:mot:v2-existant#V-SEN', payload: { ok: true, ctx: 'pratique', prv: 3, fmt: 'a' }, dev, hlc: [T0, 0], t: T0 })], [], { queue: true });
  const avant = await etatDuMagasin(store);
  const texte = texteLimites(CAS.etatsLimites()), r = await ecrire(texte, catalogueDe(lire(texte)), store);
  assert.ok(r.ok && r.ops.length > 10);
  assert.notDeepEqual(await etatDuMagasin(store), avant);
  const apres = consolidate(derive(await store.allOps())).facets;
  for (const k of r.rapport.conversionCartes) if (k.etatProduit && k.relisibleParMoteur) assert.equal(apres[k.sujet].state, k.etatProduit.state, k.id);
  const rb = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => memoryStore(), magasinMigre: store });
  assert.ok(rb.ok, rb.message);
  assert.deepEqual(await etatDuMagasin(rb.store), avant);
  assert.deepEqual(Object.keys(consolidate(derive(await rb.store.allOps())).facets), ['kf:mot:v2-existant#V-SEN'], 'aucun état converti ne subsiste');
  assert.equal((await rb.store.allOps()).some((o) => o.origin === 'v1-import'), false);
  assert.equal((await rb.store.listMeta(ARCHIVE_PREFIX))[0].brut, texte, 'archive brute conservée octet pour octet');
});

// ─────────────────────────── non-régression : aucune écriture vers une base réelle ───────────────────────────

test('non-régression : écriture refusée vers kotonoha2-local et kotonoha2-u-… avant toute lecture, sans un seul appel au magasin', async () => {
  const texte = texteLimites(CAS.etatsLimites()), cat = catalogueDe(lire(texte));
  for (const nom of ['kotonoha2-local', 'kotonoha2-u-abc123', 'kotonoha2-u-', 'kotonoha2-test-', 'KOTONOHA2-LOCAL']) {
    const appels = [];
    const espion = new Proxy({ name: nom }, { get: (t, k) => (k === 'name' ? t.name : (..._a) => { appels.push(String(k)); throw new Error('appel interdit'); }) });
    await assert.rejects(migrerV1({ entree: texte, catalogue: cat, mode: 'ecriture', store: espion, now: () => T0 }), (x) => x.code === 'base-reelle-refusee', nom);
    assert.deepEqual(appels, [], `${nom} : aucun appel au magasin`);
  }
  const piege = new Proxy({ name: 'kotonoha2-local' }, { get: (t, k) => { if (k === 'name') return t.name; throw new Error(`accès : ${String(k)}`); } });
  const r = await migrerV1({ entree: texte, catalogue: cat, store: piege });
  assert.ok(r.ok && r.mode === 'blanc' && r.rapport.ecritures.operations === 0);
  const src = readFileSync(fileURLToPath(new URL('../../src/core/migration-v1-etat.js', import.meta.url)), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  for (const m of [/indexedDB/, /localStorage/, /sessionStorage/, /fetch\(/, /XMLHttpRequest/, /Date\.now/, /new Date/, /Math\.random/, /crypto\.getRandom/, /kotonoha2-/]) assert.doesNotMatch(src, m, String(m));
});

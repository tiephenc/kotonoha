// Lot B+D1 : état de planification DÉRIVÉ (cartes Anki importées, fiches natives), gestion des fiches, réglages, échéance unique
// par sujet entre la file des fiches et la consolidation. Collections SYNTHÉTIQUES (aucune donnée réelle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chargerScripts, chargerSqlJs, collectionAnki, jeuEtude } from '../lib/anki-synthetique.mjs';
import * as A from '../../src/core/anki.js';
import { derive } from '../../src/core/derive.js';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { consolidate, scheduled } from '../../src/core/consolidation.js';
import { etatDepuisCarteAnki, optionsPourCarteAnki, appliquer, rejouer, contexteJour, jourCreation, normaliserOptions } from '../../src/core/planif/index.js';
import { cartesAnki, cartesNatives, fileDuJour, optionsNatives, reglagesDepuisJournal, gestionDepuisJournal, etatNatif, evenementsParSujet, REGLAGES_DEFAUT } from '../../src/core/fiches/index.js';

const { KAnki } = chargerScripts();
const SQL = await chargerSqlJs();
const MAINTENANT = Date.UTC(2026, 10, 20, 12);
const DAY = 864e5, FUSEAU = 60; // Paris en hiver : déterministe, indépendant de la machine
const JOUR = { heureDebut: 4, decalageMinutes: FUSEAU };
const lire = (o) => KAnki.extraire(SQL, collectionAnki(SQL, o));
const LIG = 'ku:lin:0190aaaa-0000-7000-8000-000000000000', LIGS = '0190aaaa-0000-7000-8000-000000000000';

/** Options d'import (forme du lot C) : un préréglage FSRS « Mots », rattaché au paquet de l'essai, limites propres au paquet. */
const PRESET = { id: 2, nom: 'Mots', nouvellesParJour: 15, revisionsParJour: 300, etapesApprentissage: [2, 15], etapesReapprentissage: [5], intervalleGraduation: 1, intervalleFacile: 4, faciliteInitiale: 2.5, bonusFacile: 1.3, intervalleDifficile: 1.2, nouvelIntervalleApresOubli: 0, modificateurIntervalle: 1, intervalleMax: 36500, intervalleMinimal: 1, retentionVisee: 0.9, retentionHistorique: 0.9, fsrs: null };
const OPTIONS = (did) => ({ source: 'deck_config', jourDebutHeure: 4, fsrsActif: true, presets: [{ ...PRESET, id: 1, nom: 'Par défaut', nouvellesParJour: 20, revisionsParJour: 200 }, PRESET], paquets: [{ id: 1, presetId: 1, filtre: false, limiteNouvelles: null, limiteRevisions: null, retentionPaquet: null }, { id: did, presetId: 2, filtre: false, limiteNouvelles: 4, limiteRevisions: null, retentionPaquet: null }] });

/** Corpus stocké, tel que l'écrit l'écran d'import (versions, notes, cartes, révisions). */
function stocker(d, { options = null } = {}) {
  const s = { versions: [], lignees: [{ id: LIG, nom: 'Essai', creeLe: 1 }], notes: [], cartes: [], revisions: [] };
  const version = 'r'.repeat(64), ident = A.identifierCartes(d, [], version, LIG);
  s.versions.push({ id: version, lignee: LIG, importeLe: 1, crt: d.crt, modeles: d.modeles, paquets: d.paquets, ...(options ? { options } : {}), compte: {} });
  for (const n of d.notes) s.notes.push({ k: `${version}|${n.id}`, version, ...n });
  for (const c of d.cartes) s.cartes.push({ k: `${version}|${c.id}`, version, ...c, ...ident.carte.get(c.id) });
  for (const r of d.revisions) s.revisions.push({ k: `${version}|${r.id}`, version, ...r });
  return { ...s, masques: new Set() };
}
const dev = newId('dev', undefined, MAINTENANT);
let seq = 0;
const op = (type, subject, payload, t) => makeOp({ type, subject, payload, dev, hlc: [t, seq++], t });

test('carte importée sans réponse KOTONOHA : EXACTEMENT l’échéance et l’intervalle d’Anki (révision, apprentissage, filtre, FSRS)', () => {
  const j = jeuEtude({ maintenant: MAINTENANT }), d = lire(j);
  const did = j.cartes[0].did, opts = OPTIONS(did);
  const corpus = A.assemblerCorpus(stocker(d, { options: opts }), null, { fuseau: FUSEAU });
  const j0 = jourCreation(d.crt, FUSEAU);
  for (const c of d.cartes) {
    const it = corpus.items.find((i) => i.carte.id === c.id), e = it.etat;
    assert.equal(e.source, 'anki'); assert.equal(e.reponsesApresAnki, 0);
    if (c.type === 2) {
      assert.equal(e.planif.echeanceJour, c.due + j0, `carte ${c.id} : jour d’échéance d’Anki`);
      assert.equal(e.due, c.due + j0); assert.equal(e.ivl, c.ivl); assert.equal(e.planif.intervalle, c.ivl, 'intervalle d’Anki');
      assert.equal(e.planif.facilite, c.factor / 1000); assert.equal(e.planif.repetitions, c.reps);
    } else if (c.type === 1) {
      assert.equal(e.echeance, c.due * 1000, 'apprentissage : échéance à la seconde près');
      assert.equal(e.statut, 'apprentissage');
    } else assert.equal(e.planif.type, 'nouvelle');
    // Options : préréglage du paquet d'origine (FSRS, étapes 2 et 15 min)
    assert.equal(e.options.planificateur, 'fsrs'); assert.deepEqual(e.options.etapes, [2, 15]);
  }
  // Même chose par la file unifiée : l'échéance affichée est celle d'Anki.
  const cartes = cartesAnki(corpus.items);
  for (const c of cartes) { const it = c.item; if (it.carte.type === 2) { assert.equal(c.echeanceJour, it.carte.due + j0); assert.equal(c.etat.intervalle, it.carte.ivl); } }
  // Identités, lignées, volumes : inchangés.
  assert.equal(corpus.items.length, d.cartes.length);
  assert.ok(corpus.items.every((i) => i.sujet === A.sujetCarte(LIG, String(i.carte.id))));
});

test('réponses KOTONOHA postérieures : rejouées par le moteur depuis l’état d’Anki (appliquer, préréglage du paquet), `g` compris', () => {
  const j = jeuEtude({ maintenant: MAINTENANT }), d = lire(j), opts = OPTIONS(j.cartes[0].did);
  const carte = d.cartes.find((c) => c.type === 2 && c.ivl === 30);
  const sujet = A.sujetCarte(LIG, String(carte.id));
  const t1 = MAINTENANT + 60_000, t2 = MAINTENANT + 5 * DAY;
  const ops = [op('answer', sujet, { ok: true, g: 2, ms: 3000 }, t1), op('answer', sujet, { ok: false }, t2)];
  const corpus = A.assemblerCorpus(stocker(d, { options: opts }), derive(ops), { fuseau: FUSEAU });
  const e = corpus.items.find((i) => i.sujet === sujet).etat;
  const o = optionsPourCarteAnki(opts, carte, { decalageMinutes: FUSEAU });
  const depart = etatDepuisCarteAnki({ ...carte, memoire: carte.memoire }, { crt: d.crt, decalageCreationMinutes: FUSEAU, jour: o.jour });
  depart.derniereRevision = Math.max(...d.revisions.filter((r) => r.cid === carte.id).map((r) => r.id));
  const r1 = appliquer(depart, 2, t1, o), r2 = appliquer(r1.etat, 1, t2, o);
  assert.deepEqual(e.planif, r2.etat, 'mêmes états que le moteur, note par note (Difficile, puis ko → À revoir)');
  assert.equal(e.planif.type, 'reapprentissage'); assert.equal(e.reponsesApresAnki, 2);
  assert.equal(e.etapes[0].g, 2); assert.equal(e.etapes[0].ms, 3000); assert.equal(e.etapes[0].avant, 'revision');
});

test('fiche native : toutes les réponses du sujet (leçons et espaces : ok → 3, ko → 1 ; fiches : g) rejouées en FSRS-6 par défaut', () => {
  const S = 'kf:vocab:l1-0#V-SEN';
  const ops = [op('answer', S, { ok: true, ctx: 'pratique' }, MAINTENANT), op('answer', S, { ok: false }, MAINTENANT + 3 * DAY), op('answer', S, { ok: true, g: 4 }, MAINTENANT + 4 * DAY), op('answer', 'kf:vocab:l1-1#V-SEN', { ok: true }, MAINTENANT)];
  const d = derive(ops), options = optionsNatives(reglagesDepuisJournal(d), 'vocabulaire', FUSEAU);
  assert.equal(options.planificateur, 'fsrs'); assert.deepEqual(options.fsrs.parametres, []); assert.equal(options.fsrs.retention, 0.9);
  assert.deepEqual(options.etapes, [1, 10]); assert.deepEqual(options.etapesReapprentissage, [10]); assert.equal(options.jour.heureDebut, 4);
  const { etat } = etatNatif(S, evenementsParSujet(d).get(S), options);
  const ref = rejouer([{ t: MAINTENANT, note: 3 }, { t: MAINTENANT + 3 * DAY, note: 1 }, { t: MAINTENANT + 4 * DAY, note: 4 }], options, { id: S });
  assert.deepEqual(etat, ref.etat);
  assert.equal(etat.repetitions, 3);
});

test('réglages de l’apprenant (fiches.opt) : rétention, étapes, limites ; la dernière opération l’emporte ; null rétablit le défaut', () => {
  const ops = [op('fiches.opt', 'fiches', { k: 'retention', v: 85 }, 1), op('fiches.opt', 'fiches.kanji', { k: 'etapes', v: [5] }, 2), op('fiches.opt', 'fiches', { k: 'nouvellesJour', v: 7 }, 3), op('fiches.opt', 'fiches', { k: 'nouvellesJour', v: null }, 4)];
  const r = reglagesDepuisJournal(derive(ops));
  assert.deepEqual(r, { fiches: { retention: 85 }, 'fiches.kanji': { etapes: [5] } });
  assert.equal(optionsNatives(r, 'kanji').fsrs.retention, 0.85); assert.deepEqual(optionsNatives(r, 'kanji').etapes, [5]); assert.deepEqual(optionsNatives(r, 'vocabulaire').etapes, [1, 10]);
  assert.equal(REGLAGES_DEFAUT.nouvellesJour, 20);
  // Paquet Anki : le réglage de l'apprenant remplace l'import pour ce paquet seulement.
  const j = jeuEtude({ maintenant: MAINTENANT }), d = lire(j), opts = OPTIONS(j.cartes[0].did);
  const P = `anki:${LIGS}#${j.cartes[0].did}`;
  const corpus = A.assemblerCorpus(stocker(d, { options: opts }), derive([op('fiches.opt', P, { k: 'retention', v: 80 }, 5), op('fiches.opt', P, { k: 'nouvellesJour', v: 9 }, 6)]), { fuseau: FUSEAU });
  const it = corpus.items[0];
  assert.equal(it.paquetId, P); assert.equal(it.etat.options.fsrs.retention, 0.8); assert.deepEqual(it.etat.options.etapes, [2, 15], 'étapes : celles de l’import');
  const cartes = cartesAnki(corpus.items, { reglages: reglagesDepuisJournal(derive([op('fiches.opt', P, { k: 'nouvellesJour', v: 9 }, 6)])) });
  assert.equal(cartes[0].limites[0].nouvelles, 9, 'réglage de l’apprenant pour ce paquet');
  assert.equal(cartesAnki(corpus.items)[0].limites[0].nouvelles, 4, 'sinon la limite propre au paquet dans Anki');
  assert.equal(cartesAnki(corpus.items)[0].limites[0].revisions, 300, 'sinon celle du préréglage');
});

test('gestion : suspendre / réactiver (y compris une carte suspendue dans Anki), enfouir pour le jour, drapeau, oublier (remise à neuf)', () => {
  const j = jeuEtude({ maintenant: MAINTENANT }), d = lire(j);
  const susp = d.cartes.find((c) => c.queue === -1), rev = d.cartes.filter((c) => c.type === 2 && c.queue === 2).sort((a, b) => a.due - b.due)[0]; // due aujourd'hui
  const sS = A.sujetCarte(LIG, String(susp.id)), sR = A.sujetCarte(LIG, String(rev.id));
  const auj = contexteJour(MAINTENANT, JOUR).jour;
  const base = A.assemblerCorpus(stocker(d), null, { fuseau: FUSEAU });
  assert.equal(base.items.find((i) => i.sujet === sS).etat.statut, 'suspendue', 'suspendue dans Anki');
  const ops = [op('card.suspend', sS, { on: false }, MAINTENANT), op('card.bury', sR, { j: auj, on: true }, MAINTENANT + 1), op('card.flag', sR, { f: 3 }, MAINTENANT + 2), op('card.flag', sR, { f: 5 }, MAINTENANT + 3)];
  const c1 = A.assemblerCorpus(stocker(d), derive(ops), { fuseau: FUSEAU });
  assert.equal(c1.items.find((i) => i.sujet === sS).etat.statut, 'revision', 'réactivée : son état d’Anki revient, intact');
  const eR = c1.items.find((i) => i.sujet === sR).etat;
  assert.equal(eR.enfouieJour, auj); assert.equal(eR.drapeau, 5);
  const f = fileDuJour(cartesAnki(c1.items), { maintenant: MAINTENANT, jour: JOUR });
  assert.ok(!f.file.some((x) => x.sujet === sR), 'enfouie : absente de la file du jour'); assert.ok(f.exclues.enfouies >= 1);
  assert.ok(fileDuJour(cartesAnki(c1.items), { maintenant: MAINTENANT + DAY, jour: JOUR }).file.some((x) => x.sujet === sR), 'de retour le lendemain');
  // Oublier : remise à neuf (état neuf, échéance retirée), les révisions d'Anki restent dans l'historique.
  const c2 = A.assemblerCorpus(stocker(d), derive([...ops, op('card.forget', sR, {}, MAINTENANT + 10)]), { fuseau: FUSEAU });
  const e2 = c2.items.find((i) => i.sujet === sR).etat;
  assert.equal(e2.statut, 'nouvelle'); assert.equal(e2.due, null); assert.equal(e2.revisionsAnki, 3);
  const g = gestionDepuisJournal(derive(ops));
  assert.deepEqual(g.get(sR), { suspendue: null, enfouieJour: auj, drapeau: 5, oublis: [] });
  // Une réponse neutralisée (coupure « recommencer ») n'a aucun effet, la gestion non plus.
  const dn = derive(ops); dn.neutralized = ops.map((o) => o.op);
  assert.equal(A.assemblerCorpus(stocker(d), dn, { fuseau: FUSEAU }).items.find((i) => i.sujet === sS).etat.statut, 'suspendue');
});

/** Fiches natives minimales (forme de construireFiches) : deux facettes d'un mot, une facette d'un autre. */
const fiche = (element, facette, type = 'vocabulaire', extra = {}) => ({ id: `fiche:${facette}:${element}`, type, element, loc: element, lecon: 1, niveau: 'N5', facette, sujet: `kf:${element}#${facette}`, recto: { invite: 'Que signifie ce mot ?', lignes: [{ etiquette: 'Expression', texte: '経験' }] }, verso: { lignes: [{ etiquette: 'Sens', texte: 'expérience' }] }, ...extra });

test('échéance unique : facette révisée en fiche → la consolidation lit l’échéance des fiches ; sinon la file lit celle de la consolidation', () => {
  const SEN = 'kf:vocab:l1-0#V-SEN', LEC = 'kf:vocab:l1-0#V-LEC', FOR = 'kf:vocab:l1-1#V-FOR';
  const dayOf = (t) => contexteJour(t, { heureDebut: 0, decalageMinutes: FUSEAU }).jour; // jour civil local de l'apprenant
  const lecons = [
    op('answer', SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' }, MAINTENANT), op('answer', SEN, { ok: true, item: 'kc:ex.b', fmt: 'saisie' }, MAINTENANT + 2 * DAY),
    op('answer', LEC, { ok: true, item: 'kc:ex.a', fmt: 'qcm' }, MAINTENANT), op('answer', FOR, { ok: true }, MAINTENANT),
  ];
  const fiches = [fiche('vocab:l1-0', 'V-SEN'), fiche('vocab:l1-0', 'V-LEC'), fiche('vocab:l1-1', 'V-FOR')];
  // 1. Aucune révision en fiche : comportement de la consolidation inchangé, la file des fiches affiche SON échéance.
  const d1 = derive(lecons), f1 = consolidate(d1, { dayOf, fuseau: FUSEAU }).facets;
  assert.ok(Object.values(f1).every((r) => r.autorite === undefined && r.dueConsolidation === undefined));
  const c1 = cartesNatives(fiches, d1, { fuseau: FUSEAU, dayOf, facets: f1 });
  for (const c of c1) {
    assert.equal(c.autorite, 'consolidation'); assert.ok(scheduled(f1[c.sujet]));
    assert.equal(c.echeanceJour, f1[c.sujet].due, `${c.sujet} : une seule échéance (consolidation)`);
  }
  // 2. Révision en fiche (g) sur SEN : la file des fiches fait autorité ; la consolidation lit cette échéance ; ses états ne changent pas.
  const tF = MAINTENANT + 6 * DAY, fichesOps = [op('answer', SEN, { ok: true, g: 3, ms: 4000 }, tF)];
  const d2 = derive([...lecons, ...fichesOps]), f2 = consolidate(d2, { dayOf, fuseau: FUSEAU }).facets;
  const temoin = consolidate(derive([...lecons, op('answer', SEN, { ok: true, ms: 4000 }, tF)]), { dayOf, fuseau: FUSEAU }).facets;
  assert.equal(f2[SEN].state, temoin[SEN].state, 'état M inchangé'); assert.deepEqual(f2[SEN].fsrs, temoin[SEN].fsrs); assert.equal(f2[SEN].dueConsolidation, temoin[SEN].due);
  const c2 = cartesNatives(fiches, d2, { fuseau: FUSEAU, dayOf, facets: f2 });
  const sen = c2.find((c) => c.sujet === SEN);
  assert.equal(sen.autorite, 'fiches'); assert.equal(f2[SEN].autorite, 'fiches');
  assert.equal(f2[SEN].due, dayOf(sen.echeance), 'consolidation et fiches : même échéance');
  assert.equal(f2[SEN].echeance, sen.echeance);
  const { etat } = etatNatif(SEN, evenementsParSujet(d2).get(SEN), optionsNatives({}, 'vocabulaire', FUSEAU));
  assert.equal(sen.echeance, etat.echeance, 'échéance = rejeu FSRS-6 de toutes les réponses');
  // les autres facettes gardent l'échéance de la consolidation, à l'identique
  for (const s of [LEC, FOR]) { assert.equal(f2[s].due, f1[s].due); assert.equal(c2.find((c) => c.sujet === s).echeanceJour, f2[s].due); }
  // 3. Remise à neuf d'une fiche : plus d'échéance nulle part (la révision de la consolidation ne la propose plus).
  const d3 = derive([...lecons, op('card.forget', LEC, {}, tF)]), f3 = consolidate(d3, { dayOf, fuseau: FUSEAU }).facets;
  assert.equal(f3[LEC].due, null); assert.equal(cartesNatives(fiches, d3, { fuseau: FUSEAU, dayOf, facets: f3 }).find((c) => c.sujet === LEC).genre, 'nouvelle');
});

test('fiche native : rien d’inventé, regroupement par sujet, sœurs = même élément, famille par facette', () => {
  const fiches = [fiche('vocab:l1-0', 'V-SEN'), fiche('vocab:l1-0', 'V-SEN', 'contexte', { id: 'fiche:ctx:V-SEN:x@y' }), fiche('kanji:u65e5', 'K-SEN', 'kanji')];
  const c = cartesNatives(fiches, derive([]), { fuseau: FUSEAU });
  assert.equal(c.length, 2);
  const sen = c.find((x) => x.sujet === 'kf:vocab:l1-0#V-SEN');
  assert.equal(sen.fiches.length, 2); assert.deepEqual(sen.types, ['vocabulaire', 'contexte']); assert.equal(sen.paquet, 'fiches.vocabulaire');
  assert.equal(sen.soeur, 'vocab:l1-0'); assert.equal(sen.genre, 'nouvelle'); assert.equal(sen.echeance, null);
  assert.equal(c.find((x) => x.facette === 'K-SEN').paquet, 'fiches.kanji');
  assert.ok(sen.texte.includes('経験') && sen.texte.includes('expérience'));
  assert.equal(normaliserOptions(sen.options).planificateur, 'fsrs');
});

test('gros paquet Anki : tranches de 500 notes dans l’ordre du champ d’index, filtrées comme un sous-paquet', async () => {
  const { TAILLE_TRANCHE } = await import('../../src/core/fiches/index.js');
  const j = jeuEtude({ maintenant: MAINTENANT }), d = lire(j);
  const corpus = A.assemblerCorpus(stocker(d), null, { fuseau: FUSEAU });
  const modele0 = corpus.items[0].modele;
  // 1 100 notes, une carte chacune ; index « Optimized-Voc-Index » à rebours de l'ordre de création
  const N = 1100, items = Array.from({ length: N }, (_, k) => {
    const it = corpus.items[k % corpus.items.length];
    return { ...it, sujet: `${it.sujet}#${k}`, paquetId: 'P', paquet: 'Core', note: { ...it.note, id: k + 1, guid: `g${k}`, champs: [...it.note.champs.slice(0, modele0.champs.length), String(N - k)] }, modele: { ...it.modele, champs: [...modele0.champs, 'Optimized-Voc-Index'] } };
  });
  const cartes = cartesAnki(items);
  const tranches = new Map();
  for (const c of cartes) tranches.set(c.tranche.id, c.tranche);
  assert.equal(TAILLE_TRANCHE, 500);
  assert.deepEqual([...tranches.values()].map((t) => [t.debut, t.fin]).sort((a, b) => a[0] - b[0]), [[1, 500], [501, 1000], [1001, 1100]]);
  // Index 1 (la dernière note créée) ouvre la première tranche
  assert.equal(cartes.find((c) => c.item.note.id === N).tranche.debut, 1);
  assert.equal(cartes.find((c) => c.item.note.id === 1).tranche.debut, 1001);
  assert.ok(cartes.every((c) => c.paquets.includes('P') && c.paquets.includes(c.tranche.id)));
  // Un petit paquet n'est pas découpé
  assert.ok(cartesAnki(corpus.items).every((c) => !c.tranche));
});

// API publique du moteur de planification (src/core/planif/index.js) : prevoir, appliquer, rejouer, adaptateurs.
// Les valeurs attendues des règles d'Anki viennent des sources citées (rslib/src/scheduler/states/*.rs, branche main
// lue le 30/11/2026) ; les comparaisons de bout en bout avec Anki réel sont dans planif-anki-oracle.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../src/core/planif/index.js';

const T0 = Date.UTC(2026, 10, 30, 11, 0); // 12 h à Paris (UTC+1)
const H = 3600e3, J = 86400e3;
const SANS_FUZZ = { fuzz: false, jour: { heureDebut: 4, decalageMinutes: 60 } };

test('prevoir : quatre issues (1 À revoir, 2 Difficile, 3 Correct, 4 Facile), appliquer = l’issue choisie', () => {
  const e = P.etatInitial('kx:v:1');
  const pv = P.prevoir(e, T0, SANS_FUZZ);
  assert.deepEqual(Object.keys(pv), ['1', '2', '3', '4']);
  assert.deepEqual([1, 2, 3, 4].map((g) => pv[g].intervalle.secondes), [60, 330, 600, 4 * 86400]);
  assert.deepEqual([1, 2, 3, 4].map((g) => pv[g].intervalle.libelle), ['1 min', '6 min', '10 min', '4 j']);
  assert.deepEqual(P.appliquer(e, 3, T0, SANS_FUZZ), pv[3]);
  assert.equal(pv[4].etat.type, 'revision'); assert.equal(pv[4].etat.facilite, 2.5);
  assert.equal(pv[3].echeance, T0 + 600e3);
  assert.throws(() => P.appliquer(e, 5, T0, SANS_FUZZ), /note invalide/);
  assert.throws(() => P.prevoir({ type: 'x' }, T0), /invalide/);
});

test('étapes en minutes (règles d’Anki) : Difficile à la 1ʳᵉ étape = moyenne des deux premières ; Correct avance ; Facile gradue', () => {
  const o = { ...SANS_FUZZ, etapes: [1, 10, 60], intervalleGraduation: 2, intervalleFacile: 5 };
  let e = P.appliquer(P.etatInitial(1), 3, T0, o).etat; // étape 2 (10 min)
  assert.deepEqual([e.type, e.etapesRestantes], ['apprentissage', 2]);
  const pv = P.prevoir(e, T0 + 10 * 60e3, o);
  assert.equal(pv[1].intervalle.secondes, 60, 'À revoir : retour à la première étape');
  assert.equal(pv[1].etat.etapesRestantes, 3);
  assert.equal(pv[2].intervalle.secondes, 600, 'Difficile hors première étape : on répète l’étape courante');
  assert.equal(pv[3].intervalle.secondes, 3600);
  assert.equal(pv[4].etat.intervalle, 5);
  e = P.appliquer(e, 3, T0 + 10 * 60e3, o).etat;
  const g = P.appliquer(e, 3, T0 + 70 * 60e3, o);
  assert.deepEqual([g.etat.type, g.etat.intervalle, g.intervalle.libelle], ['revision', 2, '2 j'], 'graduation : intervalle de graduation');
  // une seule étape : Difficile = 1,5 × l'étape (au plus +1 jour)
  assert.equal(P.prevoir(P.etatInitial(1), T0, { ...SANS_FUZZ, etapes: [10] })[2].intervalle.secondes, 900);
});

test('une étape qui franchit le début du jour devient un intervalle en jours (IntervalKind::maybe_as_days)', () => {
  const o = { ...SANS_FUZZ, etapes: [1, 1440] };
  const r = P.appliquer(P.etatInitial(9), 3, T0, o);
  assert.deepEqual([r.intervalle.jours, r.revlog.ivl], [1, 1]);
  assert.equal(r.etat.echeanceJour, P.jourDe(T0, o.jour) + 1);
});

test('SM-2 : facilité, Difficile ×1,2, bonus Facile, modificateur, retard pris en compte, intervalle max', () => {
  const o = { ...SANS_FUZZ, intervalleMax: 50 };
  const rev = { ...P.etatInitial(5), type: 'revision', intervalle: 10, facilite: 2.5, repetitions: 4, echeanceJour: P.jourDe(T0, o.jour) };
  const pv = P.prevoir(rev, T0, o);
  assert.deepEqual([1, 2, 3, 4].map((g) => pv[g].etat.intervalle), [1, 12, 25, 33]);
  assert.deepEqual([1, 2, 3, 4].map((g) => pv[g].etat.facilite), [2.3, 2.35, 2.5, 2.65]);
  assert.equal(pv[1].etat.type, 'reapprentissage'); assert.equal(pv[1].etat.oublis, 1);
  // 4 jours de retard : Correct = (10 + 4/2) × 2,5 = 30 ; Facile = (10 + 4) × 2,5 × 1,3 = 45,5 → 46 ; plafond 50
  const tard = P.prevoir({ ...rev, echeanceJour: rev.echeanceJour - 4 }, T0, o);
  assert.deepEqual([tard[2].etat.intervalle, tard[3].etat.intervalle, tard[4].etat.intervalle], [12, 30, 46]);
  assert.equal(P.prevoir({ ...rev, intervalle: 40 }, T0, o)[4].etat.intervalle, 50);
  // modificateur d'intervalle 0,8 : Correct = 10 × 2,5 × 0,8 = 20
  assert.equal(P.prevoir(rev, T0, { ...o, modificateurIntervalle: 0.8 })[3].etat.intervalle, 20);
});

test('oubli : nouvel intervalle (multiplicateur et minimum), réapprentissage, sangsue au seuil', () => {
  const o = { ...SANS_FUZZ, nouvelIntervalleApresOubli: 0.5, intervalleMinimal: 3, seuilSangsue: 2 };
  const rev = { ...P.etatInitial(5), type: 'revision', intervalle: 20, facilite: 2.5, oublis: 1, echeanceJour: P.jourDe(T0, o.jour) };
  const a = P.appliquer(rev, 1, T0, o);
  assert.deepEqual([a.etat.type, a.etat.intervalle, a.etat.oublis, a.etat.sangsue], ['reapprentissage', 10, 2, true]);
  const fin = P.appliquer(a.etat, 3, T0 + 10 * 60e3, o);
  assert.deepEqual([fin.etat.type, fin.etat.intervalle], ['revision', 10], 'fin du réapprentissage : l’intervalle après oubli');
  assert.equal(P.appliquer({ ...rev, intervalle: 2 }, 1, T0, o).etat.intervalle, 3, 'minimum après oubli');
});

test('FSRS : rétention visée, intervalle max, paramètres 17/19/21, court terme sans étapes', () => {
  const base = { ...SANS_FUZZ, planificateur: 'fsrs' };
  const iv = (o) => { const r = P.rejouer([{ t: T0, note: 3 }, { t: T0 + 600e3, note: 3 }, { t: T0 + 3 * J, note: 3 }], { ...base, ...o }, { id: 1 }); return r.etat.intervalle; };
  assert.ok(iv({ fsrs: { retention: 0.8 } }) > iv({ fsrs: { retention: 0.95 } }));
  assert.equal(iv({ intervalleMax: 5 }), 5);
  for (const p of [P.PARAMETRES_FSRS45, P.PARAMETRES_FSRS5, P.PARAMETRES_FSRS6]) assert.ok(iv({ fsrs: { parametres: [...p] } }) >= 1);
  assert.throws(() => P.normaliserOptions({ fsrs: { parametres: [1, 2] } }), /invalides/);
  // sans étapes, FSRS-6 garde la carte dans la journée si l'intervalle prévu est < 0,5 jour (Again à S0 = 0,212 j)
  const pv = P.prevoir(P.etatInitial(3), T0, { ...base, etapes: [] });
  assert.equal(pv[1].etat.type, 'apprentissage');
  assert.equal(pv[1].intervalle.secondes, Math.trunc(Math.fround(Math.fround(0.212) * 86400)));
});

test('rejouer : déterministe (deux appareils, ordre d’arrivée quelconque), trié par instant, réinitialisation', () => {
  const h = [{ t: T0, note: 3 }, { t: T0 + 10 * 60e3, note: 3 }, { t: T0 + J + H, note: 2 }, { t: T0 + 4 * J, ok: false }, { t: T0 + 4 * J + 600e3, ok: true }, { t: T0 + 9 * J, note: 4 }];
  const o = { planificateur: 'fsrs', jour: { heureDebut: 4, decalageMinutes: 60 } };
  const a = P.rejouer(h, o, { id: 1700000000123 }), b = P.rejouer([...h].reverse(), o, { id: 1700000000123 });
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a.etat)), a.etat, 'état sérialisable');
  assert.deepEqual(a.etapes.map((x) => x.note), [3, 3, 2, 1, 3, 4], 'ok → Correct, ko → À revoir');
  assert.equal(a.etat.repetitions, 6);
  const c = P.rejouer([...h, { t: T0 + 10 * J, reinitialiser: true }], o, { id: 1700000000123 });
  assert.equal(c.etat.type, 'nouvelle'); assert.equal(c.etat.memoire, null);
  // le fuzz dépend de l'identifiant : deux cartes différentes peuvent diverger, une même carte jamais
  const ids = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((id) => P.rejouer(h, o, { id }).etat.intervalle));
  assert.ok(ids.size > 1);
  assert.throws(() => P.rejouer([{ note: 3 }], o), /instant/);
});

test('noteDepuisReponse : compatibilité de l’op `answer` existante (ok seul) et note explicite', () => {
  assert.equal(P.noteDepuisReponse({ ok: true }), 3);
  assert.equal(P.noteDepuisReponse({ ok: false }), 1);
  assert.equal(P.noteDepuisReponse({ ok: true, note: 2 }), 2);
  assert.throws(() => P.noteDepuisReponse({}), /ni ok/);
});

test('optionsDepuisPresetAnki / optionsPourCarteAnki : forme de l’import (lot C), valeurs hors bornes → défaut d’Anki', () => {
  const preset = { id: 2, nom: 'Mots FSRS', etapesApprentissage: [2, 15, 60], etapesReapprentissage: [20], intervalleGraduation: 3, intervalleFacile: 6,
    faciliteInitiale: 2.3, bonusFacile: 1.4, intervalleDifficile: 1.1, nouvelIntervalleApresOubli: 0.2, modificateurIntervalle: 0.9,
    intervalleMax: 0, intervalleMinimal: 2, retentionVisee: 0.88, retentionHistorique: null, fsrs: { version: 5, valeurs: [...P.PARAMETRES_FSRS5] } };
  const o = P.optionsDepuisPresetAnki(preset, { jourDebutHeure: 3, fsrsActif: true, decalageMinutes: 60 });
  assert.deepEqual([o.planificateur, o.etapes, o.etapesReapprentissage, o.intervalleGraduation, o.intervalleFacile], ['fsrs', [2, 15, 60], [20], 3, 6]);
  assert.deepEqual([o.faciliteInitiale, o.bonusFacile, o.multiplicateurDifficile, o.nouvelIntervalleApresOubli, o.modificateurIntervalle], [2.3, 1.4, 1.1, 0.2, 0.9]);
  assert.equal(o.intervalleMax, 36500, 'zéro (champ proto absent) → 36 500');
  assert.deepEqual([o.fsrs.retention, o.fsrs.parametres.length, o.jour.heureDebut], [0.88, 19, 3]);
  const vide = P.optionsDepuisPresetAnki(null, {});
  assert.deepEqual([vide.planificateur, vide.etapes, vide.etapesReapprentissage, vide.jour.heureDebut], ['sm2', [1, 10], [10], 4]);
  const sansEtapes = P.optionsDepuisPresetAnki({ ...preset, etapesApprentissage: [] }, {});
  assert.deepEqual(sansEtapes.etapes, [], 'liste vide = aucune étape, comme Anki');
  const imp = { presets: [{ ...preset, id: 1, retentionVisee: 0.9 }, preset], paquets: [{ id: 10, presetId: 2, retentionPaquet: 0.93 }, { id: 11, presetId: 99 }], jourDebutHeure: 4, fsrsActif: true };
  assert.equal(P.optionsPourCarteAnki(imp, { did: 10 }).fsrs.retention, 0.93, 'rétention propre au paquet');
  assert.equal(P.optionsPourCarteAnki(imp, { did: 5, odid: 10 }).fsrs.retention, 0.93, 'paquet filtré : paquet d’origine');
  assert.equal(P.optionsPourCarteAnki(imp, { did: 11 }).fsrs.retention, 0.9, 'préréglage introuvable → préréglage 1');
});

test('etatDepuisCarteAnki : carte neuve, en apprentissage (secondes), en révision (jour relatif à crt), mémoire FSRS', () => {
  const crt = 1669777200; // 30/11/2022 4 h (Paris)
  const j0 = P.jourCreation(crt, 60), jour = { heureDebut: 4, decalageMinutes: 60 };
  const n = P.etatDepuisCarteAnki({ id: 1, type: 0, queue: 0, due: 12, ivl: 0, factor: 0, reps: 0, lapses: 0, left: 0 }, { crt, decalageCreationMinutes: 60, jour });
  assert.deepEqual([n.type, n.position, n.echeance], ['nouvelle', 12, null]);
  const a = P.etatDepuisCarteAnki({ id: 2, type: 1, queue: 1, due: 1795969308, ivl: 0, factor: 0, reps: 1, lapses: 0, left: 1001 }, { crt, decalageCreationMinutes: 60, jour });
  assert.deepEqual([a.type, a.echeance, a.etapesRestantes], ['apprentissage', 1795969308000, 1]);
  const r = P.etatDepuisCarteAnki({ id: 3, type: 2, queue: 2, due: 1470, ivl: 30, factor: 2350, reps: 3, lapses: 1, left: 0, memoire: { stabilite: 31.2, difficulte: 5.5, derniereRevision: 1794241368 } }, { crt, decalageCreationMinutes: 60, jour });
  assert.deepEqual([r.type, r.echeanceJour, r.intervalle, r.facilite, r.oublis, r.memoire, r.derniereRevision], ['revision', j0 + 1470, 30, 2.35, 1, { stabilite: 31.2, difficulte: 5.5 }, 1794241368000]);
  const f = P.etatDepuisCarteAnki({ id: 4, type: 2, queue: 2, due: 5, ivl: 3, factor: 2500, reps: 2, lapses: 0, left: 0, odid: 7, odue: 1500 }, { crt, jour });
  assert.equal(f.echeanceJour, P.jourCreation(crt, 0) + 1500, 'paquet filtré : échéance d’origine');
  assert.throws(() => P.etatDepuisCarteAnki({ id: 5, type: 9 }, { crt }), /inconnu/);
});

test('libelleIntervalle : unités d’Anki (s, min, h, j, mois, an), virgule décimale, espace insécable', () => {
  assert.deepEqual([45, 600, 5400, 86400 * 3, 86400 * 45, 86400 * 365 * 2.5].map((s) => P.libelleIntervalle(s)),
    ['45 s', '10 min', '1,5 h', '3 j', '1,5 mois', '2,5 ans']);
  assert.equal(P.libelleIntervalle(600, { anticipation: 1200 }), '<10 min');
});

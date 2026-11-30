// Moteur de planification (src/core/planif) contre le planificateur RÉEL d'Anki.
// Référence : anki 26.09.4 (paquet PyPI, rslib compilé : planificateur v3, fsrs-rs, fuzz ChaCha12), vecteurs produits le
// 30/11/2026 par le script embarqué dans reference/planif-anki-26.09.4.json (`generateur`) : 9 préréglages (SM-2 par défaut,
// SM-2 personnalisé, SM-2 sans étapes, FSRS-6 par défaut et personnalisé, FSRS-5 à 19 paramètres, FSRS-4.5 à 17 paramètres,
// FSRS-6 sans étapes, court terme avec étapes), 25 cartes × 12 réponses chacun, fuzz actif, répartiteur de charge désactivé.
// Comparaison EXACTE : types, intervalles (jours et secondes), étapes restantes, facilité, oublis, échéances (fuzz compris),
// revlog (ivl, lastIvl, factor, type) ; état mémoire FSRS à 6·10⁻⁴ près (calcul f32 d'Anki, rendu protobuf).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../../src/core/planif/index.js';

const REF = JSON.parse(readFileSync(new URL('./reference/planif-anki-26.09.4.json', import.meta.url), 'utf8'));

function optionsDe(c) {
  const n = c.deckConfig.new, r = c.deckConfig.rev, l = c.deckConfig.lapse;
  return {
    planificateur: c.fsrs ? 'fsrs' : 'sm2',
    fsrs: { parametres: c.fsrsParams, retention: c.desiredRetention, courtTermeAvecEtapes: c.shortTermWithSteps },
    etapes: n.delays, etapesReapprentissage: l.delays, intervalleGraduation: n.ints[0], intervalleFacile: n.ints[1],
    faciliteInitiale: n.initialFactor / 1000, bonusFacile: r.ease4, multiplicateurDifficile: r.hardFactor, modificateurIntervalle: r.ivlFct,
    intervalleMax: r.maxIvl, nouvelIntervalleApresOubli: l.mult, intervalleMinimal: l.minInt, seuilSangsue: l.leechFails,
    jour: { heureDebut: c.rollover, decalageMinutes: -c.localOffset },
  };
}
const proche = (a, b, tol = 6e-4) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const KIND = { apprentissage: 'L', revision: 'R', reapprentissage: 'RL' };
const UNITE = { m: 'min', h: 'h', d: 'j', mo: 'mois', y: 'an' };

/** Écarts entre l'issue prévue par le moteur et celle d'Anki (vide si identiques). */
function ecartsPrevu(m, intervalle, a) {
  const pb = [], k = KIND[m.type];
  if (k !== a[0]) return [`type ${k}≠${a[0]}`];
  const mem = (s, d) => {
    if (s === null) { if (m.memoire) pb.push('mémoire en trop'); return; }
    if (!m.memoire || !proche(m.memoire.stabilite, s) || !proche(m.memoire.difficulte, d)) pb.push(`mémoire ${JSON.stringify(m.memoire)}≠${s}/${d}`);
  };
  if (a[0] === 'R') {
    if (m.intervalle !== a[1]) pb.push(`jours ${m.intervalle}≠${a[1]}`);
    if (Math.abs(m.facilite - a[2]) > 1e-6) pb.push(`facilité ${m.facilite}≠${a[2]}`);
    if (m.oublis !== a[3]) pb.push(`oublis ${m.oublis}≠${a[3]}`);
    mem(a[4], a[5]);
  } else if (a[0] === 'L') {
    if (m.etapesRestantes !== a[2]) pb.push(`restantes ${m.etapesRestantes}≠${a[2]}`);
    mem(a[3], a[4]);
  } else {
    if (m.etapesRestantes !== a[2]) pb.push(`restantes ${m.etapesRestantes}≠${a[2]}`);
    if (m.intervalle !== a[3]) pb.push(`jours ${m.intervalle}≠${a[3]}`);
    if (Math.abs(m.facilite - a[4]) > 1e-6) pb.push(`facilité ${m.facilite}≠${a[4]}`);
    if (m.oublis !== a[5]) pb.push(`oublis ${m.oublis}≠${a[5]}`);
    mem(a[6], a[7]);
  }
  // durée affichée (secondes) : celle de l'état d'Anki avant conversion en jours
  const secs = a[0] === 'R' ? null : a[1];
  if (secs !== null && intervalle.jours === undefined && intervalle.secondes !== secs) pb.push(`secondes ${intervalle.secondes}≠${secs}`);
  return pb;
}

for (const c of REF.configs) {
  test(`Anki 26.09.4, préréglage « ${c.nom} » : prévisions, états, échéances et revlog identiques`, () => {
    const o = optionsDe(c);
    const bilan = { reponses: 0, prevus: 0, etats: 0, revlog: 0, echeances: 0, libelles: 0 }, ecarts = [];
    for (const carte of c.cartes) {
      let etat = P.etatInitial(carte.id);
      for (const [i, p] of carte.pas.entries()) {
        const [tReel, decalage, todayReel, apresS, note, prevus, apres, revlog, libelles] = p;
        const t = tReel + decalage * 86400000; // instant simulé
        const pv = P.prevoir(etat, t, o);
        bilan.reponses++;
        for (const g of [1, 2, 3, 4]) {
          const pb = ecartsPrevu(pv[g].etat, pv[g].intervalle, prevus[g - 1]);
          if (pb.length) ecarts.push({ carte: carte.id, pas: i, note: g, pb }); else bilan.prevus++;
          // libellé du bouton : même nombre et même unité qu'Anki (« <10m » → « 10 min », « 1.5mo » → « 1,5 mois »)
          const [, v, u] = libelles[g - 1].replace(/^</, '').match(/^([\d.]+)(\D+)$/);
          const attendu = `${v.replace('.', ',')} ${u === 'y' && Number(v) >= 2 ? 'ans' : UNITE[u]}`;
          if (pv[g].intervalle.libelle === attendu) bilan.libelles++; else ecarts.push({ carte: carte.id, pas: i, note: g, libelle: [pv[g].intervalle.libelle, libelles[g - 1]] });
        }
        const r = pv[note];
        etat = r.etat; // l'état suivant est CELUI DU MOTEUR (rejeu chaîné, aucune resynchronisation sur Anki)
        const [type, queue, due, ivl, factor, reps, lapses, left, s, d] = apres;
        const pb = [];
        if (['nouvelle', 'apprentissage', 'revision', 'reapprentissage'].indexOf(etat.type) !== type) pb.push(`type ${etat.type}≠${type}`);
        if (etat.intervalle !== ivl) pb.push(`ivl ${etat.intervalle}≠${ivl}`);
        if (etat.repetitions !== reps) pb.push(`reps ${etat.repetitions}≠${reps}`);
        if (etat.oublis !== lapses) pb.push(`lapses ${etat.oublis}≠${lapses}`);
        if (etat.etapesRestantes !== left % 1000) pb.push(`left ${etat.etapesRestantes}≠${left}`);
        if (factor && Math.round(etat.facilite * 1000) !== factor) pb.push(`factor ${etat.facilite}≠${factor}`);
        if (s !== null && (!etat.memoire || Math.abs(etat.memoire.stabilite - s) > 1e-6 * Math.max(1, s) || Math.abs(etat.memoire.difficulte - d) > 1e-6)) pb.push(`mémoire ${JSON.stringify(etat.memoire)}≠${s}/${d}`);
        if (pb.length) ecarts.push({ carte: carte.id, pas: i, apres: pb }); else bilan.etats++;
        const rl = [r.revlog.ivl, r.revlog.lastIvl, r.revlog.factor, r.revlog.type];
        if (rl.every((x, k) => x === revlog[k])) bilan.revlog++; else ecarts.push({ carte: carte.id, pas: i, revlog: [rl, revlog] });
        // échéance : en secondes (étape, fuzz d'étape compris, à la seconde près : Anki relit l'horloge) ou en jours
        const okDue = queue === 1 ? Math.abs((etat.echeance / 1000 - Math.floor(t / 1000)) - (due - apresS)) <= 1
          : etat.echeanceJour - P.jourDe(t, o.jour) === due - todayReel;
        if (okDue) bilan.echeances++; else ecarts.push({ carte: carte.id, pas: i, echeance: [etat.echeance, etat.echeanceJour, due, queue] });
      }
    }
    const n = bilan.reponses;
    assert.deepEqual(ecarts.slice(0, 5), [], `écarts avec Anki (${ecarts.length})`);
    assert.deepEqual(bilan, { reponses: n, prevus: 4 * n, etats: n, revlog: n, echeances: n, libelles: 4 * n });
    assert.equal(n, 300);
  });
}

test('cartes Anki relues (etatDepuisCarteAnki : cards.type/queue/due/ivl/factor/left + cards.data) : mêmes prévisions qu’Anki', () => {
  let n = 0;
  for (const c of REF.configs) {
    const o = optionsDe(c);
    for (const carte of c.cartes) for (let i = 0; i + 1 < carte.pas.length; i++) {
      const [tReel, decal, , apresS, , , apres] = carte.pas[i];
      const [tSuiv, decalSuiv, , , , prevus] = carte.pas[i + 1];
      const [type, queue, due, ivl, factor, reps, lapses, left, s, d] = apres;
      // coordonnées simulées : la collection est « créée » decal jours plus tard, les horodatages décalés d'autant
      const cAnki = { id: carte.id, type, queue, due: queue === 1 ? due + decal * 86400 : due, ivl, factor, reps, lapses, left, odue: 0, odid: 0,
        memoire: s === null ? undefined : { stabilite: s, difficulte: d, derniereRevision: Math.floor((tReel + decal * 86400000) / 1000) } };
      const etat = P.etatDepuisCarteAnki(cAnki, { crt: c.crt + decal * 86400, decalageCreationMinutes: -c.creationOffset, jour: o.jour });
      const pv = P.prevoir(etat, tSuiv + decalSuiv * 86400000, o);
      for (const g of [1, 2, 3, 4]) assert.deepEqual(ecartsPrevu(pv[g].etat, pv[g].intervalle, prevus[g - 1]), [], `${c.nom} ${carte.id} pas ${i + 1} note ${g}`);
      n++;
    }
  }
  assert.equal(n, 9 * 25 * 11);
});

test('les vecteurs exercent bien le fuzz, les retards, les avances, les oublis et le réapprentissage', () => {
  let fuzzables = 0, avance = 0, retard = 0, reapp = 0, etape = 0;
  for (const c of REF.configs) for (const k of c.cartes) for (const p of k.pas) {
    const [, , today, , , , apres] = p;
    if (apres[0] === 2 && apres[3] >= 3) fuzzables++;
    if (apres[0] === 3) reapp++;
    if (apres[1] === 1) etape++;
  }
  // retards et avances : échéance de la carte avant la réponse vs jour de la réponse (dans le pas suivant)
  for (const c of REF.configs) for (const k of c.cartes) for (let i = 1; i < k.pas.length; i++) {
    const av = k.pas[i - 1][6], [, decal, today] = k.pas[i], decalPrec = k.pas[i - 1][1];
    if (av[1] !== 2) continue;
    const ecart = (av[2] - (decal - decalPrec)) - today;
    if (ecart > 0) avance++; else if (ecart < 0) retard++;
  }
  assert.ok(fuzzables > 1000 && avance > 100 && retard > 100 && reapp > 100 && etape > 300, JSON.stringify({ fuzzables, avance, retard, reapp, etape }));
});

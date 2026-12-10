// Rejeu des révisions RÉELLES d'Anki (revlog) dans le moteur de planification, sur les COPIES vérifiées des paquets de
// l'utilisateur (jamais les originaux), hors dépôt. Même convention que anki-import-reel.test.mjs :
//   KOTONOHA_APKG_COPIES=<dossier contenant 01/paquet.apkg … 12/paquet.apkg> node --test tests/unit/planif-rejeu-copies.test.mjs
// Options : KOTONOHA_FUSEAU (fuseau IANA de l'appareil Anki, défaut Europe/Paris) ; KOTONOHA_PLANIF_RAPPORT=<fichier.json>
// (rapport carte par carte) ; KOTONOHA_PLANIF_STRICT=1 (exige 0 écart hors plage de fuzz et des états mémoire identiques).
// Sans la variable, le test se saute proprement.
//
// Ce qui est comparé, révision par révision : revlog.ivl d'Anki ↔ intervalle du moteur (exact ; sinon, dans la plage de fuzz
// ou non), puis, en fin d'historique, cards.ivl / cards.type et l'état mémoire de cards.data (s, d) ↔ état du moteur.
// Limites assumées (rapportées, jamais masquées) : le répartiteur de charge d'Anki choisit un jour DANS la plage de fuzz ;
// les options d'un préréglage ont pu changer au fil du temps (seules les options actuelles sont connues) ; les entrées
// manuelles (revlog.type 4 et 5 : « Oublier », « Fixer l'échéance », replanification) ne se rejouent pas — « Oublier »
// (ivl 0) remet la carte à neuf, les autres arrêtent la comparaison de la carte. Après chaque révision, l'état du moteur est
// recalé sur l'intervalle réellement enregistré par Anki, pour mesurer chaque pas sans cumuler les écarts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openAsBlob, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chargerScripts, chargerSqlJs } from '../lib/anki-synthetique.mjs';
import { P1, P2 } from '../../src/infra/import/import.js';
import * as P from '../../src/core/planif/index.js';

const DOSSIER = process.env.KOTONOHA_APKG_COPIES;
const copies = DOSSIER && existsSync(DOSSIER) ? readdirSync(DOSSIER).filter((n) => existsSync(join(DOSSIER, n, 'paquet.apkg'))).sort() : [];
const skip = !DOSSIER ? 'KOTONOHA_APKG_COPIES non défini (copies hors dépôt)' : !copies.length ? 'copies introuvables' : false;

/** Décalage (minutes à l'est de UTC) d'un fuseau IANA à un instant : fourni au domaine pur, calculé ici. */
function decalageFuseau(fuseau) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  return (ms) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
  };
}

test('rejeu des revlog réels d’Anki dans le moteur : intervalles et états mémoire comparés carte par carte', { skip, timeout: 900_000 }, async (t) => {
  const { KZip, KAnki } = chargerScripts();
  const SQL = await chargerSqlJs();
  const decal = decalageFuseau(process.env.KOTONOHA_FUSEAU || 'Europe/Paris');
  const rapport = { fuseau: process.env.KOTONOHA_FUSEAU || 'Europe/Paris', copies: [] };
  const total = { cartes: 0, revisions: 0, comparees: 0, exactes: 0, dansFuzz: 0, hors: 0, apprentissageExact: 0, apprentissageEcart: 0, arretsManuels: 0, memoires: 0, memoiresOk: 0, finalesIvlOk: 0, finales: 0 };
  for (const copie of copies) {
    const x = await KZip.extract(await openAsBlob(join(DOSSIER, copie, 'paquet.apkg')), { p1: P1, p2: P2 });
    const d = KAnki.extraire(SQL, x.octets);
    const jour = { heureDebut: d.options?.jourDebutHeure ?? 4, decalageMinutes: decal };
    const col = { crt: d.crt ?? 0, decalageCreationMinutes: decal((d.crt ?? 0) * 1000), jour };
    const parCarte = new Map();
    for (const r of d.revisions) { if (!parCarte.has(r.cid)) parCarte.set(r.cid, []); parCarte.get(r.cid).push(r); }
    const rc = { copie, cartes: [], fsrsActif: d.options?.fsrsActif ?? null, presets: (d.options?.presets || []).length };
    for (const carte of d.cartes) {
      const revs = (parCarte.get(carte.id) || []).sort((a, b) => a.id - b.id);
      if (!revs.length) continue;
      const o = P.optionsPourCarteAnki(d.options, carte, { decalageMinutes: decal });
      const st = { id: carte.id, revisions: revs.length, comparees: 0, exactes: 0, dansFuzz: 0, hors: 0, ecarts: [], arret: null };
      let etat = P.etatInitial(carte.id), rejouable = true;
      for (const r of revs) {
        if (r.type === 4 || r.type === 5 || r.ease === 0) {
          if (r.ivl === 0 && (r.type === 4 || r.type === 5)) { etat = { ...P.etatInitial(carte.id), repetitions: etat.repetitions }; continue; } // « Oublier »
          st.arret = { revlog: r.id, type: r.type }; rejouable = false; total.arretsManuels++; break;
        }
        if (![1, 2, 3, 4].includes(r.ease)) { st.arret = { revlog: r.id, ease: r.ease }; rejouable = false; break; }
        const pv = P.prevoir(etat, r.id, o)[r.ease];
        st.comparees++;
        if (r.ivl < 0 || pv.revlog.ivl < 0) {
          if (pv.revlog.ivl === r.ivl) total.apprentissageExact++; else { total.apprentissageEcart++; if (st.ecarts.length < 20) st.ecarts.push({ revlog: r.id, note: r.ease, anki: r.ivl, moteur: pv.revlog.ivl }); }
        } else if (pv.revlog.ivl === r.ivl) st.exactes++;
        else {
          // plage de fuzz autour de l'intervalle non fuzzé
          const centre = P.prevoir(etat, r.id, { ...o, fuzz: false })[r.ease].revlog.ivl;
          const [bas, haut] = P.bornesFuzzContraintes(centre, 1, o.intervalleMax);
          if (r.ivl >= bas && r.ivl <= haut) st.dansFuzz++; else st.hors++;
          if (st.ecarts.length < 20) st.ecarts.push({ revlog: r.id, note: r.ease, anki: r.ivl, moteur: pv.revlog.ivl, plage: [bas, haut] });
        }
        etat = pv.etat;
        if (r.ivl > 0 && etat.intervalle !== r.ivl && (etat.type === 'revision' || etat.type === 'reapprentissage')) {
          const j = P.jourDe(r.id, jour); etat = { ...etat, intervalle: r.ivl, echeanceJour: j + r.ivl }; // recalage sur Anki
        }
      }
      if (rejouable) {
        total.finales++;
        if (etat.intervalle === carte.ivl && ['nouvelle', 'apprentissage', 'revision', 'reapprentissage'].indexOf(etat.type) === carte.type) total.finalesIvlOk++;
        else st.finale = { anki: { type: carte.type, ivl: carte.ivl }, moteur: { type: etat.type, ivl: etat.intervalle } };
        const m = carte.memoire;
        if (m && Number.isFinite(m.stabilite) && o.planificateur === 'fsrs') {
          total.memoires++;
          const ok = etat.memoire && Math.abs(etat.memoire.stabilite - m.stabilite) <= 1e-3 * Math.max(1, m.stabilite) && Math.abs(etat.memoire.difficulte - m.difficulte) <= 1e-3;
          if (ok) total.memoiresOk++; else st.memoire = { anki: { s: m.stabilite, d: m.difficulte }, moteur: etat.memoire };
        }
      }
      for (const k of ['comparees', 'exactes', 'dansFuzz', 'hors']) total[k] += st[k];
      total.revisions += st.revisions; total.cartes++;
      if (st.ecarts.length || st.arret || st.finale || st.memoire) rc.cartes.push(st);
    }
    rapport.copies.push(rc);
  }
  rapport.total = total;
  t.diagnostic(JSON.stringify(total));
  if (process.env.KOTONOHA_PLANIF_RAPPORT) writeFileSync(process.env.KOTONOHA_PLANIF_RAPPORT, JSON.stringify(rapport, null, 1));
  assert.ok(total.cartes > 0, 'aucune carte révisée dans les copies');
  assert.equal(total.exactes + total.dansFuzz + total.hors + total.apprentissageExact + total.apprentissageEcart, total.comparees);
  if (process.env.KOTONOHA_PLANIF_STRICT === '1') {
    assert.equal(total.hors, 0, 'intervalles hors de la plage de fuzz (voir le rapport)');
    assert.equal(total.apprentissageEcart, 0, 'étapes d’apprentissage différentes');
    assert.equal(total.memoiresOk, total.memoires, 'états mémoire FSRS différents de cards.data');
  }
});

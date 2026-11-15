// KOTONOHA 2.0 · Q-12 : sélection des items d'une évaluation selon le statut de niveau.
// Fonction pure et déterministe (graine) ; les items reçus ne sont jamais modifiés.
//
// Règles appliquées (décisions de l'utilisateur) :
//  8. Examen noté ou simulation fidèle du JLPT : `verifie` seulement. Jamais de complétion par des estimés.
//  9. Entraînement non noté : les statuts plafonnés représentent au plus `plafond` (10 %) des items retenus,
//     arrondi vers le bas ; chaque item estimé est identifié dans le rapport.
// 10. `non-disponible` n'est jamais retenu, dans aucun mode.
//  6. Le statut est lu dans `item.statut`, jamais déduit du niveau ; un statut inconnu ou fusionné est écarté.
//
// POINT D'INTERPRÉTATION (à confirmer) : tout le corpus V1 est aujourd'hui `estime-v1`. Par défaut,
// `estime-v1` est le niveau de référence du corpus : non plafonné en entraînement, toujours exclu des examens.
// Le mode littéral (PLAFONNES_LITTERAL) plafonne aussi `estime-v1`.
import { STATUSES, ESTIMATED } from './statut-niveau.js';

export const PLAFONNES_DEFAUT = Object.freeze(['estime-un-repere', 'estime-editorial-nouveau']);
export const PLAFONNES_LITTERAL = Object.freeze(['estime-v1', 'estime-un-repere', 'estime-editorial-nouveau']);
export const RAISONS = Object.freeze({
  doublon: 'identifiant déjà présent : seule la première occurrence est examinée',
  'statut-inconnu': 'statut absent, inconnu ou fusionné avec un niveau : écarté par prudence',
  'non-disponible': 'niveau non établi : jamais introduit dans une évaluation',
  'examen-niveau-estime': 'examen noté : seuls les niveaux vérifiés sont admis',
  'plafond-atteint': 'entraînement : plafond des contenus estimés atteint',
  'non-tire': 'admissible, non tiré (nombre demandé atteint)',
});

/** Graine (nombre ou texte) -> générateur pseudo-aléatoire reproductible (FNV-1a puis mulberry32). */
function rng(graine) {
  let h = 0x811c9dc5;
  for (const c of String(graine)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Mélange déterministe, indépendant de l'ordre d'entrée (tri par identifiant d'abord). */
function melanger(items, graine) {
  const a = [...items].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)), r = rng(graine);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Nombre maximal d'items plafonnés pour un total donné (arrondi vers le bas, tolérance flottante). */
export const maxPlafonnes = (total, plafond) => Math.floor(plafond * total + 1e-9);

/**
 * @param {{id: string, statut: string}[]} items
 * @param {{mode: 'examen'|'entrainement', n: number, graine?: number|string, statutsPlafonnes?: string[], plafond?: number}} o
 */
export function selectionner(items, { mode, n, graine = 0, statutsPlafonnes = PLAFONNES_DEFAUT, plafond = 0.10 } = {}) {
  if (mode !== 'examen' && mode !== 'entrainement') throw new Error(`mode invalide : ${mode}`);
  if (!Number.isInteger(n) || n < 0) throw new Error(`nombre demandé invalide : ${n}`);
  if (!(typeof plafond === 'number' && plafond >= 0 && plafond <= 1)) throw new Error(`plafond invalide : ${plafond}`);
  for (const s of statutsPlafonnes) if (!ESTIMATED.includes(s)) throw new Error(`statut non plafonnable : ${s}`);
  const plafonnes = new Set(statutsPlafonnes);

  const exclusions = [], vus = new Set(), admissibles = [];
  const exclure = (it, raison) => exclusions.push({ id: it.id, statut: it.statut ?? null, raison });
  for (const it of items) {
    if (typeof it?.id !== 'string' || !it.id) throw new Error('item sans identifiant : traçabilité impossible');
    if (vus.has(it.id)) { exclure(it, 'doublon'); continue; }
    vus.add(it.id);
    if (!STATUSES.includes(it.statut)) exclure(it, 'statut-inconnu');
    else if (it.statut === 'non-disponible') exclure(it, 'non-disponible');
    else if (mode === 'examen' && it.statut !== 'verifie') exclure(it, 'examen-niveau-estime');
    else admissibles.push(it);
  }

  const ordre = melanger(admissibles, graine), retenus = [];
  let motif = null, plafondApplique = null;
  if (mode === 'examen') {
    for (const it of ordre) (retenus.length < n ? retenus.push(it) : exclure(it, 'non-tire'));
    if (retenus.length < n) motif = `examen incomplet : ${retenus.length} item(s) de niveau vérifié disponible(s) pour ${n} demandé(s) ; aucun item estimé n’est ajouté`;
  } else {
    const nbP = ordre.filter((it) => plafonnes.has(it.statut)).length, nbL = ordre.length - nbP;
    // Total atteignable le plus grand tel que les plafonnés restent <= plafond du total retenu.
    let total = Math.min(nbL, n);
    for (let c = 1; c <= Math.min(nbP, n); c++) {
      const t = Math.min(nbL, n - c) + c;
      if (c <= maxPlafonnes(t, plafond) && t > total) total = t;
    }
    plafondApplique = Math.min(nbP, maxPlafonnes(total, plafond));
    let pris = 0;
    for (const it of ordre) {
      if (plafonnes.has(it.statut) && pris >= plafondApplique) exclure(it, 'plafond-atteint');
      else if (retenus.length >= total) exclure(it, 'non-tire');
      else { retenus.push(it); if (plafonnes.has(it.statut)) pris++; }
    }
    if (retenus.length < n) motif = `entraînement incomplet : ${retenus.length} item(s) retenu(s) pour ${n} demandé(s) ; plafond de ${Math.round(plafond * 100)} % sur ${[...plafonnes].join(', ') || 'aucun statut'}`;
  }

  const parStatut = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const it of retenus) parStatut[it.statut]++;
  const estimes = retenus.filter((it) => ESTIMATED.includes(it.statut));
  const nbPlafonnes = retenus.filter((it) => plafonnes.has(it.statut)).length;
  exclusions.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : a.raison < b.raison ? -1 : a.raison > b.raison ? 1 : 0));
  const parRaison = {};
  for (const e of exclusions) parRaison[e.raison] = (parRaison[e.raison] || 0) + 1;
  return {
    items: retenus,
    rapport: {
      mode, demande: n, retenus: retenus.length, complet: retenus.length === n, motif, graine,
      statutsPlafonnes: [...plafonnes], plafond: mode === 'examen' ? null : plafond, plafondApplique,
      parStatut,
      partEstimee: retenus.length ? estimes.length / retenus.length : 0,
      partPlafonnee: retenus.length ? nbPlafonnes / retenus.length : 0,
      itemsEstimes: estimes.map((it) => ({ id: it.id, statut: it.statut, plafonne: plafonnes.has(it.statut) })),
      exclusions, parRaison,
    },
  };
}

// KOTONOHA · HISTOIRE DU JAPON : index croisé des chapitres, personnages, lieux, récits et époques. Les liens sont rendus réciproques :
// une fiche affiche ce qu'elle cite et ce qui la cite. Validé par tests/unit/histoire.test.mjs (aucun identifiant inconnu).
import { CHAPITRES } from './donnees.js';
import { PERSONNAGES } from './personnages.js';
import { LIEUX } from './lieux.js';
import { RECITS } from './recits.js';
import { EPOQUES } from './epoques.js';

export { CHAPITRES, PERSONNAGES, LIEUX, RECITS, EPOQUES };

/** Les quatre familles de fiches : clé des tableaux de liens, table, adresse. */
export const FAMILLES = Object.freeze({
  chapitres: { table: CHAPITRES, route: (id) => `#/histoire/${id}`, nom: (x) => x.titre },
  personnages: { table: PERSONNAGES, route: (id) => `#/histoire/personnage/${id}`, nom: (x) => x.nom },
  lieux: { table: LIEUX, route: (id) => `#/histoire/lieu/${id}`, nom: (x) => x.nom },
  recits: { table: RECITS, route: (id) => `#/histoire/recit/${id}`, nom: (x) => x.titre },
});
const parId = Object.fromEntries(Object.entries(FAMILLES).map(([k, f]) => [k, new Map(f.table.map((x) => [x.id, x]))]));
export const trouver = (famille, id) => parId[famille]?.get(id);

/** Liens déclarés par une fiche (un chapitre n'en déclare aucun). */
const declares = (famille, x) => (famille === 'chapitres' ? {} : { personnages: x.personnages ?? [], lieux: x.lieux ?? [], recits: x.recits ?? [], chapitres: x.chapitres ?? [] });

/** Liens réciproques d'une fiche : ce qu'elle cite, plus les fiches qui la citent ; dans l'ordre des tables, sans elle-même. */
export function liensDe(famille, id) {
  const x = trouver(famille, id); if (!x) return null;
  const vus = { personnages: new Set(), lieux: new Set(), recits: new Set(), chapitres: new Set() };
  for (const [k, ids] of Object.entries(declares(famille, x))) for (const i of ids) vus[k].add(i);
  for (const [f, fam] of Object.entries(FAMILLES)) {
    if (f === 'chapitres') continue;
    for (const y of fam.table) if ((declares(f, y)[famille] ?? []).includes(id)) vus[f].add(y.id);
  }
  vus[famille].delete(id);
  return Object.fromEntries(Object.entries(vus).map(([k, ens]) => [k, FAMILLES[k].table.filter((y) => ens.has(y.id))]));
}

const rang = new Map(EPOQUES.map((e, i) => [e.id, i]));
/** Première époque d'un lieu (ordre des époques). */
export const premiereEpoqueLieu = (l) => Object.keys(l.epoques).sort((a, b) => rang.get(a) - rang.get(b))[0];
/** Lieux d'une époque, du nord au sud (numérotation de la carte), les capitales marquées. */
export function lieuxDeLEpoque(epoqueId) {
  const e = EPOQUES.find((x) => x.id === epoqueId); if (!e) return [];
  return LIEUX.filter((l) => l.epoques[epoqueId]).map((l) => ({ ...l, capitale: e.capitales.includes(l.id), role: l.epoques[epoqueId] }))
    .sort((a, b) => b.lat - a.lat || a.lon - b.lon);
}

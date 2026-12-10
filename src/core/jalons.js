// KOTONOHA · jalons de maîtrise (domaine pur, déterministe, testable sous node). Un jalon se gagne UNIQUEMENT par une maîtrise prouvée
// par répétition espacée : jamais par l'activité (ni jours d'étude, ni temps, ni nombre de réponses). Rien n'est stocké en dehors des
// préférences du journal (opération `pref` existante, aucun schéma nouveau) :
//   `jalon.<id>`     jour d'obtention (numéro de jour civil local), écrit une seule fois, jamais retiré ;
//   `jalon.vu.<id>`  vrai quand la scène a été montrée (ou, au rattrapage, d'emblée) ;
//   `jalon.init`     vrai après la première détection (les jalons déjà remplis à ce moment-là n'ont pas de scène) ;
//   `jalon.scene.jour` jour de la dernière scène montrée (une scène par jour civil au plus) ;
//   `jalon.actif`, `jalon.scene` réglages (vrai par défaut).
// Jalons : J1 `lecon.<n>` (leçon retenue : révision espacée validée ET degré « maîtrisé »), J2 `premiere`, J3 `module.<m>`,
// J4 `niveau.<n4|n3|n2>`, J5 `mots.<100|250|500|1000>`, J6 `kanji.<25|100|250>`. Ni M4 ni M5 : inatteignables aujourd'hui.
import { ORDER } from './consolidation.js';
import { etatQuestion } from './suivi.js';

export const NIVEAUX_JALONS = Object.freeze(['N4', 'N3', 'N2']);
export const SEUILS_MOTS = Object.freeze([100, 250, 500, 1000]);
export const SEUILS_KANJI = Object.freeze([25, 100, 250]);
/** Forme d'un identifiant de jalon (sans `<` ni `>` : le sujet de préférence doit respecter la règle de core/ops.js). */
export const RE_ID = /^(lecon\.\d{1,3}|premiere|module\.\d{1,2}|niveau\.(n4|n3|n2)|mots\.(100|250|500|1000)|kanji\.(25|100|250))$/;
export const SUJET_INIT = 'jalon.init', SUJET_SCENE_JOUR = 'jalon.scene.jour', SUJET_ACTIF = 'jalon.actif', SUJET_SCENE = 'jalon.scene';
export const sujetJalon = (id) => `jalon.${id}`;
export const sujetVu = (id) => `jalon.vu.${id}`;
const RANG_M3 = ORDER.indexOf('M3');
/** État M3 ou au-delà, au sens strict (une facette en MF « à rafraîchir » n'y est plus). */
export const estM3 = (r) => !!r && ORDER.indexOf(r.state) >= RANG_M3;

/** Genre d'un identifiant : 'lecon' | 'premiere' | 'module' | 'niveau' | 'mots' | 'kanji'. */
export const genreDe = (id) => id.split('.')[0];
/** Seuls les jalons J2 à J6 ont une scène : la leçon retenue (J1) laisse seulement une trace dans Progrès. */
export const aUneScene = (id) => genreDe(id) !== 'lecon';
// Priorité de la scène du jour quand plusieurs attendent : le plus large d'abord.
const RANG_GENRE = Object.freeze({ niveau: 0, module: 1, premiere: 2, mots: 3, kanji: 4, lecon: 5 });
const nombreDe = (id) => Number(id.split('.')[1] ?? 0);
/** Ordre d'affichage et de priorité, déterministe. */
export const comparerJalons = (a, b) => RANG_GENRE[genreDe(a)] - RANG_GENRE[genreDe(b)] || nombreDe(a) - nombreDe(b) || (a < b ? -1 : a > b ? 1 : 0);

/**
 * Mots et kanji retenus. Un mot compte quand ses deux facettes (sens V-SEN et lecture V-LEC) sont à M3 ou plus ET que la dernière
 * réponse de chacune est juste ; un kanji, quand sa facette sens (K-SEN) est à M3 ou plus.
 * @param {Record<string, any>} facets résultat de `consolidate(...).facets`
 */
export function compterRetenus(facets) {
  const mots = new Map();
  let kanji = 0;
  for (const r of Object.values(facets ?? {})) {
    if (r.facet === 'K-SEN') { if (estM3(r)) kanji++; continue; }
    if (r.facet !== 'V-SEN' && r.facet !== 'V-LEC') continue;
    const m = mots.get(r.item) ?? { sens: false, lecture: false };
    m[r.facet === 'V-SEN' ? 'sens' : 'lecture'] = estM3(r) && etatQuestion(r) === 'reussie';
    mots.set(r.item, m);
  }
  let nbMots = 0;
  for (const m of mots.values()) if (m.sens && m.lecture) nbMots++;
  return { mots: nbMots, kanji };
}

/** Jalons marqués : id → jour d'obtention, d'après les préférences (`journal.view.prefs`). */
export function lireMarques(prefs) {
  const out = new Map();
  for (const [sujet, p] of Object.entries(prefs ?? {})) {
    if (!sujet.startsWith('jalon.')) continue;
    const id = sujet.slice(6);
    if (RE_ID.test(id) && Number.isSafeInteger(p?.v)) out.set(id, p.v);
  }
  return out;
}

/**
 * Jalons remplis. Fonction pure des entrées ; un jalon déjà marqué (`marques`) reste rempli même si la validation est perdue.
 * @param {{lecons: {numero: number, niveau: string, module?: number}[], etats: Map<number, {validee: boolean}>, degres: Map<number, string|null>,
 *   facets: Record<string, any>, marques?: Iterable<string>}} e
 * @returns {Set<string>}
 */
export function jalonsAtteints({ lecons, etats, degres, facets, marques = [] }) {
  const out = new Set(), deja = new Set(marques);
  const parcours = lecons.filter((l) => NIVEAUX_JALONS.includes(l.niveau));
  const retenue = (l) => deja.has(`lecon.${l.numero}`) || (!!etats.get(l.numero)?.validee && degres.get(l.numero) === 'maitrise');
  for (const l of parcours) if (retenue(l)) out.add(`lecon.${l.numero}`);
  if (out.size) out.add('premiere');
  // J3 : tous les modules (et toutes leurs leçons) ; J4 : tous les modules du niveau.
  const modules = new Map();
  for (const l of parcours) {
    if (!Number.isInteger(l.module)) continue;
    if (!modules.has(l.module)) modules.set(l.module, { niveau: l.niveau, toutes: true });
    if (!out.has(`lecon.${l.numero}`)) modules.get(l.module).toutes = false;
  }
  const niveaux = new Map(NIVEAUX_JALONS.map((n) => [n, { nb: 0, tous: true }]));
  for (const [m, x] of modules) {
    const n = niveaux.get(x.niveau);
    n.nb++;
    if (x.toutes) out.add(`module.${m}`); else n.tous = false;
  }
  for (const [n, x] of niveaux) if (x.nb > 0 && x.tous) out.add(`niveau.${n.toLowerCase()}`);
  const { mots, kanji } = compterRetenus(facets);
  for (const s of SEUILS_MOTS) if (mots >= s) out.add(`mots.${s}`);
  for (const s of SEUILS_KANJI) if (kanji >= s) out.add(`kanji.${s}`);
  for (const id of deja) if (RE_ID.test(id)) out.add(id); // jamais retiré
  return out;
}

const vrai = (prefs, sujet, defaut) => (prefs?.[sujet] ? prefs[sujet].v !== false : defaut);
/** Réglages : `actif` (détection, Progrès et bilans automatiques) et `scene` (scène du renard), vrais par défaut. */
export const reglagesJalons = (prefs) => ({ actif: vrai(prefs, SUJET_ACTIF, true), scene: vrai(prefs, SUJET_SCENE, true) });

/**
 * Planification d'une détection : marqueurs à écrire (une seule fois par jalon) et scène éventuelle.
 * Rattrapage : tant que `jalon.init` n'existe pas, les jalons déjà remplis sont marqués avec `vu` vrai, sans scène.
 * Au plus une scène par jour civil ; les autres attendent (ils restent consultables dans Progrès).
 * @param {{atteints: Iterable<string>, prefs: Record<string, {v: any}>, jour: number, activite?: boolean}} e `activite` : le journal contient des réponses
 * @returns {{ecritures: [string, number|boolean][], nouveaux: string[], scene: string|null, rattrapage: boolean}}
 */
export function planifierJalons({ atteints, prefs, jour, activite = true }) {
  const { actif, scene } = reglagesJalons(prefs);
  const vide = { ecritures: [], nouveaux: [], scene: null, rattrapage: false };
  if (!actif) return vide;
  const marques = lireMarques(prefs), tous = [...new Set(atteints)].filter((id) => RE_ID.test(id)).sort(comparerJalons);
  const nouveaux = tous.filter((id) => !marques.has(id));
  const rattrapage = prefs?.[SUJET_INIT]?.v !== true;
  const ecritures = [];
  for (const id of nouveaux) {
    ecritures.push([sujetJalon(id), jour]);
    if (rattrapage) ecritures.push([sujetVu(id), true]);
  }
  if (rattrapage && (tous.length > 0 || activite)) ecritures.push([SUJET_INIT, true]);
  let choisie = null;
  if (!rattrapage && scene && prefs?.[SUJET_SCENE_JOUR]?.v !== jour) {
    choisie = tous.find((id) => aUneScene(id) && prefs?.[sujetVu(id)]?.v !== true) ?? null;
  }
  return { ecritures, nouveaux, scene: choisie, rattrapage };
}

/** Écritures faites quand une scène est montrée. */
export const ecrituresScene = (id, jour) => [[sujetVu(id), true], [SUJET_SCENE_JOUR, jour]];

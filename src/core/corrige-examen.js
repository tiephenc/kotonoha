// KOTONOHA · corrigé enrichi de l'examen d'entraînement. Domaine pur : aucune lecture du DOM, du stockage ni de l'horloge.
// Tout ce qui est calculé ici vient des données existantes (items de l'examen, leçons du catalogue, état de consolidation
// dérivé du journal). Rien n'est écrit au journal et aucun contenu japonais n'est produit : un point de grammaire n'est
// retrouvé que lorsque la donnée le relie à la question (phrase à ordonner → exemple → grammaire) ; pour un QCM, le point
// n'est jamais deviné, la leçon est seulement résumée par la liste de ses points.
import { ORDER, facetSubject } from './consolidation.js';

/** Une réponse juste est « lente » au-delà de 1,5 fois la durée médiane de la partie (au moins `MIN_DUREES` durées connues). */
export const FACTEUR_LENTEUR = 1.5;
export const MIN_DUREES = 3;
/** Nombre maximal de questions de la série de reprise et de priorités de la fiche. */
export const MAX_REPRISE = 10;
export const MAX_PRIORITES = 3;

/** Retire les lectures furigana « 漢字{かんじ} » d'un texte du corpus. @param {any} s */
export const retirerFurigana = (s) => String(s ?? '').replace(/\{[^{}]*\}/g, '');

/** Médiane d'une liste de nombres ; `null` si la liste est vide. @param {number[]} liste */
export function mediane(liste) {
  const v = liste.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/**
 * Classe les questions d'une partie : manquées d'abord, puis justes mais lentes, puis justes. Dans chaque groupe, l'ordre de l'épreuve est gardé.
 * @param {any[]} items questions répondues de la partie
 * @param {{justes: Map<string, boolean>, durees?: Map<string, number>}} o `durees` : id → millisecondes
 * @returns {{q: any, statut: 'manquee'|'lente'|'juste', ms: number|null}[]}
 */
export function classerQuestions(items, { justes, durees = new Map() }) {
  const connues = items.map((q) => durees.get(q.id)).filter((x) => Number.isFinite(x));
  const med = connues.length >= MIN_DUREES ? mediane(connues) : null;
  const rang = { manquee: 0, lente: 1, juste: 2 };
  return items.map((q, i) => {
    const ms = Number.isFinite(durees.get(q.id)) ? durees.get(q.id) : null;
    const statut = justes.get(q.id) !== true ? 'manquee' : (med !== null && ms !== null && ms > FACTEUR_LENTEUR * med ? 'lente' : 'juste');
    return { q, statut, ms, i };
  }).sort((a, b) => rang[a.statut] - rang[b.statut] || a.i - b.i).map(({ i, ...e }) => e);
}

/**
 * Différence entre l'ordre donné et l'ordre juste d'une phrase à ordonner. Un segment est « mal placé » quand il n'occupe pas la
 * position qu'il a dans l'ordre accepté le plus proche (l'ordre d'origine ou l'une des variantes acceptées).
 * @param {string[]} segments ordre juste @param {string[][]} variantes autres ordres acceptés @param {string[]} donnee segments dans l'ordre donné
 * @returns {{donnee: {texte: string, malPlace: boolean}[], juste: string[], nbMalPlaces: number}}
 */
export function differenceOrdre(segments, variantes, donnee) {
  const ecart = (ref) => donnee.map((t, k) => t !== ref[k]);
  let meilleur = ecart(segments);
  for (const v of variantes ?? []) { const e = ecart(v); if (e.filter(Boolean).length < meilleur.filter(Boolean).length) meilleur = e; }
  return { donnee: donnee.map((texte, k) => ({ texte, malPlace: meilleur[k] })), juste: [...segments], nbMalPlaces: meilleur.filter(Boolean).length };
}

/**
 * L'explication parle-t-elle du choix de l'apprenant ? Comparaison après retrait des furigana. Un choix d'un seul caractère
 * n'est reconnu que cité entre « 「 」 » ou « » : sinon n'importe quelle explication « le mentionnerait ».
 * @param {any} explication @param {any} choix texte de l'option choisie
 */
export function explicationCiteChoix(explication, choix) {
  const e = retirerFurigana(explication).replace(/\s+/g, ''), c = retirerFurigana(choix).replace(/\s+/g, '');
  if (!e || !c) return false;
  if ([...c].length >= 2) return e.includes(c);
  return e.includes(`「${c}」`) || e.includes(`«${c}»`);
}

/** Point de grammaire d'une leçon : motif, sens, explication (ou `pat`, `mean`, `expl` des données brutes). */
const champsPoint = (g) => ({ motif: g.motif ?? g.pat ?? '', sens: g.sens ?? g.mean ?? '', explication: g.explication ?? g.expl ?? '' });

/**
 * Point de grammaire d'une phrase à ordonner : item → exemple (`o.exemple`) → grammaire qui porte cet exemple. `null` quand la donnée
 * ne relie pas l'item à un exemple (aucune devinette).
 * @param {any} lecon leçon du catalogue (`ordonner`, `grammaire`) @param {{id: string, type?: string}} q
 * @returns {{motif: string, sens: string, explication: string, exemples: {jp: string, fr: string, propre: boolean}[]}|null}
 */
export function pointDeOrdonner(lecon, q) {
  if (!lecon || q?.type !== 'ordonner') return null;
  const o = (lecon.ordonner ?? []).find((x) => x.loc === q.id);
  if (!o?.exemple) return null;
  const g = (lecon.grammaire ?? []).find((x) => (x.exemples ?? []).some((e) => e.loc === o.exemple));
  if (!g) return null;
  const ex = g.exemples.map((e) => ({ jp: e.jp, fr: e.fr, propre: e.loc === o.exemple }));
  const autres = ex.filter((e) => !e.propre);
  return { ...champsPoint(g), exemples: (autres.length ? autres : ex).slice(0, 2) };
}

/** Points d'une leçon (motif et sens de chaque point de grammaire), pour un QCM dont le point n'est pas relié par les données. @param {any} lecon */
export const pointsDeLecon = (lecon) => (lecon?.grammaire ?? []).map(champsPoint).filter((p) => p.motif);

/** Section de la leçon où revoir la question. `existantes` : clés de sections présentes dans la leçon. */
export function sectionPour(q, existantes) {
  const voulue = q.type === 'ordonner' ? 'grammar' : q.source === 'lecture' ? 'reading' : q.source === 'ecoute' ? 'listen' : 'grammar';
  if (existantes.includes(voulue)) return voulue;
  return existantes.includes('quiz') ? 'quiz' : null;
}

/** Types d'erreur et d'hésitation, du plus utile à revoir au moins : rang de priorité (0 oubli ou récidive, 1 jamais retenu, 2 hésitation, 3 isolée). */
export const TYPES_ERREUR = Object.freeze({
  oubli: Object.freeze({ libelle: 'Oubli après acquis', rang: 0, sens: 'Ce point avait été acquis puis oublié : une révision rapproche de le retrouver.' }),
  recidive: Object.freeze({ libelle: 'Récidive', rang: 0, sens: 'Cette question a déjà été manquée plusieurs fois : relire la leçon avant de réessayer.' }),
  jamais: Object.freeze({ libelle: 'Jamais retenu', rang: 1, sens: 'Ce point n’est pas encore entré dans vos révisions : à étudier d’abord.' }),
  hesitation: Object.freeze({ libelle: 'Hésitation', rang: 2, sens: 'Réponse juste mais lente : un rappel espacé consolidera ce point.' }),
  isolee: Object.freeze({ libelle: 'Erreur isolée', rang: 3, sens: 'Première erreur après une entrée en révision : le rappel espacé s’en charge.' }),
});

const RANG = (e) => ORDER.indexOf(e);
const ECHECS = new Set(['echec', 'echec-avant']);
const ENTREES = new Set(['entree', 'reussite']);

/** Facette d'une question dans l'état de consolidation (`facets` de `consolidate`), ou `undefined`. */
export function facetteDe(facets, q) {
  if (!q?.element || !q?.facette) return undefined;
  try { return facets?.[facetSubject(`kc:${q.element}`, q.facette)]; } catch { return undefined; }
}

/**
 * Type d'une erreur (ou d'une hésitation), d'après l'état de la facette APRÈS la réponse donnée (le journal la contient déjà).
 * Ordre de décision : oubli (passée M3 ou plus, aujourd'hui en dessous), récidive (au moins deux échecs), jamais retenu (jamais M2),
 * sinon erreur isolée. Une réponse juste mais lente est une hésitation ; juste et rapide : `null`.
 * @param {any} rec facette (`history`, `state`) ou `undefined` @param {{juste: boolean, lent?: boolean}} o
 */
export function typeErreur(rec, { juste, lent = false }) {
  if (juste) return lent ? 'hesitation' : null;
  const h = rec?.history ?? [];
  if (h.some((e) => RANG(e.state) >= RANG('M3')) && RANG(rec.state) < RANG('M3')) return 'oubli';
  if (h.filter((e) => ECHECS.has(e.ev)).length >= 2) return 'recidive';
  if (!h.some((e) => ENTREES.has(e.ev)) && RANG(rec?.state ?? 'M0') < RANG('M2')) return 'jamais';
  return 'isolee';
}

/**
 * Groupe des entrées de la fiche par module puis par leçon. @param {{q: any}[]} entrees @param {(lecon: number) => number|undefined} moduleDe
 * @returns {{module: number|undefined, lecons: {lecon: number, entrees: any[]}[]}[]}
 */
export function regrouperParModule(entrees, moduleDe) {
  const mods = new Map();
  for (const e of entrees) {
    const m = moduleDe(e.q.lecon), key = m ?? -1;
    if (!mods.has(key)) mods.set(key, { module: m, lecons: new Map() });
    const ls = mods.get(key).lecons;
    if (!ls.has(e.q.lecon)) ls.set(e.q.lecon, []);
    ls.get(e.q.lecon).push(e);
  }
  return [...mods.values()].sort((a, b) => (a.module ?? Infinity) - (b.module ?? Infinity))
    .map((g) => ({ module: g.module, lecons: [...g.lecons].sort((a, b) => a[0] - b[0]).map(([lecon, entrees]) => ({ lecon, entrees })) }));
}

/**
 * Fiche d'erreurs d'une partie : types, priorités (au plus 3, une par leçon : oubli ou récidive, puis jamais retenu, puis hésitation),
 * regroupement par module puis leçon. `null` quand la partie n'a aucune question manquée.
 * @param {{q: any, statut: string, ms: number|null}[]} classees résultat de `classerQuestions`
 * @param {{facets?: Record<string, any>, moduleDe?: (lecon: number) => number|undefined}} o
 */
export function ficheErreurs(classees, { facets = {}, moduleDe = () => undefined } = {}) {
  if (!classees.some((e) => e.statut === 'manquee')) return null;
  const entrees = classees.filter((e) => e.statut !== 'juste')
    .map((e) => ({ ...e, type: typeErreur(facetteDe(facets, e.q), { juste: e.statut === 'lente', lent: e.statut === 'lente' }) }));
  const types = Object.keys(TYPES_ERREUR).map((cle) => ({ cle, n: entrees.filter((e) => e.type === cle).length })).filter((t) => t.n > 0);
  const parRang = [...entrees].sort((a, b) => TYPES_ERREUR[a.type].rang - TYPES_ERREUR[b.type].rang); // tri stable : ordre de l'épreuve conservé
  const vues = new Set(), priorites = [];
  for (const e of parRang) {
    if (e.type === 'isolee' || vues.has(e.q.lecon)) continue; // une erreur isolée n'est pas une priorité
    vues.add(e.q.lecon); priorites.push(e);
    if (priorites.length === MAX_PRIORITES) break;
  }
  return { entrees, types, priorites, modules: regrouperParModule(entrees, moduleDe), manquees: entrees.filter((e) => e.statut === 'manquee').length };
}

/** Série de reprise : questions manquées de la session, `MAX_REPRISE` au plus, regroupées par partie dans l'ordre de l'épreuve. */
export function serieReprise(parties, justes, max = MAX_REPRISE) {
  let reste = max;
  return parties.map((p) => {
    const items = p.items.filter((it) => justes.get(it.id) === false).slice(0, Math.max(reste, 0));
    reste -= items.length;
    return { ...p, items };
  }).filter((p) => p.items.length > 0);
}

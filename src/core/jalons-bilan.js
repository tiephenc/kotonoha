// KOTONOHA · textes des jalons et bilan « façon manuel » (domaine pur). Le bilan est RECALCULÉ à chaque affichage d'après l'état actuel
// du journal : rien n'en est stocké, et il porte la date du calcul. Il décrit ce que l'apprenant a réussi dans KOTONOHA ; ce n'est pas
// un niveau JLPT. Aucun texte ne parle d'activité (jours, temps, nombre de réponses) ni ne culpabilise.
import { etatQuestion } from './suivi.js';
import { facetSubject } from './consolidation.js';
import { HORIZON_VALIDATION } from './revision-lecons.js';
import { genreDe, compterRetenus, NIVEAUX_JALONS } from './jalons.js';

export const NB = ' ';
/** Typographie française : espace insécable avant : ; ? ! » et après «. */
export const typo = (s) => String(s).replace(/ ([:;?!»])/g, NB + '$1').replace(/« /g, '«' + NB);
export const MENTION_BILAN = typo('Ce bilan décrit ce que vous avez réussi dans KOTONOHA ; ce n’est pas un niveau JLPT.');
export const MENTION_REVISION = typo('La révision mêle un rappel libre et une production écrite que vous évaluez vous-même : seule la part des questions est mesurée par KOTONOHA.');
export const VIDE_FRAGILE = 'Aucun point à rafraîchir pour l’instant.';
export const MAX_FRAGILES = 5;

const guill = (s) => `«${NB}${s}${NB}»`;
export const jourLong = (jour) => new Date(jour * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const nbJours = (n) => `${n}${NB}jour${n > 1 ? 's' : ''}`;

/**
 * Titre et texte de la scène d'un jalon.
 * @param {string} id @param {{nomModule?: string, etiquette?: (n: number) => string}} [o]
 * @returns {{titre: string, texte: string, nom: string}} `nom` : libellé court (liste de Progrès)
 */
export function texteJalon(id, o = {}) {
  const r = texteBrut(id, o);
  return { nom: typo(r.nom), titre: typo(r.titre), texte: typo(r.texte) };
}
function texteBrut(id, { nomModule = '', etiquette = String } = {}) {
  const [genre, v] = id.split('.');
  switch (genre) {
    case 'lecon': return { nom: `Leçon ${etiquette(Number(v))} retenue`, titre: `Leçon ${etiquette(Number(v))} retenue`,
      texte: `Vous l’avez retrouvée de mémoire, au moins ${nbJours(HORIZON_VALIDATION)} après la révision précédente.` };
    case 'premiere': return { nom: 'Première leçon retenue', titre: 'Une première leçon retenue',
      texte: 'Une leçon tient dans la durée : vous l’avez retrouvée de mémoire, plusieurs semaines après l’avoir étudiée.' };
    case 'module': return { nom: `Module ${guill(nomModule || `n°${Number(v) + 1}`)} retenu`, titre: `Module ${guill(nomModule || `n°${Number(v) + 1}`)} retenu`,
      texte: 'Toutes les leçons de ce module sont retenues.' };
    case 'niveau': return { nom: `Niveau ${v.toUpperCase()} parcouru`, titre: `Niveau ${v.toUpperCase()} parcouru`,
      texte: `Toutes les leçons du niveau ${v.toUpperCase()} sont retenues. Ce n’est pas une équivalence JLPT : cela décrit ce que vous avez réussi dans KOTONOHA.` };
    case 'mots': return { nom: `${v} mots retenus`, titre: `${v} mots retenus`, texte: `${v} mots dont le sens et la lecture tiennent dans la durée.` };
    case 'kanji': return { nom: `${v} kanji retenus`, titre: `${v} kanji retenus`, texte: `${v} kanji dont le sens tient dans la durée.` };
    default: throw new RangeError(`jalon inconnu : ${id}`);
  }
}
/** Équivalent textuel de l'image de la scène (le dessin du renard est décoratif). */
export const TEXTE_RENARD = 'Le renard de KOTONOHA se réjouit avec vous.';

const sansFurigana = (s) => String(s ?? '').replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
const abrege = (s, n = 70) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const texteQuestion = (item) => abrege(sansFurigana(item.question) || 'question de construction de phrase');

/** Dernière réponse de chaque facette (`kf:`) du journal : sert à repérer « juste, avec hésitation ». */
export function dernieresReponsesFacettes(derived) {
  const off = new Set(derived.neutralized), out = new Map();
  for (const o of derived.sorted) if (o.type === 'answer' && !off.has(o.op) && o.subject.startsWith('kf:')) out.set(o.subject, o.payload);
  return out;
}
const hesitante = (p) => !!p && p.ok === true && (p.aid === 'partielle' || p.g === 2);

/**
 * Bilan d'un jalon, calculé d'après l'état actuel.
 * @param {string} id
 * @param {{lecons: any[], etats: Map<number, any>, facets: Record<string, any>, parLecon: Map<number, any>, erreurs: any[], banque: any[],
 *   derniere?: Map<string, any>, lexique?: {cle?: Map<string, string>, sansLecture?: Set<string>}, jour: number, prochaine?: any, nomsModules?: (m: number) => string, etiquette?: (n: number) => string}} e
 */
export function bilanJalon(id, e) {
  const etiq = e.etiquette ?? String, genre = genreDe(id), [, v] = id.split('.');
  const parcours = e.lecons.filter((l) => NIVEAUX_JALONS.includes(l.niveau));
  const portee = genre === 'lecon' ? parcours.filter((l) => l.numero === Number(v))
    : genre === 'module' ? parcours.filter((l) => l.module === Number(v))
      : genre === 'niveau' ? parcours.filter((l) => l.niveau === v.toUpperCase()) : parcours;
  const numeros = new Set(portee.map((l) => l.numero));
  const infos = texteJalon(id, { nomModule: genre === 'module' ? e.nomsModules?.(Number(v)) ?? '' : '', etiquette: etiq });

  // 1. Ce qui est maîtrisé, avec preuves
  let travaillees = 0, retenues = 0;
  for (const n of numeros) { const s = e.parLecon.get(n); if (s) { travaillees += s.travaillees; retenues += s.stables ?? 0; } }
  const { mots, kanji } = compterRetenus(e.facets, e.lexique);
  let derniereValidee = null;
  for (const n of numeros) {
    for (const x of e.etats.get(n)?.historique ?? []) {
      if (x.note > 1 && x.ecart !== null && x.ecart >= HORIZON_VALIDATION && (!derniereValidee || x.jour > derniereValidee.jour)) derniereValidee = x;
    }
  }
  const maitrise = [
    travaillees ? `Questions retenues sur questions travaillées${NB}: ${retenues} sur ${travaillees}.` : 'Aucune question de cette portée n’a encore été travaillée.',
    `Mots dont le sens et la lecture sont retenus${NB}: ${mots}, dans l’ensemble de votre parcours.`,
    `Kanji retenus${NB}: ${kanji}, dans l’ensemble de votre parcours.`,
    derniereValidee ? `Dernière révision validée${NB}: le ${jourLong(derniereValidee.jour)}, ${nbJours(derniereValidee.ecart)} après la précédente.` : 'Aucune révision validée à ce jour dans cette portée.',
  ];

  // 2. Ce qui reste fragile (cinq au plus)
  const parSujet = new Map();
  for (const it of e.banque) if (it.element && it.facette && numeros.has(it.lecon)) parSujet.set(facetSubject(`kc:${it.element}`, it.facette), it);
  const fragiles = [], vus = new Set();
  const ajouter = (sujet, item, etiquette) => {
    if (vus.has(sujet) || fragiles.length >= MAX_FRAGILES) return;
    vus.add(sujet);
    fragiles.push({ texte: `Leçon ${etiq(item.lecon)} · ${texteQuestion(item)} · ${etiquette}`, href: `#/lecon/${item.lecon}` });
  };
  const aRevoir = [];
  for (const x of e.erreurs) {
    if (!numeros.has(x.lecon) || !x.item.element || !x.item.facette) continue;
    const sujet = facetSubject(`kc:${x.item.element}`, x.item.facette);
    aRevoir.push({ sujet, item: x.item, recidive: e.facets[sujet]?.lapses ?? 0, echecs: x.echecs ?? 0 });
  }
  aRevoir.sort((a, b) => b.recidive - a.recidive || b.echecs - a.echecs || a.item.lecon - b.item.lecon || (a.sujet < b.sujet ? -1 : 1));
  for (const x of aRevoir) ajouter(x.sujet, x.item, 'à revoir');
  const tri = (a, b) => (a[0] < b[0] ? -1 : 1);
  for (const [sujet, item] of [...parSujet].sort(tri)) if (e.facets[sujet]?.state === 'MF') ajouter(sujet, item, 'à rafraîchir');
  for (const [sujet, item] of [...parSujet].sort(tri)) if (etatQuestion(e.facets[sujet]) === 'reussie' && hesitante(e.derniere?.get(sujet))) ajouter(sujet, item, 'juste, avec hésitation');

  // 3. La suite conseillée : une leçon à réviser, sinon la prochaine leçon
  const aReviser = [...e.etats].filter(([, x]) => x.due <= e.jour).sort((a, b) => a[1].due - b[1].due || a[0] - b[0]).map(([n]) => n)[0];
  const lecon = (n) => e.lecons.find((l) => l.numero === n);
  const suite = aReviser !== undefined
    ? { texte: `Réviser la leçon ${etiq(aReviser)}${lecon(aReviser)?.titre ? `${NB}: ${lecon(aReviser).titre}` : ''}.`, href: `#/lecon/${aReviser}` }
    : e.prochaine ? { texte: `Étudier la leçon suivante${NB}: ${etiq(e.prochaine.numero)}${e.prochaine.titre ? ` · ${e.prochaine.titre}` : ''}.`, href: `#/lecon/${e.prochaine.numero}` }
      : { texte: `Toutes les leçons sont étudiées${NB}: les révisions du jour gardent vos acquis.`, href: '#/revision' };

  // 4. Une activité de consolidation
  const activite = genre === 'niveau'
    ? { texte: `Passer l’examen d’entraînement ${v.toUpperCase()}, pour s’entraîner (ce n’est pas une épreuve officielle).`, href: `#/examen/${v.toUpperCase()}` }
    : aRevoir.length ? { texte: `Rejouer mes questions à revoir (${aRevoir.length}) dans le carnet d’erreurs.`, href: '#/erreurs' }
      : { texte: 'Faire les révisions du jour.', href: '#/revision' };

  return {
    id, titre: infos.titre, nom: infos.nom, texte: infos.texte, jour: e.jour, etat: typo(`État actuel au ${jourLong(e.jour)}`),
    maitrise: maitrise.map(typo), mentionRevision: MENTION_REVISION, fragile: fragiles.map((x) => ({ ...x, texte: typo(x.texte) })), videFragile: VIDE_FRAGILE,
    suite: { ...suite, texte: typo(suite.texte) }, activite: { ...activite, texte: typo(activite.texte) }, mention: MENTION_BILAN,
  };
}

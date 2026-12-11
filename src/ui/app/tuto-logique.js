// KOTONOHA · présentation de premier lancement (le renard Kitsune dans la forêt) : logique pure, sans DOM.
// Déclenchement, étapes (textes), réponses aux questions et préférences à écrire, geste de balayage, effet machine à écrire.
// Les questions reprennent celles de l'ancien écran « Bienvenue » (session visée, niveau de départ, rythme) et écrivent les mêmes
// préférences : `profil.examen`, `profil.depart`, `seance.duree`, `profil.bienvenue` ; `tuto.vu` marque la présentation comme vue.
import { bienvenueAttendue, RYTHMES, sessionParDefaut, compteARebours } from './cadre-logique.js';
import { prochainesSessions, NIVEAUX_VISES } from './espaces/profil/calculs.js';
import { jourLong } from './espaces/profil/commun.js';

export const SUJET_VU = 'tuto.vu';

/** Présentation à ouvrir d'elle-même ? Seulement à un tout premier lancement (voir `bienvenueAttendue`), jamais si déjà vue ou écartée. */
export const tutoAttendu = (o) => !o.prefs?.[SUJET_VU] && bienvenueAttendue(o);

/** Nuit de 19 h à 7 h (comme le thème « selon l'heure »), aube et crépuscule autour. @param {number} heure */
export const momentDuCiel = (heure) => (heure >= 21 || heure < 5 ? 'nuit' : heure < 8 ? 'aube' : heure < 18 ? 'jour' : 'crepuscule');

// ——————————————————————————————— Étapes ———————————————————————————————
/**
 * Étapes de la présentation. `type` : texte simple ou question ; `blocs` : paragraphes (`p`) ou puces (`li`), texte brut avec
 * ponctuation ordinaire (la typographie française est appliquée à l'affichage). `ja` : salutation à furigana (format du site).
 * `pose` : pose du renard (art/renard.js).
 */
export const ETAPES = Object.freeze([
  { id: 'bonjour', type: 'texte', titre: 'Bonjour !', pose: 'accueil', ja: 'はじめまして、よろしくお願{ねが}いします。', blocs: [
    { t: 'p', texte: 'Je m’appelle Kitsune : en japonais, cela veut dire « renard ». Je serai votre guide pour cette présentation, qui ne prend que quelques minutes.' },
    { t: 'p', texte: 'Un renard qui parle, on s’y fait vite. Les kanji, eux, demandent un peu plus de temps, mais c’est précisément pour cela que je suis là.' },
    { t: 'p', texte: 'Rien n’est obligatoire : touchez le texte, appuyez sur Entrée ou sur « Suivant » pour continuer, et sur « Passer » quand vous voulez.' }] },
  { id: 'but', type: 'texte', titre: 'Le but de KOTONOHA', pose: 'etude', blocs: [
    { t: 'p', texte: 'KOTONOHA veut dire « les feuilles des mots » : une image classique de la langue japonaise. Le site vous prépare au JLPT, du N5 au N1, en français.' },
    { t: 'p', texte: 'Il est gratuit, sans publicité ni traceur. Rien ne vous culpabilise : un jour de repos n’est jamais un échec, et aucun score au JLPT n’est promis, car personne ne peut le faire honnêtement.' }] },
  { id: 'apprendre', type: 'texte', titre: 'Pour apprendre', pose: 'etude', blocs: [
    { t: 'li', texte: 'Un parcours de leçons du N5 au N1 : grammaire, vocabulaire, kanji, lecture et écoute.' },
    { t: 'li', texte: 'Les kana, le vocabulaire classé par fréquence, et les kanji avec leur tracé trait par trait.' },
    { t: 'li', texte: 'Des textes à lire, des dialogues à écouter, un atelier pour écrire.' }] },
  { id: 'pratiquer', type: 'texte', titre: 'Pour réviser et s’entraîner', pose: 'focus', blocs: [
    { t: 'li', texte: 'Des fiches de révision espacée : elles reviennent à des intervalles de plus en plus longs. Vous pouvez aussi importer votre collection Anki.' },
    { t: 'li', texte: 'Des examens d’entraînement par niveau, avec corrigé, et un carnet pour les erreurs.' },
    { t: 'li', texte: 'Un minuteur Focus pour travailler par blocs, avec ses pauses.' },
    { t: 'li', texte: 'Le site s’installe comme une application et fonctionne aussi hors connexion.' }] },
  { id: 'explorer', type: 'texte', titre: 'Pour respirer et voyager', pose: 'repos', blocs: [
    { t: 'li', texte: 'L’Histoire du Japon, en fiches et sur une carte.' },
    { t: 'li', texte: 'Un voyage sur la carte du Japon, des kamon (les emblèmes de famille) et un peu de culture.' },
    { t: 'li', texte: 'La Détente : des jeux, une maison à explorer, une radio, et un écran de pause. Réviser ne devrait pas être une punition.' }] },
  { id: 'secrets', type: 'texte', titre: 'Quelques secrets', pose: 'celebration', blocs: [
    { t: 'p', texte: 'Je ne dirai pas tout, mais voici trois indices.' },
    { t: 'li', texte: 'L’image d’ouverture change avec la saison, et certains jours de fête ont leur propre décor.' },
    { t: 'li', texte: 'La recherche trouve mots, lectures et points de grammaire : touche « / » ou Ctrl + K sur ordinateur, bouton de l’en-tête ailleurs.' },
    { t: 'li', texte: 'Dans la maison de la Détente, une radio joue des morceaux originaux. Et lorsque vous franchirez un jalon de maîtrise, je pourrais bien apparaître.' }] },
  { id: 'conseils', type: 'texte', titre: 'Bien utiliser KOTONOHA', pose: 'etude', blocs: [
    { t: 'li', texte: 'Un peu chaque jour vaut mieux qu’une longue séance de temps en temps : la mémoire retient mieux quand on y revient souvent, même brièvement.' },
    { t: 'li', texte: 'Cherchez la réponse avant de la regarder. Se rappeler, même en se trompant, fait plus travailler la mémoire que relire.' },
    { t: 'li', texte: 'Le test de positionnement vous place au bon endroit. Il donne une estimation, jamais un classement JLPT.' },
    { t: 'li', texte: 'Vos erreurs vont dans le carnet : de la matière première, pas des fautes.' }] },
  { id: 'session', type: 'session', titre: 'Quelle session visez-vous ?', pose: 'accueil', blocs: [
    { t: 'p', texte: 'Première question, et il n’y a pas de mauvaise réponse. Les dates sont les sessions habituelles du JLPT, à confirmer sur jlpt.jp.' }] },
  { id: 'depart', type: 'depart', titre: 'Par où commencer ?', pose: 'accueil', blocs: [
    { t: 'p', texte: 'Le test de positionnement prend une quinzaine de minutes. Sans test, en cas de doute, commencez au N5 : ce que vous savez déjà se revoit vite.' }] },
  { id: 'rythme', type: 'rythme', titre: 'Combien de temps par jour ?', pose: 'etude', blocs: [
    { t: 'p', texte: 'Un rythme réaliste vaut mieux qu’un rythme héroïque. Vous pourrez le changer à tout moment dans les Réglages.' }] },
  { id: 'perso', type: 'perso', titre: 'Votre confort', pose: 'repos', blocs: [
    { t: 'p', texte: 'Quelques réglages d’affichage, appliqués tout de suite. Ils se retrouvent tous dans les Réglages.' }] },
  { id: 'compte', type: 'compte', titre: 'Un compte ?', pose: 'accueil', blocs: [
    { t: 'p', texte: 'C’est facultatif. Sans compte, votre travail reste sur cet appareil ; vous pouvez en télécharger une sauvegarde dans les Réglages.' },
    { t: 'p', texte: 'Un compte permet de retrouver votre travail sur un autre appareil et de le sauvegarder en ligne. Il demande une adresse électronique, conservée chez Google Firebase (base de données en Europe). Le mot de passe n’est jamais stocké par KOTONOHA, et vous pouvez supprimer le compte à tout moment.' }] },
  { id: 'regles', type: 'texte', titre: 'Les règles du jeu', pose: 'accueil', blocs: [
    { t: 'li', texte: 'KOTONOHA n’est affilié ni à la Japan Foundation ni au JEES, qui organisent le JLPT. Les questions sont originales : aucune épreuve officielle n’est reproduite.' },
    { t: 'li', texte: 'Aucune mesure d’audience, aucun traceur, aucune publicité. Vos données ne sont ni vendues ni partagées.' },
    { t: 'li', texte: 'Le dictionnaire (JMdict) et le tracé des kanji (KanjiVG) sont sous licence CC BY-SA ; mentions légales, confidentialité et crédits sont dans « À propos ».' }] },
  { id: 'createur', type: 'texte', titre: 'Qui est derrière tout ça ?', pose: 'repos', blocs: [
    { t: 'p', texte: 'Titi (Tiéphen Chauvin), étudiant en LCSA (Langues, cultures et sociétés d’Asie) à Aix-Marseille Université. KOTONOHA est né de ses propres révisions du JLPT, et il le développe sur son temps libre.' },
    { t: 'p', texte: 'Un soutien sur Ko-fi est possible, jamais nécessaire : il ne débloque rien. Moi, je ne suis payé qu’en compliments.' }] },
  { id: 'fin', type: 'fin', titre: 'C’est parti !', pose: 'celebration', blocs: [
    { t: 'p', texte: 'Voilà, c’est tout. Vous pourrez revoir cette présentation à tout moment : Réglages, puis « Revoir la présentation ».' },
    { t: 'p', texte: 'Bon courage, et surtout bonne curiosité. Je reste dans les parages.' }] },
]);
export const NB_ETAPES = ETAPES.length;

/** Texte complet d'une étape, tel que lu par une technologie d'assistance. */
export const texteDeLEtape = (etape) => etape.blocs.map((b) => b.texte).join(' ');
/** Étape voisine, bornée : jamais avant la première ni après la dernière. */
export const voisine = (i, delta, n = NB_ETAPES) => Math.min(n - 1, Math.max(0, i + delta));
/** Libellé de progression : « 3 sur 15 ». */
export const libelleProgression = (i, n = NB_ETAPES) => `${i + 1} sur ${n}`;

// ——————————————————————————————— Questions ———————————————————————————————
const majuscule = (s) => `${s[0].toUpperCase()}${s.slice(1)}`;
const pl = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

/** Sessions proposées : les trois prochaines, la session déjà choisie si elle n'y est pas (relecture), « pas de date ». */
export function optionsSession(aujourdhui, courant = null) {
  const sessions = prochainesSessions(aujourdhui);
  const opts = sessions.map((s) => ({ valeur: s.iso, titre: `${majuscule(s.mois)} ${s.annee}`, detail: `${jourLong(s.jour)}, dans ${pl(s.jour - aujourdhui, 'jour')} ; date habituelle, à confirmer sur jlpt.jp` }));
  if (courant && !opts.some((o) => o.valeur === courant)) {
    const c = compteARebours(courant, aujourdhui);
    if (c.detail && c.detail !== 'à mon rythme') opts.unshift({ valeur: courant, titre: majuscule(c.detail), detail: 'La session déjà enregistrée' });
  }
  opts.push({ valeur: 'libre', titre: 'Pas de date', detail: 'À mon rythme, sans compte à rebours' });
  return opts;
}
/** Niveaux de départ proposés : le test, puis chaque niveau ouvert ; en relecture sans niveau enregistré, « garder » en plus. */
export function optionsDepart(niveaux, { relecture = false, courant = null } = {}) {
  const opts = [{ valeur: 'test', titre: 'Faire le test de positionnement (conseillé)', detail: 'Une quinzaine de minutes de questions de grammaire, de vocabulaire et de kanji, du N5 au N1, pour vous placer au bon endroit.' }];
  for (const l of niveaux ?? []) opts.push({ valeur: l.lv.toLowerCase(), titre: `${l.lv} · ${l.title}`, detail: `${pl(l.n, 'leçon')}. ${l.goal}` });
  if (relecture && !NIVEAUX_VISES.includes(courant)) opts.push({ valeur: 'garder', titre: 'Je garde mon réglage actuel', detail: 'Rien n’est modifié.' });
  return opts;
}
export const optionsRythme = () => RYTHMES.map((r) => ({ valeur: String(r.minutes), titre: r.titre, detail: r.detail }));

/**
 * Réponses de départ. Premier lancement : session habituelle, test de positionnement, rythme régulier (comme l'ancien écran).
 * Relecture : les valeurs actuelles des préférences.
 * @param {{prefs: Record<string, {v: any}>, aujourdhui: number, relecture: boolean}} o
 */
export function reponsesInitiales({ prefs, aujourdhui, relecture }) {
  const lire = (k, d = null) => (prefs?.[k] ? prefs[k].v : d);
  if (!relecture) return { session: sessionParDefaut(prochainesSessions(aujourdhui), aujourdhui)?.iso ?? 'libre', depart: 'test', rythme: RYTHMES[1].minutes };
  const examen = lire('profil.examen'), depart = lire('profil.depart'), duree = Number(lire('seance.duree', RYTHMES[1].minutes));
  return { session: typeof examen === 'string' && examen ? examen : 'libre', depart: NIVEAUX_VISES.includes(depart) ? depart : 'garder',
    rythme: RYTHMES.some((r) => r.minutes === duree) ? duree : RYTHMES[1].minutes };
}

/**
 * Préférences à écrire à la fin, dans l'ordre : [sujet, valeur]. Premier lancement : exactement ce qu'écrivait l'ancien écran.
 * Relecture : seulement ce qui change.
 * @param {{session: string, depart: string, rythme: number}} r réponses
 * @param {{prefs: Record<string, {v: any}>, relecture: boolean}} o
 */
export function ecritures(r, { prefs, relecture }) {
  const lire = (k, d = null) => (prefs?.[k] ? prefs[k].v : d);
  const out = [];
  if (r.session && r.session !== 'libre') { if (!relecture || r.session !== lire('profil.examen')) out.push(['profil.examen', r.session]); }
  else if (relecture && lire('profil.examen')) out.push(['profil.examen', null]);
  if (NIVEAUX_VISES.includes(r.depart) && (!relecture || r.depart !== lire('profil.depart'))) out.push(['profil.depart', r.depart]);
  if (RYTHMES.some((x) => x.minutes === r.rythme) && (!relecture || r.rythme !== lire('seance.duree', RYTHMES[1].minutes))) out.push(['seance.duree', r.rythme]);
  if (!lire('profil.bienvenue')) out.push(['profil.bienvenue', true]);
  if (!lire(SUJET_VU)) out.push([SUJET_VU, true]);
  return out;
}
/** Préférences écrites quand on passe la présentation : elle ne se rouvre plus d'elle-même (rien en relecture, déjà marquée vue). */
export const ecrituresPassage = ({ prefs, relecture }) => {
  const out = [];
  if (!relecture && !prefs?.['profil.bienvenue']) out.push(['profil.bienvenue', 'plus-tard']);
  if (!prefs?.[SUJET_VU]) out.push([SUJET_VU, true]);
  return out;
};
/** La présentation mène-t-elle au test de positionnement ? */
export const versPositionnement = (r) => r.depart === 'test';

// ——————————————————————————————— Gestes et effet machine à écrire ———————————————————————————————
/** Geste de balayage : vers la gauche = suivant, vers la droite = précédent ; seulement un geste franc, court et surtout horizontal. */
export function geste(dx, dy, dt, { seuil = 56, dureeMax = 900 } = {}) {
  if (dt > dureeMax || Math.abs(dx) < seuil || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx < 0 ? 'suivant' : 'precedent';
}
/** Caractères visibles après `ms` millisecondes d'écriture (vitesse en caractères par seconde), bornés au texte. */
export const visibles = (ms, longueur, cps = 100) => Math.min(longueur, Math.max(0, Math.floor((ms / 1000) * cps)));
/** Texte coupé en deux parties : la partie écrite et celle qui reste à écrire (même texte, même mise en page). */
export const couper = (texte, n) => [texte.slice(0, n), texte.slice(n)];

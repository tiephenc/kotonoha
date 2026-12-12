// KOTONOHA · format de l'application sur téléphone et tablette tactile : complet (tous les espaces) ou simplifié (l'essentiel pour
// apprendre : séance du jour, parcours, révisions, progrès). Le choix est une préférence du journal (`affichage.format`) : il suit le
// compte et les sauvegardes. Il ne vaut qu'au format application ; sur grand écran, l'application reste complète.
import { lirePref } from '../../app/etude.js';

export const SUJET_FORMAT = 'affichage.format';
export const FORMATS = Object.freeze(['simplifie', 'complet']);

/** Même condition que le « format application » de monde.css, app.css, cadre.css et visage-v1.css. */
export const REQUETE_APPLI = '(max-width: 1023px), (pointer: coarse) and (max-width: 1100px), (pointer: coarse) and (max-height: 540px)';

/** Vrai si l'écran est au format application. */
export const formatAppli = () => !!globalThis.matchMedia?.(REQUETE_APPLI).matches;

/** Choix enregistré (`simplifie`, `complet`) ou null s'il n'a jamais été fait. @param {any} journal */
export function choixFormat(journal) {
  const v = lirePref(journal, SUJET_FORMAT, null);
  return FORMATS.includes(v) ? v : null;
}

/** Vrai si l'interface simplifiée s'applique maintenant : format application et choix « simplifié ». @param {any} journal */
export const estSimplifie = (journal) => formatAppli() && choixFormat(journal) === 'simplifie';

/** Porte le format sur `<html data-format>` (lu par format-simple.css). Rend vrai si l'affichage a changé. @param {any} journal */
export function appliquerFormat(journal) {
  const html = document.documentElement, avant = html.dataset.format === 'simplifie', apres = estSimplifie(journal);
  if (apres) html.dataset.format = 'simplifie'; else delete html.dataset.format;
  return avant !== apres;
}

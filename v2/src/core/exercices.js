// KOTONOHA 2.0 · exercices d'entraînement d'une leçon (PH-4). Domaine pur.
// RÈGLE IMPÉRATIVE (registre 11 §9.5) : tout exercice non noté passe par `selectionner(..., { mode: 'entrainement' })`.
// Les contenus estimés (`estime-v1` compris) forment au plus 10 % des items ; le corpus V1 étant entièrement `estime-v1`,
// aucun item V1 n'est servi aujourd'hui. Ce module n'offre aucun moyen de contourner ce plafond.
import { selectionner } from './selection-evaluation.js';

export const NB_EXERCICES = 5;
export const MESSAGE_INDISPONIBLE = 'Exercices indisponibles pour l’instant : aucun contenu de ce niveau n’a de niveau vérifié par deux repères indépendants.';

/** Items d'entraînement d'une leçon du catalogue : quiz, questions de lecture et d'écoute. Statut : celui de la leçon. */
export function poolDeLecon(l) {
  const base = { statut: l.statutNiveau, niveau: l.niveau };
  const pool = l.quiz.map((q) => ({ ...base, id: q.loc, source: 'quiz', question: q.question, options: q.options, reponse: q.reponse, explication: q.explication }));
  for (const [cle, bloc] of [['lecture', l.lecture], ['ecoute', l.ecoute]]) {
    (bloc?.qs ?? []).forEach((q, i) => pool.push({ ...base, id: `${bloc.loc}#q${i}`, source: cle, question: q.q, options: q.o, reponse: q.a, explication: q.w }));
  }
  return pool;
}

/** @returns {{items: any[], rapport: any, disponible: boolean, motif: string|null}} */
export function preparer(pool, { n = NB_EXERCICES, graine = 0 } = {}) {
  const r = selectionner(pool, { mode: 'entrainement', n, graine });
  return { items: r.items, rapport: r.rapport, disponible: r.items.length > 0, motif: r.rapport.motif };
}

/** Déroulement d'une série : une question à la fois, retour expliqué, résumé. */
export function creerSession(items) {
  let i = 0;
  const reponses = [];
  return {
    get total() { return items.length; },
    get index() { return i; },
    get courant() { return items[i] ?? null; },
    get fini() { return i >= items.length; },
    get repondue() { return reponses.length > i; },
    /** Enregistre le choix (index d'option) pour la question courante ; une seule réponse par question. */
    repondre(choix) {
      const q = items[i];
      if (!q || reponses.length > i) throw new Error('aucune question en attente de réponse');
      if (!Number.isInteger(choix) || choix < 0 || choix >= q.options.length) throw new RangeError('choix invalide');
      reponses.push(choix);
      return { juste: choix === q.reponse, bonne: q.reponse, explication: q.explication };
    },
    suivante() { if (reponses.length <= i) throw new Error('répondez avant de continuer'); i++; },
    /** Résumé des seules questions répondues (arrêt volontaire d'une série). */
    resumePartiel() {
      const detail = items.slice(0, reponses.length).map((q, k) => ({ id: q.id, juste: reponses[k] === q.reponse, choix: reponses[k] }));
      return { total: detail.length, justes: detail.filter((d) => d.juste).length, detail };
    },
    resume() {
      const detail = items.map((q, k) => ({ id: q.id, juste: reponses[k] === q.reponse, choix: reponses[k] ?? null }));
      return { total: items.length, justes: detail.filter((d) => d.juste).length, detail };
    },
  };
}

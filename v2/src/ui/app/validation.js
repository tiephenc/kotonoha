// KOTONOHA 2.0 · validation affichée pour chaque élément (Q-12, M2-03). La surcouche est en ajout seul : si elle manque, tout
// reste « extrait sans contrôle de contenu ». La valeur « validé par un humain » n'existe pas.
import { tableValidation, SANS_CONTROLE } from '../../core/catalogue.js';

/**
 * Transforme le rapport AC-0 (v2/donnees/controles/AC0-N4.json : bloquants et signalements par élément) en surcouche de
 * validation : `erreur` s'il y a un défaut bloquant, `incertain` pour un signalement, sinon `conforme`.
 */
export function surcoucheDepuisAc0(rapport) {
  const elements = {};
  for (const [loc, e] of Object.entries(rapport.elements ?? {})) {
    elements[loc] = { resultat: e.bloquants?.length ? 'erreur' : e.signalements?.length ? 'incertain' : 'conforme', passes: ['AC-0'] };
  }
  return { lot: rapport.lot, date: rapport.date ?? '2026-11-15', elements };
}

/** @param {string} base adresse du dossier v2/donnees/ @param {typeof fetch} [f] */
export async function chargerValidation(base, f = globalThis.fetch) {
  try {
    const r = await f(new URL('controles/AC0-N4.json', base));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return tableValidation([surcoucheDepuisAc0(await r.json())]);
  } catch {
    return { de: () => SANS_CONTROLE, taille: 0 };
  }
}

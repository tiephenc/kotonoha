// KOTONOHA 2.0 · MOD-11c infra/suppression-compte — client de la suppression différée du compte (08 §19.11).
// Demande → délai de rétractation de D = 72 h → gel des écritures (terme `T`) → suppressions permises à partir de
// `T + M` → le registre des effacements en dernier. L'heure vient de `remote.serverTime()`, jamais de l'appareil.
//
// Port distant (en plus de celui de MOD-11 et de effacement.js) :
//   createDeletion() → {requestedAt}   getDeletion() → {requestedAt}|null   deleteDeletion() (refusé à partir de T)
//   listDocIds(coll) → ids   purgeDelete(coll, id) (refusé avant T + M)    coll ∈ lots, obj, erase-lot, erased, unerase
//
// LIMITES (voir v2/LISEZMOI.md §6) : la suppression du compte d'authentification (V-AUTH-02, connexion récente) et la
// suppression des données locales de l'appareil ne sont PAS faites ici ; `deletion/{uid}` n'est jamais supprimé.
import { D_MS, M_MS, dateTerme } from './effacement-etat.js';

const typed = (code, message, extra) => Object.assign(new Error(message), { code, ...extra });
/** Collections du compte, dans l'ordre de suppression : lots et objets d'abord, le registre des effacements en dernier. */
export const ORDRE = Object.freeze([['lots', 'objets'], ['obj', 'objets'], ['erased', 'registre'], ['erase-lot', 'registre'], ['unerase', 'registre']]);

/**
 * @param {{remote: any}} o
 */
export function createAccountDeletion({ remote }) {
  /** Phase : `aucune`, `differee` (annulable, bannière), `gel` (T atteint, rien ne se synchronise, rien n'est encore supprimé), `purgeable` (T + M atteint). */
  async function status() {
    const t = await remote.serverTime(), d = await remote.getDeletion();
    if (!d) return { phase: 'aucune' };
    const terme = d.requestedAt + D_MS;
    const phase = t < terme ? 'differee' : t < terme + M_MS ? 'gel' : 'purgeable';
    const texte = phase === 'differee' ? `Suppression du compte prévue le ${dateTerme(terme)}.` : 'Suppression du compte en cours';
    return { phase, requestedAt: d.requestedAt, terme, texte };
  }

  /** Demande la suppression : crée `deletion/{uid}` (création seule). Déjà demandée : renvoie l'état. */
  async function demander() {
    try { await remote.createDeletion(); } catch (e) { if (e.code !== 'exists') throw e; }
    return status();
  }

  /** Annule avant le terme. Après : `suppression-definitive`, rien n'est modifié. */
  async function annuler() {
    const st = await status();
    if (st.phase === 'aucune') throw typed('suppression-inconnue', 'Aucune suppression du compte n’est demandée.');
    if (st.phase !== 'differee') throw typed('suppression-definitive', `La suppression du compte est devenue définitive le ${dateTerme(st.terme)}. Elle ne peut plus être annulée.`, { terme: st.terme });
    try { await remote.deleteDeletion(); } catch (e) {
      if (e.code === 'denied') { // le terme est passé entre la lecture et la demande
        const apres = await status();
        if (apres.phase !== 'differee' && apres.phase !== 'aucune') throw typed('suppression-definitive', `La suppression du compte est devenue définitive le ${dateTerme(apres.terme)}. Elle ne peut plus être annulée.`, { terme: apres.terme });
      }
      throw e;
    }
    return status();
  }

  /** Les appareils ne synchronisent plus rien à partir du terme (gel). À brancher sur `createSync({halt})` et `createErasure({halt})`. */
  async function gele() { const st = await status(); return st.phase === 'gel' || st.phase === 'purgeable'; }

  /**
   * Procédure de suppression, reprenable : lots, objets, puis le registre des effacements. Refusée avant T + M.
   * Le registre n'est touché qu'une fois les lots et objets vides (relus). `deletion/{uid}` reste.
   * @returns {Promise<{done: boolean, supprimes: Record<string, number>}>}
   */
  async function purger() {
    const st = await status();
    if (st.phase !== 'purgeable') throw typed('suppression-non-ouverte', st.phase === 'aucune' ? 'Aucune suppression du compte n’est demandée.' : 'La suppression des données n’est pas encore ouverte.');
    const supprimes = {};
    for (const [coll, groupe] of ORDRE) {
      if (groupe === 'registre') { // le registre en dernier : relire les lots et objets, ils doivent être vides
        const reste = (await remote.listDocIds('lots')).length + (await remote.listDocIds('obj')).length;
        if (reste) return { done: false, supprimes };
      }
      for (const id of await remote.listDocIds(coll)) { await remote.purgeDelete(coll, id); supprimes[coll] = (supprimes[coll] || 0) + 1; }
    }
    return { done: true, supprimes };
  }

  return { status, demander, annuler, gele, purger };
}

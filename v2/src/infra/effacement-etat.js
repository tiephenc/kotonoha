// KOTONOHA 2.0 · cycle de vie d'un effacement, partie sans entrée-sortie (08 §19.16, normatif).
// Constantes du serveur, enregistrement local d'un effacement, refus d'annulation. Partagé par le
// journal (cancelErase), la synchronisation et le client du cycle de vie (effacement.js).

/** Délai avant le terme `T = createdAt + D` ; marge de sûreté `M` ; taille maximale d'un lot `N`. [Hyp] 08 §19.16. */
export const D_MS = 72 * 3600_000;
export const M_MS = 3600_000;
export const N_LOT = 1000;

/** Préfixe des enregistrements locaux d'effacement (méta du magasin). */
export const EFF = 'eff:e:';
export const effKey = (eraseId) => EFF + eraseId;

/**
 * États de l'enregistrement local d'un effacement :
 *  - `fige`     : lot figé (identifiant et liste enregistrés AVANT l'envoi) ; `tentative` dit qu'un envoi a été essayé ;
 *  - `lot`      : lot accepté par le serveur (E3), marqueurs encore à créer ;
 *  - `marques`  : marqueurs créés (E3 stable) ;
 *  - `definitif`: heure du serveur >= T observée (E4), rien n'est encore détruit ;
 *  - `detruit`  : copies locales détruites et suppression serveur acceptée ;
 *  - `annule`   : `unerase/` accepté par le serveur (retour en E0) ;
 *  - `annule-local` : annulation en E2 avant tout envoi ;
 *  - `refuse`   : création du lot refusée par le serveur.
 */
export const STATUTS = Object.freeze(['fige', 'lot', 'marques', 'definitif', 'detruit', 'annule', 'annule-local', 'refuse']);
/** Statuts dont les objets sont masqués et ne repartent jamais vers le serveur. */
export const ACTIFS = Object.freeze(['fige', 'lot', 'marques', 'definitif', 'detruit']);
/** Statuts qui supposent que le serveur détient (ou peut détenir) le lot : plus d'annulation locale. */
export const ENGAGES = Object.freeze(['lot', 'marques', 'definitif', 'detruit']);

/** Date lisible d'un terme, en UTC (jamais l'horloge de l'appareil). */
export const dateTerme = (t) => new Date(t).toISOString().replace('T', ' à ').slice(0, 19) + ' UTC';

/**
 * L'annulation locale (journal seul) est-elle permise pour cet enregistrement ?
 * @param {any} rec enregistrement ou undefined @returns {null|{code: string, message: string}} null si permise
 */
export function refusAnnulationLocale(rec) {
  if (!rec) return null;
  if (rec.status === 'definitif' || rec.status === 'detruit') return { code: 'erase-definitif', message: 'Cet effacement est définitif : il ne peut plus être annulé.' };
  if (ENGAGES.includes(rec.status)) return { code: 'erase-engage', message: 'Cet effacement est déjà enregistré sur le serveur : il ne s’annule plus sur cet appareil seul. Utilisez l’annulation d’un effacement en attente.' };
  if (rec.status === 'fige' && rec.tentative) return { code: 'erase-incertain', message: 'Le lot d’effacement a peut-être déjà été envoyé au serveur : il faut d’abord le vérifier. Rien n’a été modifié.' };
  return null;
}

/**
 * Objets masqués par les enregistrements et le registre des destructions. Avec `journal` : aussi les objets d'un effacement
 * que le journal dit révoqué par un AUTRE appareil (`erase.revoke`) tant que cet appareil n'a pas lui-même constaté
 * `unerase/` sur le serveur (enregistrement `annule`) : une révocation forgée ne rend aucun texte aux échanges.
 * @param {any} store @param {any} [journal] @returns {Promise<Set<string>>}
 */
export async function maskedFromStore(store, journal) {
  const out = new Set(await store.erasedIds?.() || []), recs = await store.listMeta(EFF);
  for (const r of recs) if (ACTIFS.includes(r.status)) for (const id of r.objs) out.add(id);
  if (journal) {
    const confirmed = new Set(recs.filter((r) => r.status === 'annule').map((r) => r.id));
    for (const e of journal.derived.acc.eras) if (e.revokedBy && !confirmed.has(e.id)) for (const id of e.objs) out.add(id);
  }
  return out;
}

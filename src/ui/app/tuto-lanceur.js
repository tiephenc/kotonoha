// KOTONOHA · lanceur de la présentation (tuto.js) : un seul exemplaire à la fois, module chargé seulement à l'ouverture.
// Au premier lancement, la présentation attend la fin de l'image d'ouverture animée (ouverture.js), sans jamais dépasser quinze secondes ;
// elle ne s'ouvre que si l'accueil est toujours affiché et si elle est encore attendue. Depuis les Réglages (`relecture`), elle s'ouvre tout de suite.
import { ouvertureEnCours } from './ouverture.js';
import { analyser } from './routeur.js';

const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
let ouverte = false;
/** « non » dans `kotonoha2.tuto` : la présentation ne s'ouvre pas d'elle-même sur cet appareil (tests automatisés, installations préparées). Les Réglages la rouvrent toujours. */
const desactivee = () => { try { return localStorage.getItem('kotonoha2.tuto') === 'non'; } catch { return false; } };

/** Ouverture animée en cours (rideau posé ou page encore masquée) ? */
const ouvertureActive = () => !!ouvertureEnCours() || !!document.documentElement.dataset.ouverture;

/**
 * @param {any} ctx contexte de l'application
 * @param {{relecture?: boolean, encore?: () => boolean, surFini?: (versTitre: boolean) => void}} [o]
 *   `encore` : revérifie, juste avant l'ouverture, que la présentation est toujours attendue (premier lancement).
 * @returns {Promise<void>} résolue à la fermeture (ou tout de suite si elle ne s'ouvre pas)
 */
export async function lancerTuto(ctx, { relecture = false, encore = () => true, surFini } = {}) {
  if (ouverte) return;
  ouverte = true;
  try {
    if (!relecture) {
      if (desactivee()) return;
      for (let t = 0; ouvertureActive() && t < 15000; t += 200) await attendre(200);
      if (!encore() || analyser(location.hash).vue !== 'accueil') return;
    }
    const m = await import('./tuto.js');
    await m.ouvrirTuto(ctx, { relecture, surFini });
  } catch {
    if (relecture) ctx.notifier?.('La présentation n’a pas pu s’ouvrir. Vérifiez votre connexion puis réessayez.', 'info');
  } finally { ouverte = false; }
}

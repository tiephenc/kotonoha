// KOTONOHA 2.0 · vue Focus (PH-4 « navigation Focus ») : le minuteur de concentration (PH-7) dans la coquille, route `#/focus`.
// Le module `src/ui/focus.js` n'est pas réécrit : on le monte dans la zone de la vue et on le démonte à la sortie (`fin`).
// Aucun contenu scolaire : l'affichage et l'état viennent du module, enregistrés sous `kotonoha2.focus.v1`.
// Kitsune (V1 app/fox.js) veille à côté du titre : lanterne pendant le bloc, thé pendant la pause, joie quand un bloc s'achève.
import { h } from './dom.js';
import { hashPour } from './routeur.js';
import { monterFocus, VUE_FOCUS, CLE_STOCKAGE } from '../focus.js';
import { renard } from './art/renard.js';
import { focusAffiche, poseFocus } from './cadre-logique.js';

/** Vue Focus. `monter` : injectable pour les tests (défaut : le vrai module). */
export function vueFocus(ctx, { monter = monterFocus } = {}) {
  const zone = h('div', { class: 'vue-focus-zone' });
  const veilleur = h('span', { class: 'focus-renard', 'aria-hidden': 'true' });
  const element = h('div', { class: 'vue vue-focus' },
    h('div', { class: 'focus-tete' }, h('h1', { tabindex: '-1' }, VUE_FOCUS.titre), veilleur),
    h('p', { class: 'aide-courte' }, 'Un minuteur de concentration, sans score ni série. Les sons ne se lancent que sur votre demande.'),
    h('p', { class: 'aide-courte' }, 'Le carillon et la notification de fin ne fonctionnent que lorsque cette page est ouverte. Ailleurs dans l’application, le bloc continue : son temps reste visible dans l’en-tête, et sa fin vous est indiquée à votre retour.'),
    zone);
  // La zone est montée tout de suite : le module ne lit jamais le document pour trouver sa racine, et l'état enregistré est repris.
  const instance = monter(zone, { baseSons: new URL('../../../sons/', import.meta.url).href, ouvrirPause: () => { location.hash = hashPour('pause'); } });
  let pose = '';
  const majRenard = () => {
    let p = 'accueil';
    try { p = poseFocus(focusAffiche(localStorage.getItem(CLE_STOCKAGE), Date.now()).phase); } catch { /* stockage indisponible */ }
    if (p !== pose) { pose = p; veilleur.dataset.pose = p; veilleur.replaceChildren(renard(p)); }
  };
  majRenard();
  const minuteur = setInterval(majRenard, 1000);
  return { cle: 'focus', titre: VUE_FOCUS.titre, element, fin: () => { clearInterval(minuteur); instance.detruire(); }, instance };
}

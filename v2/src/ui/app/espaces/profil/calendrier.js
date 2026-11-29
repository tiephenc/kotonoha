// Module d'attente : remplacé par l'espace complet.
import { h } from '../../dom.js';
export function vue() {
  return { titre: 'Calendrier', element: h('div', { class: 'vue' }, h('h1', { tabindex: '-1' }, 'Calendrier'), h('p', {}, 'Cet espace est en cours d’installation.')) };
}

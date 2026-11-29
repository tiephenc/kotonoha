// Module d'attente : remplacé par l'espace complet.
import { h } from '../../dom.js';
export function vue() {
  return { titre: 'Défi du jour', element: h('div', { class: 'vue' }, h('h1', { tabindex: '-1' }, 'Défi du jour'), h('p', {}, 'Cet espace est en cours d’installation.')) };
}

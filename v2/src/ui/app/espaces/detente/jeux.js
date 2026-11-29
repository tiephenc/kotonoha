// Module d'attente : remplacé par l'espace complet.
import { h } from '../../dom.js';
export function vue() {
  return { titre: 'Jeux', element: h('div', { class: 'vue' }, h('h1', { tabindex: '-1' }, 'Jeux'), h('p', {}, 'Cet espace est en cours d’installation.')) };
}

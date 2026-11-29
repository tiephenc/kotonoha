// Module d'attente : remplacé par l'espace complet.
import { h } from '../../dom.js';
export function vue() {
  return { titre: 'Carnet', element: h('div', { class: 'vue' }, h('h1', { tabindex: '-1' }, 'Carnet'), h('p', {}, 'Cet espace est en cours d’installation.')) };
}

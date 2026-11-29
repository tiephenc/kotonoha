// Module d'attente : remplacé par l'espace complet.
import { h } from '../../dom.js';
export function vue() {
  return { titre: 'Vocabulaire', element: h('div', { class: 'vue' }, h('h1', { tabindex: '-1' }, 'Vocabulaire'), h('p', {}, 'Cet espace est en cours d’installation.')) };
}

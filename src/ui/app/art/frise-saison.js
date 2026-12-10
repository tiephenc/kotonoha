// KOTONOHA · frise de saison de l'accueil : un liseré décoratif en haut de l'affiche, qui reprend le motif de l'ouverture de la
// saison (fleurs de cerisier, guirlande de lanternes, bandes de vitesse, losanges de givre). Couleurs du thème (classes k-… de
// ouverture.css), aucune animation, masquée aux lecteurs d'écran.
import { s, saisonOuverture, FLEUR } from '../ouverture/commun.js';

const H = 24;
const MOTIFS = {
  printemps: { pas: 72, motif: () => [s('path', { class: 'k-petale', d: FLEUR, transform: `translate(20 ${H / 2}) scale(.62)` }),
    s('circle', { class: 'k-vif', cx: 20, cy: H / 2, r: 2 }), s('rect', { class: 'k-m25', x: 40, y: H / 2 - 1, width: 24, height: 2, rx: 1 })] },
  ete: { pas: 48, motif: () => [s('path', { class: 'k-encre-t', d: `M0 4Q24 12 48 4`, 'stroke-width': 1 }),
    s('rect', { class: 'k-vif', x: 18, y: 9, width: 12, height: 11, rx: 4 }), s('rect', { class: 'k-noren', x: 19, y: 7, width: 10, height: 2 })] },
  automne: { pas: 40, motif: () => ['k-vif', 'k-m50', 'k-lum', 'k-noren'].map((c, i) => s('rect', { class: c, x: 0, y: 3 + i * 5, width: 40, height: 3 })) },
  hiver: { pas: 36, motif: () => [s('path', { class: 'k-encre-t', d: `M18 3L28 ${H / 2}L18 ${H - 3}L8 ${H / 2}Z`, 'stroke-width': 1.5 }),
    s('path', { class: 'k-vif-t', d: `M18 8L23 ${H / 2}L18 ${H - 8}L13 ${H / 2}Z`, 'stroke-width': 1 })] },
};

/** Frise de la saison du site (ou de la date). */
export function friseSaison(saison = saisonOuverture()) {
  const m = MOTIFS[saison] ?? MOTIFS.hiver, id = `frise-${saison}`;
  return s('svg', { class: 'frise-saison', 'data-saison': saison, 'aria-hidden': 'true', focusable: 'false', height: H, preserveAspectRatio: 'none' },
    s('defs', {}, s('pattern', { id, width: m.pas, height: H, patternUnits: 'userSpaceOnUse' }, m.motif())),
    s('rect', { width: '100%', height: H, fill: `url(#${id})` }));
}

// KOTONOHA · logo : emblème partagé par l'ouverture animée (ouverture.js) et par l'icône (icones/icone.svg, recopiée à la main) :
// masque de kitsune (le renard du site) devant un soleil à bandes et ses anneaux. Les couleurs ci-dessous sont celles de l'icône ;
// l'ouverture, elle, prend celles du thème en cours (classes de ouverture.css).
export const NOIR = '#0B0807';
export const COULEURS = {
  garance: '#A3302A', vermillon: '#D9542B', ambre: '#E8A33D', or: '#F2C14E', creme: '#F7F0E0', flash: '#FFE07A',
  blanc: '#FFF6E0', framboise: '#C2334D', prune: '#7A2A6B', cyan: '#2EC8F0', magenta: '#FF3D8B', encre: '#241A13',
};

// ——— Emblème, repère du renard du site : carré 400 × 400 (x 0 → 400, y 20 → 420) ———
export const CENTRE = [200, 214];
export const SOLEIL = 150;
/** Bandes du soleil, de haut en bas : [haut, bas, couleur] en fraction du diamètre ; les écarts grandissent vers le bas. */
export const BANDES = [
  [0.00, 0.16, COULEURS.flash], [0.18, 0.31, COULEURS.or], [0.33, 0.45, COULEURS.ambre], [0.475, 0.575, COULEURS.vermillon],
  [0.61, 0.69, COULEURS.framboise], [0.735, 0.80, COULEURS.garance], [0.85, 0.895, COULEURS.prune], [0.945, 1.0, COULEURS.prune],
];
export const ANNEAUX = [[168, COULEURS.or], [182, COULEURS.vermillon], [196, COULEURS.prune]];

/** Masque de kitsune (index.html, .marque-renard) : formes pleines, dans l'ordre du dessin. */
export const RENARD = {
  oreilles: ['M70 28L178 168L52 206Z', 'M330 28L222 168L348 206Z'],
  oreillesIn: ['M84 64L150 160L74 184Z', 'M316 64L250 160L326 184Z'],
  joues: ['M48 168L8 264L92 270Z', 'M352 168L392 264L308 270Z'],
  visage: 'M44 166L356 166L332 250L262 334L200 404L138 334L68 250Z',
  museau: 'M144 300L256 300L200 382Z',
  flamme: 'M200 180C216 200 216 222 200 244C184 222 184 200 200 180Z',
  points: [[172, 196], [228, 196]],
  marques: 'M98 232L178 214M302 232L222 214',
  moustaches: 'M120 290L96 300M122 304L100 318M280 290L304 300M278 304L300 318',
  truffe: 'M184 368L216 368L200 388Z',
  yeux: ['M116 248L180 232L170 262Z', 'M284 248L220 232L230 262Z'],
  bouche: 'M200 388L200 398M184 404Q200 394 216 404',
};
/** Contour d'un seul trait pour le tracé au néon (oreilles, joues, visage, museau), dans l'ordre. */
export const TRACE = [RENARD.oreilles[0], RENARD.oreilles[1], RENARD.joues[0], RENARD.joues[1], RENARD.visage, RENARD.museau];

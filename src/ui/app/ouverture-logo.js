// KOTONOHA · logo « Le renard de 1984 » : géométrie partagée par l'ouverture animée (ouverture.js) et par l'icône
// (icones/icone.svg, recopiée à la main). Emblème : masque de kitsune (le renard du site) devant un soleil à bandes et ses anneaux
// néon. Mot : KOTONOHA en capitales étendues dessinées pour le logo (dans l'esprit des lettrages « extended » des années 80),
// faces rayées, ombres empilées ; filets et 言の葉 dessous.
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

// ——— Mot : capitales étendues, hauteur 100, fût 24 ; 8 lettres dans 1000 × 100 ———
const H = 100, T = 24, L = 110, ESPACE = 18;
const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const poly = (...p) => `M${p.map(([a, b]) => `${a} ${b}`).join('L')}Z`;
const GLYPHES = {
  K: (x) => rect(x, 0, T, H) + poly([x + T - 4, 46], [x + L - 36, 0], [x + L, 0], [x + T + 26, 58]) + poly([x + T + 6, 40], [x + L, H], [x + L - 36, H], [x + T - 4, 64]),
  O: (x) => rr(x, 0, L, H, 32) + rr(x + T, T, L - 2 * T, H - 2 * T, 9),
  T: (x) => rect(x, 0, L - 6, T) + rect(x + (L - 6 - T) / 2, 0, T, H),
  N: (x) => rect(x, 0, T, H) + rect(x + L - T, 0, T, H) + poly([x, 0], [x + 34, 0], [x + L, H], [x + L - 34, H]),
  H: (x) => rect(x, 0, T, H) + rect(x + L - T, 0, T, H) + rect(x, 40, L, T - 2),
  A: (x) => `M${x} ${H}V32Q${x} 0 ${x + 32} 0H${x + L - 32}Q${x + L} 0 ${x + L} 32V${H}H${x + L - T}V68H${x + T}V${H}Z` + rr(x + T, T, L - 2 * T, 22, 7),
};
/** Lettres : { c, x, l, d, evenodd } ; le mot occupe 0 → LARGEUR_MOT en x. */
export const LETTRES = [...'KOTONOHA'].reduce((acc, c) => {
  const p = acc.at(-1), x = p ? p.x + p.l + ESPACE : 0;
  acc.push({ c, x, l: c === 'T' ? L - 6 : L, d: GLYPHES[c](x), evenodd: c === 'O' || c === 'A' });
  return acc;
}, []);
export const LARGEUR_MOT = LETTRES.at(-1).x + LETTRES.at(-1).l;
export const HAUTEUR_MOT = H;
/** Ombres empilées (décalage x, y ; couleur), de la plus lointaine à la plus proche. */
export const OMBRES = [[18, 15, COULEURS.prune], [12, 10, COULEURS.garance], [6, 5, COULEURS.vermillon]];
/** Stries de la moitié basse des lettres : [y, épaisseur], de plus en plus épaisses vers le bas. */
export const STRIES = [[56, 4], [66, 5], [76, 6], [86, 7]];

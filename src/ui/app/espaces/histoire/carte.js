// KOTONOHA · HISTOIRE DU JAPON : la carte historique. Contours réels (ceux de la carte du Voyage, plus Sado, Awaji, Tsushima, Iki,
// la pointe de la Corée et Okinawa en médaillon), mer au lavis, pastilles numérotées des lieux d'une époque (écartées pour ne pas se
// chevaucher), capitales cerclées. Aucun style en ligne : classes de histoire.css, jour et nuit. Le clavier passe par la liste
// des lieux qui accompagne toujours la carte (vue.js) : la carte elle-même est une image décrite.
import { s } from '../voyage/svg-aide.js';
import { ILES } from '../voyage/voyage-donnees.js';
import { ecarter } from '../voyage/carte-japon.js';

import { LARGEUR, HAUTEUR, MEDAILLON, projeter } from './carte-geo.js';

export { LARGEUR, HAUTEUR, projeter };
const contour = (poly) => `M${poly.map(([a, b]) => projeter(a, b).join(' ')).join(' L')} Z`;

const PETITES_ILES = Object.freeze({
  sado: [[38.33, 138.5], [38.27, 138.55], [38.08, 138.52], [37.95, 138.4], [37.82, 138.27], [37.86, 138.22], [38.0, 138.25], [38.12, 138.3], [38.25, 138.38]],
  awaji: [[34.62, 135.02], [34.55, 135.0], [34.38, 134.92], [34.23, 134.82], [34.25, 134.68], [34.35, 134.72], [34.5, 134.85]],
  tsushima: [[34.7, 129.47], [34.6, 129.48], [34.4, 129.35], [34.18, 129.3], [34.1, 129.22], [34.25, 129.2], [34.45, 129.25], [34.62, 129.35]],
  iki: [[33.85, 129.7], [33.8, 129.77], [33.73, 129.75], [33.73, 129.65], [33.8, 129.65]],
  okinawa: [[26.87, 128.26], [26.8, 128.32], [26.68, 128.3], [26.55, 128.12], [26.45, 128.03], [26.4, 127.98], [26.33, 127.93], [26.25, 127.88],
    [26.17, 127.83], [26.13, 127.78], [26.08, 127.72], [26.1, 127.66], [26.2, 127.66], [26.28, 127.72], [26.33, 127.74], [26.42, 127.73],
    [26.48, 127.84], [26.58, 127.92], [26.65, 127.88], [26.72, 127.97], [26.8, 128.12]],
});
/** Pointe sud-est de la péninsule coréenne, au bord gauche de la carte. */
const COREE = [[36.4, 128.6], [36.4, 129.42], [35.9, 129.55], [35.5, 129.42], [35.2, 129.2], [35.08, 129.02], [34.98, 128.75], [34.85, 128.6]];
const FUJI = [35.36, 138.73];

/**
 * Cadre d'une époque : rectangle englobant ses lieux (et le médaillon d'Okinawa s'il en contient un), avec une marge, une taille
 * minimale et des proportions raisonnables, ramené dans la carte. Sans points : la carte entière.
 * @param {{lat: number, lon: number}[]} points
 * @returns {[number, number, number, number]} x, y, largeur, hauteur
 */
export function cadrage(points) {
  if (!points.length) return [0, 0, LARGEUR, HAUTEUR];
  const xy = points.map((p) => projeter(p.lat, p.lon));
  if (points.some((p) => p.lat < 30)) { const m = MEDAILLON; xy.push([m.x, m.y], [m.x + m.l, m.y + m.h]); }
  const MARGE = 110, MIN = 520;
  let x0 = Math.min(...xy.map((p) => p[0])) - MARGE, x1 = Math.max(...xy.map((p) => p[0])) + MARGE;
  let y0 = Math.min(...xy.map((p) => p[1])) - MARGE, y1 = Math.max(...xy.map((p) => p[1])) + MARGE;
  let w = Math.max(x1 - x0, MIN, (y1 - y0) * 0.75), hh = Math.max(y1 - y0, MIN, w * 0.6);
  w = Math.min(w, LARGEUR); hh = Math.min(hh, HAUTEUR);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  x0 = Math.min(Math.max(cx - w / 2, 0), LARGEUR - w); y0 = Math.min(Math.max(cy - hh / 2, 0), HAUTEUR - hh);
  return [x0, y0, w, hh].map((v) => Math.round(v));
}

/**
 * @param {{points: {id: string, nom: string, lat: number, lon: number, capitale?: boolean}[], fond?: {lat: number, lon: number}[],
 *   selection?: string|null, surChoix?: (id: string) => void, description: string, classe?: string, cadrer?: boolean}} o
 *   `points` : lieux numérotés (dans l'ordre donné) ; `fond` : autres lieux, en simples points pâles ;
 *   `cadrer` : resserrer la vue sur les points (les pastilles gardent leur taille à l'écran).
 * @returns {{element: SVGSVGElement, choisir: (id: string|null) => void}}
 */
export function carteHistoire({ points, fond = [], selection = null, surChoix, description, classe = '', cadrer = false }) {
  const [vx, vy, vw, vh] = cadrer ? cadrage(points) : [0, 0, LARGEUR, HAUTEUR];
  // k : taille d'une unité de la carte entière dans la vue cadrée ; les traits et pastilles sont multipliés par k pour garder
  // leur taille à l'écran (variable CSS --hc-k pour les épaisseurs, transformation pour les pastilles).
  const k = Math.max(vw / LARGEUR, 0.4);
  const svg = s('svg', { viewBox: `${vx} ${vy} ${vw} ${vh}`, class: `hc-carte ${classe}`.trim(), role: 'img', focusable: 'false', 'aria-label': description });
  svg.style.setProperty('--hc-k', String(k));
  svg.append(s('defs', {},
    s('filter', { id: 'hc-lavis', x: '-5%', y: '-5%', width: '110%', height: '110%' },
      s('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.012 0.02', numOctaves: '3', seed: '5', result: 'n' }),
      s('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.12', result: 'a' }),
      s('feComposite', { in: 'a', in2: 'SourceGraphic', operator: 'in' }))));
  svg.append(s('rect', { class: 'hc-mer', width: LARGEUR, height: HAUTEUR, rx: 6 }),
    s('rect', { class: 'hc-lavis', width: LARGEUR, height: HAUTEUR, rx: 6, filter: 'url(#hc-lavis)' }),
    s('rect', { class: 'hc-cadre', x: vx + 10 * k, y: vy + 10 * k, width: vw - 20 * k, height: vh - 20 * k, rx: 3 * k }));

  const terres = [...Object.values(ILES), ...Object.entries(PETITES_ILES).filter(([c]) => c !== 'okinawa').map(([, v]) => v)].map(contour);
  svg.append(s('path', { class: 'hc-coree', d: contour(COREE) }), s('text', { class: 'hc-region', x: 30, y: projeter(36.2, 129)[1] }, 'Corée'));
  svg.append(s('g', { class: 'hc-ombre', transform: `translate(${6 * k} ${8 * k})` }, terres.map((d) => s('path', { d }))),
    s('g', { class: 'hc-terre' }, terres.map((d) => s('path', { d }))));
  const [fx, fy] = projeter(...FUJI);
  svg.append(s('path', { class: 'hc-fuji', d: `M${fx - 22} ${fy + 8} L${fx - 5} ${fy - 17} Q${fx} ${fy - 20} ${fx + 5} ${fy - 17} L${fx + 22} ${fy + 8} Z` }));

  // Médaillon d'Okinawa.
  const m = MEDAILLON;
  svg.append(s('g', { class: 'hc-medaillon' },
    s('rect', { class: 'hc-medaillon-fond', x: m.x, y: m.y, width: m.l, height: m.h, rx: 4 }),
    s('path', { class: 'hc-terre-seule', d: contour(PETITES_ILES.okinawa) }),
    s('text', { class: 'hc-region', x: m.x + 14, y: m.y + 26 }, 'Okinawa')));

  // Lieux de fond, puis pastilles numérotées (écartées les unes des autres, filet vers le point réel). Le corps de chaque pastille
  // est dessiné autour de l'origine puis placé par un groupe transformé : l'animation d'apparition (CSS) agit sur le corps seul.
  svg.append(s('g', { class: 'hc-fond' }, fond.map((l) => { const [x, y] = projeter(l.lat, l.lon); return s('circle', { cx: x, cy: y, r: 4 * k }); })));
  const vrais = points.map((l) => projeter(l.lat, l.lon));
  const b = 34 * k;
  const bulles = ecarter(vrais, { min: 44 * k, bornes: [vx + b, vy + b, vx + vw - b, vy + vh - b] });
  const groupe = s('g', { class: 'hc-pastilles' });
  const parId = new Map();
  const place = (x, y) => `translate(${x} ${y}) scale(${k})`;
  points.forEach((l, i) => {
    const [px, py] = vrais[i], [bx, by] = bulles[i];
    const g = s('g', { class: `hc-pastille${l.capitale ? ' hc-capitale' : ''}`, 'data-id': l.id, on: surChoix ? { click: () => surChoix(l.id) } : undefined });
    if (Math.hypot(bx - px, by - py) > 6 * k) g.append(s('line', { class: 'hc-filet', x1: px, y1: py, x2: bx, y2: by }));
    g.append(s('circle', { class: 'hc-vrai', cx: px, cy: py, r: 4.5 * k }));
    const corps = s('g', { class: 'hc-corps' });
    corps.style.setProperty('--i', String(i));
    if (l.capitale) corps.append(s('circle', { class: 'hc-anneau', r: 27 }));
    corps.append(s('circle', { class: 'hc-disque', r: 19 }), s('text', { class: 'hc-num', y: 7, 'text-anchor': 'middle' }, String(i + 1)));
    g.append(s('g', { transform: place(bx, by) }, corps));
    groupe.append(g); parId.set(l.id, { g, bx, by, nom: l.nom });
  });
  svg.append(groupe);

  // Étiquette du lieu choisi (plaque au-dessus de sa pastille).
  const etiquette = s('g', { class: 'hc-etiquette' });
  svg.append(etiquette);
  const choisir = (id) => {
    for (const [c, v] of parId) v.g.classList.toggle('hc-sel', c === id);
    etiquette.replaceChildren();
    const v = id && parId.get(id); if (!v) return;
    etiquette.setAttribute('transform', place(v.bx, v.by));
    etiquette.append(s('rect', { class: 'hc-plaque', x: -(v.nom.length * 7.6 + 16), y: -60, width: v.nom.length * 15.2 + 32, height: 36, rx: 4 }),
      s('text', { class: 'hc-nom', y: -34, 'text-anchor': 'middle' }, v.nom));
    groupe.append(v.g); // au premier plan
  };
  choisir(selection);

  svg.append(s('g', { class: 'hc-rose', transform: `translate(${vx + 96 * k} ${vy + 110 * k}) scale(${k})` },
    s('circle', { r: 46, class: 'hc-rose-cercle' }), s('path', { d: 'M0 -40 L8 -8 L40 0 L8 8 L0 40 L-8 8 L-40 0 L-8 -8 Z' }),
    s('text', { class: 'hc-rose-n', x: 0, y: -54, 'text-anchor': 'middle' }, 'N')));
  return { element: svg, choisir };
}

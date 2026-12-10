// KOTONOHA · ouverture de l'été : « matsuri néon ». Le masque de renard des fêtes d'été (kitsune men) tracé au tube néon, comme les
// logos lumineux des années 80 : une étincelle court et dessine le masque, il s'allume en grésillant, des anneaux concentriques
// s'ouvrent derrière lui comme un feu d'artifice, une guirlande de lanternes s'allume une à une, KOTONOHA s'éclaire tube par tube,
// 言の葉 s'allume, trois feux d'artifice éclatent, une lettre hésite.
// Repères sonores (musiques.js, ete) : 0 ; 0,15 → 1,6 tracé ; 1,7 allumage ; 1,9 anneaux ; 2,8 + 0,07 i lanternes ;
// 3,3 + 0,08 i lettres ; 4,1 ; 4,3 ; 4,6 ; 5,0 ; 5,3.
import { s, lettres, gerbe } from './commun.js';
import { RENARD, TRACE, CENTRE } from '../ouverture-logo.js';

export function ete({ W, H, paysage, outils }) {
  const { an, centre, dessin, allume, trace } = outils;
  const ex = W / 2, ey = paysage ? 330 : 620, em = paysage ? 0.95 : 1.15; // échelle du masque (repère 400 × 400)
  const [cx, cy] = CENTRE;
  const defs = [];

  // tube néon : halo flou + cœur + reflet ; `classe` donne la couleur (k-vif-t, k-lum-t)
  const tube = (d, classe, debut, duree, large = 1) => {
    const halo = trace(d, `${classe} k-halo`, { 'stroke-width': 16 * large });
    const coeur = trace(d, classe, { 'stroke-width': 5 * large });
    const reflet = trace(d, 'k-reflet-t', { 'stroke-width': 1.4 * large });
    for (const el of [halo, coeur, reflet]) dessin(el, debut, duree, 'cubic-bezier(.45,0,.35,1)');
    return s('g', {}, halo, coeur, reflet);
  };

  // ——— masque : contour au néon, une pièce après l'autre, puis détails ———
  const ordre = [[0.15, 0.3], [0.38, 0.3], [0.62, 0.22], [0.78, 0.22], [0.95, 0.65], [1.5, 0.25]];
  const contour = TRACE.map((d, i) => tube(d, 'k-vif-t', ...ordre[i]));
  const etincelle = an(s('circle', { class: 'k-lum k-lueur', cx: 70, cy: 28, r: 7, opacity: 0 }),
    [{ opacity: 1, transform: 'translate(0px, 0px)' }, { transform: 'translate(108px, 140px)', offset: 0.18 }, { transform: 'translate(260px, 0px)', offset: 0.36 },
      { transform: 'translate(-22px, 140px)', offset: 0.55 }, { transform: 'translate(-26px, 178px)', offset: 0.66 }, { transform: 'translate(130px, 376px)', offset: 0.88 }, { opacity: 1, offset: 0.95 }, { opacity: 0, transform: 'translate(130px, 354px)' }],
    0.15, 1.6, 'linear', 'both');
  const details = s('g', {},
    tube(RENARD.flamme, 'k-lum-t', 2.2, 0.25, 0.8), tube(RENARD.marques, 'k-lum-t', 2.3, 0.25, 0.8), tube(RENARD.moustaches, 'k-lum-t', 2.4, 0.25, 0.6),
    ...RENARD.yeux.map((d) => tube(d, 'k-lum-t', 2.35, 0.2, 0.8)), tube(RENARD.oreillesIn.join(''), 'k-vif-t', 2.45, 0.3, 0.6));
  const masque = allume(s('g', {}, ...contour), 1.7, 0.55);
  const placeMasque = s('g', { transform: `translate(${ex} ${ey}) scale(${em}) translate(${-cx} ${-cy})` }, masque, allume(details, 2.2, 0.6), etincelle);

  // ——— anneaux concentriques (feu d'artifice derrière le masque) ———
  const anneaux = [1.18, 1.36, 1.54].map((f, i) => {
    const c = an(centre(s('circle', { class: `${i === 1 ? 'k-lum-t' : 'k-vif-t'} k-halo-doux`, cx: ex, cy: ey + 10 * em, r: 196 * em * f, fill: 'none', 'stroke-width': 4 - i })),
      [{ transform: 'scale(.25)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'scale(1)', opacity: 0.85 }], 1.9 + 0.12 * i, 0.7, 'cubic-bezier(.2,.8,.2,1)');
    return c;
  });
  const points = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2, rr = 196 * em * 1.72;
    return an(centre(s('circle', { class: 'k-lum', cx: ex + Math.cos(a) * rr, cy: ey + 10 * em + Math.sin(a) * rr, r: 3.5 })), [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.6)', offset: 0.5 }, { opacity: 0.7, transform: 'scale(1)' }], 2.15 + (i % 6) * 0.03, 0.5);
  });

  // ——— guirlande de lanternes ———
  const gx0 = W * 0.06, gx1 = W * 0.94, gy = paysage ? 70 : 130, creux = paysage ? 70 : 90;
  const fil = dessin(s('path', { class: 'k-encre-t', d: `M${gx0} ${gy}Q${W / 2} ${gy + 2 * creux} ${gx1} ${gy}`, fill: 'none', 'stroke-width': 2.5, pathLength: 1, 'stroke-dasharray': '1 1' }), 2.5, 0.4);
  const nl = paysage ? 11 : 7;
  const lanternes = Array.from({ length: nl }, (_, i) => {
    const t = (i + 0.5) / nl, x = (1 - t) ** 2 * gx0 + 2 * (1 - t) * t * (W / 2) + t * t * gx1, y = (1 - t) ** 2 * gy + 2 * (1 - t) * t * (gy + 2 * creux) + t * t * gy;
    const corps = s('ellipse', { class: i % 3 === 1 ? 'k-lum' : 'k-vif', cx: 0, cy: 30, rx: 22, ry: 28 });
    const g = s('g', {},
      s('line', { class: 'k-encre-t', x1: 0, y1: 0, x2: 0, y2: 4, 'stroke-width': 2 }),
      s('rect', { class: 'k-encre', x: -12, y: 2, width: 24, height: 5, rx: 1.5 }), corps,
      s('path', { class: 'k-encre-t', d: 'M-21 22H21M-21 38H21', fill: 'none', 'stroke-width': 1.2, opacity: 0.4 }),
      s('rect', { class: 'k-encre', x: -10, y: 56, width: 20, height: 5, rx: 1.5 }));
    an(corps, [{ opacity: 0.18 }, { opacity: 1, offset: 0.3 }, { opacity: 0.5, offset: 0.5 }, { opacity: 1 }], 2.8 + 0.07 * i, 0.35, 'linear');
    an(centre(g, 'center top'), [{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? 7 : -7}deg)`, offset: 0.3 }, { transform: `rotate(${i % 2 ? -4 : 4}deg)`, offset: 0.6 }, { transform: 'rotate(0deg)' }], 2.8 + 0.07 * i, 1.4, 'ease-in-out');
    return s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, g);
  });

  // ——— KOTONOHA au néon ———
  const ym = paysage ? 735 : 1130, taille = paysage ? 112 : 84, lm = paysage ? 1080 : 800;
  const mot = lettres('KOTONOHA', { cx: ex, y: ym, largeur: lm, taille, classe: 'k-lettre-neon ouv-lettre' }).map((l, i) => {
    const halo = l.cloneNode(true); halo.setAttribute('class', 'k-lettre-neon k-halo');
    const g = s('g', {}, halo, l);
    allume(g, 3.3 + 0.08 * i, 0.5);
    return g;
  });
  // une lettre hésite, comme un tube fatigué (sans remplissage avant : l'allumage précédent reste en place)
  an(mot[5], [{ opacity: 1 }, { opacity: 0.15, offset: 0.2 }, { opacity: 1, offset: 0.35 }, { opacity: 0.3, offset: 0.55 }, { opacity: 1 }], 5.15, 0.45, 'linear', 'none');
  const souligne = [-1, 1].map((sens) => an(centre(s('rect', { class: 'k-vif k-lueur', x: sens < 0 ? ex - lm / 2 + 20 : ex + 70, y: ym + 34, width: lm / 2 - 90, height: 4, rx: 2 }), sens < 0 ? 'right center' : 'left center'),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.1, 0.4, 'cubic-bezier(.3,0,.2,1)'));
  const jp = allume(s('text', { class: 'k-jp-neon', x: ex, y: ym + (paysage ? 92 : 86), 'text-anchor': 'middle', lang: 'ja' }, '言の葉'), 4.3, 0.55);

  // ——— trois feux d'artifice ———
  const zg = ex - lm / 2, zd = ex + lm / 2, zh = paysage ? 470 : 860;
  const feux = [[zg + 60, zh - 40, 4.6], [zd - 60, zh - 70, 5.0], [ex + (paysage ? 520 : 260), paysage ? 190 : 360, 5.3]]
    .flatMap(([x, y, t]) => gerbe(outils, x, y, t, { n: 16, r1: paysage ? 80 : 64 }));

  return { defs, contenu: [...anneaux, ...points, fil, ...lanternes, placeMasque, ...mot, ...souligne, jp, ...feux] };
}

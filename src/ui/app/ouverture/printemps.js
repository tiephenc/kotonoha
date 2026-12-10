// KOTONOHA · ouverture du printemps : « le badge du cerisier ». Écusson rond des années 80 (paysage dans un cercle, soleil rayé,
// bandeau) : le cercle se trace, le ciel se raye, le soleil monte, le Fuji se lève, la colline glisse, le renard s'assoit au pied
// d'une branche de cerisier qui fleurit, le bandeau se déroule et KOTONOHA s'y pose lettre par lettre ; 言の葉 en arc au-dessus,
// reflet sur l'écusson, bourrasque de pétales.
// Repères sonores (musiques.js, printemps) : 0 ; 0,5 ; 0,6 + 0,07 i ; 1,1 ; 2,0 ; 2,7 + 0,08 i ; 3,2 ; 3,6 + 0,07 i ; 4,2 ; 4,5.
import { s, hasard, lettres, FLEUR, PETALE, RENARD_ASSIS } from './commun.js';

export function printemps({ W, H, paysage, outils }) {
  const { an, centre, dessin, fondu, eclot, trace } = outils;
  const ex = W / 2, ey = paysage ? 380 : 640, R = paysage ? 260 : 300;
  const defs = [s('clipPath', { id: 'kp-badge' }, s('circle', { cx: ex, cy: ey, r: R - 16 }))];

  // ——— intérieur de l'écusson ———
  const ciel = s('rect', { class: 'k-surf', x: ex - R, y: ey - R, width: 2 * R, height: 2 * R });
  const lignesCiel = [0.18, 0.27, 0.34].map((f, i) => an(centre(s('rect', { class: 'k-m25', x: ex - R, y: ey - R + f * 2 * R * 0.6, width: 2 * R, height: 5 - i }), i % 2 ? 'right center' : 'left center'),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 0.5 + 0.08 * i, 0.5, 'cubic-bezier(.3,0,.2,1)'));
  // soleil rayé : bandes de plus en plus fines vers le bas, de la lumière à la couleur d'action
  const rs = R * 0.58, sy = ey + R * 0.12;
  const BANDES = [[0, 0.3], [0.34, 0.52], [0.56, 0.68], [0.72, 0.8], [0.84, 0.89], [0.93, 0.96]];
  const soleil = an(s('g', { 'clip-path': 'url(#kp-soleil)' }, BANDES.map(([a, b], i) => an(centre(s('rect', { class: `k-degrade-${i}`, x: ex - rs, y: sy - rs + a * rs, width: 2 * rs, height: (b - a) * rs })),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 0.6 + 0.07 * i, 0.35, 'cubic-bezier(.2,.8,.3,1)'))),
  [{ transform: `translateY(${rs}px)` }, { transform: 'translateY(0px)' }], 0.55, 1.0, 'cubic-bezier(.2,.7,.2,1)');
  defs.push(s('clipPath', { id: 'kp-soleil' }, s('circle', { cx: ex, cy: sy, r: rs })));
  // Fuji, neige
  const fb = ey + R * 0.48;
  const fuji = s('path', { class: 'k-noren', d: `M${ex - R * 1.05} ${fb}L${ex - R * 0.14} ${ey - R * 0.16}Q${ex} ${ey - R * 0.22} ${ex + R * 0.14} ${ey - R * 0.16}L${ex + R * 1.05} ${fb}Z` });
  const neige = s('path', { class: 'k-surf', d: `M${ex - R * 0.14} ${ey - R * 0.16}Q${ex} ${ey - R * 0.22} ${ex + R * 0.14} ${ey - R * 0.16}L${ex + R * 0.3} ${ey - R * 0.02}L${ex + R * 0.17} ${ey + R * 0.03}L${ex + R * 0.06} ${ey - R * 0.05}L${ex - R * 0.05} ${ey + R * 0.04}L${ex - R * 0.17} ${ey - R * 0.04}L${ex - R * 0.3} ${ey - R * 0.02}Z` });
  const montagne = an(s('g', {}, fuji, fondu(neige, 1.55, 0.4)), [{ transform: `translateY(${R * 0.7}px)` }, { transform: 'translateY(0px)' }], 1.1, 0.75, 'cubic-bezier(.2,.9,.3,1.1)');
  // colline et renard
  const colline = an(s('path', { class: 'k-encre', d: `M${ex - R} ${ey + R * 0.66}Q${ex - R * 0.45} ${ey + R * 0.36} ${ex + R * 0.05} ${ey + R * 0.52}T${ex + R} ${ey + R * 0.44}L${ex + R} ${ey + R}L${ex - R} ${ey + R}Z` }),
    [{ transform: `translateY(${R * 0.6}px)` }, { transform: 'translateY(0px)' }], 1.6, 0.5, 'cubic-bezier(.2,.7,.2,1)');
  const fx = ex + R * 0.36, fy = ey + R * 0.5, fe = R / 300;
  const queue = an(centre(s('path', { class: 'k-encre', d: RENARD_ASSIS.queue }), 'right bottom'), [{ transform: 'rotate(-28deg)' }, { transform: 'rotate(6deg)', offset: 0.6 }, { transform: 'rotate(0deg)' }], 2.35, 0.7, 'ease-in-out');
  const renard = an(centre(s('g', {}, queue, s('path', { class: 'k-encre', d: RENARD_ASSIS.corps }), s('circle', { class: 'k-vif', cx: RENARD_ASSIS.oeil[0], cy: RENARD_ASSIS.oeil[1], r: 3.2 })), 'center bottom'),
    [{ transform: 'translateY(40px) scale(.2)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'translateY(-26px) scale(1.04)', offset: 0.6 }, { transform: 'translateY(0px) scale(1)', opacity: 1 }], 2.0, 0.55, 'cubic-bezier(.3,.6,.4,1)');
  const placeRenard = s('g', { transform: `translate(${fx} ${fy}) scale(${fe * 1.25})` }, renard);
  const interieur = s('g', { 'clip-path': 'url(#kp-badge)' }, ciel, ...lignesCiel, soleil, montagne, colline, placeRenard);

  // ——— anneaux de l'écusson ———
  const anneau = dessin(s('circle', { class: 'k-encre-t', cx: ex, cy: ey, r: R, fill: 'none', 'stroke-width': 12, pathLength: 1, 'stroke-dasharray': '1 1', transform: `rotate(-90 ${ex} ${ey})` }), 0, 0.55, 'cubic-bezier(.6,0,.3,1)');
  const anneauFin = dessin(s('circle', { class: 'k-vif-t', cx: ex, cy: ey, r: R - 16, fill: 'none', 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': '1 1', transform: `rotate(90 ${ex} ${ey})` }), 0.3, 0.55);

  // ——— branche de cerisier, depuis le haut à gauche ———
  const bx = ex - R * 1.1, by = ey - R * 0.95;
  const brancheD = `M${bx} ${by}C${bx + R * 0.35} ${by + R * 0.05} ${bx + R * 0.55} ${by + R * 0.2} ${bx + R * 0.85} ${by + R * 0.18}C${bx + R * 1.05} ${by + R * 0.16} ${bx + R * 1.2} ${by + R * 0.28} ${bx + R * 1.32} ${by + R * 0.42}`;
  const brindilles = [[0.42, 0.11, 0.5, -0.06], [0.7, 0.2, 0.74, 0.38], [1.02, 0.2, 1.12, 0.05]].map(([a, b, c, d]) => `M${bx + R * a} ${by + R * b}L${bx + R * c} ${by + R * d}`).join('');
  const branche = [dessin(s('path', { class: 'k-encre-t', d: brancheD, fill: 'none', 'stroke-width': 9, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }), 2.3, 0.5),
    dessin(s('path', { class: 'k-encre-t', d: brindilles, fill: 'none', 'stroke-width': 4.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }), 2.55, 0.35)];
  const r = hasard(5);
  const fleurs = [[0.2, 0.03], [0.5, -0.06], [0.62, 0.17], [0.74, 0.38], [0.88, 0.14], [1.12, 0.05], [1.24, 0.33], [1.33, 0.43]].map(([a, b], i) => {
    const e = 0.9 + r() * 0.6;
    return s('g', { transform: `translate(${(bx + R * a).toFixed(1)} ${(by + R * b).toFixed(1)}) rotate(${(r() * 72).toFixed(0)}) scale(${(e * R / 260).toFixed(2)})` },
      eclot(s('g', {}, s('path', { class: 'k-petale', d: FLEUR }), s('circle', { class: 'k-vif', r: 3.4 })), 2.7 + 0.08 * i, 0.45));
  });

  // ——— bandeau et KOTONOHA ———
  const lb = paysage ? 1060 : 820, hb = paysage ? 118 : 96, yb = ey + R * 0.86, taille = paysage ? 86 : 64;
  const bandeau = an(centre(s('g', {},
    s('path', { class: 'k-noren', d: `M${ex - lb / 2 - 70} ${yb - hb / 2 + 22}h110v${hb}h-110l34 ${-hb / 2}Z` }),
    s('path', { class: 'k-noren', d: `M${ex + lb / 2 + 70} ${yb - hb / 2 + 22}h-110v${hb}h110l-34 ${-hb / 2}Z` }),
    s('rect', { class: 'k-vif', x: ex - lb / 2, y: yb - hb / 2, width: lb, height: hb, rx: 4 }),
    s('rect', { class: 'k-sur-vif-t', x: ex - lb / 2 + 10, y: yb - hb / 2 + 10, width: lb - 20, height: hb - 20, rx: 2, fill: 'none', 'stroke-width': 2 }))),
  [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.03)', offset: 0.7 }, { transform: 'scaleX(1)' }], 3.2, 0.45, 'cubic-bezier(.3,0,.2,1)');
  const mot = lettres('KOTONOHA', { cx: ex, y: yb + taille * 0.36, largeur: lb * 0.86, taille, classe: 'k-lettre-mincho k-sur-vif ouv-lettre' })
    .map((l, i) => an(centre(l, 'center bottom'), [{ opacity: 0, transform: 'translateY(-50px) rotate(-12deg) scale(.6)' }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'translateY(0px) rotate(0deg) scale(1)' }], 3.6 + 0.07 * i, 0.5, 'cubic-bezier(.2,.8,.3,1.2)'));

  // ——— 言の葉 en arc au-dessus de l'écusson ———
  const rj = R + (paysage ? 44 : 50);
  const jp = [...'言の葉'].map((c, i) => {
    const a = -90 + (i - 1) * 13;
    const x = ex + rj * Math.cos((a * Math.PI) / 180), y = ey + rj * Math.sin((a * Math.PI) / 180);
    return s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a + 90})` },
      an(centre(s('text', { class: 'k-jp k-encre', y: 16, 'text-anchor': 'middle', lang: 'ja' }, c)), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0px)' }], 4.2 + 0.1 * i, 0.45));
  });

  // ——— reflet sur l'écusson, bourrasque de pétales ———
  const reflet = s('g', { 'clip-path': 'url(#kp-badge)' }, an(s('rect', { class: 'k-reflet', x: ex - R - 200, y: ey - R, width: 90, height: 2 * R, opacity: 0, transform: `skewX(-20)` }),
    [{ opacity: 0.7, transform: 'skewX(-20deg) translateX(0px)' }, { opacity: 0.7, transform: `skewX(-20deg) translateX(${2 * R + 500}px)` }], 4.5, 0.9, 'cubic-bezier(.5,0,.4,1)', 'none'));
  const rb = hasard(99);
  const bourrasque = Array.from({ length: 16 }, (_, i) => {
    const y = yb - 260 + rb() * 420, e = 1.2 + rb();
    return s('g', { transform: `translate(-60 ${y.toFixed(0)})` }, an(centre(s('path', { class: `k-petale${i % 3 ? '' : ' k-petale-2'}`, d: PETALE, opacity: 0 })),
      [{ opacity: 0, transform: `translate(0px, 0px) rotate(0deg) scale(${e.toFixed(2)})` }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 },
        { opacity: 0, transform: `translate(${W + 120}px, ${(80 + rb() * 160).toFixed(0)}px) rotate(${(500 + rb() * 300).toFixed(0)}deg) scale(${(e * 0.8).toFixed(2)})` }], 4.5 + rb() * 0.5, 1.1 + rb() * 0.4, 'cubic-bezier(.35,0,.6,1)', 'both'));
  });

  return { defs, contenu: [interieur, anneau, anneauFin, reflet, ...branche, ...fleurs, bandeau, ...mot, ...jp, ...bourrasque] };
}

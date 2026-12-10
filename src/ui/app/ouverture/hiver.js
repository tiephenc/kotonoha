// KOTONOHA · ouverture de l'hiver : « cristal ». Losanges concentriques tracés au trait (les logos géométriques des années 80),
// cristal de neige à six branches, renard blanc (byakko, 白狐) en fil de fer, lettrage détouré et rayé, reflet : un point de
// lumière s'ouvre, les losanges se tracent du centre vers l'extérieur en tournant, les six branches poussent, le renard se trace
// puis se givre, KOTONOHA se cristallise lettre par lettre, ses rayures se remplissent, 言の葉 apparaît, un reflet balaie le mot.
// Repères sonores (musiques.js, hiver) : 0 ; 0,3 + 0,2 i losanges ; 0,9 + 0,08 i branches ; 1,7 + 0,16 i tracé du renard ; 2,75 ;
// 3,2 + 0,07 i lettres ; 3,9 ; 4,2 ; 4,5 ; 4,7 ; 5,0 ; 5,3.
import { s, lettres, etoile } from './commun.js';
import { RENARD, TRACE, CENTRE } from '../ouverture-logo.js';

export function hiver({ W, H, paysage, outils }) {
  const { an, centre, dessin, fondu, trace } = outils;
  const ex = W / 2, ey = paysage ? 345 : 620, er = paysage ? 205 : 280;
  const [cx, cy] = CENTRE;
  const defs = [s('pattern', { id: 'kh-rayures', patternUnits: 'userSpaceOnUse', width: 8, height: 9 }, s('rect', { class: 'k-vif', width: 8, height: 4 }))];

  // ——— point de lumière ———
  const point = an(centre(s('path', { class: 'k-lum', d: etoile(ex, ey, 40), opacity: 0 })),
    [{ opacity: 0, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.2) rotate(45deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0) rotate(90deg)' }], 0, 0.7, 'ease-out', 'both');

  // ——— losanges concentriques, du centre vers l'extérieur, en tournant ———
  const CLASSES = ['k-vif-t', 'k-lum-t', 'k-encre-t', 'k-vif-t'];
  const losanges = [0.62, 0.82, 1.02, 1.22].map((f, i) => {
    const r = er * f;
    const d = `M${ex} ${ey - r}L${ex + r} ${ey}L${ex} ${ey + r}L${ex - r} ${ey}Z`;
    const el = s('path', { class: CLASSES[i], d, fill: 'none', 'stroke-width': i === 2 ? 2 : 5 - i * 0.8, 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1' });
    dessin(el, 0.3 + 0.2 * i, 0.6, 'cubic-bezier(.5,0,.3,1)');
    return an(centre(s('g', {}, el)), [{ transform: `rotate(${-40 - 10 * i}deg) scale(.7)` }, { transform: 'rotate(0deg) scale(1)' }], 0.3 + 0.2 * i, 0.9, 'cubic-bezier(.2,.8,.2,1)');
  });

  // ——— cristal : six branches avec leurs ramures ———
  const branches = Array.from({ length: 6 }, (_, i) => {
    const a = i * 60 - 90;
    const r0 = er * 1.05, r1 = er * 1.55, m = er * 1.3, k = er * 0.12;
    const d = `M${r0} 0H${r1}M${m} 0l${k} ${-k}M${m} 0l${k} ${k}M${r1 - k * 1.3} 0l${k * 0.7} ${-k * 0.7}M${r1 - k * 1.3} 0l${k * 0.7} ${k * 0.7}`;
    const p = s('path', { class: 'k-encre-t', d, fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round' });
    an(centre(p, 'left center'), [{ transform: 'scaleX(0)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'scaleX(1)', opacity: 1 }], 0.9 + 0.08 * i, 0.5, 'cubic-bezier(.2,.8,.2,1)');
    return s('g', { transform: `translate(${ex} ${ey}) rotate(${a})` }, p);
  });

  // ——— renard blanc en fil de fer ———
  const em = (er * 0.95) / 200;
  const facettes = 'M200 180L116 248M200 180L284 248M116 248L200 300M284 248L200 300M68 250L144 300M332 250L256 300M144 300L200 404M256 300L200 404M178 168L116 248M222 168L284 248';
  const face = an(s('g', {}, s('path', { class: 'k-surf', d: RENARD.visage }), ...RENARD.oreilles.map((d) => s('path', { class: 'k-surf', d })), ...RENARD.joues.map((d) => s('path', { class: 'k-surf', d }))),
    [{ opacity: 0 }, { opacity: 0.92 }], 2.75, 0.5, 'ease-out');
  const fil = TRACE.map((d, i) => dessin(trace(d, 'k-encre-t', { 'stroke-width': 3 }), 1.7 + 0.16 * i, 0.5));
  const facette = an(trace(facettes, 'k-doux-t', { 'stroke-width': 1.5 }), [{ strokeDashoffset: 1, opacity: 0.7 }, { strokeDashoffset: 0, opacity: 0.7 }], 2.35, 0.5, 'ease-out');
  const traits = fondu(s('g', {}, ...RENARD.yeux.map((d) => s('path', { class: 'k-encre', d })), s('path', { class: 'k-vif', d: RENARD.flamme }), s('path', { class: 'k-encre', d: RENARD.truffe }),
    s('path', { class: 'k-vif-t', d: RENARD.marques, fill: 'none', 'stroke-width': 5, 'stroke-linecap': 'round' })), 2.85, 0.4);
  const eclat = an(s('circle', { class: 'k-lum', cx, cy, r: 230, opacity: 0 }), [{ opacity: 0 }, { opacity: 0.55, offset: 0.2 }, { opacity: 0 }], 2.75, 0.5, 'ease-out', 'none');
  const renard = s('g', { transform: `translate(${ex} ${ey + 10}) scale(${em}) translate(${-cx} ${-cy})` }, eclat, face, facette, ...fil, traits);

  // ——— KOTONOHA détouré et rayé ———
  const ym = paysage ? 760 : 1150, taille = paysage ? 110 : 84, lm = paysage ? 1100 : 820;
  const mot = lettres('KOTONOHA', { cx: ex, y: ym, largeur: lm, taille, classe: 'k-lettre-cristal ouv-lettre' }).map((l, i) => {
    const raye = l.cloneNode(true); raye.setAttribute('class', 'k-lettre-cristal k-raye');
    fondu(raye, 3.9 + 0.03 * i, 0.35);
    const sens = i % 2 ? 1 : -1;
    return an(centre(s('g', {}, raye, l)), [{ opacity: 0, transform: `translateY(${50 * sens}px) scaleY(.2)` }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'translateY(0px) scaleY(1)' }], 3.2 + 0.07 * i, 0.45, 'cubic-bezier(.2,.8,.2,1.2)');
  });
  defs.push(s('clipPath', { id: 'kh-mot' }, ...lettres('KOTONOHA', { cx: ex, y: ym, largeur: lm, taille, classe: 'k-lettre-cristal' })));
  const reflet = s('g', { 'clip-path': 'url(#kh-mot)' }, an(s('rect', { class: 'k-reflet', x: ex - lm / 2 - 220, y: ym - taille, width: 110, height: taille * 1.3, opacity: 0, transform: 'skewX(-24)' }),
    [{ opacity: 0.9, transform: 'skewX(-24deg) translateX(0px)' }, { opacity: 0.9, transform: `skewX(-24deg) translateX(${lm + 440}px)` }], 4.5, 0.9, 'cubic-bezier(.5,0,.4,1)', 'none'));
  const filets = [-1, 1].map((sens) => an(centre(s('rect', { class: 'k-encre', x: sens < 0 ? ex - lm / 2 : ex + 90, y: ym + 50, width: lm / 2 - 90, height: 2 }), sens < 0 ? 'right center' : 'left center'),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.15, 0.5, 'cubic-bezier(.3,0,.2,1)'));
  const jp = an(centre(s('text', { class: 'k-jp k-encre', x: ex, y: ym + 64, 'text-anchor': 'middle', lang: 'ja' }, '言の葉')), [{ opacity: 0, transform: 'scale(1.3)', letterSpacing: '30px' }, { opacity: 1, transform: 'scale(1)', letterSpacing: '14px' }], 4.2, 0.55);

  // ——— éclats de givre ———
  const givre = [[ex - lm * 0.32, ym - taille * 0.7, 4.7], [ex + lm * 0.12, ym + 6, 5.0], [ex + lm * 0.44, ym - taille * 0.9, 5.3], [ex - er * 1.2, ey - er * 0.6, 5.15]]
    .map(([x, y, t]) => an(centre(s('path', { class: 'k-lum', d: etoile(x, y, 22), opacity: 0 })),
      [{ opacity: 1, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0) rotate(90deg)' }], t, 0.6, 'ease-out', 'none'));

  return { defs, contenu: [...losanges, ...branches, renard, point, ...mot, reflet, ...filets, jp, ...givre] };
}

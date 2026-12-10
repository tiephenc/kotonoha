// KOTONOHA · ouverture de l'automne : « rayons et rayures ». Soleil levant à rayons et soleil rayé (les logos « Japan » des années
// 80), bandes de vitesse aux couleurs de la saison, lettrage large en italique avec ombres empilées : l'horizon se trace, le
// soleil monte, les rayons s'ouvrent en éventail, les rayures filent, un renard traverse en bondissant et soulève des feuilles
// d'érable, KOTONOHA entre en glissant et ses ombres se déploient, 言の葉 dans un cartouche, rafale de feuilles.
// Repères sonores (musiques.js, automne) : 0 ; 0,3 ; 0,55 + 0,07 i ; 0,9 ; 1,0 + 0,08 i ; 1,8 → 2,8 bonds (1,95 ; 2,3 ; 2,65) ;
// 2,8 ; 3,1 + 0,06 i ; 3,7 ; 4,0 ; 4,25 ; 4,6.
import { s, hasard, lettres, secteur, ERABLE, RENARD_COURANT } from './commun.js';

export function automne({ W, H, paysage, outils }) {
  const { an, centre, fondu } = outils;
  const ex = W / 2, hy = paysage ? 470 : 900, rs = paysage ? 180 : 230; // horizon, rayon du soleil
  const defs = [s('clipPath', { id: 'ka-ciel' }, s('rect', { x: 0, y: 0, width: W, height: hy }))];

  // ——— rayons en éventail derrière le soleil ———
  const rayons = an(centre(s('g', {}, Array.from({ length: 13 }, (_, i) => {
    const a0 = 180 + i * (180 / 13), a1 = a0 + 180 / 26;
    return s('path', { class: i % 2 ? 'k-lum k-voile' : 'k-vif k-voile', d: secteur(ex, hy, rs + 26, Math.max(W, H), a0, a1) });
  })), 'center bottom'), [{ transform: 'rotate(-35deg) scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'rotate(0deg) scale(1)', opacity: 1 }], 0.9, 0.9, 'cubic-bezier(.2,.8,.2,1)');

  // ——— soleil rayé qui se lève ———
  const BANDES = [[0, 0.34], [0.4, 0.58], [0.64, 0.75], [0.81, 0.88], [0.93, 0.97]];
  const soleil = an(s('g', {}, s('g', { 'clip-path': 'url(#ka-disque)' }, BANDES.map(([a, b], i) => an(centre(s('rect', { class: `k-degrade-${i}`, x: ex - rs, y: hy - rs + a * rs, width: 2 * rs, height: (b - a) * rs })),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 0.55 + 0.07 * i, 0.35, 'cubic-bezier(.2,.8,.3,1)')))),
  [{ transform: `translateY(${rs * 1.1}px)` }, { transform: 'translateY(0px)' }], 0.3, 1.0, 'cubic-bezier(.2,.7,.2,1)');
  defs.push(s('clipPath', { id: 'ka-disque' }, s('circle', { cx: ex, cy: hy, r: rs })));
  const ciel = s('g', { 'clip-path': 'url(#ka-ciel)' }, rayons, soleil);
  const horizon = an(centre(s('rect', { class: 'k-encre', x: 0, y: hy - 2, width: W, height: 4 })), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 0, 0.6, 'cubic-bezier(.6,0,.3,1)');

  // ——— rayures de vitesse sous l'horizon ———
  const hr = paysage ? 20 : 22, er = paysage ? 8 : 9;
  const COULEURS = ['k-vif', 'k-m50', 'k-lum', 'k-m25', 'k-noren'];
  const rayures = COULEURS.map((c, i) => {
    const y = hy + 12 + i * (hr + er);
    return an(s('path', { class: c, d: `M${-40} ${y}H${W + 40}l-24 ${hr}H${-64}Z` }), [{ transform: `translateX(${-W - 80}px)` }, { transform: 'translateX(0px)' }], 1.0 + 0.08 * i, 0.55, 'cubic-bezier(.3,0,.1,1)');
  });
  const basRayures = hy + 12 + COULEURS.length * (hr + er);

  // ——— le renard traverse en trois bonds et s'arrête sur les rayures ———
  const fe = paysage ? 0.9 : 0.8, arrivee = ex + (paysage ? 470 : 250), sol = hy + 2;
  const queue = an(centre(s('path', { class: 'k-encre', d: RENARD_COURANT.queue }), 'right center'), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0deg)' }], 1.8, 1.0, 'ease-in-out');
  const corps = s('g', {}, queue, s('path', { class: 'k-encre', d: RENARD_COURANT.corps }), s('circle', { class: 'k-vif', cx: 60, cy: -28, r: 3 }));
  const depart = -(arrivee + 320) / fe; // en unités du renard (groupe mis à l'échelle)
  const bonds = [[0, 0, 0], [0.15, -150, -10], [0.3, 0, 6], [0.5, -120, -8], [0.65, 0, 4], [0.82, -80, -6], [1, 0, 0]].map(([o, dy, rot]) => ({ offset: o, transform: `translate(${(depart * (1 - o)).toFixed(0)}px, ${dy}px) rotate(${rot}deg)` }));
  const renard = s('g', { transform: `translate(${arrivee} ${sol - 40 * fe}) scale(${fe})` }, an(centre(corps), bonds, 1.8, 1.0, 'linear'));
  const r = hasard(3);
  const envol = Array.from({ length: 9 }, (_, i) => {
    const a = -Math.PI * (0.15 + 0.7 * r()), d = 80 + r() * 110, e = 1.1 + r() * 0.8;
    return s('g', { transform: `translate(${arrivee} ${sol})` }, an(centre(s('path', { class: `k-feuille-${i % 3}`, d: ERABLE, opacity: 0 })),
      [{ opacity: 1, transform: `translate(0px, 0px) rotate(0deg) scale(${e.toFixed(2)})` }, { opacity: 1, offset: 0.5, transform: `translate(${(Math.cos(a) * d).toFixed(0)}px, ${(Math.sin(a) * d).toFixed(0)}px) rotate(${(r() * 360).toFixed(0)}deg) scale(${e.toFixed(2)})` },
        { opacity: 0, transform: `translate(${(Math.cos(a) * d * 1.3).toFixed(0)}px, ${(Math.sin(a) * d + 120).toFixed(0)}px) rotate(${(r() * 720).toFixed(0)}deg) scale(${(e * 0.7).toFixed(2)})` }], 2.8, 1.2, 'cubic-bezier(.2,.7,.3,1)', 'both'));
  });

  // ——— KOTONOHA : large, en italique, trois ombres empilées qui se déploient ———
  const ym = basRayures + (paysage ? 160 : 190), taille = paysage ? 150 : 112, lm = paysage ? 1120 : 820;
  const OMBRES = [[18, 14, 'k-noren'], [12, 9, 'k-vif'], [6, 4.5, 'k-lum']];
  const mot = lettres('KOTONOHA', { cx: ex, y: ym, largeur: lm, taille, classe: 'k-lettre-large k-encre ouv-lettre' }).map((l, i) => {
    const ombres = OMBRES.map(([dx, dy, c], k) => {
      const o = l.cloneNode(true); o.setAttribute('class', `k-lettre-large ${c}`); o.setAttribute('transform', `translate(${dx} ${dy})`);
      return an(o, [{ transform: 'translate(0px, 0px)' }, { transform: `translate(${dx}px, ${dy}px)` }], 3.7 + 0.04 * (2 - k) + 0.02 * i, 0.3, 'cubic-bezier(.3,1.5,.5,1)');
    });
    return an(centre(s('g', {}, ...ombres, l), 'left center'), [{ opacity: 0, transform: 'translateX(260px) skewX(-30deg)' }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: 'translateX(0px) skewX(0deg)' }], 3.1 + 0.06 * i, 0.45, 'cubic-bezier(.15,.9,.25,1)');
  });
  const motPose = an(centre(s('g', { transform: `skewX(-10)` }, ...mot)), [{ transform: 'skewX(-10deg) scale(1)' }, { transform: 'skewX(-10deg) scale(1.05)', offset: 0.25 }, { transform: 'skewX(-10deg) scale(1)' }], 4.0, 0.35, 'ease-out');

  // ——— 言の葉 dans un cartouche arrondi ———
  const yc = ym + (paysage ? 78 : 74), lc = paysage ? 230 : 210;
  const cartouche = an(centre(s('rect', { class: 'k-vif', x: ex - lc / 2, y: yc - 30, width: lc, height: 60, rx: 30 })), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.25, 0.35, 'cubic-bezier(.3,0,.2,1)');
  const jp = fondu(s('text', { class: 'k-jp-gras k-sur-vif', x: ex, y: yc + 13, 'text-anchor': 'middle', lang: 'ja' }, '言の葉'), 4.45, 0.3);

  // ——— rafale de feuilles devant le titre ———
  const rf = hasard(17);
  const rafale = Array.from({ length: 8 }, (_, i) => {
    const x = ex - lm / 2 + (i + 0.5) * (lm / 8) + (rf() - 0.5) * 80, e = 1.6 + rf() * 0.8, sens = i % 2 ? 1 : -1;
    return s('g', { transform: `translate(${x.toFixed(0)} ${ym - taille - 160})` }, an(centre(s('path', { class: `k-feuille-${i % 3}`, d: ERABLE, opacity: 0 })),
      Array.from({ length: 7 }, (_, k) => { const o = k / 6; return { offset: o, opacity: o === 0 || o === 1 ? 0 : 1,
        transform: `translate(${(Math.sin(o * 7 + i) * 70 * sens).toFixed(0)}px, ${(o * (H - ym + taille + 300)).toFixed(0)}px) rotate(${(o * 320 * sens).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * Math.abs(Math.cos(o * 6 + i))).toFixed(2)})` }; }),
      4.55 + i * 0.1, 1.6, 'linear', 'both'));
  });

  return { defs, contenu: [ciel, horizon, ...rayures, ...envol, renard, motPose, cartouche, jp, ...rafale] };
}

// KOTONOHA · ouverture animée : ce qui change avec la saison (ouverture.js). La saison est celle du site (html[data-saison],
// posée par theme-tot.js) ou, sans palette de saison (« classique »), celle de la date. Les couleurs ne sont jamais écrites ici :
// chaque forme porte une classe de ouverture.css qui lit les jetons du thème en cours (jour ou nuit, palette de la saison).
//  printemps  pétales de cerisier qui dérivent ; à l'ouverture ils convergent et le soleil éclot ; le mot se pose comme un pétale ;
//             une bourrasque de pétales traverse le titre.
//  été        lucioles ; une fusée monte et éclate en rayons d'où naît le soleil ; les lettres s'allument comme des lanternes ;
//             petits feux d'artifice autour du titre.
//  automne    feuilles d'érable qui tombent ; le soleil se lève comme la lune des récoltes, avec des ondes sur l'eau ; les lettres
//             tombent et se posent en se balançant ; quelques feuilles passent devant.
//  hiver      neige ; un ensō (cercle tracé d'un coup de pinceau) entoure le soleil ; les lettres se cristallisent ; éclats de givre.

export const SAISONS = Object.freeze(['printemps', 'ete', 'automne', 'hiver']);

/** Saison de l'ouverture : celle de la palette du site, sinon celle de la date (mois 1 à 12). */
export function saisonOuverture(html = globalThis.document?.documentElement, mois = new Date().getMonth() + 1) {
  const s = html?.dataset?.saison;
  if (SAISONS.includes(s)) return s;
  return mois >= 3 && mois <= 5 ? 'printemps' : mois >= 6 && mois <= 8 ? 'ete' : mois >= 9 && mois <= 11 ? 'automne' : 'hiver';
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) : la même saison donne toujours la même image. */
export function hasard(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Formes, dessinées autour de l'origine.
export const PETALE = 'M0 -11C7 -11 10 -3 6 6L1.5 3.5L0 6.5L-1.5 3.5L-6 6C-10 -3 -7 -11 0 -11Z';
export const ERABLE = 'M0 -15L3 -6L11 -10L7 -2L15 1L6 4L8 12L1 7L0 15L-1 7L-8 12L-6 4L-15 1L-7 -2L-11 -10L-3 -6Z';
/** Étoile à quatre branches (éclat de givre, étincelle). */
export const etoile = (x, y, r) => `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;

/**
 * Ambiance : particules qui tournent en boucle, de la porte jusqu'à la fin (rien en mouvement réduit). Chaque particule est un
 * groupe placé par attribut, dont le contenu est animé (une transformation CSS animée remplacerait l'attribut).
 * @returns {[Element, Keyframe[], KeyframeAnimationOptions][]} animations à créer
 */
export function ambiance(saison, { s, W, H, couche }) {
  const r = hasard({ printemps: 11, ete: 23, automne: 37, hiver: 41 }[saison]);
  const anims = [];
  const ajoute = (forme, x, y, images, duree) => {
    const g = s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, forme);
    couche.append(g);
    anims.push([forme, images, { duration: duree * 1000, delay: -r() * duree * 1000, iterations: Infinity, easing: 'linear' }]);
  };
  if (saison === 'printemps') {
    for (let i = 0; i < 22; i++) {
      const e = 0.9 + r() * 1.1, dx = 260 + r() * 420, dy = H + 160, tour = (r() < 0.5 ? -1 : 1) * (200 + r() * 360);
      ajoute(s('path', { class: `ouv-petale${i % 3 ? '' : ' ouv-petale-2'}`, d: PETALE }), r() * W - 200, -80,
        [0, 0.25, 0.5, 0.75, 1].map((o) => ({ offset: o, opacity: o === 0 || o === 1 ? 0 : 0.9,
          transform: `translate(${(dx * o + Math.sin(o * 6.3 + i) * 40).toFixed(1)}px, ${(dy * o).toFixed(1)}px) rotate(${(tour * o).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * (0.7 + 0.3 * Math.cos(o * 9 + i))).toFixed(2)})` })),
        9 + r() * 7);
    }
  } else if (saison === 'ete') {
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = H * (0.25 + r() * 0.75), ax = (r() - 0.5) * 160, ay = -(40 + r() * 140), rr = 2.5 + r() * 3.5;
      ajoute(s('circle', { class: 'ouv-luciole', r: rr.toFixed(1) }), x, y,
        [{ opacity: 0, transform: 'translate(0px, 0px)' }, { opacity: 1, offset: 0.2, transform: `translate(${(ax * 0.3).toFixed(0)}px, ${(ay * 0.2).toFixed(0)}px)` },
          { opacity: 0.25, offset: 0.45, transform: `translate(${(ax * 0.6).toFixed(0)}px, ${(ay * 0.5).toFixed(0)}px)` },
          { opacity: 1, offset: 0.7, transform: `translate(${(ax * 0.4).toFixed(0)}px, ${(ay * 0.8).toFixed(0)}px)` }, { opacity: 0, transform: `translate(${ax.toFixed(0)}px, ${ay.toFixed(0)}px)` }],
        4 + r() * 5);
    }
  } else if (saison === 'automne') {
    for (let i = 0; i < 16; i++) {
      const e = 1 + r() * 1.2, dy = H + 200, balan = 60 + r() * 90, tour = (r() < 0.5 ? -1 : 1) * (160 + r() * 260);
      ajoute(s('path', { class: `ouv-feuille ouv-feuille-${i % 3}`, d: ERABLE }), r() * W, -60,
        Array.from({ length: 9 }, (_, k) => { const o = k / 8; return { offset: o, opacity: o === 0 || o === 1 ? 0 : 0.92,
          transform: `translate(${(Math.sin(o * 9.4 + i) * balan).toFixed(1)}px, ${(dy * o).toFixed(1)}px) rotate(${(tour * o + Math.sin(o * 9.4 + i) * 30).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * Math.abs(0.35 + 0.65 * Math.cos(o * 7 + i))).toFixed(2)})` }; }),
        11 + r() * 8);
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const pres = r(), rr = 1.6 + pres * 4.2, dy = H + 60, balan = 20 + r() * 40;
      ajoute(s('circle', { class: `ouv-flocon${pres > 0.7 ? ' ouv-flocon-pres' : ''}`, r: rr.toFixed(1) }), r() * W, -30,
        Array.from({ length: 5 }, (_, k) => { const o = k / 4; return { offset: o, opacity: o === 1 ? 0 : 0.95,
          transform: `translate(${(Math.sin(o * 6.3 + i) * balan).toFixed(1)}px, ${(dy * o).toFixed(1)}px)` }; }),
        (14 - pres * 7) + r() * 4);
    }
  }
  return anims;
}

/**
 * Formation de l'emblème, autour du soleil (repère de l'emblème : centre cx, cy ; rayon R). `an` enregistre une animation ;
 * `centre` fixe l'origine des transformations. Renvoie { avant, apres } : formes sous et sur le soleil, et `disque` (animation
 * propre à la saison du groupe du soleil, ou null), `anneaux` : 'trace' | 'ondes' | 'enso'.
 */
export function formation(saison, { s, an, centre, cx, cy, R }) {
  const r = hasard(7);
  const avant = [], apres = [];
  if (saison === 'printemps') {
    // pétales venus de loin, en spirale, qui se fondent dans le soleil
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + r() * 0.3, d0 = 620 + r() * 200, a1 = a + 1.4, d1 = R * (0.2 + r() * 0.5);
      const p = s('g', { transform: `translate(${cx} ${cy})` }, an(centre(s('path', { class: 'ouv-petale', d: PETALE, opacity: 0 })),
        [{ opacity: 0, transform: `translate(${(Math.cos(a) * d0).toFixed(0)}px, ${(Math.sin(a) * d0).toFixed(0)}px) rotate(0deg) scale(2.4)` },
          { opacity: 1, offset: 0.25 },
          { opacity: 1, offset: 0.8, transform: `translate(${(Math.cos(a1) * d1).toFixed(0)}px, ${(Math.sin(a1) * d1).toFixed(0)}px) rotate(${(300 + i * 20)}deg) scale(1.4)` },
          { opacity: 0, transform: 'translate(0px, 0px) rotate(420deg) scale(.4)' }], 0.12 + 0.03 * i, 0.75, 'cubic-bezier(.4,0,.3,1)', 'both'));
      apres.push(p);
    }
    return { avant, apres, disque: [[{ transform: 'scale(.2)' }, { transform: 'scale(1.08)', offset: 0.6 }, { transform: 'scale(1)' }], 0.5, 0.8, 'cubic-bezier(.2,.8,.3,1.2)'], anneaux: 'trace' };
  }
  if (saison === 'ete') {
    // fusée qui monte, puis gerbe de rayons
    const fusee = an(centre(s('circle', { class: 'ouv-etincelle', cx, cy, r: 9, opacity: 0 })),
      [{ opacity: 1, transform: 'translateY(760px) scale(.6)' }, { opacity: 1, offset: 0.85, transform: 'translateY(0px) scale(1)' }, { opacity: 0, transform: 'translateY(0px) scale(2.6)' }], 0, 0.6, 'cubic-bezier(.3,.7,.5,1)');
    const sillage = an(s('line', { class: 'ouv-sillage', x1: cx, y1: cy + 20, x2: cx, y2: cy + 760, pathLength: 1, 'stroke-dasharray': '0.35 1', opacity: 0 }),
      [{ opacity: 0.9, strokeDashoffset: -0.65 }, { opacity: 0.6, offset: 0.85, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: 0.3 }], 0, 0.62, 'cubic-bezier(.3,.7,.5,1)');
    const rayons = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2, d0 = 40, d1 = R * (1.55 + (i % 3) * 0.22);
      return an(s('line', { class: `ouv-rayon${i % 2 ? ' ouv-rayon-2' : ''}`, x1: cx + Math.cos(a) * d0, y1: cy + Math.sin(a) * d0, x2: cx + Math.cos(a) * d1, y2: cy + Math.sin(a) * d1, pathLength: 1, 'stroke-dasharray': '1 1', opacity: 0 }),
        [{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, offset: 0.5, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: -0.9 }], 0.55 + (i % 4) * 0.02, 0.85, 'cubic-bezier(.2,.8,.3,1)');
    });
    avant.push(sillage, ...rayons); apres.push(fusee);
    return { avant, apres, disque: [[{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: 0.45 }, { transform: 'scale(1)' }], 0.56, 0.6, 'cubic-bezier(.2,.9,.3,1)'], anneaux: 'trace' };
  }
  if (saison === 'automne') {
    // la lune des récoltes se lève au-dessus de l'eau
    return { avant, apres, disque: [[{ transform: 'translateY(300px)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translateY(0px)', opacity: 1 }], 0.3, 1.2, 'cubic-bezier(.2,.7,.2,1)'], anneaux: 'ondes' };
  }
  return { avant, apres, disque: [[{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)' }], 0.5, 0.9, 'ease-out'], anneaux: 'enso' };
}

/** Entrée d'une lettre du mot, selon la saison : [images, durée, easing]. */
export function entreeLettre(saison, i) {
  const sens = i % 2 ? 1 : -1;
  if (saison === 'printemps') return [[{ opacity: 0, transform: `translate(${-40}px, -26px) rotate(${-14 * sens}deg)` }, { opacity: 1, offset: 0.55 }, { opacity: 1, transform: 'translate(0px, 0px) rotate(0deg)' }], 0.7, 'cubic-bezier(.2,.7,.2,1)'];
  if (saison === 'ete') return [[{ opacity: 0, transform: 'scale(.96)' }, { opacity: 0.85, offset: 0.2 }, { opacity: 0.15, offset: 0.35 }, { opacity: 1, offset: 0.55, transform: 'scale(1.03)' }, { opacity: 0.6, offset: 0.68 }, { opacity: 1, transform: 'scale(1)' }], 0.6, 'linear'];
  if (saison === 'automne') return [[{ opacity: 0, transform: `translate(${30 * sens}px, -90px) rotate(${18 * sens}deg)` }, { opacity: 1, offset: 0.3 },
    { transform: `translate(${-12 * sens}px, -30px) rotate(${-8 * sens}deg)`, offset: 0.6 }, { transform: `translate(${4 * sens}px, -6px) rotate(${3 * sens}deg)`, offset: 0.85 }, { opacity: 1, transform: 'translate(0px, 0px) rotate(0deg)' }], 0.8, 'ease-out'];
  return [[{ opacity: 0, transform: 'scale(1.35, .4)' }, { opacity: 0.7, offset: 0.4, transform: 'scale(.92, 1.08)' }, { opacity: 1, transform: 'scale(1, 1)' }], 0.55, 'cubic-bezier(.2,.7,.2,1)'];
}

/**
 * Bouquet final (de 4,6 s à la sortie), calé sur les éclats de la musique (4,6 ; 4,7 ; 5,0 ; 5,3 s).
 * `zone` : rectangle du titre dans la scène [x, y, largeur, hauteur].
 */
export function bouquet(saison, { s, an, centre, W, H, zone }) {
  const r = hasard(99);
  const [zx, zy, zl, zh] = zone;
  if (saison === 'printemps') {
    return Array.from({ length: 16 }, (_, i) => {
      const y = zy - 120 + r() * (zh + 240), e = 1.2 + r();
      return s('g', { transform: `translate(-60 ${y.toFixed(0)})` }, an(centre(s('path', { class: `ouv-petale${i % 3 ? '' : ' ouv-petale-2'}`, d: PETALE, opacity: 0 })),
        [{ opacity: 0, transform: `translate(0px, 0px) rotate(0deg) scale(${e.toFixed(2)})` }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 },
          { opacity: 0, transform: `translate(${W + 120}px, ${(80 + r() * 160).toFixed(0)}px) rotate(${(500 + r() * 300).toFixed(0)}deg) scale(${(e * 0.8).toFixed(2)})` }], 4.6 + r() * 0.5, 1.1 + r() * 0.4, 'cubic-bezier(.35,0,.6,1)', 'both'));
    });
  }
  if (saison === 'ete') {
    return [[zx - 40, zy - 150, 4.6], [zx + zl + 40, zy - 170, 5.0], [zx + zl * 0.5, zy - 250, 5.3]].flatMap(([x, y, t], k) =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2, d = 60 + (i % 2) * 22;
        return an(s('line', { class: `ouv-rayon${(i + k) % 2 ? ' ouv-rayon-2' : ''}`, x1: x + Math.cos(a) * 10, y1: y + Math.sin(a) * 10, x2: x + Math.cos(a) * d, y2: y + Math.sin(a) * d, pathLength: 1, 'stroke-dasharray': '1 1', opacity: 0 }),
          [{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, offset: 0.45, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: -0.9 }], t, 0.7, 'cubic-bezier(.2,.8,.3,1)', 'both');
      }));
  }
  if (saison === 'automne') {
    return Array.from({ length: 7 }, (_, i) => {
      const x = zx + (i + 0.5) * (zl / 7) + (r() - 0.5) * 80, e = 1.6 + r() * 0.8, sens = i % 2 ? 1 : -1;
      return s('g', { transform: `translate(${x.toFixed(0)} ${zy - 220})` }, an(centre(s('path', { class: `ouv-feuille ouv-feuille-${i % 3}`, d: ERABLE, opacity: 0 })),
        Array.from({ length: 7 }, (_, k) => { const o = k / 6; return { offset: o, opacity: o === 0 ? 0 : o === 1 ? 0 : 1,
          transform: `translate(${(Math.sin(o * 7 + i) * 70 * sens).toFixed(0)}px, ${(o * (H - zy + 260)).toFixed(0)}px) rotate(${(o * 320 * sens).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * Math.abs(Math.cos(o * 6 + i))).toFixed(2)})` }; }),
        4.5 + i * 0.12, 1.6, 'linear', 'both'));
    });
  }
  return [[zx + zl * 0.18, zy + zh * 0.1, 4.7], [zx + zl * 0.62, zy + zh * 0.85, 5.0], [zx + zl * 0.92, zy - zh * 0.15, 5.3]].map(([x, y, t]) =>
    an(centre(s('path', { class: 'ouv-givre', d: etoile(x, y, 24), opacity: 0 })),
      [{ opacity: 1, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0) rotate(90deg)' }], t, 0.6, 'ease-out', 'none'));
}

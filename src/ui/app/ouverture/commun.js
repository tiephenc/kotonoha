// KOTONOHA · ouverture animée : outils communs aux quatre scènes de saison (printemps.js, ete.js, automne.js, hiver.js).
// Les couleurs ne sont jamais écrites ici : chaque forme porte une classe « k-… » de ouverture.css, qui lit les jetons du thème en
// cours (jour ou nuit, palette de la saison). Repère : 1600 × 900 en paysage, 900 × 1600 en portrait.

export const SAISONS = Object.freeze(['printemps', 'ete', 'automne', 'hiver']);

/** Saison du site : celle de la palette (html[data-saison]), sinon, en palette « classique », celle de la date (mois 1 à 12). */
export function saisonOuverture(html = globalThis.document?.documentElement, mois = new Date().getMonth() + 1) {
  const v = html?.dataset?.saison;
  if (SAISONS.includes(v)) return v;
  return mois >= 3 && mois <= 5 ? 'printemps' : mois >= 6 && mois <= 8 ? 'ete' : mois >= 9 && mois <= 11 ? 'automne' : 'hiver';
}

export const NS = 'http://www.w3.org/2000/svg';
/** Élément SVG ; un enfant vide ('' ou null) est ignoré. */
export const s = (nom, attrs = {}, ...enfants) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  e.append(...enfants.flat().filter((x) => x !== '' && x !== null && x !== undefined));
  return e;
};

/** Générateur pseudo-aléatoire déterministe (mulberry32) : une saison donne toujours la même image. */
export function hasard(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Outils d'animation : chaque appel enregistre une animation (créée plus tard par ouverture.js) et rend l'élément.
 * Les attributs des éléments donnent l'état final : c'est l'image fixe du mouvement réduit.
 */
export function atelier() {
  const anims = [];
  const an = (el, images, debut, duree, easing = 'cubic-bezier(.2,.7,.2,1)', fill = 'both') => { anims.push([el, images, { delay: debut * 1000, duration: duree * 1000, fill, easing }]); return el; };
  const centre = (el, origine = 'center') => { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origine; return el; };
  /** Tracé progressif d'un trait (l'élément doit avoir pathLength = 1 et stroke-dasharray = '1 1'). */
  const dessin = (el, debut, duree, easing = 'cubic-bezier(.5,0,.3,1)') => an(el, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], debut, duree, easing);
  const fondu = (el, debut, duree, easing = 'ease-out') => an(el, [{ opacity: 0 }, { opacity: 1 }], debut, duree, easing);
  /** Allumage d'un tube : clignotements puis plein. */
  const allume = (el, debut, duree = 0.5) => an(el, [{ opacity: 0 }, { opacity: 0.8, offset: 0.15 }, { opacity: 0.1, offset: 0.28 }, { opacity: 1, offset: 0.45 }, { opacity: 0.35, offset: 0.58 }, { opacity: 1 }], debut, duree, 'linear');
  /** Apparition avec rebond depuis le centre de la forme. */
  const eclot = (el, debut, duree = 0.45, depuis = 0) => an(centre(el), [{ transform: `scale(${depuis})`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'scale(1.15)', offset: 0.65 }, { transform: 'scale(1)', opacity: 1 }], debut, duree, 'cubic-bezier(.3,.7,.4,1)');
  const trace = (d, classe, extra = {}) => s('path', { d, class: classe, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', ...extra });
  return { anims, an, centre, dessin, fondu, allume, eclot, trace };
}

/** Lettres d'un mot, une <text> chacune (animables séparément), réparties sur `largeur` autour de cx. */
export function lettres(mot, { cx, y, largeur, taille, classe, attrs = {} }) {
  const pas = largeur / mot.length;
  return [...mot].map((c, i) => s('text', { class: classe, x: (cx - largeur / 2 + pas * (i + 0.5)).toFixed(1), y, 'text-anchor': 'middle', 'font-size': taille, ...attrs }, c));
}

/** Étoile à quatre branches (étincelle, éclat de givre). */
export const etoile = (x, y, r) => `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;
/** Secteur de couronne (rayon de soleil) entre deux angles, en degrés (0 = droite, sens horaire). */
export function secteur(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
  return `M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
}

// ——— Formes, dessinées autour de l'origine ———
export const PETALE = 'M0 -11C7 -11 10 -3 6 6L1.5 3.5L0 6.5L-1.5 3.5L-6 6C-10 -3 -7 -11 0 -11Z';
export const ERABLE = 'M0 -15L3 -6L11 -10L7 -2L15 1L6 4L8 12L1 7L0 15L-1 7L-8 12L-6 4L-15 1L-7 -2L-11 -10L-3 -6Z';
/** Fleur de cerisier : cinq pétales échancrés autour du centre (rayon ~14). */
export const FLEUR = Array.from({ length: 5 }, (_, i) => {
  const a = (i * 72 - 90) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), q = (x, y) => `${(x * c - y * sn).toFixed(1)} ${(x * sn + y * c).toFixed(1)}`;
  return `M${q(2, 0)}C${q(6, -8)} ${q(14, -7)} ${q(15, -2)}L${q(12, 0)}L${q(15, 2)}C${q(14, 7)} ${q(6, 8)} ${q(2, 0)}Z`;
}).join('');
/** Renard assis, de profil (regard vers la droite) : silhouette, pieds à y = 0, hauteur ~150. Queue à part. */
export const RENARD_ASSIS = {
  corps: 'M-18 0C-30 0 -34 -10 -31 -22C-27 -40 -31 -60 -24 -78C-19 -90 -9 -98 0 -104L-3 -132L8 -116L17 -136L20 -112C30 -107 39 -100 45 -92L62 -88L48 -80C40 -77 33 -72 29 -64C26 -46 32 -24 31 -6C31 -2 27 0 22 0Z',
  queue: 'M-24 -6C-52 -2 -66 -18 -62 -38C-58 -52 -46 -58 -38 -50C-46 -42 -44 -24 -26 -22Z',
  oeil: [24, -100],
};
/** Renard qui bondit, de profil (vers la droite) : centre du corps à l'origine, longueur ~190. */
export const RENARD_COURANT = {
  corps: 'M-62 6C-40 -8 -12 -14 18 -12L40 -22L52 -40L56 -26L66 -24L84 -12L68 -6L58 -6C50 4 46 14 52 26L64 40L50 40L36 20C24 18 6 18 -8 16L-24 38L-38 38L-26 12C-40 10 -52 10 -62 6Z',
  queue: 'M-58 4C-82 4 -100 -10 -110 -30C-92 -20 -76 -16 -58 -10Z',
};

/**
 * Ambiance : particules de la saison qui tournent en boucle, de la porte jusqu'à la fin (rien en mouvement réduit). Chaque
 * particule est un groupe placé par attribut, dont le contenu est animé (une transformation CSS animée remplacerait l'attribut).
 */
export function ambiance(saison, { W, H, couche }) {
  const r = hasard({ printemps: 11, ete: 23, automne: 37, hiver: 41 }[saison]);
  const anims = [];
  const ajoute = (forme, x, y, images, duree) => {
    couche.append(s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, forme));
    anims.push([forme, images, { duration: duree * 1000, delay: -r() * duree * 1000, iterations: Infinity, easing: 'linear' }]);
  };
  if (saison === 'printemps') {
    for (let i = 0; i < 22; i++) {
      const e = 0.9 + r() * 1.1, dx = 260 + r() * 420, dy = H + 160, tour = (r() < 0.5 ? -1 : 1) * (200 + r() * 360);
      ajoute(s('path', { class: `k-petale${i % 3 ? '' : ' k-petale-2'}`, d: PETALE }), r() * W - 200, -80,
        [0, 0.25, 0.5, 0.75, 1].map((o) => ({ offset: o, opacity: o === 0 || o === 1 ? 0 : 0.9,
          transform: `translate(${(dx * o + Math.sin(o * 6.3 + i) * 40).toFixed(1)}px, ${(dy * o).toFixed(1)}px) rotate(${(tour * o).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * (0.7 + 0.3 * Math.cos(o * 9 + i))).toFixed(2)})` })),
        9 + r() * 7);
    }
  } else if (saison === 'ete') {
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = H * (0.25 + r() * 0.75), ax = (r() - 0.5) * 160, ay = -(40 + r() * 140), rr = 2.5 + r() * 3.5;
      ajoute(s('circle', { class: 'k-luciole', r: rr.toFixed(1) }), x, y,
        [{ opacity: 0, transform: 'translate(0px, 0px)' }, { opacity: 1, offset: 0.2, transform: `translate(${(ax * 0.3).toFixed(0)}px, ${(ay * 0.2).toFixed(0)}px)` },
          { opacity: 0.25, offset: 0.45, transform: `translate(${(ax * 0.6).toFixed(0)}px, ${(ay * 0.5).toFixed(0)}px)` },
          { opacity: 1, offset: 0.7, transform: `translate(${(ax * 0.4).toFixed(0)}px, ${(ay * 0.8).toFixed(0)}px)` }, { opacity: 0, transform: `translate(${ax.toFixed(0)}px, ${ay.toFixed(0)}px)` }],
        4 + r() * 5);
    }
  } else if (saison === 'automne') {
    for (let i = 0; i < 16; i++) {
      const e = 1 + r() * 1.2, dy = H + 200, balan = 60 + r() * 90, tour = (r() < 0.5 ? -1 : 1) * (160 + r() * 260);
      ajoute(s('path', { class: `k-feuille-${i % 3}`, d: ERABLE }), r() * W, -60,
        Array.from({ length: 9 }, (_, k) => { const o = k / 8; return { offset: o, opacity: o === 0 || o === 1 ? 0 : 0.92,
          transform: `translate(${(Math.sin(o * 9.4 + i) * balan).toFixed(1)}px, ${(dy * o).toFixed(1)}px) rotate(${(tour * o + Math.sin(o * 9.4 + i) * 30).toFixed(0)}deg) scale(${e.toFixed(2)}, ${(e * Math.abs(0.35 + 0.65 * Math.cos(o * 7 + i))).toFixed(2)})` }; }),
        11 + r() * 8);
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const pres = r(), rr = 1.6 + pres * 4.2, dy = H + 60, balan = 20 + r() * 40;
      ajoute(s('circle', { class: `k-flocon${pres > 0.7 ? ' k-flocon-pres' : ''}`, r: rr.toFixed(1) }), r() * W, -30,
        Array.from({ length: 5 }, (_, k) => { const o = k / 4; return { offset: o, opacity: o === 1 ? 0 : 0.95,
          transform: `translate(${(Math.sin(o * 6.3 + i) * balan).toFixed(1)}px, ${(dy * o).toFixed(1)}px)` }; }),
        (14 - pres * 7) + r() * 4);
    }
  }
  return anims;
}

/** Gerbe de rayons (feu d'artifice, éclat) autour de (x, y), tracée puis effacée à partir de `t`. */
export function gerbe({ an }, x, y, t, { n = 14, r0 = 10, r1 = 70, classes = ['k-vif-t', 'k-lum-t'], largeur = 4 } = {}) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, d = r1 * (i % 2 ? 0.78 : 1);
    return an(s('line', { class: classes[i % classes.length], x1: x + Math.cos(a) * r0, y1: y + Math.sin(a) * r0, x2: x + Math.cos(a) * d, y2: y + Math.sin(a) * d,
      'stroke-width': largeur, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', opacity: 0 }),
    [{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, offset: 0.45, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: -0.9 }], t, 0.75, 'cubic-bezier(.2,.8,.3,1)', 'both');
  });
}

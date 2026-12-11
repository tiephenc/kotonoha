// KOTONOHA · présentation de premier lancement : la forêt en pixel art « milieu des années 80 ».
// Tout est généré : des rectangles d'une unité sur une grille de 280 × 120 (aucune image), peu de couleurs (classes CSS, palette par
// moment du ciel dans tuto.css), ciel en bandes tramées, trois plans d'arbres qui bougent à des vitesses différentes (parallaxe
// pilotée par la variable CSS --cam), lucioles la nuit, feuilles qui tombent le jour. Les dessins sont décoratifs (aria-hidden).
import { svg, alea } from './art/svg.js';

export const L = 280, H = 120, SOL = 98;

/** Ligne de pixels : rectangle d'une unité de haut. */
const rang = (x, y, w) => (w > 0 ? `M${x} ${y}h${w}v1h${-w}z` : '');
/** Pixel isolé. */
const pix = (x, y) => `M${x} ${y}h1v1h-1z`;

/** Disque en pixels (soleil, lune), centre (cx, cy), rayon r : une rangée par ligne. */
export function disque(cx, cy, r) {
  let d = '';
  for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + 0.25)); d += rang(cx - w, cy + y, 2 * w + 1); }
  return d;
}

/** Sapin en pixels : étages empilés, moitié gauche claire, moitié droite sombre, tronc. Renvoie trois chemins. */
export function sapin(cx, base, etages, rangsParEtage = 3) {
  let clair = '', sombre = '';
  const haut = etages * rangsParEtage, top = base - haut;
  for (let g = 0; g < haut; g++) {
    const k = Math.floor(g / rangsParEtage), l = g % rangsParEtage, demi = l + k + 1; // largeur 2 × demi - 1
    clair += rang(cx - demi + 1, top + g, demi);
    sombre += rang(cx + 1, top + g, demi - 1);
  }
  const tronc = rang(cx, base, 2) + rang(cx, base + 1, 2) + rang(cx, base + 2, 2);
  return { clair, sombre, tronc };
}

/** Collines : une colonne par abscisse, hauteur par somme de sinusoïdes (stable). */
export function collines(base, amplitude, graine, bas = H) {
  let d = '';
  for (let x = 0; x < L; x++) {
    const y = Math.round(base - amplitude * (0.55 * Math.sin(x / 23 + graine) + 0.3 * Math.sin(x / 9 + graine * 2.3) + 0.15 * Math.sin(x / 41 + graine * 0.7)));
    d += `M${x} ${y}h1v${bas - y}h-1z`;
  }
  return d;
}

/** Ciel en bandes, avec deux rangées de tramage (damier) à chaque limite. */
export function ciel(nb = 5, hauteur = 78) {
  const bande = hauteur / nb;
  const out = [];
  for (let i = 0; i < nb; i++) {
    const y0 = Math.round(i * bande), y1 = Math.round((i + 1) * bande);
    out.push(`<path class="ciel c${i}" d="M0 ${y0}h${L}v${y1 - y0 + (i === nb - 1 ? H : 0)}h${-L}z"/>`);
    if (i < nb - 1) {
      let t = '';
      for (let r = 0; r < 2; r++) for (let x = (r + 1) % 2; x < L; x += 2) t += pix(x, y1 - 1 + r);
      out.push(`<path class="ciel c${i + 1}" d="${t}"/>`);
    }
  }
  return out.join('');
}

/** Positions stables d'une rangée d'arbres : [{x, etages}], évitant l'axe central si `degage` est vrai. */
export function rangee(graine, n, { x0 = 0, x1 = L, e0 = 4, e1 = 7, degage = 0 } = {}) {
  const r = alea(graine), out = [];
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + ((i + 0.15 + 0.7 * r()) / n) * (x1 - x0));
    if (degage && Math.abs(x - L / 2) < degage) continue;
    out.push({ x, etages: e0 + Math.floor(r() * (e1 - e0 + 1)) });
  }
  return out;
}

const forme = (liste, base) => {
  let clair = '', sombre = '', tronc = '';
  for (const a of liste) { const s = sapin(a.x, base, a.etages); clair += s.clair; sombre += s.sombre; tronc += s.tronc; }
  return { clair, sombre, tronc };
};

/** Herbe et touffes du premier plan. */
function herbe(graine) {
  const r = alea(graine); let d = '', f = '';
  for (let i = 0; i < 70; i++) { const x = Math.floor(r() * L), y = SOL + 2 + Math.floor(r() * 18); d += pix(x, y) + pix(x, y - 1); }
  for (let i = 0; i < 6; i++) { const x = 10 + Math.floor(r() * (L - 20)), y = SOL + 6 + Math.floor(r() * 12); f += pix(x, y) + pix(x + 1, y); }
  return { d, f };
}

/** Sentier de terre qui descend vers le bas de l'image. */
function sentier() {
  let d = '';
  for (let y = SOL; y < H; y++) { const t = y - SOL, c = L / 2 - 8 + Math.round(Math.sin(t / 4) * 2), w = 18 + t; d += rang(c - Math.floor(w / 2), y, w); }
  return d;
}

/** Étoiles de la nuit (pixels isolés) ; `clignote` : une sur cinq porte la classe de scintillement. */
function etoiles(graine, n) {
  const r = alea(graine); let d = '', c = '';
  for (let i = 0; i < n; i++) { const x = Math.floor(r() * L), y = Math.floor(r() * 56); if (i % 5 === 0) c += pix(x, y); else d += pix(x, y); }
  return { d, c };
}

/** Lucioles (nuit, aube, crépuscule) ou feuilles qui tombent (jour) : de petits carrés animés par des classes. */
function particules(moment, graine) {
  const r = alea(graine), feuilles = moment === 'jour', n = feuilles ? 9 : 14, out = [];
  for (let i = 0; i < n; i++) {
    const x = 8 + Math.floor(r() * (L - 16)), y = feuilles ? Math.floor(r() * 40) : 40 + Math.floor(r() * 56);
    out.push(`<rect class="${feuilles ? 'feuille' : 'luciole'} d${i % 8} v${i % 3}" x="${x}" y="${y}" width="${feuilles ? 2 : 1}" height="1"/>`);
  }
  return out.join('');
}

/**
 * La forêt : une pile de calques SVG (ciel, astres, collines, trois plans d'arbres, sol, particules).
 * @param {'nuit'|'aube'|'jour'|'crepuscule'} moment
 * @returns {HTMLElement[]} calques à poser, dans l'ordre, dans la scène (le premier est le plus lointain)
 */
export function dessinerForet(moment = 'jour') {
  const calque = (classe, contenu) => svg(contenu, { viewBox: `0 0 ${L} ${H}`, classe: `tuto-calque ${classe}`, ratio: 'xMidYMid slice' });
  const lointain = forme(rangee(11, 26, { e0: 3, e1: 5 }), 74);
  const milieu = forme(rangee(23, 17, { e0: 5, e1: 8, degage: 26 }), 90);
  const proche = forme([...rangee(37, 4, { x0: -4, x1: 84, e0: 11, e1: 15 }), ...rangee(41, 4, { x0: 196, x1: L + 4, e0: 11, e1: 15 })], SOL + 4);
  const { d: brins, f: fleurs } = herbe(5);
  const astres = moment === 'nuit'
    ? `<path class="lune" d="${disque(214, 34, 8)}"/><path class="lune-ombre" d="${disque(218, 32, 7)}"/>`
    : moment === 'jour' ? `<path class="soleil" d="${disque(70, 32, 7)}"/>`
      : `<path class="soleil bas" d="${disque(70, 68, 11)}"/>`;
  const e = etoiles(3, moment === 'nuit' ? 90 : moment === 'aube' || moment === 'crepuscule' ? 22 : 0);
  return [
    calque('c-ciel', ciel() + (e.d ? `<path class="etoile" d="${e.d}"/><path class="etoile scintille" d="${e.c}"/>` : '') + astres),
    calque('c-loin', `<g class="plan p-loin"><path class="colline loin" d="${collines(70, 9, 1.3)}"/><path class="sapin loin" d="${lointain.clair}${lointain.sombre}"/></g>`),
    calque('c-mid', `<g class="plan p-mid"><path class="colline mid" d="${collines(88, 6, 4.1)}"/><path class="tronc" d="${milieu.tronc}"/><path class="sapin mid-c" d="${milieu.clair}"/><path class="sapin mid-s" d="${milieu.sombre}"/></g>`),
    calque('c-pres', `<g class="plan p-pres"><path class="sol" d="M-40 ${SOL}h${L + 80}v${H - SOL}h${-(L + 80)}z"/><path class="sentier" d="${sentier()}"/>`
      + `<path class="brin" d="${brins}"/><path class="fleur" d="${fleurs}"/><path class="tronc" d="${proche.tronc}"/><path class="sapin pres-c" d="${proche.clair}"/><path class="sapin pres-s" d="${proche.sombre}"/></g>`),
    calque('c-air', `<g class="plan p-air">${particules(moment, 17)}</g>`),
  ];
}

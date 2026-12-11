// KOTONOHA · art partagé : la « toile » de pixel art. Une grille de pixels (un octet par pixel, 0 = transparent) sur laquelle on peint
// avec quelques primitives (rectangles, disques, ellipses, polygones, lignes, dégradés tramés), puis qui sort en SVG : un seul chemin
// par couleur (des rangées de pixels fusionnées), donc très peu de nœuds même pour une grande image. Aucune image raster, aucun
// attribut `style` (les couleurs sont des attributs de présentation `fill`), construit par createElementNS (jamais innerHTML).
import { alea } from './svg.js';

export { alea };
const NS = 'http://www.w3.org/2000/svg';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Seuil de tramage 4 × 4 (0 à 1) du pixel (x, y). */
export const seuil = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

/** Élément SVG avec attributs. */
export const el = (nom, attrs = {}, ...enfants) => {
  const n = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) n.setAttribute(k, String(v));
  for (const e of enfants) if (e) n.append(e);
  return n;
};

const SEUILS_DEFAUT = [0.12, 0.38, 0.72];

/** Peint une partie : la forme est dessinée sur un masque, puis colorée en quatre tons selon la hauteur, avec tramage aux limites. */
export function partie(t, dessiner, ramp, { ymin = -1, xmin = -1, garde = null, rim = null, seuils = SEUILS_DEFAUT, pente = 0.1 } = {}) {
  const m = new Toile(t.w, t.h, ['#000']); m.ox = t.ox; dessiner(m, 1);
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (m.p[y * t.w + x] && y >= ymin && x >= xmin && (!garde || garde(x, y))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return;
  const hh = y1 - y0 + 1, ww = x1 - x0 + 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!m.p[y * t.w + x] || x < xmin || (garde && !garde(x, y))) continue;
    const l = (y - y0 + 0.5) / hh + pente * ((x - x0 + 0.5) / ww) + ((((x & 1) ^ (y & 1)) ? 0.035 : -0.035) * (Math.abs(((y - y0 + 0.5) / hh) - 0.5) < 0.4 ? 1 : 0.4));
    const k = l < seuils[0] ? 0 : l < seuils[1] ? 1 : l < seuils[2] ? 2 : 3;
    let c = ramp[k];
    if (rim) { const [dx, dy, col] = rim, a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= t.w || b >= t.h || !m.p[b * t.w + a]) c = col; }
    t.p[y * t.w + x] = t.c(c);
  }
}

export class Toile {
  /** @param {number} w @param {number} h @param {string[]} palette couleurs CSS (l'indice 0 est réservé : transparent) */
  constructor(w, h, palette = []) {
    this.w = w; this.h = h; this.p = new Uint8Array(w * h); this.pal = ['', ...palette]; this.ox = 0; // `ox` : origine du dessin (les coordonnées de scène sont décalées)
  }
  /** Indice d'une couleur (ajoutée à la palette si besoin). */
  c(couleur) { if (typeof couleur === 'number') return couleur; let i = this.pal.indexOf(couleur); if (i < 0) { i = this.pal.length; this.pal.push(couleur); } return i; }
  get x0() { return -this.ox; }
  px(x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c === 0 ? 0 : this.c(c); }
  get(x, y) { x += this.ox; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.p[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { x += this.ox; const i = c === 0 ? 0 : this.c(c); for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++) for (let k = Math.max(0, Math.round(x)); k < Math.min(this.w, Math.round(x + w)); k++) this.p[j * this.w + k] = i; }
  /** Cadre d'un pixel d'épaisseur. */
  cadre(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  ell(cx, cy, rx, ry, c) {
    const i = this.c(c); cx += this.ox;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = i;
    }
  }
  disc(cx, cy, r, c) { this.ell(cx, cy, r, r, c); }
  /** Polygone plein (scanlines, règle pair-impair). `pts` : [[x, y], …] */
  poly(pts, c) {
    const i = this.c(c), n = pts.length; pts = pts.map(([x, y]) => [x + this.ox, y]);
    let y0 = Infinity, y1 = -Infinity; for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
      const yc = y + 0.5, xs = [];
      for (let k = 0; k < n; k++) {
        const [xa, ya] = pts[k], [xb, yb] = pts[(k + 1) % n];
        if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) xs.push(xa + ((yc - ya) / (yb - ya)) * (xb - xa));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(this.w, Math.round(xs[k + 1])); x++) this.p[y * this.w + x] = i;
    }
  }
  /** Ligne de Bresenham (épaisseur `e` en pixels). */
  ligne(x0, y0, x1, y1, c, e = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (;;) {
      if (e <= 1) this.px(x0, y0, c); else this.rect(x0 - Math.floor((e - 1) / 2), y0 - Math.floor((e - 1) / 2), e, e, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  /** Courbe de Bézier quadratique en pixels. */
  courbe(x0, y0, xc, yc, x1, y1, c, e = 1) {
    const n = Math.max(8, Math.ceil((Math.abs(x1 - x0) + Math.abs(y1 - y0)) * 1.2)); let px = x0, py = y0;
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t, x = u * u * x0 + 2 * u * t * xc + t * t * x1, y = u * u * y0 + 2 * u * t * yc + t * t * y1; this.ligne(px, py, x, y, c, e); px = x; py = y; }
  }
  /** Bandes horizontales de `couleurs` sur [y, y + h) ; les limites sont tramées sur `tram` rangées. */
  bandes(x, y, w, h, couleurs, tram = 2) {
    const n = couleurs.length, bande = h / n;
    for (let j = 0; j < h; j++) {
      const t = j / bande, k = Math.min(n - 1, Math.floor(t)), f = t - k;
      const c = couleurs[k];
      for (let i = 0; i < w; i++) {
        let cc = c;
        if (k < n - 1 && f > 1 - tram / bande) { const m = (f - (1 - tram / bande)) / (tram / bande); if (seuil(i + x, j + y) < m) cc = couleurs[k + 1]; }
        this.px(x + i, y + j, cc);
      }
    }
  }
  /** Remplace par `c2` une fraction `niveau` (0 à 1) des pixels non transparents d'une couleur `c1` dans un rectangle (tramage). */
  tramer(x, y, w, h, c1, c2, niveau) {
    const a = this.c(c1), b = this.c(c2);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.get(i, j) === a && seuil(i, j) < niveau) this.px(i, j, b);
  }
  /** Contour : tout pixel vide touchant (4 voisins) un pixel peint prend la couleur `c`, ou, si `interieur`, les pixels peints touchant le vide. */
  contour(c, { interieur = false, zone = null } = {}) {
    const i = this.c(c), { w, h } = this, src = this.p.slice(), [zx, zy, zw, zh] = zone ?? [0, 0, w, h];
    for (let y = zy; y < zy + zh; y++) for (let x = zx; x < zx + zw; x++) {
      const v = src[y * w + x];
      const voisin = (dx, dy) => { const a = x + dx, b = y + dy; return a < 0 || b < 0 || a >= w || b >= h ? 0 : src[b * w + a]; };
      const touche = voisin(1, 0) || voisin(-1, 0) || voisin(0, 1) || voisin(0, -1);
      if (interieur) { if (v && !(voisin(1, 0) && voisin(-1, 0) && voisin(0, 1) && voisin(0, -1))) this.p[y * w + x] = i; } else if (!v && touche) this.p[y * w + x] = i;
    }
  }
  /** Copie une autre toile (transparent ignoré) à (x, y), éventuellement retournée horizontalement. */
  coller(t, x, y, miroir = false) {
    for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const v = t.p[j * t.w + (miroir ? t.w - 1 - i : i)]; if (v) this.px(x + i, y + j, t.pal[v]); }
  }
  /** Chemins SVG, un par couleur (rangées fusionnées). */
  chemins() {
    const { w, h, p } = this, d = new Array(this.pal.length).fill('');
    for (let y = 0; y < h; y++) {
      let x = 0;
      while (x < w) {
        const v = p[y * w + x];
        if (!v) { x++; continue; }
        let k = x + 1; while (k < w && p[y * w + k] === v) k++;
        d[v] += `M${x} ${y}h${k - x}v1h${x - k}z`; x = k;
      }
    }
    const out = [];
    for (let v = 1; v < this.pal.length; v++) if (d[v]) out.push(el('path', { fill: this.pal[v], d: d[v] }));
    return out;
  }
  /** Groupe SVG des chemins. */
  groupe(classe = '') { return el('g', { class: classe || undefined }, ...this.chemins()); }
  /** SVG autonome (calque). @param {string} classe @param {string} ratio preserveAspectRatio */
  svg(classe = '', ratio = 'xMidYMax slice') {
    const s = el('svg', { xmlns: NS, viewBox: `0 0 ${this.w} ${this.h}`, preserveAspectRatio: ratio, class: classe, focusable: 'false', 'aria-hidden': 'true' });
    s.append(...this.chemins()); return s;
  }
}

/** Texte japonais exact dans un calque (police du site), jamais une donnée de l'apprenant. */
export const kana = (x, y, texte, taille, fill, extra = {}) => {
  const t = el('text', { x, y, 'font-size': taille, fill, 'text-anchor': 'middle', class: 'tuto-kana', ...extra });
  t.textContent = texte; return t;
};

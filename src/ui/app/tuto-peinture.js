// KOTONOHA · présentation de premier lancement : la boîte à peinture du film. Des peintres de pixel art réutilisables (ciel, nuages,
// collines, brume, arbres, herbe, torii, lanternes, pièce japonaise, tatamis, shōji, meubles, objets) qui dessinent sur une toile
// (art/toile.js) ; les scènes (tuto-decors.js) les assemblent. Tout est généré : aucune image. Palette limitée par scène (tons calculés
// à partir d'une couleur de base par `rampe`), tramage de Bayer pour les dégradés, contours sombres sélectifs.
import { Toile, partie, alea, seuil, el, kana } from './art/toile.js';

export { Toile, partie, alea, seuil, el, kana };
export const L = 520, H = 144, CX = 92;   // décor : 520 de large, dont le cœur (336 de large) est décalé de CX ; même échelle que le plateau
export const LS = 192;                // plateau : 4 × 3, même hauteur
export const SOL = 136;               // ligne de pied du renard

const hx = (h) => (h.length === 4 ? [...h.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
/** Éclaircit (f > 0) ou assombrit (f < 0) une couleur « #rrggbb ». */
export const ajuste = (h, f) => { const [r, g, b] = hx(h), c = f > 0 ? 255 : 0, a = Math.abs(f); return `#${[r, g, b].map((v) => Math.round(v + (c - v) * a).toString(16).padStart(2, '0')).join('')}`; };
/** Mélange de deux couleurs. */
export const mix = (h1, h2, t) => { const a = hx(h1), b = hx(h2); return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
/** Atténue une toile de décor : désature (`sat`, 0 à 1) puis fond vers la brume `vers` (`f`, 0 à 1). L'arrière-plan reste calme : le renard et l'accessoire ressortent. */
export function attenuer(t, sat, f, vers) {
  t.pal = t.pal.map((c, i) => {
    if (!i || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) return c;
    const [r, g, b] = hx(c), y = Math.round(0.3 * r + 0.59 * g + 0.11 * b), gris = `#${[y, y, y].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    return mix(mix(c, gris, sat), vers, f);
  });
}
/** Couleur la plus fréquente de la rangée `y` d'une toile (« #rrggbb » ou null) : teinte de la bande au-dessus du décor. */
export function couleurDeRangee(t, y) {
  const n = new Map();
  for (let x = 0; x < t.w; x++) { const v = t.p[y * t.w + x]; if (v) n.set(v, (n.get(v) ?? 0) + 1); }
  const [v] = [...n.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0];
  const c = v ? t.pal[v] : null;
  return c && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) ? (c.length === 4 ? `#${[...c.slice(1)].map((k) => k + k).join('')}` : c) : null;
}
/** Rampe de quatre tons (reflet, lumière, base, ombre) à partir d'une couleur. */
export const rampe = (h, a = 0.34, b = 0.14, c = -0.3) => [ajuste(h, a), ajuste(h, b), h, ajuste(h, c)];

/** Parsemer : remplace `n` fois (grappes de `g` pixels) la couleur `de` par `vers` dans un rectangle. */
export function grain(t, x, y, w, h, de, vers, n, graine = 1, g = 2) {
  const r = alea(graine), a = t.c(de);
  for (let i = 0; i < n; i++) { const px = x + Math.floor(r() * w), py = y + Math.floor(r() * h); for (let k = 0; k < g; k++) if (t.get(px + k, py) === a) t.px(px + k, py, vers); }
}
/** Masse de remplissage rectangulaire avec tramage vertical entre deux couleurs. */
export function degrade(t, x, y, w, h, c1, c2, tram = 4) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = j / (h - 1 || 1), m = Math.min(1, Math.max(0, (v - 0.5) * 2 + 0.5)); t.px(x + i, y + j, seuil(x + i, y + j) < (tram ? m : Math.round(v)) ? c2 : c1); }
}

// ——————————————————————————————— ciel et lointains ———————————————————————————————
export const ciel = (t, couleurs, y0 = 0, y1 = 100) => t.bandes(t.x0, y0, t.w, y1 - y0, couleurs, 4);
export function etoiles(t, n, graine, ymax, c = '#F7F0E0', c2 = '#FFE9A8') {
  const r = alea(graine);
  for (let i = 0; i < n; i++) { const x = t.x0 + Math.floor(r() * t.w), y = Math.floor(r() * ymax); t.px(x, y, i % 7 === 0 ? c2 : c); if (i % 11 === 0) { t.px(x - 1, y, c); t.px(x + 1, y, c); t.px(x, y - 1, c); t.px(x, y + 1, c); } }
}
/** Astre (soleil, lune) avec halo tramé. */
export function astre(t, cx, cy, r, c, halo = null, croissant = null) {
  if (halo) for (let y = cy - r * 3; y <= cy + r * 3; y++) for (let x = cx - r * 3; x <= cx + r * 3; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d > r && d < r * 3 && seuil(x, y) < (1 - (d - r) / (r * 2)) * 0.55 && (x + y) % 2 === 0) t.px(x, y, halo);
  }
  t.disc(cx, cy, r, c);
  if (croissant) t.disc(cx + r * 0.45, cy - r * 0.25, r * 0.92, croissant);
}
/** Nuage bouffant : disques, base plate, quatre tons. */
export function nuage(t, cx, cy, w, ramp, graine = 1) {
  const r = alea(graine), n = Math.max(3, Math.round(w / 9));
  partie(t, (m) => {
    for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, rr = (w / 4) * (0.7 + 0.5 * Math.cos(u * 2.6)) * (0.85 + r() * 0.3); m.disc(cx + u * w * 0.78, cy - rr * 0.35 * (1 - Math.abs(u) * 1.2), rr * 0.8, 1); }
    m.rect(cx - w * 0.5, cy - 1, w, w * 0.14, 1);
  }, ramp, { pente: 0.05, seuils: [0.1, 0.34, 0.74] });
}
/** Crête de collines : silhouette de sinusoïdes remplie jusqu'à `bas`, liseré clair, tramage vers le pied. */
export function crete(t, { base, amp, graine = 1, ramp, bas = H, fuji = false, x0 = -t.ox, x1 = t.w - t.ox, echelle = 1 }) {
  for (let x = x0; x < x1; x++) {
    let y = base - amp * (0.55 * Math.sin(x / (22 * echelle) + graine) + 0.3 * Math.sin(x / (9 * echelle) + graine * 2.3) + 0.15 * Math.sin(x / (41 * echelle) + graine * 0.7));
    if (fuji) { const d = Math.abs(x - fuji.cx); y = Math.min(y, fuji.y + Math.pow(d / fuji.l, 1.15) * fuji.h); }
    y = Math.round(y);
    for (let j = y; j < bas; j++) {
      const depth = j - y; const k = depth < 1 ? 0 : depth < 4 ? (seuil(x, j) < 0.5 ? 0 : 1) : depth < 14 ? 1 : (seuil(x, j) < Math.min(0.45, (depth - 14) / 70) ? 3 : 2);
      t.px(x, j, ramp[Math.min(3, k === 3 && depth < 14 ? 2 : k)]);
    }
  }
}
/** Neige au sommet du Fuji : calotte irrégulière. */
export function neige(t, cx, y0, y1, l, c, c2) {
  for (let y = y0; y < y1; y++) { const w = (y - y0) * l; for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) { if (t.get(x, y)) { const lim = y1 - y0, bord = (y1 - y) / lim; t.px(x, y, (y - y0 < 2 || (seuil(x, y) < bord + 0.1 && Math.sin(x * 0.9 + y) > -0.3)) ? (x < cx ? c : c2) : t.get(x, y)); } } }
}
/** Brume : filaments tramés qui dérivent (traînées horizontales). */
export function brume(t, y0, y1, c, graine = 1, dens = 0.65) {
  const r = alea(graine), ph = r() * 6;
  for (let y = y0; y < y1; y++) { const v = (y - y0) / (y1 - y0), prof = Math.sin(v * Math.PI); for (let x = t.x0; x < t.x0 + t.w; x++) { const o = 0.5 + 0.5 * Math.sin(x / 14 + y * 0.55 + ph) * Math.sin(x / 37 + y * 0.2); if (seuil(x, y) < prof * dens * Math.max(0, o * 1.5 - 0.45)) t.px(x, y, c); } }
}
/** Oiseaux : « v » aplatis. */
export function oiseaux(t, liste, c) { for (const [x, y] of liste) { t.px(x, y, c); t.px(x + 1, y + 1, c); t.px(x + 2, y, c); t.px(x - 1, y - 1, c); t.px(x + 3, y - 1, c); } }

// ——————————————————————————————— végétation ———————————————————————————————
export function conifere(t, cx, base, h, ramp, tronc = '#3a2418') {
  const n = Math.max(3, Math.round(h / 7)), pas = h / n;
  partie(t, (m) => { for (let e = 0; e < n; e++) { const y0 = base - h + e * pas * 0.82, w = 2.5 + (e + 1) * (h / n) * 0.42; m.poly([[cx, y0], [cx - w, y0 + pas * 1.5], [cx + w, y0 + pas * 1.5]], 1); } }, ramp, { pente: 0.55, seuils: [0.14, 0.4, 0.68] });
  t.rect(cx - 1, base - 2, 2, 4, tronc);
}
export function feuillu(t, cx, cy, r, ramp, graine = 1, { dessous = null } = {}) {
  const g = alea(graine);
  partie(t, (m) => { m.ell(cx, cy, r, r * 0.82, 1); for (let i = 0; i < 9; i++) { const a = g() * 6.28, d = r * (0.45 + g() * 0.5); m.disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, r * (0.28 + g() * 0.22), 1); } }, ramp, { pente: 0.3, seuils: [0.1, 0.36, 0.7] });
  grain(t, cx - r, cy - r, r * 2, r * 2, ramp[2], ramp[1], r * 2, graine + 3, 3); grain(t, cx - r, cy - r * 0.2, r * 2, r, ramp[2], ramp[3], r * 1.5, graine + 4, 2);
  if (dessous) t.ell(cx, cy + r * 0.82, r * 0.8, 1.2, dessous);
}
export function tronc(t, x, y0, y1, w, ramp, pente = 0) {
  partie(t, (m) => m.poly([[x - w / 2 - pente, y0], [x + w / 2 - pente, y0], [x + w / 2 + w * 0.35, y1], [x - w / 2 - w * 0.35, y1]], 1), ramp, { pente: 0.7, seuils: [0.1, 0.35, 0.65] });
  for (let y = y0 + 3; y < y1; y += 5) t.px(x - Math.floor(w / 4), y, ramp[3]);
}
export function herbe(t, y0, y1, ramp, graine = 1, { fleurs = null, densite = 1 } = {}) {
  t.rect(t.x0, y0, t.w, y1 - y0, ramp[2]);
  for (let y = y0; y < y1; y++) for (let x = t.x0; x < t.x0 + t.w; x++) { const v = (y - y0) / (y1 - y0 || 1); if (seuil(x, y) < 0.3 * (1 - v)) t.px(x, y, ramp[1]); else if (seuil(x + 2, y + 1) > 1 - 0.28 * v) t.px(x, y, ramp[3]); }
  const r = alea(graine);
  for (let i = 0; i < 70 * densite; i++) { const x = t.x0 + Math.floor(r() * t.w), y = y0 + 2 + Math.floor(r() * (y1 - y0 - 2)), h = 2 + Math.floor(r() * 3); t.px(x, y, ramp[0]); t.px(x, y - 1, ramp[1]); if (h > 2) t.px(x + 1, y - 2, ramp[0]); t.px(x, y + 1, ramp[3]); }
  if (fleurs) for (let i = 0; i < 26 * densite; i++) { const x = t.x0 + Math.floor(r() * t.w), y = y0 + 3 + Math.floor(r() * (y1 - y0 - 4)); t.px(x, y, fleurs[i % fleurs.length]); t.px(x + 1, y, fleurs[i % fleurs.length]); t.px(x, y - 1, fleurs[(i + 1) % fleurs.length]); }
}
export function bambou(t, x, y0, y1, ramp) {
  for (let y = y0; y < y1; y++) { t.rect(x, y, 3, 1, (y - y0) % 11 === 0 ? ramp[3] : ramp[2]); t.px(x, y, ramp[1]); t.px(x + 2, y, ramp[3]); }
  for (let i = 0; i < 3; i++) { const y = y0 + 8 + i * 14; t.ligne(x + 3, y, x + 11 - i, y - 4 + i, ramp[1]); t.ligne(x + 3, y, x + 10 - i, y - 2, ramp[2]); t.ligne(x - 1, y + 4, x - 8 + i, y, ramp[2]); }
}
/** Cerisier : tronc penché, nuages de fleurs roses, pétales au sol. */
export function cerisier(t, cx, base, h, graine = 1) {
  tronc(t, cx, base - h * 0.55, base, 7, rampe('#6a3d2a'), 2);
  t.ligne(cx - 2, base - h * 0.5, cx - 14, base - h * 0.78, '#5a3224', 2); t.ligne(cx + 2, base - h * 0.5, cx + 15, base - h * 0.8, '#5a3224', 2);
  const fl = rampe('#F6B7CC', 0.42, 0.16, -0.22);
  feuillu(t, cx - 15, base - h * 0.82, h * 0.2, fl, graine); feuillu(t, cx + 16, base - h * 0.84, h * 0.2, fl, graine + 1); feuillu(t, cx, base - h * 0.92, h * 0.27, fl, graine + 2);
}
export function erable(t, cx, base, h, graine = 1, couleur = '#C8421E') {
  tronc(t, cx, base - h * 0.5, base, 5, rampe('#5a3a28'));
  const fl = rampe(couleur, 0.32, 0.12, -0.28);
  feuillu(t, cx, base - h * 0.78, h * 0.3, fl, graine); feuillu(t, cx - 10, base - h * 0.62, h * 0.18, rampe('#E08A2A', 0.3, 0.1, -0.25), graine + 1); feuillu(t, cx + 11, base - h * 0.64, h * 0.18, fl, graine + 2);
}

// ——————————————————————————————— architecture ———————————————————————————————
export function torii(t, cx, base, h, w, rouge = '#C23B2B', noir = '#2a1a18') {
  const ra = rampe(rouge, 0.22, 0.08, -0.3), ep = Math.max(2, Math.round(w / 9));
  partie(t, (m) => { m.rect(cx - w / 2 + 2, base - h, ep, h, 1); m.rect(cx + w / 2 - 2 - ep, base - h, ep, h, 1); }, ra, { pente: 0.6, seuils: [0.05, 0.2, 0.6] });
  partie(t, (m) => { m.rect(cx - w / 2 - 2, base - h - 1, w + 4, ep, 1); m.poly([[cx - w / 2 - 5, base - h - ep - 2], [cx + w / 2 + 5, base - h - ep - 2], [cx + w / 2 + 3, base - h - 1], [cx - w / 2 - 3, base - h - 1]], 1); }, ra, { pente: 0.05, seuils: [0.2, 0.5, 0.8] });
  t.rect(cx - w / 2 + 2, base - h + Math.round(h * 0.28), w - 4, Math.max(1, ep - 1), ra[2]);
  t.rect(cx - w / 2 - 5, base - h - ep - 3, w + 10, 1, noir); t.rect(cx - 1, base - h + 1, 3, Math.round(h * 0.28), noir);
  t.rect(cx - w / 2 + 1, base - 2, ep + 2, 2, noir); t.rect(cx + w / 2 - 3 - ep, base - 2, ep + 2, 2, noir);
}
export function lanterneIshi(t, cx, base, h = 20, lumiere = null) {
  const pierre = rampe('#8F9AA3', 0.3, 0.12, -0.3);
  partie(t, (m) => { m.rect(cx - 2, base - h * 0.35, 4, h * 0.35, 1); }, pierre, { pente: 0.5 });
  partie(t, (m) => { m.rect(cx - 5, base - h * 0.45, 10, 2, 1); m.rect(cx - 4, base - h * 0.78, 8, h * 0.33, 1); m.poly([[cx - 8, base - h * 0.78], [cx + 8, base - h * 0.78], [cx + 4, base - h * 0.95], [cx - 4, base - h * 0.95]], 1); m.rect(cx - 1, base - h, 2, h * 0.07, 1); }, pierre, { pente: 0.4, seuils: [0.12, 0.35, 0.7] });
  t.rect(cx - 5, base - Math.round(h * 0.07), 10, 2, pierre[3]);
  if (lumiere) { t.rect(cx - 2, base - h * 0.7, 4, h * 0.2, lumiere); t.px(cx - 1, base - h * 0.7, '#fff'); }
}
export function rocher(t, cx, cy, rx, ry, ramp) { partie(t, (m) => { m.ell(cx, cy, rx, ry, 1); m.ell(cx - rx * 0.4, cy + ry * 0.1, rx * 0.6, ry * 0.8, 1); }, ramp, { pente: 0.3 }); grain(t, cx - rx, cy - ry, rx * 2, ry * 2, ramp[2], ramp[3], rx, 7, 2); }
/** Sentier de terre qui s'élargit vers l'avant : bande en perspective entre (xh, yh) et le bas. */
export function sentier(t, xh, yh, wh, wb, yb, ramp, courbe = 0) {
  for (let y = yh; y < yb; y++) { const u = (y - yh) / (yb - yh), c = xh + courbe * Math.sin(u * 3) * 14 * u, w = wh + (wb - wh) * u * u; for (let x = Math.round(c - w / 2); x < Math.round(c + w / 2); x++) { const e = Math.abs(x - c) / (w / 2); t.px(x, y, e > 0.88 ? ramp[3] : e > 0.7 && seuil(x, y) < 0.5 ? ramp[1] : (seuil(x + y, y) < 0.08 ? ramp[0] : ramp[2])); } }
}
/** Shōji : cadre de bois, papier lumineux, quadrillage (kumiko), dégradé de lumière. */
export function shoji(t, x, y, w, h, { papier = '#FBF1D6', lumiere = '#FFF6D8', bois = '#6a4528', cols = 4, rangs = 5, ombre = '#E7D6AE' } = {}) {
  t.rect(x, y, w, h, bois);
  const iw = w - 4, ih = h - 4;
  for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) t.px(x + 2 + i, y + 2 + j, seuil(i, j) < (j / ih) * 0.9 ? ombre : (seuil(i + 1, j) < 0.25 * (1 - j / ih) ? lumiere : papier));
  for (let c = 1; c < cols; c++) t.rect(x + 2 + Math.round((iw * c) / cols) - 1, y + 2, 1, ih, bois);
  for (let r = 1; r < rangs; r++) t.rect(x + 2, y + 2 + Math.round((ih * r) / rangs) - 1, iw, 1, bois);
  t.rect(x + 2, y + 2, iw, 1, ajuste(bois, -0.3));
}
/** Tatamis en perspective douce : `y0` haut du plancher. */
export function tatami(t, y0, ramp = rampe('#B9B55E', 0.2, 0.08, -0.22), bord = '#4A5530', graine = 3) {
  const r = alea(graine);
  for (let y = y0; y < t.h; y++) { const u = (y - y0) / (t.h - y0); for (let x = t.x0; x < t.x0 + t.w; x++) { const f = (x + y * 2) % 4 === 0 ? 1 : 0; t.px(x, y, seuil(x, y) < 0.18 * (1 - u) ? ramp[1] : (f && seuil(x + 1, y) < 0.25 + u * 0.25 ? ramp[3] : ramp[2])); } }
  const rangs = [0, 0.26, 0.62, 1];
  for (let k = 1; k < rangs.length - 1; k++) { const y = Math.round(y0 + (t.h - y0) * rangs[k]); t.rect(t.x0, y, t.w, 2, bord); t.rect(t.x0, y + 2, t.w, 1, ramp[3]); }
  for (let k = 0; k < rangs.length - 1; k++) {
    const ya = y0 + (t.h - y0) * rangs[k], yb = y0 + (t.h - y0) * rangs[k + 1], n = k === 0 ? 7 : k === 1 ? 5 : 4;
    for (let c = (k % 2 ? 0 : 1); c < n; c++) { const x = t.x0 + Math.round(((c + 0.35 + r() * 0.3) / n) * t.w); t.rect(x, Math.round(ya) + 2, 2, Math.round(yb - ya) - 2, bord); }
  }
}
/** Mur de plâtre avec poutres. */
export function mur(t, y0, y1, c = '#D9C7A0', poutre = '#5a3a24') {
  const ra = rampe(c, 0.18, 0.06, -0.14);
  for (let y = y0; y < y1; y++) for (let x = t.x0; x < t.x0 + t.w; x++) t.px(x, y, seuil(x, y) < (y - y0) / (y1 - y0) * 0.5 ? ra[3] : (seuil(x + 2, y) < 0.12 ? ra[1] : ra[2]));
  t.rect(t.x0, y0, t.w, 5, poutre); t.rect(t.x0, y0 + 5, t.w, 1, ajuste(poutre, -0.4)); t.rect(t.x0, y1 - 4, t.w, 4, poutre); t.rect(t.x0, y1 - 5, t.w, 1, ajuste(poutre, 0.25));
}
export function poteau(t, x, y0, y1, w = 6, c = '#5a3a24') { partie(t, (m) => m.rect(x, y0, w, y1 - y0, 1), rampe(c, 0.22, 0.08, -0.3), { pente: 0.9, seuils: [0.1, 0.3, 0.6] }); }

// ——————————————————————————————— objets ———————————————————————————————
export function lampe(t, cx, y, { halo = '#FFD97A', corps = '#FFE9A8', cadre = '#5a3a24' } = {}) {
  for (let yy = y - 14; yy <= y + 26; yy++) for (let xx = cx - 24; xx <= cx + 24; xx++) { const d = Math.hypot(xx - cx, (yy - y) * 1.2); if (d < 24 && seuil(xx, yy) < (1 - d / 24) * 0.5 && (xx + yy) % 2 === 0) t.px(xx, yy, halo); }
  t.rect(cx - 5, y, 10, 14, cadre); t.rect(cx - 4, y + 1, 8, 12, corps); t.rect(cx - 4, y + 7, 8, 1, '#F3C86A'); t.rect(cx - 6, y - 2, 12, 2, cadre); t.rect(cx - 6, y + 14, 12, 2, cadre); t.px(cx - 3, y + 2, '#fff');
}
export function etagere(t, x, y, w, h, c = '#6a4528') {
  t.rect(x, y, w, h, ajuste(c, -0.3)); const n = 3;
  for (let i = 0; i < n; i++) { const yy = y + 2 + Math.round((h - 4) * i / n), hh = Math.round((h - 4) / n) - 2; t.rect(x + 2, yy, w - 4, hh, ajuste(c, -0.55)); t.rect(x + 1, yy + hh, w - 2, 2, c);
    let xx = x + 3; const r = alea(i + 9); while (xx < x + w - 5) { const bw = 2 + Math.floor(r() * 3), bh = hh - 1 - Math.floor(r() * 4); t.rect(xx, yy + hh - bh, bw, bh, ['#A3302A', '#2E4F7A', '#C9A86A', '#3C6B4A', '#E8DCC0', '#6B3B5E'][Math.floor(r() * 6)]); t.px(xx, yy + hh - bh, '#fff8'.slice(0, 4) === '#fff8' ? '#F7F0E0' : '#fff'); xx += bw + 1; } }
}
/** Bureau bas (chabudai / table de travail). */
export function table(t, x, y, w, h, c = '#7a4e2e') {
  partie(t, (m) => m.rect(x, y, w, 4, 1), rampe(c, 0.3, 0.12, -0.3), { pente: 0.1, seuils: [0.2, 0.5, 0.8] }); t.rect(x, y, w, 1, ajuste(c, 0.45));
  t.rect(x + 3, y + 4, 4, h - 4, ajuste(c, -0.3)); t.rect(x + w - 7, y + 4, 4, h - 4, ajuste(c, -0.3)); t.rect(x + 3, y + 4, 1, h - 4, ajuste(c, -0.1)); t.rect(x + w - 7, y + 4, 1, h - 4, ajuste(c, -0.1));
  t.rect(x, y + 4, w, 1, ajuste(c, -0.45));
}
export function coussin(t, cx, y, w = 22, c = '#A3302A') { partie(t, (m) => { m.ell(cx, y, w / 2, 4, 1); m.rect(cx - w / 2, y - 2, w, 4, 1); }, rampe(c), { pente: 0.05 }); t.px(cx, y - 3, ajuste(c, 0.5)); }
export function tasse(t, x, y, { c = '#F7F0E0', cafe = '#4a2a14', vapeur = false, anse = true } = {}) {
  partie(t, (m) => { m.poly([[x, y], [x + 11, y], [x + 10, y + 11], [x + 1, y + 11]], 1); }, rampe(c, 0.2, 0.06, -0.2), { pente: 0.6 });
  t.rect(x, y, 11, 2, cafe); t.rect(x + 1, y, 9, 1, ajuste(cafe, 0.2)); if (anse) { t.rect(x + 11, y + 3, 3, 1, ajuste(c, -0.25)); t.rect(x + 13, y + 3, 1, 4, ajuste(c, -0.25)); t.rect(x + 10, y + 7, 4, 1, ajuste(c, -0.25)); }
  t.rect(x + 1, y + 11, 9, 1, ajuste(c, -0.4));
}
export function livre(t, x, y, w, h, c, page = '#F3E7C8') { t.rect(x, y, w, h, ajuste(c, -0.3)); t.rect(x, y, w, h - 2, c); t.rect(x + 1, y + 1, w - 2, 1, ajuste(c, 0.3)); t.rect(x, y + h - 2, w, 2, page); t.rect(x, y + h - 1, w, 1, ajuste(page, -0.25)); t.rect(x + 2, y + 2, 1, h - 5, ajuste(c, -0.15)); }

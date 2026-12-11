// KOTONOHA · art partagé : Kitsune en pied, en pixel art. C'est le renard blanc du site (art/renard.js) : masque de kitsune anguleux
// blanc crème (#FBF4E8, ombre #EFDFC6), oreilles triangulaires à l'intérieur brun-noir, yeux en amande sombres, flamme garance entre
// les yeux et deux points garance, traits garance sur les joues et moustaches, col indigo à vagues (seigaiha) crème. Le corps est un
// petit renard de profil, blanc à l'ombrage crème et beige, pattes sombres, queue au bout garance, contour sombre net pour rester
// lisible sur tous les décors. Tout est peint par code sur des toiles de pixels (art/toile.js) : aucune image.
//
// Animation : chaque pose est une suite d'IMAGES complètes (corps, queue, tête et col dans la même image). Chaque image est son
// propre groupe SVG dont on bascule la visibilité (feuilles de style : tuto-scenes.css, générées par `cssCycles`), sans bande
// translatée, sans rognage : à tout instant une seule image est visible, entière.
import { Toile, el, partie } from './toile.js';

/** Image : 92 × 66 ; la ligne de pied est à PIED. */
export const FW = 92, FH = 66, DY = 16, OX = 12;
export const PIED = DY + 46 + 1;                      // ligne de pied (contour sous les pattes) dans l'image
const SOL = 46;                                       // dessous des pattes dans le dessin du corps (toile de 48 de haut), avant décalage DY
/** Hauteur de l'arrière du tronc de chaque image de saut (la queue s'y accroche). */
const RY = { saut: [32, 28, 26, 29], reverence: [28, 27, 25, 27] };
export const POSES_PIED = Object.freeze(['marche', 'debout', 'montre', 'assis', 'saut', 'reverence', 'retour']);

const f = (k, o = {}) => ({ k, ...o });
/** Images de chaque pose : `k` image du corps (jambes), `s` balancement de la queue, `yeux`, `oreilles`, `levee` (saut, en pixels). */
const IDLE = [f(0, { s: 0 }), f(0, { s: 1 }), f(0, { s: -1 }), f(0, { s: 0, oreilles: 'tilt' }), f(0, { s: 0, yeux: 'clos' })];
const SEQ_IDLE = [0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 3, 1, 0, 2, 0, 1, 4, 1, 0, 2];
const rep = (...paires) => paires.flatMap(([i, n]) => Array(n).fill(i));
/** Cycles : `images` (dessins), `seq` (image montrée à chaque pas), `pas` (secondes par pas). */
export const CYCLES = Object.freeze({
  marche: { images: [f(0, { s: -1 }), f(1, { s: 0 }), f(2, { s: 1 }), f(3, { s: 0 })], seq: [0, 1, 2, 3], pas: 0.15 },
  debout: { images: IDLE, seq: SEQ_IDLE, pas: 0.45 },
  montre: { images: IDLE.map((i) => ({ ...i, bouche: 'ouverte' })), seq: SEQ_IDLE, pas: 0.45 },
  assis: { images: IDLE, seq: SEQ_IDLE, pas: 0.5 },
  retour: { images: IDLE.map((i) => ({ ...i, bouche: 'ouverte' })), seq: SEQ_IDLE, pas: 0.45 },
  saut: { images: [f(0, { levee: 0 }), f(1, { levee: 3 }), f(2, { levee: 3 }), f(3, { levee: 1 })], seq: rep([0, 4], [1, 3], [2, 6], [3, 4], [0, 3]), pas: 0.1 },
  reverence: { images: [f(0), f(1), f(2), f(3)], seq: rep([0, 5], [1, 3], [2, 5], [3, 3], [0, 6]), pas: 0.2 },
});
/** Nombre d'images de chaque pose. */
export const IMAGES = Object.freeze(Object.fromEntries(POSES_PIED.map((p) => [p, CYCLES[p].images.length])));

const P = {
  ligne: '#2B1D18', f0: '#FFFDF8', f1: '#FBF4E8', f2: '#EFDFC6', f3: '#D9C3A0', dos: '#C9AF88',
  soc0: '#5A4038', soc1: '#3A2824', soc2: '#2B1D18', nez: '#241A13', gar: '#A3302A', gar1: '#C44A3F', gar2: '#7E2420',
  ind0: '#3E5698', ind1: '#2A3B70', ind2: '#1C2850', blanc: '#FFFFFF', bouche: '#6B1F1A',
};
const FOURRURE = [P.f0, P.f1, P.f2, P.f3], VENTRE = [P.f0, P.f0, P.f1, P.f2], SOCK = [P.soc0, P.soc0, P.soc1, P.soc2];
const FOURRURE_OMBRE = [P.f2, P.f3, P.dos, '#B49A74'], SOCK_OMBRE = [P.soc1, P.soc1, P.soc2, P.soc2];

/** Membre épais : segments à largeur variable (points [x, y, largeur]). */
function membre(m, pts) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, aw] = pts[i], [bx, by, bw] = pts[i + 1], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    m.poly([[ax + nx * aw / 2, ay + ny * aw / 2], [bx + nx * bw / 2, by + ny * bw / 2], [bx - nx * bw / 2, by - ny * bw / 2], [ax - nx * aw / 2, ay - ny * aw / 2]], 1);
    m.disc(bx, by, bw / 2, 1);
  }
}

/** Une patte : cuisse ou épaule, genou, pied à chaussette sombre. */
function patte(t, [hx, hy], [kx, ky], [fx, fy], { ombre = false, largeur = 5, sens = 1, libre = false } = {}) {
  const pts = [[hx, hy, largeur + 1], [kx, ky, largeur - 1], [fx, fy - 1, largeur - 1.5]];
  partie(t, (m) => membre(m, pts), ombre ? FOURRURE_OMBRE : FOURRURE, { pente: 0.2 });
  partie(t, (m) => { membre(m, pts); m.ell(fx + sens * 1.5, fy - 1.2, 3.6, 2.1, 1); }, ombre ? SOCK_OMBRE : SOCK, { garde: libre ? (x, y) => Math.hypot(x - fx, y - fy) < 6.5 : (x, y) => y >= Math.round(fy - 6.5), seuils: [0.05, 0.3, 0.8] });
}

/** Corps sans la tête : dos, flancs, ventre clair, cuisse. `ry` et `fy` : hauteurs de l'arrière et de l'avant du tronc. */
function torse(t, ry, fy) {
  const my = (ry + fy) / 2;
  partie(t, (m) => m.poly([[11, ry - 1], [17, ry - 7], [29, my - 9], [41, fy - 9], [50, fy - 5], [51, fy + 3], [46, fy + 9], [34, my + 8], [21, ry + 7], [12, ry + 4]], 1), FOURRURE, { pente: 0 });
  partie(t, (m) => { m.poly([[24, my + 5], [38, my + 6], [47, fy + 6], [44, fy + 9], [32, my + 8], [23, ry + 7]], 1); m.ell(46, fy + 1, 5, 8, 1); }, VENTRE, { seuils: [0.05, 0.2, 0.62] });
  for (let x = 20; x < 42; x += 2) t.px(x, Math.round(ry + (fy - ry) * (x - 11) / 40 - 7), P.blanc);
}

/** Cuisse arrière, par-dessus le flanc. */
function cuisse(t, cx, cy, rx = 8, ry = 8.5) {
  partie(t, (m) => m.ell(cx, cy, rx, ry, 1), FOURRURE, { seuils: [0.2, 0.46, 0.8], pente: 0.05 });
  partie(t, (m) => { m.ell(cx, cy, rx, ry, 1); }, FOURRURE, { rim: [-1, 0, P.f3], seuils: [0.2, 0.46, 0.8], pente: 0.05 });
}

/** La queue : courbe épaisse blanche au bout garance, contour sombre. */
function queue(pose, k, s) {
  const t = new Toile(FW, 48, []);
  const synchro = pose === 'saut' || pose === 'reverence';
  const swing = synchro ? 0 : s, ry = (RY[pose]?.[k] ?? 29);
  const bases = { marche: [13, ry - 3, 2, ry - 11 + swing * 3], debout: [12, ry - 1, 2, ry - 14 + swing * 3], montre: [12, ry - 1, 2, ry - 14 + swing * 3], retour: [12, ry - 1, 2, ry - 12 + swing * 3],
    assis: [16, 40, 4 - swing, 44 + swing * 2], saut: [11, ry - 2, 0, ry - 7], reverence: [11, ry - 1, 0, ry - 1 + (k % 2 ? 4 : 0)] };
  const [bx0, by, tx0, ty] = bases[pose] ?? bases.debout, bx = bx0 + OX, tx = tx0 + OX;
  const cx = pose === 'assis' ? 3 + OX : Math.min(bx, tx) - 7, cy = pose === 'assis' ? 44 : Math.max(by, ty) + 2 + swing * 2;
  const pts = []; const N = 26;
  for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([v * v * bx + 2 * v * u * cx + u * u * tx, v * v * by + 2 * v * u * cy + u * u * ty, u]); }
  const largeur = (u) => 3.4 + 8 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.05)) ** 0.8 * (1 - 0.35 * u);
  partie(t, (m) => { for (const [x, y, u] of pts) m.disc(x, y, largeur(u) / 2, 1); }, FOURRURE, { pente: 0.05, seuils: [0.15, 0.42, 0.78] });
  // bout garance : le dernier quart, limite tramée
  const bout = pts.slice(Math.floor(N * 0.76));
  const m = new Toile(FW, 48, ["#000"]);
  for (const [x, y, u] of bout) m.disc(x, y, largeur(u) / 2 + 0.2, 1);
  const [lx, ly] = bout[0];
  for (let y = 0; y < 48; y++) for (let x = 0; x < FW; x++) if (m.p[y * FW + x] && t.get(x, y)) {
    t.px(x, y, Math.hypot(x - lx, y - ly) < 1.2 && ((x + y) & 1) ? P.f2 : P.gar);
  }
  for (let y = 1; y < 47; y++) for (let x = 0; x < FW; x++) if (t.get(x, y) === t.c(P.gar)) { if (!t.get(x, y - 1) || t.get(x, y - 1) !== t.c(P.gar)) t.px(x, y, P.gar1); else if (!t.get(x, y + 1)) t.px(x, y, P.gar2); }
  t.contour(P.ligne);
  return t;
}

/** Hauteur et largeur de la toile de la tête. */
const HW = 37, HH = 36, HS = 0.085;
const hp = ([x, y]) => [1 + x * HS, 1 + (y - 28) * HS];
const miroirX = (pts) => pts.map(([x, y]) => [400 - x, y]);
const decale = (pts, dy) => pts.map(([x, y]) => [x, y + dy / HS]);
/**
 * La tête : le masque de kitsune du site (art/renard.js, viewBox 400 × 470) rasterisé à l'échelle 0,075, de face, sur le corps de profil.
 * `yeux` : ouvert, clos, joie ; `bouche` : ferme, ouverte ; `oreilles` : haut, tilt (oreille droite basse), bas (les deux).
 */
function tete({ yeux = 'ouvert', bouche = 'ferme', oreilles = 'haut' } = {}) {
  const t = new Toile(HW, HH, []);
  const poly = (pts, c) => t.poly(pts.map(hp), c);
  const oreille = (cote, dy) => {
    const ex = [[70, 28], [178, 168], [52, 206]], ix = [[84, 64], [150, 160], [74, 184]];
    const a = cote === 'g' ? ex : miroirX(ex), b = cote === 'g' ? ix : miroirX(ix);
    poly(decale(a, dy), P.f1); poly(decale(b, dy), P.nez);
  };
  oreille('g', oreilles === 'bas' ? 3 : 0); oreille('d', oreilles === 'bas' ? 3 : oreilles === 'tilt' ? 2.4 : 0);
  // pointes des joues, puis visage anguleux, museau ombré
  poly([[48, 168], [8, 264], [92, 270]], P.f1); poly([[352, 168], [392, 264], [308, 270]], P.f1);
  poly([[44, 166], [356, 166], [332, 250], [262, 334], [200, 404], [138, 334], [68, 250]], P.f1);
  poly([[144, 300], [256, 300], [200, 382]], P.f2);
  poly([[50, 200], [90, 232], [70, 262]], P.f2); poly([[350, 200], [310, 232], [330, 262]], P.f2);
  // flamme et deux points garance
  poly([[200, 168], [216, 194], [216, 222], [200, 254], [184, 222], [184, 194]], P.gar);
  t.px(...hp([172, 190]).map(Math.round), P.gar); t.px(...hp([228, 190]).map(Math.round), P.gar);
  // traits garance sur les joues, moustaches
  for (const [a, b] of [[[98, 232], [178, 214]], [[302, 232], [222, 214]]]) { const [x0, y0] = hp(a), [x1, y1] = hp(b); t.ligne(x0, y0, x1, y1, P.gar); }
  // yeux en amande sombres : fins côté joue, épais côté flamme (pixels posés à la main, miroir pour l'œil droit)
  const OEIL = { ouvert: ['....XX', '..XXXX', 'XXXXXX', '...XXX'], clos: ['', '', 'XXXXXX', ''], joie: ['', '..XXX', 'XX...X', ''] };
  const oeil = (cote) => {
    OEIL[yeux].forEach((ligne, j) => [...ligne].forEach((c, i) => { if (c === 'X') t.px(cote === 'g' ? 10 + i : 25 - i, 17 + j, P.nez); }));
    if (yeux === 'ouvert') t.px(cote === 'g' ? 14 : 21, 18, P.blanc);
  };
  oeil('g'); oeil('d');
  // nez et bouche
  poly([[182, 366], [218, 366], [200, 392]], P.nez);
  const [mx, my] = hp([200, 400]).map(Math.round);
  if (bouche === 'ouverte') { t.rect(mx - 2, my, 5, 2, P.bouche); t.px(mx, my + 1, P.gar1); } else { t.px(mx, my, P.nez); t.px(mx - 2, my + 1, P.nez); t.px(mx + 2, my + 1, P.nez); t.px(mx - 1, my + 1, P.nez); t.px(mx + 1, my + 1, P.nez); }
  t.contour(P.ligne);
  return t;
}

/** Col indigo à vagues (seigaiha) autour du cou, avec un pan qui pend sur le poitrail. Centre (cx, cy). */
function col(t, [cx, cy]) {
  const m = new Toile(t.w, t.h, ['#000']);
  m.poly([[cx - 8, cy - 3], [cx + 1, cy - 5], [cx + 6, cy - 1], [cx + 6, cy + 3], [cx + 1, cy + 5], [cx - 7, cy + 3]], 1);
  m.poly([[cx + 1, cy + 3], [cx + 5, cy + 3], [cx + 3, cy + 8]], 1);
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (m.p[y * t.w + x]) {
    const gy = Math.floor((y - cy + 9) / 3), ox = (gy & 1) ? 3 : 0, ax = Math.floor((x + ox) / 6) * 6 + 3 - ox, ay = (gy + 1) * 3 + cy - 9 + 1;
    const d = Math.hypot(x - ax, (y - ay) * 1.1);
    t.px(x, y, d > 2.6 && d < 3.7 ? P.f1 : d > 1.2 && d < 2.1 ? P.ind0 : P.ind1);
  }
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (m.p[y * t.w + x] && (!m.get(x, y + 1) || !m.get(x, y - 1))) t.px(x, y, P.ind2);
}

/** Dessin du corps (sans la tête ni le col) : { t, cou, tete : { x, y } } dans la toile de 48 de haut. */
function corps(pose, k, img) {
  const t = new Toile(80, 48, []);
  const sol = SOL;                                       // dessous des pattes
  let tronc = { ry: 29, fy: 29 }, miroirTete = false, dy = 0;
  let pattes = null, cuisseXY = [22, 32];
  const debout = (ob = {}) => [
    { h: [19, 32], g: [17, 38], f: [17 + (ob.hl ?? 0), sol], o: 1 },
    { h: [44, 33], g: [43, 39], f: [42 + (ob.fl ?? 0), sol], o: 1 },
    { h: [24, 32], g: [27, 38], f: [26 + (ob.hn ?? 0), sol] },
    { h: [47, 33], g: [47, 39], f: [47 + (ob.fn ?? 0), sol] },
  ];
  switch (pose) {
    case 'marche': {
      const cycle = [
        { hl: -5, fl: 4, hn: 4, fn: -5, dy: 0 },
        { hl: -1, fl: 0, hn: 0, fn: -1, dy: -1, soulever: 'hn' },
        { hl: 4, fl: -5, hn: -5, fn: 4, dy: 0 },
        { hl: 0, fl: -1, hn: -1, fn: 0, dy: -1, soulever: 'fn' },
      ][k % 4];
      pattes = debout(cycle); dy = cycle.dy;
      if (cycle.soulever === 'hn') { pattes[2].f[1] -= 3; pattes[2].g = [30, 36]; }
      if (cycle.soulever === 'fn') { pattes[3].f[1] -= 3; pattes[3].g = [49, 37]; }
      if (k === 0) { pattes[3].g = [48, 38]; pattes[0].g = [14, 38]; }
      if (k === 2) { pattes[2].g = [22, 38]; pattes[1].g = [46, 39]; }
      break;
    }
    case 'debout': pattes = debout(); break;
    case 'montre': pattes = debout(); pattes[3] = { h: [47, 33], g: [57, 37], f: [67, 33], libre: 1 }; break;   // patte avant tendue : « regardez ça »
    case 'retour': pattes = debout({ fn: 1 }); miroirTete = true; break;
    case 'assis': {
      tronc = { ry: 38, fy: 26, assis: true };
      pattes = [{ h: [20, 44], g: [26, 45], f: [30, sol], o: 1, plat: 1 }, { h: [44, 30], g: [43, 38], f: [42, sol], o: 1 }, { h: [24, 44], g: [30, 45], f: [34, sol], plat: 1 }, { h: [47, 30], g: [47, 38], f: [47, sol] }];
      cuisseXY = [24, 38]; break;
    }
    case 'saut': {
      const fr = [{ ry: 32, fy: 33 }, { ry: 28, fy: 24 }, { ry: 26, fy: 24 }, { ry: 29, fy: 30 }][k % 4]; tronc = fr;
      pattes = k === 0 ? [{ h: [19, 35], g: [14, 41], f: [14, sol], o: 1 }, { h: [44, 36], g: [49, 41], f: [49, sol], o: 1 }, { h: [24, 35], g: [20, 41], f: [20, sol] }, { h: [47, 36], g: [53, 41], f: [54, sol] }]
        : k === 1 ? [{ h: [18, 32], g: [11, 37], f: [5, 41], o: 1 }, { h: [43, 28], g: [50, 28], f: [56, 31], o: 1 }, { h: [23, 32], g: [16, 38], f: [9, 43] }, { h: [46, 28], g: [53, 30], f: [59, 34] }]
        : k === 2 ? [{ h: [18, 31], g: [13, 36], f: [10, 38], o: 1 }, { h: [43, 28], g: [46, 33], f: [50, 34], o: 1 }, { h: [23, 31], g: [18, 37], f: [15, 39] }, { h: [46, 28], g: [49, 34], f: [53, 35] }]
          : [{ h: [19, 33], g: [14, 39], f: [13, sol - 3], o: 1 }, { h: [44, 33], g: [48, 39], f: [49, sol - 2], o: 1 }, { h: [24, 33], g: [20, 39], f: [19, sol - 1] }, { h: [47, 33], g: [51, 39], f: [53, sol] }];
      cuisseXY = [22, fr.ry + 4]; break;
    }
    case 'reverence': {
      const fr = [{ ry: 28, fy: 29 }, { ry: 27, fy: 32 }, { ry: 25, fy: 35 }, { ry: 27, fy: 32 }][k % 4]; tronc = fr;
      pattes = [{ h: [19, fr.ry + 4], g: [17, 38], f: [17, sol], o: 1 }, { h: [44, fr.fy + 4], g: [47, 41], f: [50, sol], o: 1 }, { h: [24, fr.ry + 4], g: [27, 38], f: [26, sol] }, { h: [47, fr.fy + 4], g: [52, 41], f: [54, sol] }];
      cuisseXY = [22, fr.ry + 5]; break;
    }
    default: pattes = debout();
  }
  for (const p of pattes) { p.h = [p.h[0], p.h[1] + dy]; p.g = [p.g[0], p.g[1] + (p.f[1] >= sol - 1 ? 0 : dy)]; if (p.libre) continue; if (p.f[1] >= sol - 1) p.f = [p.f[0], sol]; else p.f = [p.f[0], p.f[1] + dy]; }
  for (const p of pattes.filter((x) => x.o)) patte(t, p.h, p.g, p.f, { ombre: true, largeur: p.plat ? 6 : 5 });
  tronc = { ry: tronc.ry + dy, fy: tronc.fy + dy, assis: tronc.assis };
  if (tronc.assis) {
    partie(t, (m) => m.poly([[10, 46], [10, 38], [16, 28], [28, 20], [42, 12], [50, 14], [52, 26], [48, 38], [48, 46]], 1), FOURRURE, { pente: 0 });
    partie(t, (m) => m.ell(46, 26, 5, 9, 1), VENTRE, { seuils: [0.05, 0.2, 0.62] });
  } else torse(t, tronc.ry, tronc.fy);
  cuisse(t, cuisseXY[0], cuisseXY[1] + dy, pose === 'assis' ? 10 : 8, pose === 'assis' ? 9 : 8.5);
  for (const p of pattes.filter((x) => !x.o && !x.libre)) patte(t, p.h, p.g, p.f, { largeur: p.plat ? 6 : 5 });
  // cou (la tête et le col sont posés par-dessus, dans l'image finale)
  const cou = tronc.assis ? [46, 14] : [46, tronc.fy - 9];
  const jx = cou[0] + 2, jy = cou[1];
  partie(t, (m) => m.poly([[jx - 9, jy + 14], [jx - 5, jy + 2], [jx + 4, jy + 1], [jx + 6, jy + 14]], 1), FOURRURE, { pente: 0.1 });
  for (const p of pattes.filter((x) => x.libre)) patte(t, p.h, p.g, p.f, { libre: true });
  t.contour(P.ligne);
  const avance = pose === 'reverence' ? [0, 1, 3, 1][k % 4] : 0;
  void img;
  return { t, jx, jy, tete: { x: (miroirTete ? jx - 24 : jx - 12) + avance, y: jy - 27 } };
}

/** Une image complète de la pose : queue, corps, tête, col, dans une toile de FW × FH. */
function image(pose, img) {
  const { k = 0, s = 0, yeux = 'ouvert', oreilles = 'haut', bouche = 'ferme', levee = 0 } = img;
  const par = pose === 'reverence' ? { yeux: k ? 'clos' : 'ouvert', oreilles: k === 2 ? 'bas' : 'haut', bouche }
    : pose === 'saut' ? { yeux: k === 0 ? 'ouvert' : 'joie', oreilles, bouche: 'ouverte' } : { yeux, oreilles, bouche };
  const out = new Toile(FW, FH, []), dy = DY - levee;
  out.coller(queue(pose, k, s), 0, dy);
  const c = corps(pose, k, img);
  out.coller(c.t, OX, dy);
  out.coller(tete(par), c.tete.x + OX, c.tete.y + dy);
  col(out, [c.jx + 2 + OX, c.jy + 9 + dy]);
  return out;
}

const cache = new Map();
/**
 * Kitsune en pied : un groupe SVG décoratif de FW × FH unités ; `.rp-f` : une image par groupe, une seule visible à la fois
 * (la première sans animation ; avec animation, tuto-scenes.css bascule la visibilité).
 * @param {typeof POSES_PIED[number]} pose
 */
export function renardPied(pose = 'debout') {
  const p = POSES_PIED.includes(pose) ? pose : 'debout';
  if (!cache.has(p)) cache.set(p, CYCLES[p].images.map((img) => image(p, img)));
  return el('g', { class: `rp rp-${p}`, 'data-images': IMAGES[p] }, ...cache.get(p).map((t, i) => el('g', { class: `rp-f rp-f${i}` }, ...t.chemins())));
}
/** Toile d'une image (tests, aperçus). */
export const teteSeule = tete;
export const imagePied = (pose, i) => image(pose, CYCLES[pose].images[i]);

/** Pourcentage lisible (4 décimales au plus). */
const pct = (v) => `${+(v * 100).toFixed(4)}%`;
/** Feuille de style des cycles : pour chaque image, la visibilité par pas ; les images d'une même pose se complètent exactement. */
export function cssCycles() {
  const out = [];
  for (const p of POSES_PIED) {
    const { images, seq, pas } = CYCLES[p], n = seq.length;
    images.forEach((_, i) => {
      const jalons = []; let etat = null;
      seq.forEach((v, j) => { const e = v === i; if (e !== etat) { jalons.push(`${pct(j / n)} { visibility: ${e ? 'visible' : 'hidden'}; }`); etat = e; } });
      out.push(`@keyframes rp-${p}-${i} { ${jalons.join(' ')} }`);
    });
    out.push(`.rp-${p} .rp-f { animation-duration: ${+(pas * n).toFixed(3)}s; animation-timing-function: step-end; animation-iteration-count: infinite; }`);
    out.push(images.map((_, i) => `.rp-${p} .rp-f${i} { animation-name: rp-${p}-${i}; }`).join(' '));
  }
  return out.join('\n');
}
export { Toile };

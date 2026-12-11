// KOTONOHA · art partagé : Kitsune en pied, en pixel art détaillé (renard roux : corps allongé, quatre pattes à chaussettes sombres,
// longue queue touffue au bout crème, museau fin, oreilles dressées au revers sombre, joues et poitrail crème, fourrure à quatre tons).
// Il garde les signes du Kitsune du site (art/renard.js) : flamme et traits garance sur le front et les joues, col indigo au motif de
// vagues (seigaiha) aux tons crème. Tout est peint par code sur des toiles de pixels (art/toile.js) : aucune image. Chaque pose est
// une « feuille de dessins » (images côte à côte) que les feuilles de style font défiler par pas (tuto-scenes.css).
import { Toile, el } from './toile.js';

export const FW = 80, FH = 48;
/** Hauteur de l'arrière du tronc de chaque image (la queue s'y accroche). */
const RY = { saut: [32, 28, 26, 29], reverence: [28, 27, 25, 27] };
export const POSES_PIED = Object.freeze(['marche', 'debout', 'montre', 'assis', 'saut', 'reverence', 'retour']);
/** Nombre d'images du corps et de la queue de chaque pose. */
export const IMAGES = Object.freeze({ marche: 4, debout: 3, montre: 3, assis: 3, saut: 4, reverence: 4, retour: 3 });
export const IMAGES_QUEUE = Object.freeze({ marche: 3, debout: 3, montre: 3, assis: 3, saut: 4, reverence: 4, retour: 3 });

const P = {
  ligne: '#34160F', roux0: '#FFB75E', roux1: '#F28E34', roux2: '#D9621F', roux3: '#A8421A',
  cre0: '#FFF8E8', cre1: '#FFEFD2', cre2: '#E8CBA2', cre3: '#C8A07A',
  soc0: '#4A322E', soc1: '#2F2022', soc2: '#1D1416', dos: '#8E3416',
  nez: '#1B1213', gar: '#A3302A', gar1: '#C44A3F', ind0: '#3E5698', ind1: '#2A3B70', ind2: '#1C2850', blanc: '#FFFFFF',
};
const ROUX = [P.roux0, P.roux1, P.roux2, P.roux3], CREME = [P.cre0, P.cre1, P.cre2, P.cre3], SOCK = [P.soc0, P.soc0, P.soc1, P.soc2];
const ROUX_OMBRE = [P.roux1, P.roux2, P.roux3, P.dos], SOCK_OMBRE = [P.soc1, P.soc1, P.soc2, P.soc2];
const SEUILS = [0.12, 0.38, 0.72];

/** Peint une partie : la forme est dessinée sur un masque, puis colorée en quatre tons selon la hauteur, avec tramage aux limites. */
function partie(t, dessiner, ramp, { ymin = -1, xmin = -1, garde = null, rim = null, seuils = SEUILS, pente = 0.1 } = {}) {
  const m = new Toile(t.w, t.h, ['#000']); dessiner(m, 1);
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
    t.px(x, y, c);
  }
}

/** Membre épais : segments à largeur variable (points [x, y, largeur]). */
function membre(m, pts) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, aw] = pts[i], [bx, by, bw] = pts[i + 1], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
    m.poly([[ax + nx * aw / 2, ay + ny * aw / 2], [bx + nx * bw / 2, by + ny * bw / 2], [bx - nx * bw / 2, by - ny * bw / 2], [ax - nx * aw / 2, ay - ny * aw / 2]], 1);
    m.disc(bx, by, bw / 2, 1);
  }
}

/** Une patte : cuisse ou épaule, genou, pied à chaussette sombre et petit coussinet. */
function patte(t, [hx, hy], [kx, ky], [fx, fy], { ombre = false, largeur = 5, sens = 1, libre = false } = {}) {
  const pts = [[hx, hy, largeur + 1], [kx, ky, largeur - 1], [fx, fy - 1, largeur - 1.5]];
  partie(t, (m) => membre(m, pts), ombre ? ROUX_OMBRE : ROUX, { pente: 0.2 });
  partie(t, (m) => { membre(m, pts); m.ell(fx + sens * 1.5, fy - 1.2, 3.6, 2.1, 1); }, ombre ? SOCK_OMBRE : SOCK, { garde: libre ? (x, y) => Math.hypot(x - fx, y - fy) < 6.5 : (x, y) => y >= Math.round(fy - 6.5), seuils: [0.05, 0.3, 0.8] });
}

/** Corps sans la tête : dos, flancs, poitrail crème, cuisse. `ry` et `fy` : hauteurs de l'arrière et de l'avant du tronc. */
function torse(t, ry, fy, { haut = 0 } = {}) {
  const my = (ry + fy) / 2;
  partie(t, (m) => m.poly([[11, ry - 1], [17, ry - 7 + haut * 0.3], [29, my - 9], [41, fy - 9 + haut * 0.4], [50, fy - 5], [51, fy + 3], [46, fy + 9], [34, my + 8], [21, ry + 7], [12, ry + 4]], 1), ROUX, { pente: 0 });
  // ventre et poitrail crème
  partie(t, (m) => { m.poly([[24, my + 5], [38, my + 6], [47, fy + 6], [44, fy + 9], [32, my + 8], [23, ry + 7]], 1); m.ell(46, fy + 1, 5, 8, 1); }, CREME, { seuils: [0.05, 0.2, 0.62] });
  // arc des côtes et reflet du dos : quelques pixels clairs
  for (let x = 20; x < 42; x += 2) t.px(x, Math.round(ry + (fy - ry) * (x - 11) / 40 - 8 + 1 + (x % 4 ? 0 : 0)), P.roux0);
}

/** Cuisse arrière plus claire, par-dessus le flanc. */
function cuisse(t, cx, cy, rx = 8, ry = 8.5) { partie(t, (m) => m.ell(cx, cy, rx, ry, 1), ROUX, { seuils: [0.2, 0.46, 0.8], pente: 0.05 }); partie(t, (m) => { m.ell(cx, cy, rx, ry, 1); }, ROUX, { rim: [-1, 0, P.roux3], seuils: [0.2, 0.46, 0.8], pente: 0.05 }); }

/** La queue : courbe épaisse à bouts crème, trois images (balancement). */
function queue(pose, k) {
  const t = new Toile(FW, FH, []);
  const synchro = pose === 'saut' || pose === 'reverence';
  const swing = synchro ? 0 : [-1, 0, 1][k] ?? 0, ry = (RY[pose]?.[k] ?? 29);
  const bases = { marche: [13, ry - 3, 1, ry - 8 + swing * 3], debout: [12, ry - 1, 0, ry + 8 + swing * 3], montre: [12, ry - 1, 0, ry + 8 + swing * 3], retour: [12, ry - 1, 0, ry + 6 + swing * 3],
    assis: [14, 41, 11, 46], saut: [11, ry - 2, 0, ry - 7], reverence: [11, ry - 1, 0, ry - 1 + (k % 2 ? 4 : 0)] };
  const [bx, by, tx, ty] = bases[pose] ?? bases.debout;
  // point de contrôle : la queue part vers l'arrière et se relève
  const cx = pose === 'assis' ? 3 : Math.min(bx, tx) - 7, cy = pose === 'assis' ? 44 : Math.max(by, ty) + 2 + swing * 2;
  const pts = []; const N = 26;
  for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([v * v * bx + 2 * v * u * cx + u * u * tx, v * v * by + 2 * v * u * cy + u * u * ty, u]); }
  const largeur = (u) => 3.4 + 8 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.05)) ** 0.8 * (1 - 0.35 * u);
  partie(t, (m) => { for (const [x, y, u] of pts) m.disc(x, y, largeur(u) / 2, 1); }, ROUX, { pente: 0.05, seuils: [0.15, 0.42, 0.78] });
  // bout crème : le dernier quart, limite en dents de scie
  const bout = pts.slice(Math.floor(N * 0.74));
  const m = new Toile(FW, FH, ['#000']);
  for (const [x, y, u] of bout) m.disc(x, y, largeur(u) / 2 + 0.2, 1);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (m.p[y * FW + x] && t.get(x, y)) t.px(x, y, P.cre1);
  for (const [x, y] of bout) { const a = Math.round(x), b = Math.round(y - 2); if (t.get(a, b) === t.c(P.cre1)) t.px(a, b, P.cre0); }
  // limite crème / roux : deux pixels de tramage
  const [lx, ly] = bout[0]; for (let d = -4; d <= 4; d++) { const x = Math.round(lx + (pose === 'assis' ? d : 0)), y = Math.round(ly + (pose === 'assis' ? 0 : d)); if (t.get(x, y) === t.c(P.roux2) && (d & 1)) t.px(x, y, P.cre2); }
  t.contour(P.ligne);
  return t;
}

/** La tête, tournée vers la droite (30 × 28). `yeux` : ouvert, clos, joie ; `bouche` : ferme, ouverte ; `oreilles` : haut, tilt, bas. */
function tete({ yeux = 'ouvert', bouche = 'ferme', oreilles = 'haut' } = {}) {
  const t = new Toile(30, 28, []);
  const lointaine = oreilles === 'bas' ? [[5, 12], [0, 8], [10, 10]] : [[4, 11], [3, 3], [11, 9]];
  partie(t, (m) => m.poly(lointaine, 1), [P.roux3, P.roux3, P.dos, P.dos], { seuils: [0.1, 0.3, 0.6] });
  partie(t, (m) => m.ell(12, 16, 9.2, 8, 1), ROUX, { pente: 0.1 });
  partie(t, (m) => m.poly([[15, 11], [28.5, 16], [28.5, 18.8], [14, 20.5]], 1), ROUX, { seuils: [0.2, 0.5, 0.85], pente: 0 });
  partie(t, (m) => { m.poly([[3, 17], [13, 18], [17.5, 25], [10, 27.5], [3, 22]], 1); m.poly([[13, 19], [28.5, 18.8], [25.5, 22.5], [14, 24.5]], 1); }, CREME, { seuils: [0.04, 0.3, 0.7] });
  // oreille proche : revers sombre, creux crème
  const proche = oreilles === 'tilt' ? [[10, 10], [5, 3], [18, 9]] : oreilles === 'bas' ? [[10, 11], [3, 10], [17, 10]] : [[10, 10], [11, 0.5], [19, 9]];
  partie(t, (m) => m.poly(proche, 1), [P.soc0, P.soc1, P.soc1, P.soc2], { seuils: [0.1, 0.45, 0.8], pente: 0 });
  const creux = oreilles === 'tilt' ? [[11, 9], [8, 5.2], [16, 9]] : oreilles === 'bas' ? [[11, 10.5], [6, 10.5], [15, 10.5]] : [[12, 9], [12.3, 4], [16.5, 8.8]];
  t.poly(creux, P.cre1); t.px(Math.round(creux[1][0]), Math.round(creux[1][1]), P.cre2);
  // flamme et traits garance du Kitsune
  t.poly([[12, 7.5], [14.2, 7.5], [16.4, 12.6], [13, 12]], P.gar); t.px(14, 8, P.gar1);
  t.ligne(4, 20, 10, 21, P.gar); t.ligne(4, 23, 9, 24, P.gar); t.px(5, 20, P.gar1);
  // nez et bouche
  t.rect(26, 15, 3, 3, P.nez); t.px(26, 15, P.soc0); t.px(27, 15, P.soc0);
  if (bouche === 'ouverte') { t.poly([[26, 19.2], [17, 20.6], [19, 26], [25, 23]], P.dos); t.poly([[24, 20.5], [19.5, 21.4], [20.5, 24.4], [24, 22.8]], P.gar1); t.ligne(26, 19, 17, 21, P.nez); }
  else t.ligne(26, 19, 17, 21, P.nez);
  // œil
  if (yeux === 'ouvert') { t.rect(17, 14, 3, 3, P.nez); t.px(17, 14, P.nez); t.px(20, 13, P.nez); t.px(21, 12, P.nez); t.px(16, 13, P.nez); t.px(18, 14, P.blanc); t.px(19, 16, P.soc0); t.px(15, 12, P.roux3); }
  else if (yeux === 'clos') { t.ligne(16, 15, 21, 14, P.nez); t.px(21, 13, P.nez); }
  else { t.ligne(16, 16, 18, 13, P.nez); t.ligne(18, 13, 21, 16, P.nez); t.px(17, 14, P.nez); }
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
    t.px(x, y, d > 2.6 && d < 3.7 ? P.cre1 : d > 1.2 && d < 2.1 ? P.ind0 : P.ind1);
  }
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (m.p[y * t.w + x] && (!m.get(x, y + 1) || !m.get(x, y - 1))) t.px(x, y, P.ind2);
}

/** Dessin d'une image du corps. */
function corps(pose, k) {
  const t = new Toile(FW, FH, []);
  const sol = FH - 2;                                   // dessous des pattes
  const L = (x, y) => [x, y];
  let tronc = { ry: 29, fy: 29 }, tetePar = { yeux: 'ouvert', bouche: 'ferme', oreilles: 'haut' }, miroirTete = false, dy = 0;
  // pattes : [arrière lointaine, avant lointaine, arrière proche, avant proche] = hanche, genou, pied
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
        { hl: -5, fl: 4, hn: 4, fn: -5, hy: [0, -1, 0, 0], dy: 0 },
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
    case 'debout': pattes = debout(); if (k === 1) tetePar.oreilles = 'tilt'; if (k === 2) tetePar.yeux = 'clos'; break;
    case 'montre': {
      pattes = debout(); pattes[3] = { h: [47, 33], g: [57, 37], f: [67, 33], libre: 1 };   // patte avant tendue : « regardez ça »
      if (k === 1) tetePar.oreilles = 'tilt'; if (k === 2) tetePar.yeux = 'clos'; tetePar.bouche = 'ouverte'; break;
    }
    case 'retour': {
      pattes = debout({ fn: 1 }); miroirTete = true; if (k === 1) tetePar.oreilles = 'tilt'; if (k === 2) tetePar.yeux = 'clos'; tetePar.bouche = 'ouverte'; break;
    }
    case 'assis': {
      tronc = { ry: 38, fy: 26, assis: true }; if (k === 1) tetePar.oreilles = 'tilt'; if (k === 2) tetePar.yeux = 'clos'; tetePar.bouche = k === 1 ? 'ouverte' : 'ferme';
      pattes = [{ h: [20, 44], g: [26, 45], f: [30, sol], o: 1, plat: 1 }, { h: [44, 30], g: [43, 38], f: [42, sol], o: 1 }, { h: [24, 44], g: [30, 45], f: [34, sol], plat: 1 }, { h: [47, 30], g: [47, 38], f: [47, sol] }];
      cuisseXY = [24, 38]; break;
    }
    case 'saut': {
      const f = [{ ry: 32, fy: 33 }, { ry: 28, fy: 22 }, { ry: 26, fy: 22 }, { ry: 29, fy: 30 }][k % 4]; tronc = f; tetePar.yeux = k === 0 ? 'ouvert' : 'joie'; tetePar.bouche = 'ouverte';
      pattes = k === 0 ? [{ h: [19, 35], g: [14, 41], f: [14, sol], o: 1 }, { h: [44, 36], g: [49, 41], f: [49, sol], o: 1 }, { h: [24, 35], g: [20, 41], f: [20, sol] }, { h: [47, 36], g: [53, 41], f: [54, sol] }]
        : k === 1 ? [{ h: [18, 32], g: [11, 37], f: [5, 41], o: 1 }, { h: [43, 26], g: [50, 26], f: [56, 29], o: 1 }, { h: [23, 32], g: [16, 38], f: [9, 43] }, { h: [46, 26], g: [53, 28], f: [59, 32] }]
        : k === 2 ? [{ h: [18, 31], g: [13, 36], f: [10, 38], o: 1 }, { h: [43, 27], g: [46, 32], f: [50, 33], o: 1 }, { h: [23, 31], g: [18, 37], f: [15, 39] }, { h: [46, 27], g: [49, 33], f: [53, 34] }]
          : [{ h: [19, 33], g: [14, 39], f: [13, sol - 3], o: 1 }, { h: [44, 33], g: [48, 39], f: [49, sol - 2], o: 1 }, { h: [24, 33], g: [20, 39], f: [19, sol - 1] }, { h: [47, 33], g: [51, 39], f: [53, sol] }];
      cuisseXY = [22, f.ry + 4]; break;
    }
    case 'reverence': {
      const f = [{ ry: 28, fy: 29 }, { ry: 27, fy: 32 }, { ry: 25, fy: 35 }, { ry: 27, fy: 32 }][k % 4]; tronc = f; tetePar.yeux = k ? 'clos' : 'ouvert'; tetePar.oreilles = k === 2 ? 'bas' : 'haut';
      pattes = [{ h: [19, f.ry + 4], g: [17, 38], f: [17, sol], o: 1 }, { h: [44, f.fy + 4], g: [47, 41], f: [50, sol], o: 1 }, { h: [24, f.ry + 4], g: [27, 38], f: [26, sol] }, { h: [47, f.fy + 4], g: [52, 41], f: [54, sol] }];
      cuisseXY = [22, f.ry + 5]; break;
    }
    default: pattes = debout();
  }
  for (const p of pattes) { p.h = [p.h[0], p.h[1] + dy]; p.g = [p.g[0], p.g[1] + (p.f[1] >= sol - 1 ? 0 : dy)]; if (p.libre) continue; if (p.f[1] >= sol - 1) p.f = [p.f[0], sol]; else p.f = [p.f[0], p.f[1] + dy]; }
  // lointaines d'abord (ombrées), tronc, proches
  for (const p of pattes.filter((x) => x.o)) patte(t, p.h, p.g, p.f, { ombre: true, largeur: p.plat ? 6 : 5 });
  tronc = { ry: tronc.ry + dy, fy: tronc.fy + dy, assis: tronc.assis };
  if (tronc.assis) {
    partie(t, (m) => m.poly([[10, 46], [10, 38], [16, 28], [28, 20], [42, 12], [50, 14], [52, 26], [48, 38], [48, 46]], 1), ROUX, { pente: 0 });
    partie(t, (m) => m.ell(46, 26, 5, 9, 1), CREME, { seuils: [0.05, 0.2, 0.62] });
  } else torse(t, tronc.ry, tronc.fy);
  cuisse(t, cuisseXY[0], cuisseXY[1] + dy, pose === 'assis' ? 10 : 8, pose === 'assis' ? 9 : 8.5);
  for (const p of pattes.filter((x) => !x.o && !x.libre)) patte(t, p.h, p.g, p.f, { largeur: p.plat ? 6 : 5 });
  // cou et tête
  const cou = tronc.assis ? [46, 14] : [46, tronc.fy - 9];
  const jx = cou[0] + 2, jy = cou[1];
  partie(t, (m) => m.poly([[jx - 9, jy + 14], [jx - 5, jy + 2], [jx + 4, jy + 1], [jx + 6, jy + 14]], 1), ROUX, { pente: 0.1 });
  const h = tete(tetePar);
  const hx = (miroirTete ? jx - 21 : jx - 7) + (pose === 'reverence' ? [0, 1, 3, 1][k] : 0), hy = jy - (miroirTete ? 14 : 13);
  t.coller(h, hx, hy, miroirTete);
  col(t, [jx + 2, jy + 11]);
  for (const p of pattes.filter((x) => x.libre)) patte(t, p.h, p.g, p.f, { libre: true });
  t.contour(P.ligne);
  void L;
  return t;
}

/** Feuille de dessins d'une pose : corps (n images) et queue (3 images), côte à côte. */
function feuille(fabrique, n) {
  const f = new Toile(FW * n, FH, []);
  for (let k = 0; k < n; k++) f.coller(fabrique(k), k * FW, 0);
  return f;
}

const cache = new Map();
/**
 * Kitsune en pied : un SVG décoratif (viewBox d'une image). `.rp-queue` et `.rp-corps` sont des feuilles que le CSS fait défiler.
 * @param {typeof POSES_PIED[number]} pose
 */
export function renardPied(pose = 'debout') {
  const p = POSES_PIED.includes(pose) ? pose : 'debout';
  if (!cache.has(p)) cache.set(p, { corps: feuille((k) => corps(p, k), IMAGES[p]), queue: feuille((k) => queue(p, k), IMAGES_QUEUE[p]) });
  const { corps: c, queue: q } = cache.get(p);
  return el('svg', { viewBox: `0 0 ${FW} ${FH}`, class: `rp rp-${p}`, 'data-images': IMAGES[p], focusable: 'false', 'aria-hidden': 'true', overflow: 'hidden' },
    el('g', { class: 'rp-queue' }, ...q.chemins()), el('g', { class: 'rp-corps' }, ...c.chemins()));
}
export { Toile };

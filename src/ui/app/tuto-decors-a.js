// KOTONOHA · présentation : les décors et illustrations des scènes 1 à 5 (bonjour, but, apprendre, pratiquer, explorer).
// Chaque scène : `fond()` renvoie des calques de décor (toiles L × H, avec un facteur de parallaxe `k`) ; `plateau()` renvoie les
// illustrations de ce que le renard explique (nœuds SVG sur la grille LS × H, animées par des classes de tuto-scenes.css).
import { Toile as ToileBase, partie, alea, seuil, el, kana, L, H, CX, LS, SOL, rampe, ajuste, mix, grain, degrade, ciel, etoiles, astre, nuage, crete, neige, brume, oiseaux,
  conifere, feuillu, tronc, herbe, bambou, cerisier, erable, torii, lanterneIshi, rocher, sentier, shoji, tatami, mur, poteau, lampe, etagere, table, coussin, tasse, livre } from './tuto-peinture.js';

/** Place une toile sur le plateau : <g translate> > <g classe>. */
export const poser = (t, x, y, classe = '') => el('g', { transform: `translate(${x} ${y})` }, el('g', { class: classe || undefined }, ...t.chemins()));
/** Un texte japonais exact sur le plateau. */
export const mot = (x, y, s, taille, fill, classe = '') => kana(x, y, s, taille, fill, classe ? { class: `tuto-kana ${classe}` } : {});
/** Toile de décor : 520 de large, cœur de scène décalé de 92. */
class Toile extends ToileBase { constructor(w, h, pal) { super(w, h, pal); if (w === L) this.ox = CX; } }
const calque = (t, k, classe = '') => ({ t, k, classe });
const part = (n, graine, zone, classe, extra = '') => {
  const r = alea(graine), g = el('g', { class: 'p-air-g' });
  for (let i = 0; i < n; i++) g.append(el('rect', { class: `${classe} d${i % 8} v${i % 3}`, x: zone[0] + Math.floor(r() * zone[2]), y: zone[1] + Math.floor(r() * zone[3]), width: extra === 'feuille' ? 2 : 1, height: 1 }));
  return g;
};

// ——————————————————————————————— 1. Bonjour : orée de la forêt au petit matin ———————————————————————————————
export function fondBonjour() {
  const cielT = new Toile(L, H);
  ciel(cielT, ['#4F63B0', '#7B7FC4', '#B488BE', '#E79AA6', '#F8B99A', '#FDD9A6'], 0, 96);
  etoiles(cielT, 26, 5, 34, '#E9E4F5');
  astre(cielT, 238, 84, 10, '#FFF0B8', '#FFD8A0');
  for (const [x, y, w, g] of [[60, 28, 70, 2], [150, 20, 54, 5], [258, 40, 62, 7], [310, 18, 40, 9]]) nuage(cielT, x, y, w, rampe('#F6C4C6', 0.3, 0.1, -0.18), g);
  const far = new Toile(L, H);
  crete(far, { base: 86, amp: 10, graine: 2, ramp: rampe('#8C86BE', 0.25, 0.1, -0.18), fuji: { cx: 92, y: 36, l: 66, h: 56 } });
  neige(far, 92, 36, 52, 0.9, '#FFF3E6', '#E7C4D2');
  crete(far, { base: 96, amp: 8, graine: 5, ramp: rampe('#6F73AE', 0.2, 0.08, -0.2) });
  brume(far, 80, 106, '#F6D4CF', 4, 0.8);
  const loin = new Toile(L, H);
  loin.rect(0, 100, L, 44, '#52639E'); crete(loin, { base: 100, amp: 4, graine: 8, ramp: rampe('#52639E', 0.2, 0.06, -0.2) });
  const r = alea(11);
  for (let x = 6 - CX; x < L - CX; x += 8 + Math.floor(r() * 6)) conifere(loin, x, 112, 18 + Math.floor(r() * 12), rampe('#4A5F96', 0.16, 0.06, -0.2), '#31406a');
  torii(loin, 238, 108, 30, 26, '#B9503F', '#3a2a3e');
  brume(loin, 100, 122, '#EBB9BE', 8, 0.7);
  const mid = new Toile(L, H);
  for (let x = -4 - CX; x < L - CX; x += 18 + Math.floor(r() * 12)) { const h = 40 + Math.floor(r() * 20); conifere(mid, x, 128, h, rampe('#2B5A57', 0.28, 0.1, -0.25), '#2a1a16'); }
  brume(mid, 108, 134, '#F0C9C2', 12, 0.5);
  const sol = new Toile(L, H);
  herbe(sol, 120, H, rampe('#4E8A4A', 0.3, 0.12, -0.28), 3, { fleurs: ['#F6E8A8', '#FFFFFF', '#F2B8C6'] });
  sentier(sol, 214, 118, 18, 120, H, rampe('#D8B07A', 0.25, 0.1, -0.25), 1);
  for (const [x, y, rx] of [[40, 130, 7], [300, 134, 8], [120, 138, 5]]) rocher(sol, x, y, rx, rx * 0.55, rampe('#8B8FA0'));
  const avant = new Toile(L, H);
  tronc(avant, 14 - CX, 0, 144, 22, rampe('#7a5238', 0.3, 0.12, -0.32), -3); tronc(avant, 322 + CX, 0, 144, 24, rampe('#765036', 0.3, 0.12, -0.32), 3);
  for (const [x, y, rr] of [[8 - CX, 14, 24], [34 - CX, 4, 18], [326 + CX, 10, 24], [304 + CX, 2, 18]]) feuillu(avant, x, y, rr, rampe('#2E6A4E', 0.3, 0.1, -0.3), x);
  herbe(avant, 134, H, rampe('#3E7A42', 0.3, 0.12, -0.3), 5, { densite: 1.6 });
  return [calque(cielT, 0.02), calque(far, 0.07), calque(loin, 0.16), calque(mid, 0.34), calque(sol, 0.62), calque(avant, 1)];
}
export function plateauBonjour() {
  // panneau de bois à l'entrée : « 言の葉 », deux poteaux, une petite lanterne de pierre
  const t = new Toile(60, 60);
  poteau(t, 6, 14, 58, 5, '#6a4528'); poteau(t, 49, 14, 58, 5, '#6a4528');
  partie(t, (m) => m.rect(2, 4, 56, 24, 1), rampe('#A9763F', 0.28, 0.1, -0.3), { pente: 0.15, seuils: [0.12, 0.4, 0.78] });
  t.cadre(2, 4, 56, 24, '#3a2414'); t.rect(4, 6, 52, 1, '#C79860');
  const l = new Toile(40, 40); lanterneIshi(l, 20, 38, 30, '#FFE9A8');
  return [poser(t, 118, 80), mot(148, 22 + 80, '言の葉', 14, '#2a1a10'), poser(l, 80, 98, 'a-lueur')];
}

// ——————————————————————————————— 2. Le but : l'arbre aux feuilles-mots ———————————————————————————————
export function fondBut() {
  const cielT = new Toile(L, H);
  ciel(cielT, ['#4C97D8', '#6FB4E6', '#96CBF0', '#BEE0F5', '#E4F3F6', '#F7F2D8'], 0, 100);
  for (const [x, y, w, g] of [[50, 22, 60, 1], [170, 32, 46, 3], [280, 16, 52, 6]]) nuage(cielT, x, y, w, rampe('#FFFFFF', 0, 0, -0.1).map((c, i) => i === 3 ? '#C5DAF0' : c), g);
  astre(cielT, 40, 58, 9, '#FFF3A0', '#FFF6C8');
  const far = new Toile(L, H);
  crete(far, { base: 90, amp: 14, graine: 3, ramp: rampe('#7DB0B8', 0.25, 0.1, -0.2) });
  crete(far, { base: 100, amp: 10, graine: 7, ramp: rampe('#5C9A7C', 0.25, 0.1, -0.22) });
  brume(far, 94, 112, '#EAF5E6', 2, 0.55);
  const mid = new Toile(L, H);
  const r = alea(21);
  for (let x = 4 - CX; x < L - CX; x += 14 + Math.floor(r() * 10)) if (Math.abs(x - 214) > 60) feuillu(mid, x, 106 + Math.floor(r() * 6), 12 + Math.floor(r() * 7), rampe('#3E8A52', 0.3, 0.1, -0.28), x);
  const sol = new Toile(L, H);
  herbe(sol, 112, H, rampe('#5CA050', 0.32, 0.12, -0.28), 6, { fleurs: ['#FFFFFF', '#FFE27A', '#F4A8C0'], densite: 1.3 });
  // le grand arbre : tronc noueux, ramure immense, feuilles de toutes tailles
  const arbre = new Toile(L, H);
  tronc(arbre, 214, 66, 126, 26, rampe('#6a4128'), 2);
  arbre.poly([[196, 126], [186, 134], [200, 130]], '#4a2c1c'); arbre.poly([[232, 126], [244, 134], [226, 130]], '#4a2c1c');
  arbre.ligne(204, 82, 160, 58, '#5a3622', 5); arbre.ligne(226, 80, 268, 54, '#5a3622', 5); arbre.ligne(214, 74, 214, 42, '#5a3622', 4);
  const fl = rampe('#3F9A4E', 0.34, 0.12, -0.3), fl2 = rampe('#6FBA4A', 0.3, 0.1, -0.26);
  for (const [x, y, rr, c] of [[214, 38, 36, fl], [170, 58, 30, fl2], [262, 56, 32, fl2], [142, 74, 20, fl], [288, 74, 20, fl], [192, 68, 26, fl], [240, 70, 26, fl2], [214, 64, 24, fl]]) feuillu(arbre, x, y, rr, c, x + y);
  const rr = alea(33); // quelques feuilles dorées dans la ramure
  for (let i = 0; i < 40; i++) { const x = 140 + Math.floor(rr() * 150), y = 8 + Math.floor(rr() * 78); if (arbre.get(x, y)) { arbre.rect(x, y, 3, 2, '#F2D45A'); arbre.px(x + 1, y - 1, '#FFF0A0'); } }
  return [calque(cielT, 0.02), calque(far, 0.08), calque(mid, 0.25), calque(sol, 0.5), calque(arbre, 0.72)];
}
export function plateauBut() {
  const out = [];
  const mots = ['あ', 'か', 'の', '言', '葉'];
  const teintes = ['#7FCB4F', '#E8B13A', '#E07A3A', '#9AD05A', '#D8A030'];
  mots.forEach((m, i) => {
    const t = new Toile(20, 14);
    partie(t, (g) => g.ell(10, 7, 9, 6, 1), rampe(teintes[i], 0.3, 0.1, -0.25), { pente: 0.4 }); t.ligne(1, 7, 18, 7, ajuste(teintes[i], -0.35));
    out.push(el('g', { transform: `translate(${96 + i * 17} ${-8 - (i % 2) * 6})` }, el('g', { class: `chute c${i + 1}` }, el('g', {}, ...t.chemins()), mot(10, 11, m, 9, '#2a1a10'))));
  });
  return out;
}

// ——————————————————————————————— 3 et 4. Salles d'étude ———————————————————————————————
export function salle({ soir = false, mur: cm = '#D9C7A0', shojis = true, objets = [] }) {
  const fond = new Toile(L, H);
  mur(fond, 0, 96, soir ? '#B89A78' : cm);
  if (shojis) { shoji(fond, 20, 14, 96, 76, { lumiere: soir ? '#F5C27A' : '#FFF6D8', papier: soir ? '#E8C894' : '#FBF1D6', ombre: soir ? '#C79A62' : '#E7D6AE', cols: 3, rangs: 5 }); }
  for (const o of objets) o(fond);
  tatami(fond, 96, soir ? rampe('#9A9348', 0.2, 0.06, -0.25) : rampe('#B9B55E', 0.2, 0.08, -0.22));
  return fond;
}
export function fondApprendre() {
  const fond = salle({ objets: [
    (t) => { shoji(t, 20, 14, 96, 76, { cols: 3, rangs: 5 }); },
    (t) => { // bambous derrière le papier (silhouettes en ombre chinoise)
      for (const x of [34, 58, 90]) { for (let y = 16; y < 88; y++) { if (t.get(x + 1, y)) { t.px(x + 1, y, '#BFC79A'); t.px(x + 2, y, '#BFC79A'); } if ((y - 16) % 14 === 0) t.rect(x, y, 4, 1, '#9AA66E'); } }
    },
    (t) => { // kakejiku (rouleau suspendu) : « 言 »
      t.rect(238, 12, 34, 62, '#8a1f1c'); t.rect(241, 18, 28, 48, '#F4EAD0'); t.rect(236, 10, 38, 3, '#3a2414'); t.rect(236, 72, 38, 3, '#3a2414'); t.rect(254, 6, 2, 4, '#3a2414');
    },
    (t) => etagere(t, 290, 26, 40, 62),
    (t) => { t.rect(160, 40, 28, 40, '#6a4528'); t.rect(162, 42, 24, 36, '#F4EAD0'); t.rect(166, 48, 16, 1, '#3a2a1a'); t.rect(166, 54, 12, 1, '#3a2a1a'); },
  ] });
  coussin(fond, 90, 122, 28, '#A3302A'); coussin(fond, 262, 126, 30, '#2E4F7A');
  // ikebana dans une vase
  fond.rect(206, 100, 12, 20, '#2E4F7A'); fond.rect(207, 100, 10, 2, '#6C8CC0'); fond.rect(210, 78, 1, 24, '#3F7A3C'); fond.ligne(210, 80, 202, 70, '#3F7A3C'); feuillu(fond, 201, 68, 5, rampe('#F2A8C0', 0.4, 0.14, -0.2), 5);
  const mid = new Toile(L, H);
  lampe(mid, 316, 62, { halo: '#FFE9A8' });
  return [calque(fond, 0.2), calque(mid, 0.5)];
}
export function plateauApprendre() {
  const out = [];
  const t = new Toile(120, 30);
  table(t, 4, 0, 112, 24, '#7a4e2e');
  // livre ouvert (kana)
  const lv = new Toile(46, 24);
  partie(lv, (m) => m.poly([[1, 22], [23, 18], [23, 2], [1, 5]], 1), rampe('#F6EBD0', 0.1, 0.02, -0.14), { pente: 0.2 });
  partie(lv, (m) => m.poly([[45, 22], [23, 18], [23, 2], [45, 5]], 1), rampe('#F6EBD0', 0.1, 0.02, -0.14), { pente: 0.2 });
  lv.rect(22, 2, 2, 17, '#8a6a4a'); lv.cadre(0, 3, 1, 19, '#6a3a24'); lv.ligne(1, 22, 23, 19, '#6a3a24'); lv.ligne(45, 22, 23, 19, '#6a3a24');
  for (let k = 0; k < 4; k++) { lv.ligne(4, 7 + k * 3, 19, 5 + k * 3, '#6d6049'); lv.ligne(27, 5 + k * 3, 42, 7 + k * 3, '#6d6049'); }
  out.push(poser(t, 74, 116), poser(lv, 84, 94));
  out.push(mot(96, 104, 'あ', 10, '#A3302A'), mot(118, 105, 'か', 10, '#2E4F7A'));
  // feuille de papier avec 日 tracé trait par trait, pinceau
  const p = new Toile(36, 40);
  p.rect(0, 0, 36, 40, '#F8F1DA'); p.cadre(0, 0, 36, 40, '#C8B58A'); p.rect(0, 38, 36, 2, '#B9A476');
  out.push(poser(p, 132, 76));
  const traits = [[[10, 8], [10, 30]], [[10, 8], [26, 8], [26, 30]], [[10, 19], [26, 19]], [[10, 30], [26, 30]]];
  traits.forEach((pts, i) => { const s = new Toile(36, 40); for (let k = 0; k + 1 < pts.length; k++) s.ligne(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], '#1d1418', 3); out.push(el('g', { transform: 'translate(132 76)' }, el('g', { class: `seq q${i}` }, ...s.chemins()))); });
  const br = new Toile(10, 40); br.rect(4, 0, 3, 28, '#6a4528'); br.rect(3, 26, 5, 4, '#2a2024'); br.px(5, 31, '#2a2024'); br.rect(4, 0, 1, 28, '#8a6038');
  out.push(el('g', { class: 'pinceau' }, el('g', { transform: 'translate(132 50)' }, el('g', {}, ...br.chemins()))));
  // cartes de vocabulaire en éventail
  for (const [i, [x, y, s, c]] of [[0, [160, 100, 'あ', '#F7F0E0']], [1, [168, 96, '日本', '#FFF8E6']], [2, [176, 98, '言', '#F7F0E0']]]) {
    const cdt = new Toile(24, 30); cdt.rect(0, 0, 24, 30, c); cdt.cadre(0, 0, 24, 30, '#A3302A'); cdt.rect(2, 2, 20, 1, '#A3302A');
    out.push(el('g', { transform: `translate(${x - 4} ${y - 12})` }, el('g', { class: `carte k${i}` }, ...cdt.chemins(), mot(12, 22, s, s.length > 1 ? 9 : 14, '#2a1a10'))));
  }
  // casque d'écoute et ondes
  const cq = new Toile(32, 30);
  cq.courbe(5, 16, 16, -6, 27, 16, '#2a2630', 2); cq.rect(2, 14, 6, 10, '#A3302A'); cq.rect(24, 14, 6, 10, '#A3302A'); cq.rect(3, 15, 1, 8, '#E86A5A'); cq.rect(25, 15, 1, 8, '#E86A5A'); cq.cadre(2, 14, 6, 10, '#2a2630'); cq.cadre(24, 14, 6, 10, '#2a2630');
  out.push(poser(cq, 140, 30, 'a-flotte'));
  for (let i = 0; i < 3; i++) { const o = new Toile(14, 14); o.courbe(2, 2, 8 + i * 2, 7, 2, 12, '#6C8CC0', 1); out.push(el('g', { transform: `translate(${176 + i * 5} ${36})` }, el('g', { class: `onde o${i}` }, ...o.chemins()))); }
  return out;
}

export function fondPratiquer() {
  const fond = salle({ soir: true, objets: [
    (t) => shoji(t, 120, 16, 70, 70, { lumiere: '#F5C27A', papier: '#E8C894', ombre: '#C79A62', cols: 2, rangs: 4 }),
    (t) => { t.rect(24, 16, 82, 56, '#5a3a24'); t.rect(27, 19, 76, 50, '#2f4a3a'); for (let i = 0; i < 5; i++) t.rect(32, 26 + i * 8, 40 - i * 3, 1, '#d8d4bc'); },   // tableau noir (ardoise)
    (t) => { t.rect(236, 16, 42, 42, '#F4EAD0'); t.cadre(236, 16, 42, 42, '#6a4528'); t.disc(257, 37, 15, '#FFF8E6'); t.ligne(257, 37, 257, 26, '#2a1a10'); t.ligne(257, 37, 265, 41, '#A3302A'); for (let a = 0; a < 12; a++) { const r = a * Math.PI / 6; t.px(257 + Math.round(Math.sin(r) * 13), 37 - Math.round(Math.cos(r) * 13), '#2a1a10'); } },  // horloge
    (t) => etagere(t, 294, 30, 38, 56),
  ] });
  coussin(fond, 60, 124, 30, '#2E4F7A');
  const mid = new Toile(L, H);
  lampe(mid, 214, 52, { halo: '#FFC866' });
  return [calque(fond, 0.2), calque(mid, 0.5)];
}
export function plateauPratiquer() {
  const out = [];
  // petit calendrier (intervalles) : cases du mois, fiches qui reviennent à J+1, J+3, J+7, J+14
  const cal = new Toile(52, 46);
  cal.rect(0, 0, 52, 46, '#FBF4E2'); cal.cadre(0, 0, 52, 46, '#6a4528'); cal.rect(1, 1, 50, 8, '#A3302A');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cal.cadre(3 + c * 8, 12 + r * 8, 7, 7, '#D8C9A4');
  out.push(poser(cal, 90, 10));
  [[0, 0], [1, 0], [3, 0], [1, 1], [0, 3]].forEach(([c, r], i) => {
    const fi = new Toile(7, 7); fi.rect(0, 0, 7, 7, '#FFE9A8'); fi.cadre(0, 0, 7, 7, '#A3302A');
    out.push(el('g', { transform: `translate(${90 + 3 + [0, 8, 24, 32, 16][i] } ${10 + 12 + [0, 0, 0, 8, 24][i]})` }, el('g', { class: `seq q${i}` }, ...fi.chemins())));
  });
  out.push(mot(116, 18, '1・3・7', 6, '#FBF4E2'));
  // copie d'examen avec tampon rouge
  const ex = new Toile(46, 56);
  ex.rect(0, 0, 46, 56, '#FBF6E8'); ex.cadre(0, 0, 46, 56, '#C8B58A'); for (let k = 0; k < 8; k++) ex.rect(5, 8 + k * 6, 30 - (k % 3) * 4, 1, '#8a8470');
  ex.rect(5, 3, 18, 2, '#2E4F7A'); for (let k = 0; k < 3; k++) { ex.cadre(34, 8 + k * 14, 5, 5, '#2E4F7A'); }
  out.push(poser(ex, 144, 20));
  const st = new Toile(26, 26); st.disc(13, 13, 11.5, '#B3281F'); st.ell(13, 13, 8.5, 8.5, 0);
  for (let a = 0; a < 90; a++) { const r = a * Math.PI / 45; st.px(13 + Math.cos(r) * 11, 13 + Math.sin(r) * 11, '#C93B2B'); }
  st.ligne(7, 13, 11, 18, '#C93B2B', 2); st.ligne(11, 18, 20, 7, '#C93B2B', 2);
  out.push(el('g', { transform: 'translate(160 46)' }, el('g', { class: 'tampon' }, ...st.chemins())));
  // table avec carnet d'erreurs, minuteur, téléphone
  const tb = new Toile(112, 34); table(tb, 0, 8, 112, 26, '#7a4e2e'); out.push(poser(tb, 78, 104));
  const nb = new Toile(26, 18); nb.rect(0, 0, 26, 18, '#2E4F7A'); nb.rect(1, 1, 24, 16, '#F6EBD0'); nb.rect(2, 1, 1, 16, '#9aa'); for (let k = 0; k < 4; k++) nb.rect(5, 4 + k * 4, 17, 1, '#8a8470'); nb.ligne(6, 3, 12, 7, '#C0281C'); nb.ligne(12, 3, 6, 7, '#C0281C');
  out.push(poser(nb, 84, 98));
  const mn = new Toile(20, 22); partie(mn, (m) => m.disc(10, 12, 9, 1), rampe('#D8402A'), { pente: 0.3 }); mn.disc(10, 12, 6, '#FFF6E0'); mn.ligne(10, 12, 10, 8, '#2a1a10'); mn.ligne(10, 12, 13, 14, '#A3302A'); mn.rect(8, 1, 4, 2, '#2a2024'); mn.rect(4, 2, 2, 2, '#2a2024'); mn.rect(14, 2, 2, 2, '#2a2024');
  out.push(poser(mn, 118, 96, 'a-tic'));
  const tel = new Toile(18, 30); tel.rect(0, 0, 18, 30, '#2a2630'); tel.rect(1, 1, 16, 28, '#C8E4F4'); tel.rect(3, 5, 12, 12, '#fff'); tel.rect(5, 20, 8, 3, '#6C8CC0'); tel.rect(7, 27, 4, 1, '#888');
  out.push(poser(tel, 154, 82));
  // nuage barré (hors connexion)
  const nu = new Toile(30, 18); nuage(nu, 15, 14, 28, rampe('#FFFFFF', 0, 0, -0.14).map((c, i) => i === 3 ? '#B9CEE6' : c), 3); nu.ligne(4, 16, 26, 2, '#B3281F', 2);
  out.push(poser(nu, 150, 58, 'a-flotte'));
  return out;
}

// ——————————————————————————————— 5. Respirer et voyager ———————————————————————————————
export function fondExplorer() {
  const cielT = new Toile(L, H);
  ciel(cielT, ['#6AA8E0', '#8CC0EA', '#B0D6F0', '#D2E8F2', '#EEF2E0', '#F8EFD0'], 0, 100);
  nuage(cielT, 70, 26, 56, rampe('#FFFFFF', 0, 0, -0.1).map((c, i) => i === 3 ? '#C5DAF0' : c), 1); nuage(cielT, 250, 40, 44, rampe('#FFFFFF', 0, 0, -0.1).map((c, i) => i === 3 ? '#C5DAF0' : c), 4);
  const far = new Toile(L, H);
  crete(far, { base: 86, amp: 12, graine: 1, ramp: rampe('#8FA9D0', 0.25, 0.1, -0.2), fuji: { cx: 260, y: 30, l: 66, h: 58 } }); neige(far, 260, 30, 46, 0.9, '#FFFFFF', '#CBD9EE');
  crete(far, { base: 98, amp: 10, graine: 5, ramp: rampe('#6C9C84', 0.25, 0.1, -0.22) });
  brume(far, 90, 108, '#EEF6EA', 3, 0.5);
  const mid = new Toile(L, H);
  const r = alea(4);
  for (let x = 8 - CX; x < 150; x += 12 + Math.floor(r() * 8)) conifere(mid, x, 114, 22 + Math.floor(r() * 14), rampe('#3C7A52', 0.28, 0.1, -0.26));
  // petite maison de la Détente (toit de tuiles, véranda, fumée), tout à droite
  const maison = new Toile(L, H), mx = 262, my = 96;
  partie(maison, (m) => m.rect(mx, my + 8, 56, 24, 1), rampe('#E8DCC0', 0.2, 0.06, -0.2), { pente: 0.3 }); maison.rect(mx + 2, my + 10, 52, 1, '#C9B88E');
  for (let k = 0; k < 8; k++) maison.rect(mx + 5 + k * 6, my + 8, 1, 24, '#6a4528'); maison.rect(mx + 6, my + 14, 14, 18, '#F6E4A8'); maison.rect(mx + 30, my + 14, 18, 14, '#F6E4A8'); maison.cadre(mx + 30, my + 14, 18, 14, '#6a4528');
  partie(maison, (m) => m.poly([[mx - 8, my + 10], [mx + 64, my + 10], [mx + 52, my - 8], [mx + 4, my - 8]], 1), rampe('#4F5A72', 0.3, 0.1, -0.3), { pente: 0.2 });
  for (let k = 0; k < 6; k++) maison.rect(mx + 2 + k * 8, my - 6 + (k % 2) * 6, 6, 1, '#6B7794');
  maison.rect(mx + 40, my - 22, 6, 18, '#6a4528');
  const sol = new Toile(L, H);
  herbe(sol, 112, H, rampe('#6AAE56', 0.3, 0.12, -0.26), 8, { fleurs: ['#FFFFFF', '#F7D15A', '#E88FB0'] });
  sentier(sol, 160, 112, 20, 130, H, rampe('#D6B67E', 0.25, 0.1, -0.25), -1);
  const avant = new Toile(L, H); cerisier(avant, 306, 138, 84, 3); cerisier(avant, 20, 140, 70, 9);
  return [calque(cielT, 0.02), calque(far, 0.08), calque(mid, 0.2), calque(maison, 0.26), calque(sol, 0.5), calque(avant, 0.9)];
}
export function plateauExplorer() {
  const out = [];
  // la carte ancienne : parchemin qui se déroule, archipel, chemin pointillé, kamon
  const c = new Toile(116, 74);
  partie(c, (m) => m.rect(6, 4, 104, 66, 1), rampe('#E8D3A0', 0.22, 0.08, -0.26), { pente: 0.15, seuils: [0.1, 0.3, 0.75] });
  grain(c, 6, 4, 104, 66, c.pal[c.c('#E8D3A0')], '#D2B97E', 60, 2, 3);
  c.rect(0, 2, 6, 70, '#8a5a30'); c.rect(110, 2, 6, 70, '#8a5a30'); c.rect(1, 2, 2, 70, '#B58650'); c.rect(111, 2, 2, 70, '#B58650'); c.rect(0, 0, 6, 3, '#3a2414'); c.rect(110, 0, 6, 3, '#3a2414'); c.rect(0, 71, 6, 3, '#3a2414'); c.rect(110, 71, 6, 3, '#3a2414');
  const terre = rampe('#7BAA62', 0.28, 0.1, -0.24);
  partie(c, (m) => { m.poly([[70, 8], [82, 14], [86, 24], [76, 34], [68, 46], [58, 56], [48, 60], [40, 54], [46, 46], [56, 40], [60, 28], [62, 16]], 1); m.poly([[38, 62], [48, 64], [46, 68], [34, 68]], 1); m.poly([[86, 6], [94, 4], [96, 14], [90, 18]], 1); m.poly([[30, 52], [38, 50], [36, 58], [28, 58]], 1); }, terre, { pente: 0.2 });
  c.contour('#4C6E3C', { interieur: true, zone: [20, 0, 90, 74] });
  for (let i = 0; i < 4; i++) { c.px(18 + i * 4, 62, '#6C8CC0'); c.px(20 + i * 4, 64, '#6C8CC0'); }
  out.push(poser(c, 74, 22));
  const chemin = [[64, 54], [58, 46], [66, 38], [62, 28], [70, 20], [78, 14]];
  chemin.forEach(([x, y], i) => { const d = new Toile(4, 4); d.disc(2, 2, 1.5, '#B3281F'); out.push(el('g', { transform: `translate(${74 + x - 2} ${22 + y - 2})` }, el('g', { class: `seq q${i}` }, ...d.chemins()))); });
  // kamon : trois emblèmes
  const kam = (cx, cy, type) => { const k = new Toile(18, 18); k.disc(9, 9, 8, '#1d1418'); k.disc(9, 9, 6.5, '#F7F0E0'); if (type === 0) { for (let a = 0; a < 3; a++) { const r = a * 2.094 - 1.57; k.disc(9 + Math.cos(r) * 3, 9 + Math.sin(r) * 3, 2.2, '#1d1418'); } } else if (type === 1) { k.ell(9, 9, 5, 2, '#1d1418'); k.ell(9, 9, 2, 5, '#1d1418'); } else { k.cadre(5, 5, 8, 8, '#1d1418'); k.disc(9, 9, 2, '#1d1418'); } return poser(k, cx - 9, cy - 9, `k${type}`); };
  out.push(kam(150, 32, 0), kam(168, 54, 1), kam(150, 76, 2));
  // parchemin d'histoire (rouleau)
  const rl = new Toile(40, 22); rl.rect(2, 3, 34, 16, '#F4E7C4'); rl.cadre(2, 3, 34, 16, '#C8B58A'); for (let k = 0; k < 3; k++) rl.rect(6, 7 + k * 4, 26 - k * 3, 1, '#7c6a4a'); rl.rect(0, 1, 5, 20, '#8a5a30'); rl.rect(34, 1, 5, 20, '#8a5a30'); rl.rect(0, 0, 5, 1, '#3a2414'); rl.rect(34, 0, 5, 1, '#3a2414');
  out.push(poser(rl, 96, 104));
  // radio de la Détente avec notes
  const ra = new Toile(40, 26); partie(ra, (m) => m.rect(0, 4, 40, 22, 1), rampe('#B2492F'), { pente: 0.1 }); ra.rect(3, 8, 20, 14, '#2a2024'); for (let y = 10; y < 21; y += 2) ra.rect(5, y, 16, 1, '#6a5a4a'); ra.disc(31, 12, 5, '#F2E2B8'); ra.disc(31, 12, 2, '#B2492F'); ra.rect(25, 20, 12, 2, '#F2E2B8'); ra.ligne(30, 4, 38, -2, '#C0C0C0'); ra.px(38, -1, '#C0C0C0');
  out.push(poser(ra, 140, 110));
  for (let i = 0; i < 3; i++) { const n = new Toile(8, 10); n.disc(2, 8, 2, '#E8C040'); n.rect(3, 1, 1, 8, '#E8C040'); n.rect(3, 1, 4, 2, '#E8C040'); out.push(el('g', { transform: `translate(${174 + i * 6} ${96 - i * 4})` }, el('g', { class: `note n${i}` }, ...n.chemins()))); }
  return out;
}

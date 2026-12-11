// KOTONOHA · présentation : les décors et illustrations des scènes 1 à 5 (bonjour, but, apprendre, pratiquer, explorer).
// Chaque scène : `fond()` renvoie des calques de décor (toiles L × H, avec un facteur de parallaxe `k`) ; `plateau()` renvoie les
// illustrations de ce que le renard explique (nœuds SVG sur la grille LS × H, animées par des classes de tuto-scenes.css).
import { Toile as ToileBase, partie, alea, seuil, el, kana, L, H, CX, LS, SOL, rampe, ajuste, mix, grain, degrade, ciel, etoiles, astre, nuage, crete, neige, brume, oiseaux,
  conifere, feuillu, tronc, herbe, bambou, cerisier, erable, torii, lanterneIshi, rocher, sentier, shoji, tatami, mur, poteau, lampe, etagere, table, coussin, tasse, livre } from './tuto-peinture.js';

/** Toile de décor : 520 de large, cœur de scène décalé de 92. */
class Toile extends ToileBase { constructor(w, h, pal) { super(w, h, pal); if (w === L) this.ox = CX; } }
const calque = (t, k, classe = '') => ({ t, k, classe });

// ——————————————————————————————— 1. Bonjour : orée de la forêt au petit matin ———————————————————————————————
export function fondBonjour() {
  const cielT = new Toile(L, H);
  ciel(cielT, ['#4F63B0', '#7B7FC4', '#B488BE', '#E79AA6', '#F8B99A', '#FDD9A6'], 0, 96);
  etoiles(cielT, 10, 5, 30, '#E9E4F5');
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
  return [calque(cielT, 0.02), calque(far, 0.07), calque(mid, 0.34), calque(sol, 0.62), calque(avant, 1)];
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
  const fond = salle({ objets: [] });
  coussin(fond, 90, 122, 28, '#A3302A');
  return [calque(fond, 0.2)];
}

export function fondPratiquer() {
  const fond = salle({ soir: true, objets: [] });
  coussin(fond, 60, 124, 30, '#2E4F7A');
  return [calque(fond, 0.2)];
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
  return [calque(cielT, 0.02), calque(far, 0.08), calque(maison, 0.26), calque(sol, 0.5), calque(avant, 0.9)];
}

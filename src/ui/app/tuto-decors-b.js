// KOTONOHA · présentation : les décors et illustrations des scènes 6 à 15 (secrets, conseils, session, départ, rythme, confort, compte,
// règles, créateur, c'est parti). Même principe que tuto-decors-a.js : `fond()` (calques à parallaxe) et `plateau()` (illustrations).
import { Toile as ToileBase, partie, alea, seuil, el, kana, L, H, CX, rampe, ajuste, mix, grain, ciel, etoiles, astre, nuage, crete, brume, oiseaux,
  conifere, feuillu, tronc, herbe, bambou, erable, cerisier, torii, lanterneIshi, rocher, sentier, shoji, tatami, mur, poteau, lampe, etagere, table, coussin, tasse, livre } from './tuto-peinture.js';
import { salle } from './tuto-decors-a.js';

class Toile extends ToileBase { constructor(w, h, pal) { super(w, h, pal); if (w === L) this.ox = CX; } }
const calque = (t, k, classe = '') => ({ t, k, classe });
const NUIT = { c: ['#05071C', '#0A0F38', '#10186A'.replace('6A', '50'), '#1A2468', '#27338A', '#3A4AA0'], loin: '#1B2B66' };

// ——————————————————————————————— 6. Secrets : la clairière de nuit ———————————————————————————————
export function fondSecrets() {
  const c = new Toile(L, H);
  ciel(c, NUIT.c, 0, 100); etoiles(c, 30, 7, 60); astre(c, 262, 34, 15, '#F6EBC0', '#6A78C8', '#10186A'.replace('6A', '50'));
  const far = new Toile(L, H);
  crete(far, { base: 90, amp: 12, graine: 3, ramp: rampe('#25337A', 0.2, 0.06, -0.2) }); crete(far, { base: 102, amp: 9, graine: 6, ramp: rampe('#1B2858', 0.2, 0.06, -0.25) });
  brume(far, 94, 112, '#4A5CB0', 5, 0.35);
  const mid = new Toile(L, H), r = alea(8);
  for (let x = 4 - CX; x < L - CX; x += 12 + Math.floor(r() * 9)) conifere(mid, x, 118, 30 + Math.floor(r() * 24), rampe('#16444C', 0.22, 0.08, -0.3), '#10181e');
  const sol = new Toile(L, H);
  herbe(sol, 112, H, rampe('#1C5A44', 0.3, 0.12, -0.3), 4, { fleurs: ['#F0A8C8', '#BFD0FF'] });
  lanterneIshi(sol, 78, 120, 34, '#FFE9A8'); lanterneIshi(sol, 300, 126, 28, '#FFE9A8');
  for (const [x, y, rx] of [[150, 132, 8], [26, 136, 6]]) rocher(sol, x, y, rx, rx * 0.6, rampe('#4A5A80'));
  const avant = new Toile(L, H);
  tronc(avant, 12 - CX, 0, 144, 24, rampe('#2e2030', 0.2, 0.06, -0.3), -3); tronc(avant, 324 + CX, 0, 144, 24, rampe('#2e2030', 0.2, 0.06, -0.3), 3);
  for (const [x, y, rr] of [[10 - CX, 8, 24], [330 + CX, 6, 24]]) feuillu(avant, x, y, rr, rampe('#144A44', 0.3, 0.1, -0.3), x);
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.3), calque(sol, 0.6), calque(avant, 1)];
}

// ——————————————————————————————— 7. Bien utiliser : le petit jardin ———————————————————————————————
export function fondConseils() {
  const c = new Toile(L, H);
  ciel(c, ['#58A8E4', '#7CC0EC', '#A2D4F2', '#C6E6F4', '#E6F4EC', '#F8F2D6'], 0, 96); astre(c, 280, 26, 10, '#FFF3A0', '#FFF6C8');
  nuage(c, 80, 24, 56, rampe('#FFFFFF', 0, 0, -0.1).map((x, i) => i === 3 ? '#C5DAF0' : x), 2); nuage(c, 190, 38, 40, rampe('#FFFFFF', 0, 0, -0.1).map((x, i) => i === 3 ? '#C5DAF0' : x), 5);
  const far = new Toile(L, H); crete(far, { base: 92, amp: 12, graine: 9, ramp: rampe('#86B88A', 0.25, 0.1, -0.2) }); brume(far, 90, 104, '#EAF5E6', 2, 0.4);
  const mid = new Toile(L, H), r = alea(12);
  for (let x = 4 - CX; x < L - CX; x += 24 + Math.floor(r() * 12)) feuillu(mid, x, 100, 16 + Math.floor(r() * 6), rampe('#4C9A56', 0.3, 0.1, -0.28), x);
  const sol = new Toile(L, H);
  herbe(sol, 108, H, rampe('#6AAE56', 0.3, 0.12, -0.26), 5, { fleurs: ['#FFFFFF', '#F7D15A', '#F29AB4'] });
  // planches de terre labourée
  for (let k = 0; k < 4; k++) { const y = 124 + k * 6; for (let x = -CX; x < L - CX; x++) sol.px(x, y + (x % 8 < 3 ? 0 : 1), seuil(x, y) < 0.4 ? '#6a4128' : '#4a2c1c'); }
  const avant = new Toile(L, H); herbe(avant, 138, H, rampe('#4E9A44', 0.3, 0.12, -0.3), 7, { densite: 1.5 });
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.2), calque(sol, 0.55), calque(avant, 0.9)];
}

// ——————————————————————————————— 8. Session : le calendrier ———————————————————————————————
export function fondSession() {
  const f = salle({ mur: '#D6C49E', objets: [] });
  return [calque(f, 0.2)];
}

// ——————————————————————————————— 9. Par où commencer : le croisement ———————————————————————————————
export function fondDepart() {
  const c = new Toile(L, H);
  ciel(c, ['#5EA4E0', '#80BCE8', '#A6D2F0', '#CBE6F4', '#EAF4EC', '#FBF1D2'], 0, 96); nuage(c, 120, 26, 60, rampe('#FFFFFF', 0, 0, -0.1).map((x, i) => i === 3 ? '#C5DAF0' : x), 3);
  const far = new Toile(L, H); crete(far, { base: 84, amp: 16, graine: 4, ramp: rampe('#7FA6C8', 0.25, 0.1, -0.2), fuji: { cx: 190, y: 32, l: 62, h: 52 } }); crete(far, { base: 98, amp: 10, graine: 8, ramp: rampe('#5C9A7C', 0.25, 0.1, -0.22) }); brume(far, 92, 108, '#EEF6EA', 3, 0.45);
  const mid = new Toile(L, H), r = alea(7);
  for (let x = 4 - CX; x < L - CX; x += 12 + Math.floor(r() * 8)) conifere(mid, x, 112, 24 + Math.floor(r() * 18), rampe('#3C7A52', 0.28, 0.1, -0.26));
  const sol = new Toile(L, H);
  herbe(sol, 108, H, rampe('#68AC52', 0.3, 0.12, -0.26), 11, { fleurs: ['#FFFFFF', '#F7D15A'] });
  sentier(sol, 168, 108, 6, 70, H, rampe('#D6B67E', 0.25, 0.1, -0.25), 0);
  sentier(sol, 130, 108, 6, 8, 114, rampe('#D6B67E', 0.25, 0.1, -0.25), 0); sentier(sol, 206, 108, 6, 8, 114, rampe('#D6B67E', 0.25, 0.1, -0.25), 0);
  const avant = new Toile(L, H); cerisier(avant, 22 - CX + 14, 140, 76, 5); erable(avant, 330 + CX - 10, 140, 76, 3);
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.22), calque(sol, 0.55), calque(avant, 0.9)];
}

// ——————————————————————————————— 10. Rythme : la maison de thé ———————————————————————————————
export function fondRythme() {
  const c = new Toile(L, H);
  ciel(c, ['#7FB0E0', '#9CC4EA', '#BCD8F0', '#DCEBF2', '#F2F0DC', '#FBF0CC'], 0, 80);
  const far = new Toile(L, H); crete(far, { base: 76, amp: 12, graine: 6, ramp: rampe('#8DB0A8', 0.25, 0.1, -0.2) }); brume(far, 72, 90, '#EEF4E6', 4, 0.4);
  const mid = new Toile(L, H); herbe(mid, 88, 112, rampe('#5C9A52', 0.3, 0.12, -0.26), 3); erable(mid, 40, 100, 70, 4, '#D8501E'); erable(mid, 290, 100, 60, 8, '#E8883A');
  for (const [x, y, rx] of [[150, 108, 9], [200, 106, 6]]) rocher(mid, x, y, rx, rx * 0.55, rampe('#7B8590'));
  // véranda de bois (engawa) : plancher, poteaux, avant-toit
  const sol = new Toile(L, H);
  for (let y = 112; y < H; y++) for (let x = -CX; x < L - CX; x++) sol.px(x, y, (y - 112) % 9 === 0 ? '#5a3820' : (seuil(x, y) < 0.1 ? '#C99860' : (x % 23 === 5 ? '#8a5c34' : '#B07C48')));
  poteau(sol, 30, 0, 114, 8, '#6a4528'); poteau(sol, 300, 0, 114, 8, '#6a4528'); sol.rect(-CX, 0, L, 12, '#4A3A44'); for (let x = -CX; x < L - CX; x += 6) sol.rect(x, 12, 5, 3, '#6B5A66');
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.3), calque(sol, 0.7)];
}

// ——————————————————————————————— 11. Votre confort : l'atelier (jour et nuit selon le thème) ———————————————————————————————
export function fondPerso() {
  const f = new Toile(L, H);
  for (let y = 0; y < H; y++) for (let x = -CX; x < L - CX; x++) f.px(x, y, (x + 3) % 22 === 0 ? '#6a4a30' : (y % 18 === 0 ? '#7a5638' : (seuil(x, y) < 0.08 ? '#9a7048' : '#8a6340')));
  f.rect(-CX, 114, L, 30, '#5a3a24'); for (let x = -CX; x < L - CX; x += 28) f.rect(x, 114, 1, 30, '#3a2414'); f.rect(-CX, 114, L, 2, '#3a2414');
  const ciJ = new Toile(L, H), ciN = new Toile(L, H);
  ciel(ciJ, ['#5EA8E6', '#86C2EE', '#B0DAF4', '#E0F0F4'], 12, 86); nuage(ciJ, 110, 40, 40, rampe('#FFFFFF', 0, 0, -0.1).map((x, i) => i === 3 ? '#C5DAF0' : x), 1);
  ciel(ciN, ['#070A24', '#0D1240', '#1A2468', '#2B3A8A'], 12, 86); etoiles(ciN, 40, 2, 70); astre(ciN, 120, 40, 8, '#F6EBC0', '#6A78C8');
  const cadre = (t) => { t.rect(60, 8, 120, 82, '#3a2414'); t.rect(62, 10, 116, 78, 0); t.rect(118, 8, 4, 82, '#3a2414'); t.rect(60, 46, 120, 4, '#3a2414'); };
  const lim = (t) => { for (let y = 0; y < H; y++) for (let x = -CX; x < L - CX; x++) if (!(x >= 62 && x < 178 && y >= 10 && y < 88)) t.px(x, y, 0); };
  lim(ciJ); lim(ciN); const fen = new Toile(L, H); cadre(fen); fen.rect(62, 10, 116, 1, '#6a4528');
  return [calque(f, 0.2), calque(ciJ, 0.3, 'jour-seul'), calque(ciN, 0.3, 'nuit-seul'), calque(fen, 0.35)];
}

// ——————————————————————————————— 12. Un compte : le nuage et les deux appareils ———————————————————————————————
export function fondCompte() {
  const c = new Toile(L, H);
  ciel(c, ['#4C97E2', '#6CB0EA', '#8CC6F0', '#B2DAF4', '#D8EDF6', '#F0F5EA'], 0, 110);
  for (const [x, y, w, g] of [[60, 30, 80, 1], [310, 44, 90, 7]]) nuage(c, x, y, w, rampe('#FFFFFF', 0, 0, -0.1).map((v, i) => i === 3 ? '#BCD4F0' : v), g);
  const far = new Toile(L, H); crete(far, { base: 104, amp: 12, graine: 2, ramp: rampe('#7FB0C0', 0.25, 0.1, -0.2) }); brume(far, 100, 116, '#EAF5F0', 6, 0.45);
  const sol = new Toile(L, H); herbe(sol, 116, H, rampe('#68AC52', 0.3, 0.12, -0.26), 3, { fleurs: ['#FFFFFF', '#F7D15A', '#F29AB4'] });
  cerisier(sol, 296, 140, 78, 7);
  return [calque(c, 0.02), calque(far, 0.1), calque(sol, 0.55)];
}

// ——————————————————————————————— 13. Les règles : la salle du rouleau ———————————————————————————————
export function fondRegles() {
  const f = new Toile(L, H);
  mur(f, 0, 100, '#C9B58A', '#4a2c1c'); poteau(f, 0, 5, 100, 12, '#5a3a24');
  shoji(f, 36, 16, 66, 70, { cols: 3, rangs: 5 });
  tatami(f, 100, rampe('#9A9A52', 0.2, 0.06, -0.24));
  f.rect(-CX, 100, L, 3, '#3a2414');
  return [calque(f, 0.2)];
}

// ——————————————————————————————— 14. Le créateur : le bureau, le soir ———————————————————————————————
export function fondCreateur() {
  const f = new Toile(L, H);
  for (let y = 0; y < H; y++) for (let x = -CX; x < L - CX; x++) f.px(x, y, seuil(x, y) < 0.12 ? '#2a2038' : '#221a30');
  f.rect(-CX, 112, L, 32, '#2e2230'); f.rect(-CX, 112, L, 2, '#4a3a4a');
  // fenêtre sur la ville la nuit, à gauche (derrière le renard)
  f.rect(20, 14, 100, 88, '#3a2a40'); const ciN = new Toile(L, H); ciN.ox = CX; ciel(ciN, ['#0A0F38', '#141B5A', '#26338A', '#4A4FA0'], 18, 96); etoiles(ciN, 12, 4, 40);
  for (let y = 18; y < 96; y++) for (let x = 24; x < 116; x++) f.px(x, y, ciN.get(x, y) ? ciN.pal[ciN.get(x, y)] : '#0A0F38');
  const r = alea(14);
  for (let x = 24; x < 116; x += 9 + Math.floor(r() * 9)) { const h = 14 + Math.floor(r() * 30), w = 7 + Math.floor(r() * 7); f.rect(x, 96 - h, w, h, '#161230'); }
  f.rect(20, 14, 100, 3, '#5a4a60'); f.rect(20, 99, 100, 4, '#5a4a60'); f.rect(68, 14, 4, 88, '#5a4a60'); f.rect(20, 14, 4, 88, '#5a4a60'); f.rect(116, 14, 4, 88, '#5a4a60');
  return [calque(f, 0.2)];
}

// ——————————————————————————————— 15. C'est parti : le chemin au coucher du soleil ———————————————————————————————
export function fondFin() {
  const c = new Toile(L, H);
  ciel(c, ['#2A1850', '#5E2A7A', '#A03C78', '#E0624A', '#F6A650', '#FFD58A'], 0, 100); etoiles(c, 24, 3, 24, '#E9D8F0'); astre(c, 168, 98, 22, '#FFE9A8', '#FFC878');
  for (const [x, y, w, g] of [[50, 36, 80, 2], [260, 48, 70, 5], [330, 24, 50, 8], [-40, 56, 60, 6]]) nuage(c, x, y, w, rampe('#F29A7A', 0.3, 0.1, -0.3), g);
  const far = new Toile(L, H); crete(far, { base: 98, amp: 12, graine: 3, ramp: rampe('#6A2E70', 0.2, 0.06, -0.2), fuji: { cx: 250, y: 56, l: 56, h: 44 } }); crete(far, { base: 106, amp: 8, graine: 6, ramp: rampe('#4A2468', 0.2, 0.06, -0.25) });
  torii(far, 168, 110, 24, 20, '#9A3A3E', '#2a1830'); brume(far, 104, 118, '#E88A70', 3, 0.5);
  const mid = new Toile(L, H), r = alea(21);
  for (let x = 4 - CX; x < L - CX; x += 12 + Math.floor(r() * 8)) if (Math.abs(x - 168) > 30) conifere(mid, x, 124, 32 + Math.floor(r() * 24), rampe('#2E2A5A', 0.2, 0.06, -0.3), '#1a1228');
  const sol = new Toile(L, H); herbe(sol, 116, H, rampe('#3A5A4A', 0.3, 0.1, -0.3), 5, { fleurs: ['#F2A0A0', '#FFD58A'] });
  sentier(sol, 168, 112, 6, 150, H, rampe('#C98A6A', 0.25, 0.1, -0.3), 0);
  const avant = new Toile(L, H); tronc(avant, 12 - CX, 0, 144, 24, rampe('#3a2438', 0.2, 0.06, -0.3), -3); tronc(avant, 324 + CX, 0, 144, 24, rampe('#3a2438', 0.2, 0.06, -0.3), 3);
  for (const [x, y, rr] of [[10 - CX, 10, 26], [330 + CX, 8, 26]]) feuillu(avant, x, y, rr, rampe('#E0873B', 0.3, 0.1, -0.3), x);
  return [calque(c, 0.02), calque(far, 0.1), calque(mid, 0.3), calque(sol, 0.6), calque(avant, 1)];
}

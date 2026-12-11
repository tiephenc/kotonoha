// KOTONOHA · présentation : les décors et illustrations des scènes 6 à 15 (secrets, conseils, session, départ, rythme, confort, compte,
// règles, créateur, c'est parti). Même principe que tuto-decors-a.js : `fond()` (calques à parallaxe) et `plateau()` (illustrations).
import { Toile as ToileBase, partie, alea, seuil, el, kana, L, H, CX, rampe, ajuste, mix, grain, ciel, etoiles, astre, nuage, crete, brume, oiseaux,
  conifere, feuillu, tronc, herbe, bambou, erable, cerisier, torii, lanterneIshi, rocher, sentier, shoji, tatami, mur, poteau, lampe, etagere, table, coussin, tasse, livre } from './tuto-peinture.js';
import { poser, mot, salle } from './tuto-decors-a.js';

class Toile extends ToileBase { constructor(w, h, pal) { super(w, h, pal); if (w === L) this.ox = CX; } }
const calque = (t, k, classe = '', extra = null) => ({ t, k, classe, extra });
const lucioles = (n, graine, zone, classe = 'luciole') => {
  const r = alea(graine), g = el('g', {});
  for (let i = 0; i < n; i++) g.append(el('rect', { class: `${classe} d${i % 8} v${i % 3}`, x: zone[0] + Math.floor(r() * zone[2]), y: zone[1] + Math.floor(r() * zone[3]), width: classe === 'feuille' ? 2 : 1, height: 1 }));
  return g;
};
const NUIT = { c: ['#05071C', '#0A0F38', '#10186A'.replace('6A', '50'), '#1A2468', '#27338A', '#3A4AA0'], loin: '#1B2B66' };

// ——————————————————————————————— 6. Secrets : la clairière de nuit ———————————————————————————————
export function fondSecrets() {
  const c = new Toile(L, H);
  ciel(c, NUIT.c, 0, 100); etoiles(c, 130, 7, 70); astre(c, 262, 34, 15, '#F6EBC0', '#6A78C8', '#10186A'.replace('6A', '50'));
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
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.3), calque(sol, 0.6), calque(avant, 1, '', lucioles(26, 5, [CX + 40, 50, 260, 80]))];
}
export function plateauSecrets() {
  const out = [];
  // branche et quatre vignettes de saisons (sakura, été, érables, neige)
  const br = new Toile(110, 8); br.rect(0, 2, 110, 3, '#4a2c1c'); br.rect(0, 2, 110, 1, '#6a4028'); out.push(poser(br, 84, 4));
  const vig = [['#F6C9D6', 0], ['#7EC8F0', 1], ['#E8A040', 2], ['#E4F0FA', 3]];
  vig.forEach(([bg, k], i) => {
    const v = new Toile(24, 28); v.rect(0, 3, 24, 25, '#6a4528'); v.rect(1, 4, 22, 23, bg);
    if (k === 0) { for (const [x, y] of [[7, 10], [15, 14], [10, 19], [17, 8]]) { v.disc(x, y, 2.4, '#fff'); v.px(x, y, '#E8789A'); } v.ligne(2, 24, 22, 20, '#6a4528'); }
    if (k === 1) { v.disc(12, 12, 5, '#FFE066'); v.rect(1, 20, 22, 7, '#4CAF50'); v.ligne(5, 22, 5, 16, '#2E7D32'); v.rect(3, 13, 5, 4, '#FFD23F'); v.px(5, 15, '#7a4a10'); }
    if (k === 2) { v.poly([[12, 7], [16, 12], [21, 12], [16, 16], [18, 22], [12, 19], [6, 22], [8, 16], [3, 12], [8, 12]], '#C8421E'); v.px(12, 14, '#8a2a10'); }
    if (k === 3) { v.ligne(12, 7, 12, 23, '#6C8CC0'); v.ligne(5, 11, 19, 19, '#6C8CC0'); v.ligne(19, 11, 5, 19, '#6C8CC0'); v.px(12, 15, '#fff'); for (const [x, y] of [[4, 24], [20, 8], [8, 6]]) v.px(x, y, '#9fb6dc'); }
    v.cadre(0, 3, 24, 25, '#3a2414');
    out.push(el('g', { transform: `translate(${88 + i * 26} 8)` }, el('g', { class: `seq q${i}` }, ...v.chemins())), el('g', { transform: `translate(${99 + i * 26} 4)` }, el('rect', { width: 1, height: 5, fill: '#3a2414' })));
  });
  // coffre au trésor entrouvert, lumière
  const cf = new Toile(44, 34); partie(cf, (m) => m.rect(2, 14, 40, 18, 1), rampe('#8a5530'), { pente: 0.2 }); partie(cf, (m) => { m.poly([[2, 14], [8, 4], [36, 4], [42, 14]], 1); }, rampe('#9a6238', 0.3, 0.12, -0.28), { pente: 0.2 });
  cf.rect(2, 20, 40, 2, '#C9A040'); cf.rect(19, 18, 6, 8, '#E8C040'); cf.rect(21, 21, 2, 3, '#3a2a10'); cf.cadre(2, 14, 40, 18, '#2a1810'); cf.rect(2, 12, 40, 3, '#2a1810');
  for (let i = 0; i < 6; i++) cf.px(6 + i * 6, 12, '#FFE9A8');
  out.push(poser(cf, 118, 104));
  for (let i = 0; i < 4; i++) { const e = new Toile(7, 7); e.rect(3, 0, 1, 7, '#FFF0A0'); e.rect(0, 3, 7, 1, '#FFF0A0'); e.px(3, 3, '#fff'); out.push(el('g', { transform: `translate(${122 + i * 11} ${94 - (i % 2) * 8})` }, el('g', { class: `seq q${i}` }, ...e.chemins()))); }
  // loupe et recherche
  const lp = new Toile(34, 34); lp.disc(13, 13, 11, '#6a4528'); lp.disc(13, 13, 9, '#CFE8F6'); lp.disc(10, 9, 3, '#fff'); lp.ligne(21, 21, 31, 31, '#6a4528', 3);
  out.push(poser(lp, 92, 56, 'a-flotte'), mot(105, 70, '言', 12, '#2a1a10'));
  // note de musique
  for (let i = 0; i < 3; i++) { const n = new Toile(10, 14); n.disc(3, 11, 3, '#FFE9A8'); n.rect(5, 1, 1, 11, '#FFE9A8'); n.rect(5, 1, 5, 3, '#FFE9A8'); out.push(el('g', { transform: `translate(${166 + i * 8} ${86 - i * 4})` }, el('g', { class: `note n${i}` }, ...n.chemins()))); }
  return out;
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
  // clôture de bois
  for (let x = 4 - CX; x < L - CX; x += 11) { sol.rect(x, 96, 5, 26, '#8a6038'); sol.rect(x, 96, 1, 26, '#B58650'); sol.rect(x + 4, 96, 1, 26, '#5a3a20'); sol.poly([[x, 96], [x + 2.5, 92], [x + 5, 96]], '#8a6038'); }
  sol.rect(-CX, 104, L, 3, '#7a5230'); sol.rect(-CX, 114, L, 3, '#7a5230');
  // planches de terre labourée
  for (let k = 0; k < 4; k++) { const y = 124 + k * 6; for (let x = -CX; x < L - CX; x++) sol.px(x, y + (x % 8 < 3 ? 0 : 1), seuil(x, y) < 0.4 ? '#6a4128' : '#4a2c1c'); }
  const avant = new Toile(L, H); herbe(avant, 138, H, rampe('#4E9A44', 0.3, 0.12, -0.3), 7, { densite: 1.5 });
  return [calque(c, 0.02), calque(far, 0.08), calque(mid, 0.2), calque(sol, 0.55), calque(avant, 0.9)];
}
export function plateauConseils() {
  const out = [];
  // trois plants au fil des jours : pousse, tige, fleur ; arrosage régulier
  const plant = (st) => { const p = new Toile(26, 40); p.ell(13, 36, 11, 4, '#4a2c1c'); p.ell(13, 35, 11, 3, '#6a4128');
    if (st >= 0) { p.ligne(13, 34, 13, st === 0 ? 29 : st === 1 ? 20 : 8, '#3FA24A', 2); }
    if (st === 0) { p.ell(9, 29, 4, 2.2, '#5CC45A'); p.ell(17, 28, 4, 2.2, '#4CB04A'); }
    if (st >= 1) { for (const [x, y, s] of [[8, 26, 5], [18, 22, 5], [8, 18, 4]]) { p.ell(x, y, s, 2.4, '#58BC52'); p.px(x, y, '#A8E888'); } }
    if (st === 2) { for (let a = 0; a < 6; a++) { const r = a * 1.047; p.disc(13 + Math.cos(r) * 4.2, 8 + Math.sin(r) * 4.2, 2.8, '#F6A0C0'); } p.disc(13, 8, 2.6, '#FFD23F'); }
    return p; };
  [0, 1, 2].forEach((s, i) => out.push(poser(plant(s), 92 + i * 30, 96)));
  for (let i = 0; i < 3; i++) { const j = new Toile(26, 10); j.rect(0, 0, 26, 3, '#7a5230'); j.rect(2, 3, 22, 5, '#5a3a20'); out.push(poser(j, 92 + i * 30, 134)); }
  // arrosoir : un peu chaque jour (gouttes régulières, jamais une inondation)
  const ar = new Toile(40, 26); partie(ar, (m) => m.rect(6, 8, 22, 16, 1), rampe('#4F8FC0'), { pente: 0.3 }); ar.ligne(28, 12, 38, 4, '#3a6f9a', 3); ar.rect(36, 1, 5, 5, '#3a6f9a'); ar.courbe(8, 8, 17, -2, 26, 8, '#3a6f9a', 2); ar.rect(6, 22, 22, 2, '#2f5a80');
  out.push(poser(ar, 142, 34, 'a-flotte'));
  for (let i = 0; i < 4; i++) { const g = new Toile(3, 5); g.rect(1, 0, 1, 4, '#9FD4F5'); g.px(1, 4, '#fff'); out.push(el('g', { transform: `translate(${156 + (i % 2) * 3} 60)` }, el('g', { class: `goutte g${i}` }, ...g.chemins()))); }
  // carte retournée (rappel actif)
  const ca = new Toile(26, 34); ca.rect(0, 0, 26, 34, '#FFF8E6'); ca.cadre(0, 0, 26, 34, '#A3302A'); ca.rect(3, 3, 20, 1, '#A3302A');
  out.push(el('g', { transform: 'translate(94 18)' }, el('g', { class: 'retourne' }, ...ca.chemins(), mot(13, 24, '?', 16, '#A3302A'))));
  // boussole (test de positionnement)
  const bo = new Toile(30, 30); bo.disc(15, 15, 14, '#6a4528'); bo.disc(15, 15, 12, '#F6EBD0'); for (let a = 0; a < 8; a++) { const r = a * 0.785; bo.px(15 + Math.cos(r) * 10, 15 + Math.sin(r) * 10, '#6a4528'); }
  out.push(poser(bo, 128, 16));
  const ai = new Toile(30, 30); ai.poly([[15, 4], [18, 15], [12, 15]], '#B3281F'); ai.poly([[15, 26], [18, 15], [12, 15]], '#2a2630'); ai.disc(15, 15, 1.6, '#E8C040');
  out.push(el('g', { transform: 'translate(128 16)' }, el('g', { class: 'aiguille' }, ...ai.chemins())));
  return out;
}

// ——————————————————————————————— 8. Session : le calendrier ———————————————————————————————
export function fondSession() {
  const f = salle({ mur: '#D6C49E', objets: [
    (t) => shoji(t, 200, 14, 110, 76, { cols: 4, rangs: 5 }),
    (t) => { t.rect(20, 20, 40, 56, '#8a1f1c'); t.rect(23, 26, 34, 44, '#F4EAD0'); t.rect(18, 18, 44, 3, '#3a2414'); t.rect(18, 74, 44, 3, '#3a2414'); },
    (t) => etagere(t, 96, 30, 36, 56),
  ] });
  const m = new Toile(L, H); lampe(m, 70, 70, { halo: '#FFE9A8' });
  return [calque(f, 0.2), calque(m, 0.5)];
}
export function plateauSession() {
  const out = [];
  const feuille = (x, y, titre, jours) => { const c = new Toile(46, 70); c.rect(0, 0, 46, 70, '#FBF4E2'); c.cadre(0, 0, 46, 70, '#6a4528'); c.rect(1, 1, 44, 14, '#A3302A'); c.rect(1, 15, 44, 1, '#7a1f1a');
    for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) c.rect(4 + k * 6, 22 + r * 8, 4, 5, '#E3D6B4');
    c.rect(18, 22 + 2 * 8, 4, 5, '#A3302A'); c.cadre(4 + 3 * 6 - 1, 22 + 3 * 8 - 1, 6, 7, '#A3302A');
    out.push(poser(c, x, y), mot(x + 23, y + 12, titre, 11, '#FBF4E2')); void jours; };
  feuille(94, 44, '7月'); feuille(148, 44, '12月');
  const fl = new Toile(20, 10); fl.rect(0, 4, 14, 3, '#A3302A'); fl.poly([[12, 0], [20, 5], [12, 10]], '#A3302A'); out.push(poser(fl, 126, 64, 'a-flotte'));
  const cr = new Toile(14, 14); cr.disc(7, 7, 6, '#B3281F'); cr.disc(7, 7, 4, 0); out.push(el('g', { transform: 'translate(113 85)' }, el('g', { class: 'tampon' }, ...cr.chemins())));
  const tb = new Toile(112, 28); table(tb, 0, 4, 112, 24, '#7a4e2e'); out.push(poser(tb, 78, 116));
  return out;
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
export function plateauDepart() {
  const out = [], p = new Toile(8, 100); partie(p, (m) => m.rect(2, 0, 4, 100, 1), rampe('#7a4e2e'), { pente: 0.9 }); out.push(poser(p, 138, 40));
  [['N5', '#6FBA4A', 0], ['N4', '#8DC84A', 1], ['N3', '#E8C040', 2], ['N2', '#E8883A', 3], ['N1', '#C8421E', 4]].forEach(([n, c, i]) => {
    const b = new Toile(40, 16), dir = i % 2 ? -1 : 1;
    partie(b, (m) => { if (dir > 0) m.poly([[0, 1], [32, 1], [39, 8], [32, 15], [0, 15]], 1); else m.poly([[39, 1], [7, 1], [0, 8], [7, 15], [39, 15]], 1); }, rampe(c, 0.3, 0.1, -0.3), { pente: 0.2 });
    b.cadre(dir > 0 ? 0 : 8, 1, 31, 14, 0); out.push(el('g', { transform: `translate(${dir > 0 ? 139 : 109} ${108 - i * 17})` }, el('g', { class: i === 0 ? 'a-lueur' : undefined }, ...b.chemins())), mot(dir > 0 ? 154 : 128 + 0, 120 - i * 17, n, 11, '#1d1418'));
  });
  const q = new Toile(20, 20); q.disc(10, 10, 9, '#2E4F7A'); q.disc(10, 10, 7, '#F6EBD0'); q.poly([[10, 3], [12, 10], [8, 10]], '#B3281F'); q.poly([[10, 17], [12, 10], [8, 10]], '#2a2630'); out.push(poser(q, 170, 28, 'a-flotte'));
  return out;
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
export function plateauRythme() {
  const out = [], tb = new Toile(112, 28); table(tb, 0, 4, 112, 24, '#7a4e2e'); out.push(poser(tb, 80, 116));
  [['#F7F0E0', 10, 12, 1], ['#E8DCC0', 13, 15, 2], ['#D8C8A0', 16, 19, 3]].forEach(([c, w, h, n], i) => {
    const x = 92 + i * 33, y = 116 - h; const t = new Toile(24, 24); partie(t, (m) => m.poly([[12 - w / 2, 24 - h], [12 + w / 2, 24 - h], [12 + w / 2 - 2, 24], [12 - w / 2 + 2, 24]], 1), rampe(c, 0.2, 0.06, -0.2), { pente: 0.6 });
    t.rect(12 - w / 2, 24 - h, w, 2, '#5a8a3a'); t.rect(12 - w / 2 + 1, 24 - h, w - 2, 1, '#8ABC5A'); t.rect(12 - w / 2 + 2, 24 - h + 5, w - 4, 2, '#A3302A');
    out.push(poser(t, x, y - 0)); for (let k = 0; k < n; k++) { const v = new Toile(8, 12); v.courbe(4, 11, 0, 6, 4, 0, '#F4F0E8', 1); v.courbe(5, 11, 9, 6, 5, 1, '#F4F0E8', 1); out.push(el('g', { transform: `translate(${x + 6 + k * 3} ${y - 14})` }, el('g', { class: `fume f${k}` }, ...v.chemins()))); }
  });
  const sb = new Toile(18, 24); sb.ell(9, 6, 8, 5, '#CFE8F6'); sb.rect(1, 6, 16, 12, '#CFE8F6'); sb.rect(3, 3, 12, 15, 0); sb.poly([[1, 3], [17, 3], [10, 12], [8, 12]], '#CFE8F6'); sb.poly([[1, 21], [17, 21], [10, 12], [8, 12]], '#F2D49A'); sb.rect(0, 0, 18, 2, '#6a4528'); sb.rect(0, 22, 18, 2, '#6a4528');
  out.push(poser(sb, 160, 56, 'a-tic'));
  return out;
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
export function plateauPerso() {
  const out = [], pl = new Toile(100, 108);
  partie(pl, (m) => m.rect(0, 6, 100, 100, 1), rampe('#A9763F', 0.25, 0.1, -0.3), { pente: 0.2 }); pl.cadre(0, 6, 100, 100, '#3a2414'); for (let y = 24; y < 100; y += 22) pl.rect(2, y, 96, 1, '#7a5230'); pl.rect(14, 0, 2, 8, '#6B6B72'); pl.rect(84, 0, 2, 8, '#6B6B72');
  out.push(poser(pl, 88, 22));
  const bascule = new Toile(60, 22); bascule.rect(0, 0, 60, 22, '#2a2630'); bascule.rect(1, 1, 58, 20, '#E8DCC0'); bascule.rect(2, 2, 28, 18, '#FFE066'); bascule.rect(30, 2, 28, 18, '#2B3A8A'); bascule.disc(16, 11, 6, '#F29A2E'); bascule.disc(45, 11, 6, '#F6EBC0'); bascule.disc(48, 9, 5, '#2B3A8A');
  out.push(poser(bascule, 108, 36));
  const lu = new Toile(40, 20); lu.cadre(2, 4, 14, 12, '#2a2630'); lu.cadre(22, 4, 14, 12, '#2a2630'); lu.rect(16, 8, 6, 2, '#2a2630'); lu.rect(3, 5, 12, 10, '#CFE8F6'); lu.rect(23, 5, 12, 10, '#CFE8F6'); lu.rect(0, 6, 3, 2, '#2a2630'); lu.rect(36, 6, 3, 2, '#2a2630');
  out.push(poser(lu, 108, 66), mot(160, 76, 'あ', 7, '#A3302A'), mot(160, 87, '日', 11, '#2a1a10'));
  const es = new Toile(34, 24); es.ell(10, 16, 9, 8, '#E8A050'); es.disc(10, 16, 5, '#B8783A'); es.disc(10, 16, 2.4, '#E8A050'); es.rect(16, 18, 17, 5, '#C8C0A8'); es.rect(26, 12, 2, 7, '#C8C0A8'); es.rect(31, 12, 2, 7, '#C8C0A8'); es.px(27, 11, '#2a2630'); es.px(32, 11, '#2a2630');
  out.push(poser(es, 108, 98, 'a-tic'));
  return out;
}

// ——————————————————————————————— 12. Un compte : le nuage et les deux appareils ———————————————————————————————
export function fondCompte() {
  const c = new Toile(L, H);
  ciel(c, ['#4C97E2', '#6CB0EA', '#8CC6F0', '#B2DAF4', '#D8EDF6', '#F0F5EA'], 0, 110);
  for (const [x, y, w, g] of [[60, 30, 80, 1], [200, 18, 70, 4], [310, 44, 90, 7], [130, 64, 56, 9], [-60, 56, 76, 3]]) nuage(c, x, y, w, rampe('#FFFFFF', 0, 0, -0.1).map((v, i) => i === 3 ? '#BCD4F0' : v), g);
  oiseaux(c, [[40, 22], [60, 30], [250, 50], [270, 44]], '#2a3a5a');
  const far = new Toile(L, H); crete(far, { base: 104, amp: 12, graine: 2, ramp: rampe('#7FB0C0', 0.25, 0.1, -0.2) }); brume(far, 100, 116, '#EAF5F0', 6, 0.45);
  const sol = new Toile(L, H); herbe(sol, 116, H, rampe('#68AC52', 0.3, 0.12, -0.26), 3, { fleurs: ['#FFFFFF', '#F7D15A', '#F29AB4'] });
  cerisier(sol, 296, 140, 78, 7);
  return [calque(c, 0.02), calque(far, 0.1), calque(sol, 0.55)];
}
export function plateauCompte() {
  const out = [], nu = new Toile(70, 40); nuage(nu, 35, 32, 64, rampe('#FFFFFF', 0, 0, -0.08).map((v, i) => i === 3 ? '#B7CCEA' : v), 4);
  out.push(poser(nu, 112, 16, 'a-flotte'));
  const ca = new Toile(14, 18); ca.rect(2, 8, 10, 9, '#E8C040'); ca.cadre(2, 8, 10, 9, '#8a6a10'); ca.courbe(4, 8, 7, -1, 10, 8, '#8a6a10', 2); ca.px(7, 12, '#3a2a10'); ca.rect(7, 12, 1, 3, '#3a2a10');
  out.push(poser(ca, 140, 28));
  const tel = new Toile(22, 36); partie(tel, (m) => m.rect(0, 0, 22, 36, 1), rampe('#2a2630', 0.3, 0.1, -0.3), { pente: 0.3 }); tel.rect(2, 3, 18, 28, '#CFE8F6'); tel.rect(4, 6, 14, 5, '#fff'); tel.rect(4, 14, 10, 2, '#6C8CC0'); tel.rect(4, 19, 12, 2, '#6C8CC0'); tel.rect(9, 33, 4, 1, '#888');
  out.push(poser(tel, 98, 96));
  const pc = new Toile(50, 36); pc.rect(4, 0, 42, 28, '#2a2630'); pc.rect(6, 2, 38, 24, '#CFE8F6'); pc.rect(9, 5, 20, 3, '#fff'); pc.rect(9, 11, 28, 2, '#6C8CC0'); pc.rect(9, 16, 22, 2, '#6C8CC0'); pc.poly([[0, 34], [50, 34], [46, 28], [4, 28]], '#8E94A0'); pc.rect(0, 34, 50, 2, '#5a5f6a');
  out.push(poser(pc, 130, 100));
  // fils de synchronisation : impulsions
  const fil = (x1, y1, x2, y2, c) => { const l = new Toile(LS_W, 144); l.ligne(x1, y1, x2, y2, c); return el('g', {}, ...l.chemins()); };
  out.push(fil(150, 46, 109, 94, '#6C8CC0'), fil(150, 46, 155, 98, '#6C8CC0'));
  [[140, 58], [128, 72], [118, 84], [150, 62], [152, 78], [154, 90]].forEach(([x, y], i) => { const d = new Toile(4, 4); d.disc(2, 2, 1.6, '#E8C040'); out.push(el('g', { transform: `translate(${x - 2} ${y - 2})` }, el('g', { class: `seq q${i % 3}` }, ...d.chemins()))); });
  return out;
}
const LS_W = 192;

// ——————————————————————————————— 13. Les règles : la salle du rouleau ———————————————————————————————
export function fondRegles() {
  const f = new Toile(L, H);
  mur(f, 0, 100, '#C9B58A', '#4a2c1c'); for (const x of [0, 108, 228, 330]) poteau(f, x, 5, 100, 12, '#5a3a24');
  shoji(f, 36, 16, 66, 70, { cols: 3, rangs: 5 }); shoji(f, 240, 16, 66, 70, { cols: 3, rangs: 5 });
  tatami(f, 100, rampe('#9A9A52', 0.2, 0.06, -0.24));
  f.rect(-CX, 100, L, 3, '#3a2414'); f.rect(120, 40, 96, 52, '#8a1f1c'); f.rect(124, 44, 88, 44, '#F4EAD0'); f.rect(166, 56, 4, 24, '#2a1a10'); f.rect(154, 62, 28, 4, '#2a1a10'); f.rect(120, 38, 96, 3, '#3a2414');
  const m = new Toile(L, H); lampe(m, 168, 18, { halo: '#FFE9A8' });
  return [calque(f, 0.2), calque(m, 0.5)];
}
export function plateauRegles() {
  const out = [], pu = new Toile(46, 62);
  partie(pu, (m) => { m.poly([[4, 10], [42, 10], [38, 60], [8, 60]], 1); }, rampe('#7a4e2e'), { pente: 0.3 }); pu.poly([[0, 8], [46, 8], [42, 14], [4, 14]], '#9A6238'); pu.rect(0, 8, 46, 1, '#C79860'); pu.rect(14, 24, 18, 12, '#A3302A'); pu.cadre(14, 24, 18, 12, '#3a2414');
  out.push(poser(pu, 100, 78));
  const ro = new Toile(40, 22); ro.rect(2, 4, 36, 14, '#F4E7C4'); ro.cadre(2, 4, 36, 14, '#C8B58A'); for (let k = 0; k < 3; k++) ro.rect(6, 8 + k * 4, 28 - k * 4, 1, '#7c6a4a'); ro.rect(0, 2, 5, 18, '#8a5a30'); ro.rect(35, 2, 5, 18, '#8a5a30');
  out.push(poser(ro, 108, 62, 'a-flotte'));
  const ba = new Toile(54, 52); ba.rect(26, 6, 3, 44, '#7a4e2e'); ba.rect(14, 48, 26, 4, '#5a3a20'); ba.ligne(6, 12, 48, 12, '#C9A040', 2); ba.disc(27, 6, 3, '#E8C040');
  for (const x of [6, 48]) { ba.ligne(x, 12, x - 5, 30, '#8a8470'); ba.ligne(x, 12, x + 5, 30, '#8a8470'); ba.poly([[x - 8, 30], [x + 8, 30], [x + 5, 34], [x - 5, 34]], '#C9A040'); }
  out.push(poser(ba, 146, 84, 'a-tic'));
  const oe = new Toile(40, 22); oe.ell(20, 11, 18, 9, '#FBF4E2'); oe.cadre(0, 0, 0, 0, 0); oe.disc(20, 11, 6, '#4A8A6A'); oe.disc(20, 11, 3, '#1d1418'); oe.px(18, 9, '#fff'); oe.ligne(3, 20, 37, 2, '#B3281F', 3); oe.contour('#2a1a10');
  out.push(poser(oe, 144, 24, 'a-lueur'));
  return out;
}

// ——————————————————————————————— 14. Le créateur : le bureau, le soir ———————————————————————————————
export function fondCreateur() {
  const f = new Toile(L, H);
  for (let y = 0; y < H; y++) for (let x = -CX; x < L - CX; x++) f.px(x, y, seuil(x, y) < 0.12 ? '#2a2038' : '#221a30');
  f.rect(-CX, 112, L, 32, '#2e2230'); f.rect(-CX, 112, L, 2, '#4a3a4a');
  // fenêtre sur la ville la nuit
  f.rect(100, 14, 140, 88, '#3a2a40'); const ciN = new Toile(L, H); ciN.ox = CX; ciel(ciN, ['#0A0F38', '#141B5A', '#26338A', '#4A4FA0'], 18, 96); etoiles(ciN, 30, 4, 50);
  for (let y = 18; y < 96; y++) for (let x = 104; x < 236; x++) f.px(x, y, ciN.get(x, y) ? ciN.pal[ciN.get(x, y)] : '#0A0F38');
  const r = alea(14);
  for (let x = 104; x < 236; x += 7 + Math.floor(r() * 9)) { const h = 14 + Math.floor(r() * 34), w = 6 + Math.floor(r() * 7); f.rect(x, 96 - h, w, h, '#161230'); for (let j = 98 - h; j < 94; j += 4) for (let i = x + 1; i < x + w - 1; i += 3) if (r() < 0.5) f.rect(i, j, 2, 2, r() < 0.6 ? '#FFD97A' : '#9FD0F0'); }
  f.rect(100, 14, 140, 3, '#5a4a60'); f.rect(100, 99, 140, 4, '#5a4a60'); f.rect(168, 14, 4, 88, '#5a4a60'); f.rect(100, 14, 4, 88, '#5a4a60'); f.rect(236, 14, 4, 88, '#5a4a60');
  const m = new Toile(L, H); lampe(m, 270, 70, { halo: '#FFB85A' });
  return [calque(f, 0.2), calque(m, 0.5)];
}
export function plateauCreateur() {
  const out = [], tb = new Toile(120, 30); table(tb, 0, 0, 120, 26, '#6a4528'); out.push(poser(tb, 72, 118));
  // pile de manuels du JLPT
  [['#A3302A', 'N1', 40], ['#2E4F7A', 'N2', 36], ['#3C6B4A', 'N3', 38], ['#C9A040', 'N4', 34]].forEach(([c, n, w], i) => { const l = new Toile(w, 9); livre(l, 0, 0, w, 9, c); out.push(poser(l, 96 + (i % 2) * 3, 109 - i * 9), mot(96 + w / 2 + (i % 2) * 3, 117 - i * 9, n, 6, '#F7F0E0')); });
  // lampe de bureau
  const la = new Toile(30, 50); la.rect(4, 46, 22, 4, '#2a2630'); la.ligne(12, 46, 8, 22, '#8E94A0', 2); la.ligne(8, 22, 20, 8, '#8E94A0', 2); la.poly([[14, 4], [30, 10], [26, 18], [10, 12]], '#E8883A'); la.rect(14, 15, 10, 3, '#FFE9A8');
  out.push(poser(la, 150, 68));
  for (let i = 0; i < 3; i++) { const g = new Toile(5, 5); g.disc(2, 2, 1.5, '#FFE9A8'); out.push(el('g', { transform: `translate(${166 + i * 4} ${98 + i * 4})` }, el('g', { class: `a-lueur` }, ...g.chemins()))); }
  // tasse de café fumante
  const ta = new Toile(18, 14); tasse(ta, 1, 2, { c: '#F7F0E0', cafe: '#3a2010' }); out.push(poser(ta, 134, 108));
  for (let k = 0; k < 3; k++) { const v = new Toile(8, 12); v.courbe(4, 11, 0, 6, 4, 0, '#F4F0E8', 1); out.push(el('g', { transform: `translate(${137 + k * 3} 94)` }, el('g', { class: `fume f${k}` }, ...v.chemins()))); }
  // plume dans un encrier
  const pl = new Toile(24, 38); pl.rect(6, 28, 12, 9, '#2a2630'); pl.rect(7, 29, 10, 2, '#4a4a66'); pl.ligne(12, 28, 20, 4, '#F7F0E0', 2); pl.poly([[20, 4], [16, 14], [12, 26], [22, 12]], '#E8DCC0'); pl.ligne(12, 28, 20, 4, '#B8A890');
  out.push(poser(pl, 178, 90, 'a-flotte'));
  // petite tasse Ko-fi
  const ko = new Toile(22, 20); partie(ko, (m) => m.poly([[1, 4], [17, 4], [15, 18], [3, 18]], 1), rampe('#29ABE0', 0.3, 0.1, -0.3), { pente: 0.5 }); ko.rect(1, 4, 16, 2, '#1d1418'); ko.rect(17, 7, 4, 2, '#29ABE0'); ko.rect(19, 7, 2, 6, '#29ABE0'); ko.rect(15, 12, 5, 2, '#29ABE0'); ko.poly([[5, 9], [13, 9], [9, 15]], '#E0473F'); ko.disc(7, 9, 2.2, '#E0473F'); ko.disc(11, 9, 2.2, '#E0473F');
  out.push(poser(ko, 166, 110));
  return out;
}

// ——————————————————————————————— 15. C'est parti : le chemin au coucher du soleil ———————————————————————————————
export function fondFin() {
  const c = new Toile(L, H);
  ciel(c, ['#2A1850', '#5E2A7A', '#A03C78', '#E0624A', '#F6A650', '#FFD58A'], 0, 100); etoiles(c, 24, 3, 24, '#E9D8F0'); astre(c, 168, 98, 22, '#FFE9A8', '#FFC878');
  for (const [x, y, w, g] of [[50, 36, 80, 2], [260, 48, 70, 5], [330, 24, 50, 8], [-40, 56, 60, 6]]) nuage(c, x, y, w, rampe('#F29A7A', 0.3, 0.1, -0.3), g);
  oiseaux(c, [[100, 40], [114, 34], [230, 60]], '#3a1a3a');
  const far = new Toile(L, H); crete(far, { base: 98, amp: 12, graine: 3, ramp: rampe('#6A2E70', 0.2, 0.06, -0.2), fuji: { cx: 250, y: 56, l: 56, h: 44 } }); crete(far, { base: 106, amp: 8, graine: 6, ramp: rampe('#4A2468', 0.2, 0.06, -0.25) });
  torii(far, 168, 110, 24, 20, '#9A3A3E', '#2a1830'); brume(far, 104, 118, '#E88A70', 3, 0.5);
  const mid = new Toile(L, H), r = alea(21);
  for (let x = 4 - CX; x < L - CX; x += 12 + Math.floor(r() * 8)) if (Math.abs(x - 168) > 30) conifere(mid, x, 124, 32 + Math.floor(r() * 24), rampe('#2E2A5A', 0.2, 0.06, -0.3), '#1a1228');
  const sol = new Toile(L, H); herbe(sol, 116, H, rampe('#3A5A4A', 0.3, 0.1, -0.3), 5, { fleurs: ['#F2A0A0', '#FFD58A'] });
  sentier(sol, 168, 112, 6, 150, H, rampe('#C98A6A', 0.25, 0.1, -0.3), 0);
  const avant = new Toile(L, H); tronc(avant, 12 - CX, 0, 144, 24, rampe('#3a2438', 0.2, 0.06, -0.3), -3); tronc(avant, 324 + CX, 0, 144, 24, rampe('#3a2438', 0.2, 0.06, -0.3), 3);
  for (const [x, y, rr] of [[10 - CX, 10, 26], [330 + CX, 8, 26]]) feuillu(avant, x, y, rr, rampe('#E0873B', 0.3, 0.1, -0.3), x);
  return [calque(c, 0.02), calque(far, 0.1), calque(mid, 0.3), calque(sol, 0.6), calque(avant, 1, '', lucioles(10, 9, [CX + 60, 30, 220, 80], 'feuille'))];
}
export function plateauFin() {
  const out = [];
  for (const [x, y, h] of [[118, 130, 26], [172, 126, 24]]) { const l = new Toile(30, 40); lanterneIshi(l, 15, 38, h, '#FFE9A8'); out.push(poser(l, x - 15, y - 36)); }
  return out;
}

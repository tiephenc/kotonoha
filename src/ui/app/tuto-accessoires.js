// KOTONOHA · présentation : les accessoires du plateau, un petit groupe par étape (deux ou trois objets au plus, qui illustrent ce que
// dit le renard). Grille de 192 × 144 ; le renard occupe la gauche (x jusqu'à environ 90), les accessoires la droite (x de 96 à 190).
// Chaque accessoire est un groupe `<g data-acc>` : les tests vérifient qu'ils ne se chevauchent pas, ne touchent pas le renard et
// restent dans la scène. Au plus un mouvement discret par scène (classes `a-*` de tuto-scenes.css, toutes confinées sous `.film-scene`).
import { Toile, partie, el, kana, rampe, nuage, table, livre, lanterneIshi, poteau } from './tuto-peinture.js';
import { imageAvatar } from './espaces/maison/avatar.js';
import { PALETTE } from './espaces/maison/pixel.js';

const T = (w, h) => new Toile(w, h);
/** Une toile placée dans un accessoire. */
const tt = (t, x = 0, y = 0, classe = '') => el('g', { transform: `translate(${x} ${y})`, class: classe || undefined }, ...t.chemins());
/** Accessoire : groupe repérable (`data-acc`), placé en (x, y) sur la grille. `classe` : mouvement discret éventuel. */
const acc = (nom, x, y, enfants, classe) => el('g', { class: 'film-acc-g', 'data-acc': nom, transform: `translate(${x} ${y})` }, el('g', { class: classe || undefined }, ...enfants));
/** Texte japonais exact (déjà présent dans le site) ou court texte latin. */
const mot = (x, y, s, taille, fill) => kana(x, y, s, taille, fill);
const PAPIER = '#FBF4E2', BOIS = '#6a4528', ENCRE = '#2a1a10', CIEL = '#CFE8F6', GAR = '#A3302A', INDIGO = '#2E4F7A';

// 1. Bonjour : le panneau de l'entrée et une lanterne de pierre
export function plateauBonjour() {
  const t = T(60, 60);
  poteau(t, 6, 14, 58, 5, BOIS); poteau(t, 49, 14, 58, 5, BOIS);
  partie(t, (m) => m.rect(2, 4, 56, 24, 1), rampe('#A9763F', 0.28, 0.1, -0.3), { pente: 0.15, seuils: [0.12, 0.4, 0.78] });
  t.cadre(2, 4, 56, 24, '#3a2414'); t.rect(4, 6, 52, 1, '#C79860');
  const l = T(30, 40); lanterneIshi(l, 15, 38, 30, '#FFE9A8');
  return [acc('panneau', 98, 76, [tt(t), mot(30, 22, '言の葉', 14, ENCRE)]), acc('lanterne', 160, 98, [tt(l)], 'a-lueur')];
}

// 2. Le but : deux feuilles-mots (« les feuilles des mots »)
const feuilleMot = (x, y, s, teinte, classe) => {
  const t = T(34, 26); partie(t, (m) => m.ell(17, 13, 16, 12, 1), rampe(teinte, 0.3, 0.1, -0.25), { pente: 0.4 });
  return acc(`feuille-${s}`, x, y, [tt(t), mot(17, 19, s, 14, ENCRE)], classe);
};
export const plateauBut = () => [feuilleMot(106, 28, '言', '#7FCB4F', 'a-flotte'), feuilleMot(146, 66, '葉', '#E8B13A')];

// 3. Apprendre : un livre ouvert (kana) sur une table basse, et un kanji tracé trait par trait
export function plateauApprendre() {
  const t = T(84, 48); table(t, 0, 24, 84, 24, '#7a4e2e');
  const lv = T(46, 24);
  partie(lv, (m) => m.poly([[1, 22], [23, 18], [23, 2], [1, 5]], 1), rampe('#F6EBD0', 0.1, 0.02, -0.14), { pente: 0.2 });
  partie(lv, (m) => m.poly([[45, 22], [23, 18], [23, 2], [45, 5]], 1), rampe('#F6EBD0', 0.1, 0.02, -0.14), { pente: 0.2 });
  lv.rect(22, 2, 2, 17, '#8a6a4a'); lv.cadre(0, 3, 1, 19, '#6a3a24'); lv.ligne(1, 22, 23, 19, '#6a3a24'); lv.ligne(45, 22, 23, 19, '#6a3a24');
  for (let k = 0; k < 4; k++) { lv.ligne(4, 7 + k * 3, 19, 5 + k * 3, '#6d6049'); lv.ligne(27, 5 + k * 3, 42, 7 + k * 3, '#6d6049'); }
  const livreEtTable = acc('livre', 98, 90, [tt(t), tt(lv, 19, 3), mot(31, 16, 'あ', 10, GAR), mot(50, 16, 'か', 10, INDIGO)]);
  const p = T(36, 40); p.rect(0, 0, 36, 40, '#F8F1DA'); p.cadre(0, 0, 36, 40, '#C8B58A'); p.rect(0, 38, 36, 2, '#B9A476');
  const traits = [[[10, 8], [10, 30]], [[10, 8], [26, 8], [26, 30]], [[10, 19], [26, 19]], [[10, 30], [26, 30]]];
  const sequence = traits.map((pts, i) => { const s = T(36, 40); for (let k = 0; k + 1 < pts.length; k++) s.ligne(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], '#1d1418', 3); return tt(s, 0, 0, `a-seq q${i}`); });
  return [livreEtTable, acc('trace', 150, 36, [tt(p), ...sequence])];
}

// 4. Pratiquer : le calendrier des révisions espacées, la copie d'examen et son tampon, le minuteur
export function plateauPratiquer() {
  const cal = T(52, 46);
  cal.rect(0, 0, 52, 46, PAPIER); cal.cadre(0, 0, 52, 46, BOIS); cal.rect(1, 1, 50, 8, GAR);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cal.cadre(3 + c * 8, 12 + r * 8, 7, 7, '#D8C9A4');
  const fiches = [[0, 0], [1, 0], [3, 0], [1, 1], [0, 3]].map(([c, r], i) => {
    const fi = T(7, 7); fi.rect(0, 0, 7, 7, '#FFE9A8'); fi.cadre(0, 0, 7, 7, GAR);
    return tt(fi, 3 + [0, 8, 24, 32, 16][i], 12 + [0, 0, 0, 8, 24][i], `a-seq q${i}`);
  });
  const ex = T(46, 56);
  ex.rect(0, 0, 46, 56, '#FBF6E8'); ex.cadre(0, 0, 46, 56, '#C8B58A'); for (let k = 0; k < 8; k++) ex.rect(5, 8 + k * 6, 30 - (k % 3) * 4, 1, '#8a8470');
  ex.rect(5, 3, 18, 2, INDIGO); for (let k = 0; k < 3; k++) ex.cadre(34, 8 + k * 14, 5, 5, INDIGO);
  const st = T(26, 26); st.disc(13, 13, 11.5, '#B3281F'); st.ell(13, 13, 8.5, 8.5, 0);
  for (let a = 0; a < 90; a++) { const r = a * Math.PI / 45; st.px(13 + Math.cos(r) * 11, 13 + Math.sin(r) * 11, '#C93B2B'); }
  st.ligne(7, 13, 11, 18, '#C93B2B', 2); st.ligne(11, 18, 20, 7, '#C93B2B', 2);
  const mn = T(20, 22); partie(mn, (m) => m.disc(10, 12, 9, 1), rampe('#D8402A'), { pente: 0.3 }); mn.disc(10, 12, 6, '#FFF6E0'); mn.ligne(10, 12, 10, 8, ENCRE); mn.ligne(10, 12, 13, 14, GAR); mn.rect(8, 1, 4, 2, '#2a2024'); mn.rect(4, 2, 2, 2, '#2a2024'); mn.rect(14, 2, 2, 2, '#2a2024');
  return [acc('calendrier', 98, 10, [tt(cal), ...fiches, mot(26, 7, '1・3・7', 7, PAPIER)]), acc('minuteur', 164, 16, [tt(mn)]), acc('copie', 138, 72, [tt(ex), tt(st, 16, 26)])];
}

// 5. Explorer : un rouleau d'histoire, un kamon, la radio de la Détente
export function plateauExplorer() {
  const rl = T(40, 22); rl.rect(2, 3, 34, 16, '#F4E7C4'); rl.cadre(2, 3, 34, 16, '#C8B58A'); for (let k = 0; k < 3; k++) rl.rect(6, 7 + k * 4, 26 - k * 3, 1, '#7c6a4a');
  rl.rect(0, 1, 5, 20, '#8a5a30'); rl.rect(34, 1, 5, 20, '#8a5a30'); rl.rect(0, 0, 5, 1, '#3a2414'); rl.rect(34, 0, 5, 1, '#3a2414');
  const k = T(22, 22); k.disc(11, 11, 10, '#1d1418'); k.disc(11, 11, 8, '#F7F0E0');
  for (let a = 0; a < 3; a++) { const r = a * 2.094 - 1.57; k.disc(11 + Math.cos(r) * 3.6, 11 + Math.sin(r) * 3.6, 2.6, '#1d1418'); }
  const ra = T(40, 26); partie(ra, (m) => m.rect(0, 4, 40, 22, 1), rampe('#B2492F'), { pente: 0.1 }); ra.rect(3, 8, 20, 14, '#2a2024'); for (let y = 10; y < 21; y += 2) ra.rect(5, y, 16, 1, '#6a5a4a');
  ra.disc(31, 12, 5, '#F2E2B8'); ra.disc(31, 12, 2, '#B2492F'); ra.rect(25, 20, 12, 2, '#F2E2B8'); ra.ligne(30, 4, 38, -2, '#C0C0C0');
  const note = T(8, 10); note.disc(2, 8, 2, '#E8C040'); note.rect(3, 1, 1, 8, '#E8C040'); note.rect(3, 1, 4, 2, '#E8C040');
  return [acc('rouleau', 102, 36, [tt(rl)], 'a-flotte'), acc('kamon', 156, 22, [tt(k)]), acc('radio', 120, 100, [tt(ra, 0, 4), tt(note, 46, 2), tt(note, 54, -8)])];
}

// 6. Secrets : une vignette de saison, la loupe de la recherche, un coffre entrouvert
export function plateauSecrets() {
  const v = T(24, 28); v.rect(0, 3, 24, 25, BOIS); v.rect(1, 4, 22, 23, '#F6C9D6');
  for (const [x, y] of [[7, 10], [15, 14], [10, 19], [17, 8]]) { v.disc(x, y, 2.4, '#fff'); v.px(x, y, '#E8789A'); }
  v.ligne(2, 24, 22, 20, BOIS); v.cadre(0, 3, 24, 25, '#3a2414'); v.rect(11, 0, 1, 4, '#3a2414');
  const lp = T(34, 34); lp.disc(13, 13, 11, BOIS); lp.disc(13, 13, 9, CIEL); lp.disc(10, 9, 3, '#fff'); lp.ligne(21, 21, 31, 31, BOIS, 3);
  const cf = T(44, 34); partie(cf, (m) => m.rect(2, 14, 40, 18, 1), rampe('#8a5530'), { pente: 0.2 }); partie(cf, (m) => { m.poly([[2, 14], [8, 4], [36, 4], [42, 14]], 1); }, rampe('#9a6238', 0.3, 0.12, -0.28), { pente: 0.2 });
  cf.rect(2, 20, 40, 2, '#C9A040'); cf.rect(19, 18, 6, 8, '#E8C040'); cf.rect(21, 21, 2, 3, '#3a2a10'); cf.cadre(2, 14, 40, 18, '#2a1810'); cf.rect(2, 12, 40, 3, '#2a1810');
  for (let i = 0; i < 6; i++) cf.px(6 + i * 6, 12, '#FFE9A8');
  return [acc('saison', 146, 16, [tt(v)]), acc('loupe', 102, 50, [tt(lp), mot(13, 17, '言', 12, ENCRE)], 'a-flotte'), acc('coffre', 130, 98, [tt(cf)])];
}

// 7. Conseils : trois pousses au fil des jours, la carte retournée (rappel actif), la boussole du test
export function plateauConseils() {
  const plant = (st) => {
    const p = T(26, 40); p.ell(13, 36, 11, 4, '#4a2c1c'); p.ell(13, 35, 11, 3, '#6a4128');
    p.ligne(13, 34, 13, st === 0 ? 29 : st === 1 ? 20 : 8, '#3FA24A', 2);
    if (st === 0) { p.ell(9, 29, 4, 2.2, '#5CC45A'); p.ell(17, 28, 4, 2.2, '#4CB04A'); }
    if (st >= 1) for (const [x, y, s] of [[8, 26, 5], [18, 22, 5], [8, 18, 4]]) { p.ell(x, y, s, 2.4, '#58BC52'); p.px(x, y, '#A8E888'); }
    if (st === 2) { for (let a = 0; a < 6; a++) { const r = a * 1.047; p.disc(13 + Math.cos(r) * 4.2, 8 + Math.sin(r) * 4.2, 2.8, '#F6A0C0'); } p.disc(13, 8, 2.6, '#FFD23F'); }
    return p;
  };
  const pots = [0, 1, 2].flatMap((s, i) => { const j = T(26, 8); j.rect(0, 0, 26, 3, '#7a5230'); j.rect(2, 3, 22, 5, '#5a3a20'); return [tt(plant(s), i * 30, 0), tt(j, i * 30, 38)]; });
  const ca = T(26, 34); ca.rect(0, 0, 26, 34, '#FFF8E6'); ca.cadre(0, 0, 26, 34, GAR); ca.rect(3, 3, 20, 1, GAR);
  const bo = T(30, 30); bo.disc(15, 15, 14, BOIS); bo.disc(15, 15, 12, '#F6EBD0'); for (let a = 0; a < 8; a++) { const r = a * 0.785; bo.px(15 + Math.cos(r) * 10, 15 + Math.sin(r) * 10, BOIS); }
  bo.poly([[15, 4], [18, 15], [12, 15]], '#B3281F'); bo.poly([[15, 26], [18, 15], [12, 15]], '#2a2630'); bo.disc(15, 15, 1.6, '#E8C040');
  return [acc('plantes', 96, 92, pots), acc('carte', 98, 20, [tt(ca), mot(13, 24, '?', 16, GAR)], 'a-retourne'), acc('boussole', 150, 28, [tt(bo)])];
}

// 8. Session : les pages de juillet et de décembre ; le tampon entoure décembre
function page(titre, rouge) {
  const c = T(40, 56); c.rect(0, 0, 40, 56, PAPIER); c.cadre(0, 0, 40, 56, BOIS); c.rect(1, 1, 38, 12, GAR); c.rect(1, 13, 38, 1, '#7a1f1a');
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) c.rect(3 + k * 7, 19 + r * 9, 5, 6, '#E3D6B4');
  if (rouge) c.cadre(3 + 2 * 7 - 1, 19 + 2 * 9 - 1, 7, 8, GAR);
  return [tt(c), mot(20, 11, titre, 10, PAPIER)];
}
export function plateauSession() {
  const cr = T(30, 30); cr.disc(15, 15, 14, '#B3281F'); cr.disc(15, 15, 12, 0);
  return [acc('juillet', 98, 44, page('7月', false)), acc('decembre', 148, 44, [...page('12月', true), tt(cr, 5, 8, 'a-tampon')])];
}

// 9. Départ : un poteau indicateur N5 à N1 et la boussole du test de positionnement
export function plateauDepart() {
  const p = T(8, 102); partie(p, (m) => m.rect(2, 0, 4, 102, 1), rampe('#7a4e2e'), { pente: 0.9 });
  const out = [tt(p, 38, 0)];
  [['N5', '#6FBA4A'], ['N4', '#8DC84A'], ['N3', '#E8C040'], ['N2', '#E8883A'], ['N1', '#C8421E']].forEach(([n, c], i) => {
    const b = T(40, 16), dir = i % 2 ? -1 : 1, y = 80 - i * 17;
    partie(b, (m) => { if (dir > 0) m.poly([[0, 1], [32, 1], [39, 8], [32, 15], [0, 15]], 1); else m.poly([[39, 1], [7, 1], [0, 8], [7, 15], [39, 15]], 1); }, rampe(c, 0.3, 0.1, -0.3), { pente: 0.2 });
    out.push(tt(b, dir > 0 ? 39 : 9, y, i === 0 ? 'a-lueur' : ''), mot(dir > 0 ? 54 : 28, y + 12, n, 11, '#1d1418'));
  });
  const q = T(22, 22); q.disc(11, 11, 10, INDIGO); q.disc(11, 11, 8, '#F6EBD0'); q.poly([[11, 3], [13, 11], [9, 11]], '#B3281F'); q.poly([[11, 19], [13, 11], [9, 11]], '#2a2630'); q.disc(11, 11, 1.4, '#E8C040');
  return [acc('poteau', 100, 34, out), acc('boussole', 160, 8, [tt(q)])];
}

// 10. Rythme : trois tasses de plus en plus pleines sur une table basse, un sablier
export function plateauRythme() {
  const tb = T(92, 28); table(tb, 0, 4, 92, 24, '#7a4e2e');
  const enfants = [tt(tb, 0, 38)];
  [['#F7F0E0', 10, 12, 1], ['#E8DCC0', 13, 15, 2], ['#D8C8A0', 16, 19, 3]].forEach(([c, w, h, n], i) => {
    const x = 10 + i * 28, t = T(24, 24); partie(t, (m) => m.poly([[12 - w / 2, 24 - h], [12 + w / 2, 24 - h], [12 + w / 2 - 2, 24], [12 - w / 2 + 2, 24]], 1), rampe(c, 0.2, 0.06, -0.2), { pente: 0.6 });
    t.rect(12 - w / 2, 24 - h, w, 2, '#5a8a3a'); t.rect(12 - w / 2 + 1, 24 - h, w - 2, 1, '#8ABC5A'); t.rect(12 - w / 2 + 2, 24 - h + 5, w - 4, 2, GAR);
    enfants.push(tt(t, x, 20));
    for (let k = 0; k < n; k++) { const v = T(8, 12); v.courbe(4, 11, 0, 6, 4, 0, '#F4F0E8', 1); v.courbe(5, 11, 9, 6, 5, 1, '#F4F0E8', 1); enfants.push(tt(v, x + 6 + k * 3, 20 + 24 - h - 14, 'a-fume')); }
  });
  const sb = T(18, 24); sb.ell(9, 6, 8, 5, CIEL); sb.rect(1, 6, 16, 12, CIEL); sb.rect(3, 3, 12, 15, 0); sb.poly([[1, 3], [17, 3], [10, 12], [8, 12]], CIEL); sb.poly([[1, 21], [17, 21], [10, 12], [8, 12]], '#F2D49A'); sb.rect(0, 0, 18, 2, BOIS); sb.rect(0, 22, 18, 2, BOIS);
  return [acc('tasses', 98, 70, enfants), acc('sablier', 150, 28, [tt(sb)])];
}

// 11. Confort : le réglage jour / nuit, des lunettes pour la lecture
export function plateauPerso() {
  const b = T(72, 28); b.rect(0, 0, 72, 28, '#2a2630'); b.rect(1, 1, 70, 26, '#E8DCC0'); b.rect(2, 2, 34, 24, '#FFE066'); b.rect(36, 2, 34, 24, '#2B3A8A');
  b.disc(19, 14, 7, '#F29A2E'); b.disc(53, 14, 7, '#F6EBC0'); b.disc(56, 12, 6, '#2B3A8A');
  const lu = T(44, 22); lu.cadre(2, 4, 16, 14, '#2a2630'); lu.cadre(24, 4, 16, 14, '#2a2630'); lu.rect(18, 9, 6, 2, '#2a2630'); lu.rect(3, 5, 14, 12, CIEL); lu.rect(25, 5, 14, 12, CIEL); lu.rect(0, 6, 3, 2, '#2a2630'); lu.rect(40, 6, 3, 2, '#2a2630');
  return [acc('jour-nuit', 100, 38, [tt(b)]), acc('lunettes', 118, 92, [tt(lu)])];
}

// 12. Compte : un nuage, un téléphone, un ordinateur portable
export function plateauCompte() {
  const nu = T(70, 40); nuage(nu, 35, 32, 64, rampe('#FFFFFF', 0, 0, -0.08).map((v, i) => i === 3 ? '#B7CCEA' : v), 4);
  const tel = T(22, 36); partie(tel, (m) => m.rect(0, 0, 22, 36, 1), rampe('#2a2630', 0.3, 0.1, -0.3), { pente: 0.3 }); tel.rect(2, 3, 18, 28, CIEL); tel.rect(4, 6, 14, 5, '#fff'); tel.rect(4, 14, 10, 2, '#6C8CC0'); tel.rect(4, 19, 12, 2, '#6C8CC0'); tel.rect(9, 33, 4, 1, '#888');
  const pc = T(50, 36); pc.rect(4, 0, 42, 28, '#2a2630'); pc.rect(6, 2, 38, 24, CIEL); pc.rect(9, 5, 20, 3, '#fff'); pc.rect(9, 11, 28, 2, '#6C8CC0'); pc.rect(9, 16, 22, 2, '#6C8CC0'); pc.poly([[0, 34], [50, 34], [46, 28], [4, 28]], '#8E94A0'); pc.rect(0, 34, 50, 2, '#5a5f6a');
  return [acc('nuage', 110, 14, [tt(nu)], 'a-flotte'), acc('telephone', 100, 98, [tt(tel)]), acc('portable', 136, 98, [tt(pc)])];
}

// 13. Règles : un œil barré (aucun traceur), un rouleau (mentions et licences)
export function plateauRegles() {
  const oe = T(56, 30); oe.ell(28, 15, 26, 12, '#FBF4E2'); oe.disc(28, 15, 9, '#4A8A6A'); oe.disc(28, 15, 4, '#1d1418'); oe.px(25, 12, '#fff'); oe.contour('#2a1a10'); oe.ligne(4, 28, 52, 2, '#B3281F', 3);
  const ro = T(40, 22); ro.rect(2, 3, 34, 16, '#F4E7C4'); ro.cadre(2, 3, 34, 16, '#C8B58A'); for (let k = 0; k < 3; k++) ro.rect(6, 7 + k * 4, 26 - k * 4, 1, '#7c6a4a'); ro.rect(0, 1, 5, 20, '#8a5a30'); ro.rect(34, 1, 5, 20, '#8a5a30');
  return [acc('oeil', 108, 36, [tt(oe)], 'a-lueur'), acc('rouleau', 126, 94, [tt(ro)])];
}

// 14. Créateur : une pile de manuels sous une lampe, la tasse de soutien
export function plateauCreateur() {
  const enfants = [];
  [['#A3302A', 'N1', 40], ['#2E4F7A', 'N2', 36], ['#3C6B4A', 'N3', 38], ['#C9A040', 'N4', 34]].forEach(([c, n, w], i) => {
    const l = T(w, 9); livre(l, 0, 0, w, 9, c); enfants.push(tt(l, (i % 2) * 3, 56 - i * 9), mot(w / 2 + (i % 2) * 3, 63 - i * 9, n, 6, PAPIER));
  });
  const la = T(30, 40); la.rect(4, 36, 22, 4, '#2a2630'); la.ligne(12, 36, 8, 18, '#8E94A0', 2); la.ligne(8, 18, 20, 6, '#8E94A0', 2); la.poly([[14, 2], [30, 8], [26, 16], [10, 10]], '#E8883A'); la.rect(14, 13, 10, 3, '#FFE9A8');
  enfants.push(tt(la, 5, 20 - 3));
  const ko = T(22, 20); partie(ko, (m) => m.poly([[1, 4], [17, 4], [15, 18], [3, 18]], 1), rampe('#29ABE0', 0.3, 0.1, -0.3), { pente: 0.5 }); ko.rect(1, 4, 16, 2, '#1d1418'); ko.rect(17, 7, 4, 2, '#29ABE0'); ko.rect(19, 7, 2, 6, '#29ABE0'); ko.rect(15, 12, 5, 2, '#29ABE0'); ko.poly([[5, 9], [13, 9], [9, 15]], '#E0473F'); ko.disc(7, 9, 2.2, '#E0473F'); ko.disc(11, 9, 2.2, '#E0473F');
  // le créateur en mini avatar (créateur d'avatar de la maison, 16 × 24), debout entre ses manuels et la tasse
  const moi = T(16, 24);
  imageAvatar({ tenue: 'haori', coiffure: 'courts', cheveux: 'noirs', peau: 'claire' }).forEach((l, y) => [...l].forEach((ch, x) => { if (PALETTE[ch]) moi.px(x, y, PALETTE[ch]); }));
  return [acc('manuels', 100, 66, enfants, 'a-lueur'), acc('createur', 148, 108, [tt(moi)]), acc('soutien', 168, 112, [tt(ko)])];
}

// 15. C'est parti : deux lanternes de pierre au bord du chemin
export function plateauFin() {
  const l1 = T(30, 40); lanterneIshi(l1, 15, 38, 28, '#FFE9A8');
  const l2 = T(30, 40); lanterneIshi(l2, 15, 38, 24, '#FFE9A8');
  return [acc('lanterne-a', 108, 98, [tt(l1)], 'a-lueur'), acc('lanterne-b', 156, 98, [tt(l2)])];
}

export const ACCESSOIRES = { bonjour: plateauBonjour, but: plateauBut, apprendre: plateauApprendre, pratiquer: plateauPratiquer, explorer: plateauExplorer, secrets: plateauSecrets,
  conseils: plateauConseils, session: plateauSession, depart: plateauDepart, rythme: plateauRythme, perso: plateauPerso, compte: plateauCompte, regles: plateauRegles,
  createur: plateauCreateur, fin: plateauFin };

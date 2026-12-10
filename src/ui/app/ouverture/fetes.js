// KOTONOHA · ouverture : décors des jours de fête, posés sur la scène de la saison (ouverture.js). Ils ne remplacent rien : un
// fond derrière la scène, un nom de fête écrit verticalement sur le côté.
//  Nouvel An (1er au 3 janvier, hiver) : le premier soleil de l'année (初日の出) monte derrière le cristal ; 謹賀新年.
//  Tanabata (7 juillet, été) : la Voie lactée traverse le ciel, Orihime (Véga) et Hikoboshi (Altaïr) brillent de part et d'autre,
//    des bandes de papier (tanzaku) se balancent ; 七夕.
//  Obon (13 au 16 août, été) : des lanternes flottantes (tōrō nagashi) dérivent sur l'eau, en bas de l'image ; お盆.
import { s, hasard, etoile } from './commun.js';

export const FETES = Object.freeze([
  { id: 'nouvel-an', saison: 'hiver', nom: 'Nouvel An', ja: '謹賀新年', jours: (m, j) => m === 1 && j <= 3 },
  { id: 'tanabata', saison: 'ete', nom: 'Tanabata', ja: '七夕', jours: (m, j) => m === 7 && j === 7 },
  { id: 'obon', saison: 'ete', nom: 'Obon', ja: 'お盆', jours: (m, j) => m === 8 && j >= 13 && j <= 16 },
]);

/** Nom de la fête en colonne, sur le bord droit, caractère par caractère. */
function colonne(ja, { W, paysage, outils }) {
  const { an, centre } = outils;
  const x = W - (paysage ? 96 : 70), y0 = paysage ? 150 : 200, pas = 58;
  return s('g', { class: 'ouv-fete-nom' }, [...ja].map((c, i) => an(centre(s('text', { class: 'k-jp k-vif', x, y: y0 + pas * i, 'text-anchor': 'middle', lang: 'ja' }, c)),
    [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'translateY(0px)' }], 4.4 + 0.12 * i, 0.5)));
}

const DECORS = {
  'nouvel-an'({ W, H, paysage, outils }) {
    const { an } = outils;
    // centré derrière le cristal de la scène d'hiver (hiver.js : ey, er)
    const r = paysage ? 165 : 220, cy = paysage ? 345 : 620;
    const soleil = an(s('circle', { class: 'k-vif ouv-fete-soleil', cx: W / 2, cy, r }), [{ transform: `translateY(${H - cy + r}px)` }, { transform: 'translateY(0px)' }], 0.1, 2.6, 'cubic-bezier(.2,.7,.2,1)');
    return { fond: s('g', {}, soleil), devant: colonne('謹賀新年', { W, paysage, outils }) };
  },
  tanabata({ W, H, paysage, outils }) {
    const { an, centre, fondu } = outils;
    const r = hasard(77), etoiles = [];
    // Voie lactée : bande diagonale d'étoiles, du coin bas gauche au coin haut droit
    // la rivière céleste : un voile flou (le groupe porte l'opacité, la ligne s'anime)
    const voie = s('g', { class: 'ouv-fete-voie' }, fondu(s('line', { class: 'k-lum-t', x1: 0, y1: H, x2: W, y2: 0, 'stroke-width': paysage ? 190 : 230 }), 0.2, 1.4));
    for (let i = 0; i < 170; i++) {
      const t = r(), large = (r() - 0.5) * (paysage ? 260 : 300);
      const x = t * W + large * 0.5, y = H - t * H + large * 0.5;
      etoiles.push(fondu(s('circle', { class: i % 4 ? 'k-lum' : 'k-vif', cx: x.toFixed(1), cy: y.toFixed(1), r: (1.2 + r() * 2.6).toFixed(1) }), 0.2 + t * 1.2, 0.6));
    }
    // Orihime et Hikoboshi, de part et d'autre de la rivière céleste ; elles s'éclairent ensemble à la fin
    const astres = [[W * 0.2, H * 0.3], [W * 0.8, H * 0.72]].map(([x, y]) => an(centre(s('path', { class: 'k-lum k-lueur', d: etoile(x, y, 18) })),
      [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.4)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }], 4.6, 0.8));
    // tanzaku : bandes de papier qui se balancent depuis le haut
    const tanzaku = [0.12, 0.27, 0.73, 0.88].map((f, i) => {
      const x = W * f, l = paysage ? 90 : 110;
      const bande = s('g', {}, s('line', { class: 'k-encre-t', x1: x, y1: 0, x2: x, y2: 30, 'stroke-width': 1.5 }),
        s('rect', { class: i % 2 ? 'k-vif' : 'k-noren', x: x - 11, y: 30, width: 22, height: l, rx: 2 }));
      const g = an(centre(s('g', {}, bande), 'center top'), [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], 0, 1.6 + 0.2 * i, 'ease-in-out');
      return an(s('g', {}, g), [{ transform: 'translateY(-200px)' }, { transform: 'translateY(0px)' }], 1.2 + 0.1 * i, 0.7, 'cubic-bezier(.2,.8,.3,1.2)');
    });
    return { fond: s('g', {}, voie, etoiles, astres), devant: s('g', {}, tanzaku, colonne('七夕', { W, paysage, outils })) };
  },
  obon({ W, H, paysage, outils }) {
    const { an } = outils;
    const eau = H - (paysage ? 40 : 120), n = paysage ? 6 : 4;
    // de part et d'autre du titre, jamais dessous
    const marge = paysage ? 360 : 0, cote = (W / 2 - marge - 60) / (n / 2);
    const lanternes = Array.from({ length: n }, (_, i) => {
      const k = i % (n / 2), x = i < n / 2 ? 60 + cote * (k + 0.5) : W - 60 - cote * (k + 0.5), corps = s('g', {},
        s('rect', { class: 'k-noren', x: -18, y: -6, width: 36, height: 6 }),
        s('rect', { class: 'k-lum k-lueur', x: -15, y: -40, width: 30, height: 34, rx: 3 }),
        s('rect', { class: 'k-noren', x: -18, y: -44, width: 36, height: 5 }),
        s('rect', { class: 'k-lum k-voile', x: -12, y: 4, width: 24, height: 26, rx: 4 })); // reflet dans l'eau
      const flotte = an(s('g', {}, corps), [{ transform: 'translate(-30px, 0px)' }, { transform: 'translate(30px, -4px)' }], 0, 5 + i * 0.3, 'ease-in-out');
      return an(s('g', { transform: `translate(${x.toFixed(1)} ${eau})` }, flotte), [{ opacity: 0 }, { opacity: 1 }], 0.3 + 0.25 * i, 0.8, 'ease-out');
    });
    const ligne = an(s('rect', { class: 'k-doux-t', x: 0, y: eau + 2, width: W, height: 1 }), [{ opacity: 0 }, { opacity: 1 }], 0.2, 0.6);
    return { fond: s('g', {}, ligne, lanternes), devant: colonne('お盆', { W, paysage, outils }) };
  },
};

/** Décor de la fête `id` : `{ fond, devant }` (éléments SVG), ou null. */
export const decorFete = (id, ctx) => DECORS[id]?.(ctx) ?? null;

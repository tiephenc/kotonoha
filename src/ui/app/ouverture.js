// KOTONOHA · ouverture animée « Le renard de 1984 » (générique néon façon logos des années 80), jouée pendant le vrai chargement
// (6,4 s) :
//  0,0 s  mise sous tension cathodique (une ligne blanche s'ouvre) ; 0,3 s un point rouge s'allume au centre ;
//  0,55 s le soleil se construit bande par bande depuis le centre (jaune → prune) ; 0,9 s trois anneaux néon se tracent ;
//  1,4 s  le masque de renard se trace au néon, trait après trait ; 2,75 s il s'allume (remplissage, éclat) ;
//  3,2 s  KOTONOHA arrive lettre par lettre, étiré, avec des fantômes cyan et magenta qui se rejoignent ; 3,85 s les ombres
//         empilées glissent en place ; 4,0 s le mot frappe ; 4,2 s filets, 言の葉 s'allume en grésillant ;
//  4,6 s  reflet sur les lettres, étincelles ; 5,2 s scintillement ; 5,85 s extinction cathodique.
// - Décision avant le premier rendu (theme-tot.js) : une fois par session d'onglet, sauf si désactivée (Réglages) ; `?ouverture` la force.
// - Porte « Toucher pour commencer » quand le son est actif : les navigateurs n'autorisent le son qu'après un geste. Carton
//   « Et si KOTONOHA avait eu son générique en 1984… », point rouge en veille à l'endroit où l'image démarre ; le geste (clic,
//   toucher, Entrée, Espace) lance image et musique ensemble ; Échap ou « Passer » ferment sans jouer.
// - Passable : bouton « Passer », Échap, clic ou toucher hors des boutons.
// - Mouvement réduit (système ou Réglages) : logo fixe, fondu, 1,7 s.
// - Son (ouverture-son.js) : lancé par le geste de la porte ; si le navigateur le refuse quand même, l'image continue et le
//   bouton « ♪ Activer le son » le relance, calé sur l'image en cours. Désactivable dans les Réglages (pas de porte alors).
// Tout est construit par le DOM et animé par l'API Web Animations : aucun style en ligne, conforme à la politique de sécurité.
import { NOIR, COULEURS as C, CENTRE, SOLEIL, BANDES, ANNEAUX, RENARD, TRACE, LETTRES, LARGEUR_MOT, HAUTEUR_MOT, OMBRES, STRIES } from './ouverture-logo.js';

export const CLE_ACTIVE = 'kotonoha2.ouverture'; // « non » : désactivée sur cet appareil
export const CLE_SON = 'kotonoha2.ouverture-son'; // « non » : sans le son
export const CLE_VUE = 'kotonoha2.ouverture-vue'; // session : déjà jouée dans cet onglet
export const DUREE = 6.4; // secondes, effacement compris
export const DUREE_REDUITE = 1.7;
const SORTIE = 5.85;
const ATTENTE = 0.27; // instant où l'image s'arrête pendant la porte : écran allumé, point rouge pas encore paru

const NS = 'http://www.w3.org/2000/svg';
const s = (nom, attrs = {}, ...enfants) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  e.append(...enfants);
  return e;
};

export const mouvementReduit = () => document.documentElement.dataset.mouvement === 'reduit'
  || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const lire = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrire = (cle, on) => { try { if (on) localStorage.removeItem(cle); else localStorage.setItem(cle, 'non'); return true; } catch { return false; } };
export const ouvertureActive = () => lire(CLE_ACTIVE) !== 'non';
export const reglerOuverture = (on) => ecrire(CLE_ACTIVE, on);
export const sonActif = () => lire(CLE_SON) !== 'non';
export const reglerSon = (on) => ecrire(CLE_SON, on);


/** Mise en page selon l'orientation : repère 1600 × 900 (paysage) ou 900 × 1600 (portrait). */
export function mise(paysage) {
  const W = paysage ? 1600 : 900, H = paysage ? 900 : 1600;
  const ex = W / 2, ey = paysage ? 282 : 560, es = paysage ? 0.98 : 1.24;
  const sm = paysage ? 0.9 : 0.76, ym = paysage ? 548 : 944;
  return { W, H, ex, ey, es, sm, ym, xm: W / 2 - (LARGEUR_MOT * sm) / 2 + 8 * sm, yJp: ym + HAUTEUR_MOT * sm + (paysage ? 70 : 96) };
}

/** Étoile à quatre branches (étincelle). */
const etoile = (x, y, r) => `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;

/** Construit la scène (SVG) et la liste de ses animations, sans les démarrer. Les attributs donnent l'état final (mouvement réduit). */
export function scene(paysage) {
  const m = mise(paysage), { W, H, ex, ey, es, sm, ym, xm } = m;
  const anims = [];
  const an = (el, images, debut, duree, easing = 'cubic-bezier(.2,.7,.2,1)', fill = 'both') => { anims.push([el, images, { delay: debut * 1000, duration: duree * 1000, fill, easing }]); return el; };
  const centre = (el, origine = 'center') => { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origine; return el; };
  const [cx, cy] = CENTRE, R = SOLEIL;
  const trait = (d, couleur, largeur, extra = {}) => s('path', { d, fill: 'none', stroke: couleur, 'stroke-width': largeur, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
  const dessin = (el, debut, duree, easing = 'cubic-bezier(.5,0,.3,1)') => an(el, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], debut, duree, easing);
  const allumage = (el, debut, duree = 0.5, fin = 1) => an(el, [{ opacity: 0 }, { opacity: 0.75 * fin, offset: 0.18 }, { opacity: 0.1, offset: 0.32 }, { opacity: fin, offset: 0.5 }, { opacity: 0.45 * fin, offset: 0.62 }, { opacity: fin }], debut, duree, 'linear');

  // ——— mise sous tension : une ligne blanche s'étire puis s'ouvre en halo ———
  const ligne = centre(s('rect', { x: 0, y: H / 2 - 2, width: W, height: 4, fill: C.blanc, opacity: 0 }));
  an(ligne, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1) scaleY(1)', opacity: 1, offset: 0.45 }, { transform: 'scaleX(1) scaleY(70)', opacity: 0 }], 0, 0.26, 'cubic-bezier(.6,0,.4,1)', 'none');

  // ——— soleil : point rouge, puis bandes depuis le centre ———
  const point = centre(s('circle', { cx, cy, r: 26, fill: '#E8342C', opacity: 0 }));
  an(point, [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.3)', offset: 0.12 }, { opacity: 1, transform: 'scale(1)', offset: 0.25 },
    { opacity: 1, transform: 'scale(1)', offset: 0.4 }, { opacity: 0, transform: `scale(${R / 26})` }], 0.3, 1.0, 'cubic-bezier(.3,.6,.3,1)');
  const bandes = BANDES.map(([a, b, c], i) => an(centre(s('rect', { x: cx - R, y: cy - R + a * 2 * R, width: 2 * R, height: (b - a) * 2 * R, fill: c })),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.06)', offset: 0.7 }, { transform: 'scaleX(1)' }], 0.55 + 0.075 * i, 0.42, 'cubic-bezier(.2,.8,.3,1)'));
  const halo = an(s('circle', { cx, cy, r: R * 1.02, fill: 'url(#ouv-halo)' }), [{ opacity: 0 }, { opacity: 1 }], 0.7, 0.9, 'ease-out');
  const anneaux = ANNEAUX.map(([r, c], i) => dessin(s('circle', { cx, cy, r, fill: 'none', stroke: c, 'stroke-width': 5, pathLength: 1, 'stroke-dasharray': '1 1', transform: `rotate(-90 ${cx} ${cy})` }), 0.9 + 0.14 * i, 0.7));

  // ——— renard : tracé au néon, puis allumage ———
  const traces = TRACE.map((d, i) => dessin(trait(d, C.creme, 5, { pathLength: 1, 'stroke-dasharray': '1 1' }), 1.4 + 0.17 * i, 0.55));
  const pleins = allumage(s('g', {},
    ...RENARD.oreilles.map((d) => s('path', { d, fill: C.creme })), ...RENARD.oreillesIn.map((d) => s('path', { d, fill: C.encre })),
    ...RENARD.joues.map((d) => s('path', { d, fill: C.creme })), s('path', { d: RENARD.visage, fill: C.creme }), s('path', { d: RENARD.museau, fill: '#EFDFC6' }),
    s('path', { d: RENARD.flamme, fill: '#E0473F' }), ...RENARD.points.map(([x, y]) => s('circle', { cx: x, cy: y, r: 6, fill: '#E0473F' })),
    trait(RENARD.marques, '#E0473F', 7), trait(RENARD.moustaches, '#E0473F', 5), s('path', { d: RENARD.truffe, fill: C.encre }),
    ...RENARD.yeux.map((d) => s('path', { d, fill: C.encre })), trait(RENARD.bouche, C.encre, 4)), 2.72, 0.42);
  const regard = an(s('g', {}, ...[[160, 246], [240, 246]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 4, fill: C.flash }))),
    [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.2, offset: 0.45 }, { opacity: 1 }], 3.05, 0.4, 'linear');
  const emblemeEchelle = centre(s('g', {}, s('g', { filter: 'url(#ouv-neon)' }, halo, s('g', { 'clip-path': 'url(#ouv-clip-soleil)' }, ...bandes), ...anneaux), point,
    s('g', { filter: 'url(#ouv-neon-doux)' }, pleins, ...traces), regard), 'center');
  an(emblemeEchelle, [{ transform: 'scale(1)' }, { transform: 'scale(1.045)', offset: 0.25 }, { transform: 'scale(1)' }], 2.72, 0.5, 'ease-out');
  const embleme = s('g', { transform: `translate(${ex} ${ey}) scale(${es}) translate(${-cx} ${-cy})` }, emblemeEchelle);

  // ——— KOTONOHA : capitales étendues, ombres empilées, faces rayées, fantômes chromatiques ———
  const ecran = (el) => { el.style.mixBlendMode = 'screen'; return el; };
  const regle = (l) => (l.evenodd ? { 'fill-rule': 'evenodd' } : {});
  const lettres = LETTRES.map((l, i) => {
    const t = 3.2 + 0.075 * i;
    const ombres = OMBRES.map(([dx, dy, c], k) => an(s('path', { d: l.d, fill: c, transform: `translate(${dx} ${dy})`, ...regle(l) }),
      [{ transform: 'translate(0px, 0px)' }, { transform: `translate(${dx}px, ${dy}px)` }], 3.85 + 0.05 * (2 - k) + 0.02 * i, 0.3, 'cubic-bezier(.3,1.5,.5,1)'));
    const fantomes = [[C.cyan, -34], [C.magenta, 34]].map(([c, dx]) => an(ecran(s('path', { d: l.d, fill: c, opacity: 0, ...regle(l) })),
      [{ opacity: 0.9, transform: `translate(${dx}px, 0px)` }, { opacity: 0.7, offset: 0.55 }, { opacity: 0, transform: 'translate(0px, 0px)' }], t, 0.5, 'cubic-bezier(.2,.7,.3,1)'));
    const face = s('path', { d: l.d, fill: 'url(#ouv-gl)', mask: 'url(#ouv-stries)', ...regle(l) });
    return an(centre(s('g', { class: 'ouv-lettre' }, ...ombres, ...fantomes, face), 'left center'),
      [{ opacity: 0, transform: 'translateX(-70px) scaleX(1.9)' }, { opacity: 1, offset: 0.35 }, { transform: 'translateX(0px) scaleX(1)' }], t, 0.45, 'cubic-bezier(.15,.9,.25,1)');
  });
  const reflet = an(s('rect', { x: -260, y: -40, width: 120, height: HAUTEUR_MOT + 80, fill: 'url(#ouv-reflet)', transform: 'skewX(-24)', opacity: 0 }),
    [{ opacity: 1, transform: 'skewX(-24deg) translateX(0px)' }, { opacity: 1, transform: `skewX(-24deg) translateX(${LARGEUR_MOT + 420}px)` }], 4.6, 0.9, 'cubic-bezier(.5,0,.4,1)', 'none');
  const motFrappe = centre(s('g', {}, ...lettres, s('g', { 'clip-path': 'url(#ouv-clip-mot)' }, reflet)), 'center');
  an(motFrappe, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.2 }, { transform: 'scale(1)' }], 4.0, 0.35, 'ease-out');
  const mot = s('g', { transform: `translate(${xm} ${ym}) scale(${sm}) skewX(-8)` }, motFrappe);

  // ——— filets et 言の葉 ———
  const yj = m.yJp, demi = (LARGEUR_MOT * sm) / 2, vide = paysage ? 118 : 112;
  const filets = [[-demi, -vide], [vide, demi]].map(([a, b], k) => an(centre(s('g', {},
    s('rect', { x: W / 2 + a, y: yj - 15, width: b - a, height: 7, fill: C.vermillon }), s('rect', { x: W / 2 + a, y: yj - 2, width: b - a, height: 3, fill: C.or })), k ? 'left center' : 'right center'),
  [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.2, 0.45, 'cubic-bezier(.3,0,.2,1)'));
  const jp = allumage(s('text', { class: 'ouv-jp', x: W / 2, y: yj + 6, 'text-anchor': 'middle', lang: 'ja', filter: 'url(#ouv-neon-doux)' }, '言の葉'), 4.35, 0.55);

  // ——— étincelles et éclat de la frappe ———
  const xs = (x) => xm + x * sm, ysm = (y) => ym + y * sm;
  const etincelles = [[xs(LETTRES[1].x + 96), ysm(4), 4.7], [xs(LETTRES[6].x + 14), ysm(96), 5.0], [ex + (98 - cx) * es, ey + (44 - cy) * es, 5.3]]
    .map(([x, y, t]) => an(centre(s('path', { d: etoile(x, y, 26), fill: C.blanc, opacity: 0 })),
      [{ opacity: 1, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0) rotate(90deg)' }], t, 0.55, 'ease-out', 'none'));
  const eclat = an(ecran(s('ellipse', { cx: W / 2, cy: ym + HAUTEUR_MOT * sm / 2, rx: LARGEUR_MOT * sm * 0.75, ry: HAUTEUR_MOT * sm * 2.2, fill: 'url(#ouv-eclat)', opacity: 0 })), [{ opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { opacity: 0 }], 4.0, 0.45, 'ease-out', 'none');
  const eclatRenard = an(ecran(s('circle', { cx: ex, cy: ey, r: 230 * es, fill: 'url(#ouv-eclat)', opacity: 0 })), [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 2.72, 0.45, 'ease-out', 'none');

  const lettresClip = LETTRES.map((l) => s('path', { d: l.d, 'clip-rule': l.evenodd ? 'evenodd' : 'nonzero' }));
  const scn = s('g', {},
    s('defs', {},
      s('filter', { id: 'ouv-neon', x: '-30%', y: '-30%', width: '160%', height: '160%' },
        s('feGaussianBlur', { stdDeviation: 9, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      s('filter', { id: 'ouv-neon-doux', x: '-20%', y: '-20%', width: '140%', height: '140%' },
        s('feGaussianBlur', { stdDeviation: 4, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      s('radialGradient', { id: 'ouv-halo' }, s('stop', { offset: 0.6, 'stop-color': C.vermillon, 'stop-opacity': 0 }), s('stop', { offset: 0.85, 'stop-color': C.vermillon, 'stop-opacity': 0.35 }), s('stop', { offset: 1, 'stop-color': C.vermillon, 'stop-opacity': 0 })),
      s('linearGradient', { id: 'ouv-gl', x1: 0, y1: 0, x2: 0, y2: HAUTEUR_MOT, gradientUnits: 'userSpaceOnUse' },
        ...[[0, C.blanc], [0.42, C.flash], [0.7, C.or], [1, C.ambre]].map(([o, c]) => s('stop', { offset: o, 'stop-color': c }))),
      s('radialGradient', { id: 'ouv-eclat' }, s('stop', { offset: 0, 'stop-color': C.blanc, 'stop-opacity': 0.75 }), s('stop', { offset: 0.45, 'stop-color': C.flash, 'stop-opacity': 0.3 }), s('stop', { offset: 1, 'stop-color': C.vermillon, 'stop-opacity': 0 })),
      s('linearGradient', { id: 'ouv-reflet', x1: 0, y1: 0, x2: 1, y2: 0 },
        s('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }), s('stop', { offset: 0.5, 'stop-color': '#fff', 'stop-opacity': 0.85 }), s('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 })),
      s('mask', { id: 'ouv-stries', maskUnits: 'userSpaceOnUse', x: -100, y: -100, width: LARGEUR_MOT + 300, height: HAUTEUR_MOT + 200 },
        s('rect', { x: -100, y: -100, width: LARGEUR_MOT + 300, height: HAUTEUR_MOT + 200, fill: '#fff' }),
        ...STRIES.map(([y, h]) => s('rect', { x: -100, y, width: LARGEUR_MOT + 300, height: h, fill: '#000' }))),
      s('clipPath', { id: 'ouv-clip-mot' }, ...lettresClip),
      s('clipPath', { id: 'ouv-clip-soleil' }, s('circle', { cx, cy, r: R }))),
    embleme, mot, ...filets, jp, ...etincelles, eclatRenard, eclat, ligne);
  const svg = s('svg', { class: 'ouv-svg', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' }, scn);
  // scintillement cathodique de la scène entière pendant la tenue
  anims.push([scn, [{ opacity: 1 }, { opacity: 0.8, offset: 0.15 }, { opacity: 1, offset: 0.25 }, { opacity: 0.88, offset: 0.55 }, { opacity: 1, offset: 0.65 }, { opacity: 1 }], { delay: 5200, duration: 600, fill: 'none', easing: 'steps(1)' }]);
  return { svg, anims, veille: { cx: ex, cy: ey, r: 26 * es } };
}

let enCours = null;
const paysage = () => (window.innerWidth || 1) >= (window.innerHeight || 1);

/** Joue l'ouverture. `son` : avec la musique ; `geste` : appelée depuis un geste (Réglages), donc sans porte. */
export function jouerOuverture({ son = sonActif(), geste = false } = {}) {
  enCours?.arreter(true);
  const reduit = mouvementReduit();
  const rideau = document.createElement('div');
  rideau.className = `ouv${reduit ? ' ouv-reduite' : ''}`;
  rideau.dataset.ouverture = 'muette';
  const { svg, anims, veille } = scene(paysage());
  const btnSon = bouton('ouv-btn ouv-btn-son', '♪ Activer le son');
  const btnPasser = bouton('ouv-btn ouv-btn-passer', 'Passer');
  const actions = document.createElement('div');
  actions.className = 'ouv-actions';
  actions.append(btnSon, btnPasser);
  const porte = son && !geste;
  const btnCommencer = bouton('ouv-commencer', '');
  btnCommencer.append(Object.assign(document.createElement('span'), { className: 'ouv-commencer-tactile', textContent: 'Toucher pour commencer' }),
    Object.assign(document.createElement('span'), { className: 'ouv-commencer-souris', textContent: 'Cliquer pour commencer' }));
  const carton = Object.assign(document.createElement('p'), { className: 'ouv-carton', textContent: 'Et si KOTONOHA avait eu son générique en 1984…' });
  const conseil = Object.assign(document.createElement('p'), { className: 'ouv-conseil', textContent: '♪ avec le son' });
  const titre = document.createElement('p');
  titre.className = 'kds-masque';
  titre.textContent = 'KOTONOHA, 言の葉 : ouverture';
  rideau.append(svg, titre, actions);
  if (porte) { rideau.classList.add('ouv-porte'); rideau.dataset.ouverture = 'porte'; btnSon.hidden = true; rideau.append(carton, btnCommencer, conseil); }
  document.body.append(rideau);
  document.documentElement.removeAttribute('data-ouverture'); // le rideau est en place : la page peut se dessiner dessous
  try { sessionStorage.setItem(CLE_VUE, '1'); } catch { /* sans mémoire de session */ }

  let debut = performance.now(), lance = false;
  const ecoule = () => (performance.now() - debut) / 1000;
  const animations = [];
  let bande = null, fini = false, veilleEl = null, veilleAnim = null;
  const creer = () => { if (!reduit && !animations.length) for (const [el, images, opts] of anims) animations.push(el.animate(images, opts)); };
  const minuteurs = [];
  let resoudre;
  const promesse = new Promise((r) => { resoudre = r; });

  const majSon = () => {
    const joue = bande?.joue();
    rideau.dataset.ouverture = joue ? 'son' : 'muette';
    btnSon.textContent = joue ? 'Couper le son' : '♪ Activer le son';
    btnSon.setAttribute('aria-pressed', joue ? 'true' : 'false');
  };
  let bandeP = null; // une seule bande, même si la porte et le bouton se croisent
  const preparerSon = () => (bandeP ??= import('./ouverture-son.js').then((m) => { bande = m.creerBande({ reduit }); }));
  const lancerSon = async (geste) => {
    try {
      if (!bande) await preparerSon(); // déjà prête après la porte : resume() part dans le geste lui-même (iOS)
      if (fini) { bande.couper(); return; }
      if (await bande.demarrer(ecoule(), geste)) majSon();
    } catch { /* sans audio : l'image suffit */ }
  };
  const nettoyer = () => {
    for (const t of minuteurs) clearTimeout(t);
    document.removeEventListener('keydown', clavier, true);
    const focusDedans = rideau.contains(document.activeElement);
    for (const a of animations) a.cancel();
    veilleAnim?.cancel();
    rideau.remove();
    bande?.couper();
    if (focusDedans) document.getElementById('contenu')?.focus({ preventScroll: true });
    if (enCours === controle) enCours = null;
    resoudre();
  };
  const sortir = () => {
    if (fini) return; fini = true;
    bande?.eteindre();
    rideau.classList.add('ouv-fin');
    minuteurs.push(setTimeout(nettoyer, 560));
  };
  const clavier = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); sortir(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('.ouv-btn')) { e.preventDefault(); if (lance) sortir(); else lancer(); }
  };
  const lancer = () => {
    if (lance || fini) return; lance = true;
    rideau.classList.remove('ouv-porte'); btnCommencer.remove(); btnSon.hidden = false;
    rideau.dataset.ouverture = 'muette';
    const depart = animations.length ? ATTENTE : 0; // après la porte, l'image reprend là où elle attendait
    creer();
    for (const a of animations) a.play();
    veilleAnim?.cancel(); veilleEl?.remove(); carton.remove(); conseil.remove();
    debut = performance.now() - depart * 1000;
    minuteurs.push(setTimeout(sortir, ((reduit ? DUREE_REDUITE - 0.55 : SORTIE) - depart) * 1000));
    if (son) lancerSon(porte);
  };
  const controle = { arreter(immediat) { if (immediat) { fini = true; nettoyer(); } else sortir(); }, rideau };
  enCours = controle;

  btnPasser.addEventListener('click', sortir);
  btnSon.addEventListener('click', () => {
    if (bande?.joue()) { bande.eteindre(); reglerSon(false); majSon(); }
    else { reglerSon(true); lancerSon(true); }
  });
  rideau.addEventListener('click', (e) => { if (e.target.closest('.ouv-btn')) return; if (lance) sortir(); else lancer(); });
  document.addEventListener('keydown', clavier, true);

  if (porte) {
    preparerSon().catch(() => {});
    if (!reduit) {
      // l'image est posée et arrêtée juste avant le point rouge ; un point en veille pulse à sa place
      creer();
      for (const a of animations) { a.pause(); a.currentTime = ATTENTE * 1000; }
      veilleEl = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle'));
      for (const [k, v] of Object.entries({ class: 'ouv-veille', cx: veille.cx, cy: veille.cy, r: veille.r, fill: '#E8342C' })) veilleEl.setAttribute(k, String(v));
      veilleEl.style.transformBox = 'fill-box'; veilleEl.style.transformOrigin = 'center';
      veilleAnim = veilleEl.animate([{ transform: 'scale(.86)', opacity: 0.75 }, { transform: 'scale(1.12)', opacity: 1 }], { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    }
    btnCommencer.focus({ preventScroll: true });
  }
  else lancer();
  return promesse;
}

function bouton(classe, texte) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = classe; b.textContent = texte;
  return b;
}

/** Ouverture en cours (tests et Réglages). */
export const ouvertureEnCours = () => enCours;

// Lancement automatique : theme-tot.js a posé data-ouverture="attente" avant le premier rendu.
if (typeof document !== 'undefined' && document.documentElement.dataset.ouverture === 'attente') {
  if (document.body) jouerOuverture();
  else document.addEventListener('DOMContentLoaded', () => jouerOuverture(), { once: true });
}

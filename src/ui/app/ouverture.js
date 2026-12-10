// KOTONOHA · ouverture animée, jouée pendant le vrai chargement (6,4 s). Elle change avec la saison et prend les couleurs du
// thème en cours (jour ou nuit, palette de la saison) : chaque forme porte une classe de ouverture.css qui lit les jetons du site.
// Ce qui dépend de la saison (formation du soleil, particules, entrée des lettres, bouquet final) est dans ouverture-saisons.js.
//  0,0 s  un trait d'horizon s'ouvre ; 0,3 s la graine du soleil (ou, l'été, une fusée) ; 0,55 s le soleil se construit bande
//         par bande ; 0,9 s anneaux (tracés, ondes sur l'eau ou ensō selon la saison) ;
//  1,4 s  le masque de renard se trace d'un trait d'encre ; 2,72 s il se remplit ;
//  3,2 s  KOTONOHA (Shippori Mincho, capitales espacées) arrive lettre par lettre, à la manière de la saison ; 4,0 s le mot se pose ;
//  4,2 s  filets, 言の葉 ; 4,6 s bouquet de la saison ; 5,85 s l'image s'efface.
// - Décision avant le premier rendu (theme-tot.js) : une fois par session d'onglet, sauf si désactivée (Réglages) ; `?ouverture` la
//   force, `?ouverture=hiver` (ou printemps, ete, automne) force aussi la saison.
// - Porte quand le son est actif (les navigateurs n'autorisent le son qu'après un geste) : la scène vide, ses particules de saison,
//   et un seul bouton, un ensō marqué 始 « Entrer » ; le geste (clic, toucher, Entrée, Espace) lance image et musique ensemble ;
//   Échap ou « Passer » ferment sans jouer.
// - Passable : bouton « Passer », Échap, clic ou toucher hors des boutons.
// - Mouvement réduit (système ou Réglages) : image fixe, sans particules, fondu, 1,7 s.
// - Son (ouverture-son.js) : lancé par le geste de la porte ; si le navigateur le refuse quand même, l'image continue et le
//   bouton « ♪ Activer le son » le relance, calé sur l'image en cours. Désactivable dans les Réglages (pas de porte alors).
// Tout est construit par le DOM et animé par l'API Web Animations : aucun style en ligne, conforme à la politique de sécurité.
import { CENTRE, SOLEIL, BANDES, ANNEAUX, RENARD, TRACE } from './ouverture-logo.js';
import { SAISONS, saisonOuverture, ambiance, formation, entreeLettre, bouquet } from './ouverture-saisons.js';

export const CLE_ACTIVE = 'kotonoha2.ouverture'; // « non » : désactivée sur cet appareil
export const CLE_SON = 'kotonoha2.ouverture-son'; // « non » : sans le son
export const CLE_VUE = 'kotonoha2.ouverture-vue'; // session : déjà jouée dans cet onglet
export const DUREE = 6.4; // secondes, effacement compris
export const DUREE_REDUITE = 1.7;
const SORTIE = 5.85;
const MOT = 'KOTONOHA';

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

/** Saison de l'image : `?ouverture=hiver` dans l'adresse, sinon celle du site (ou de la date). */
export function saisonDemandee() {
  const m = /[?&]ouverture=([a-z]+)/.exec(location.search);
  return m && SAISONS.includes(m[1]) ? m[1] : saisonOuverture();
}

/** Mise en page selon l'orientation : repère 1600 × 900 (paysage) ou 900 × 1600 (portrait). */
export function mise(paysage) {
  const W = paysage ? 1600 : 900, H = paysage ? 900 : 1600;
  const ex = W / 2, ey = paysage ? 296 : 590, es = paysage ? 1 : 1.25;
  const lm = paysage ? 1080 : 800, taille = paysage ? 112 : 86, ym = paysage ? 650 : 1040;
  return { W, H, ex, ey, es, lm, taille, ym, xm: W / 2 - lm / 2, yJp: ym + (paysage ? 104 : 100) };
}

/** Construit la scène (SVG) et la liste de ses animations, sans les démarrer. Les attributs donnent l'état final (mouvement réduit). */
export function scene(paysage, saison = saisonDemandee()) {
  const m = mise(paysage), { W, H, ex, ey, es, lm, taille, ym, xm } = m;
  const anims = [];
  const an = (el, images, debut, duree, easing = 'cubic-bezier(.2,.7,.2,1)', fill = 'both') => { anims.push([el, images, { delay: debut * 1000, duration: duree * 1000, fill, easing }]); return el; };
  const centre = (el, origine = 'center') => { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origine; return el; };
  const [cx, cy] = CENTRE, R = SOLEIL;
  const trait = (d, classe, extra = {}) => s('path', { d, class: classe, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
  const dessin = (el, debut, duree, easing = 'cubic-bezier(.5,0,.3,1)') => an(el, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], debut, duree, easing);
  const fondu = (el, debut, duree, de = 0) => an(el, [{ opacity: de }, { opacity: 1 }], debut, duree, 'ease-out');

  // ——— ambiance de la saison (particules en boucle, sous tout le reste) ———
  const couche = s('g', { class: 'ouv-ambiance' });
  const ambiances = ambiance(saison, { s, W, H, couche });

  // ——— horizon : un trait fin s'ouvre depuis le centre, puis s'efface ———
  const horizon = centre(s('rect', { class: 'ouv-horizon', x: W * 0.15, y: ey + 196 * es + 24, width: W * 0.7, height: 2, opacity: 0 }));
  an(horizon, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 0.8, offset: 0.4 }, { transform: 'scaleX(1)', opacity: 0 }], 0, 1.2, 'cubic-bezier(.6,0,.3,1)', 'none');

  // ——— soleil : graine, bandes, anneaux, selon la saison ———
  const f = formation(saison, { s, an, centre, cx, cy, R });
  const graine = saison === 'ete' ? null : an(centre(s('circle', { class: 'ouv-graine', cx, cy, r: 22, opacity: 0 })),
    [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.3)', offset: 0.15 }, { opacity: 1, transform: 'scale(1)', offset: 0.3 },
      { opacity: 1, transform: 'scale(1)', offset: 0.45 }, { opacity: 0, transform: `scale(${R / 22})` }], 0.3, 0.9, 'cubic-bezier(.3,.6,.3,1)');
  const bandes = BANDES.map(([a, b], i) => an(centre(s('rect', { class: `ouv-bande ouv-b${i}`, x: cx - R, y: cy - R + a * 2 * R, width: 2 * R, height: (b - a) * 2 * R })),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.05)', offset: 0.7 }, { transform: 'scaleX(1)' }], 0.55 + 0.075 * i, 0.42, 'cubic-bezier(.2,.8,.3,1)'));
  const disque = centre(s('g', {}, s('g', { 'clip-path': 'url(#ouv-clip-soleil)' }, ...bandes)));
  if (f.disque) an(disque, ...f.disque);
  let anneaux;
  if (f.anneaux === 'enso') {
    // ensō : un seul coup de pinceau, épais, ouvert, puis un second trait plus fin
    anneaux = [dessin(s('circle', { class: 'ouv-enso', cx, cy, r: 178, fill: 'none', pathLength: 1, 'stroke-dasharray': '0.93 1', transform: `rotate(-70 ${cx} ${cy})` }), 0.9, 0.75, 'cubic-bezier(.6,0,.25,1)'),
      dessin(s('circle', { class: 'ouv-enso ouv-enso-fin', cx, cy, r: 196, fill: 'none', pathLength: 1, 'stroke-dasharray': '0.4 1', transform: `rotate(140 ${cx} ${cy})` }), 1.25, 0.5)];
  } else if (f.anneaux === 'ondes') {
    anneaux = ANNEAUX.map(([r], i) => an(centre(s('circle', { class: `ouv-anneau ouv-anneau-${i}`, cx, cy, r, fill: 'none' })),
      [{ transform: 'scale(.55)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'scale(1)', opacity: 1 }], 0.9 + 0.14 * i, 0.9, 'cubic-bezier(.2,.7,.2,1)'));
  } else {
    anneaux = ANNEAUX.map(([r], i) => dessin(s('circle', { class: `ouv-anneau ouv-anneau-${i}`, cx, cy, r, fill: 'none', pathLength: 1, 'stroke-dasharray': '1 1', transform: `rotate(-90 ${cx} ${cy})` }), 0.9 + 0.14 * i, 0.7));
  }

  // ——— renard : tracé d'un trait d'encre, puis rempli ———
  const traces = TRACE.map((d, i) => dessin(trait(d, 'ouv-trace', { pathLength: 1, 'stroke-dasharray': '1 1' }), 1.4 + 0.17 * i, 0.55));
  const pleins = fondu(s('g', {},
    ...RENARD.oreilles.map((d) => s('path', { d, class: 'ouv-r-clair' })), ...RENARD.oreillesIn.map((d) => s('path', { d, class: 'ouv-r-encre' })),
    ...RENARD.joues.map((d) => s('path', { d, class: 'ouv-r-clair' })), s('path', { d: RENARD.visage, class: 'ouv-r-clair' }), s('path', { d: RENARD.museau, class: 'ouv-r-museau' }),
    s('path', { d: RENARD.flamme, class: 'ouv-r-vif' }), ...RENARD.points.map(([x, y]) => s('circle', { cx: x, cy: y, r: 6, class: 'ouv-r-vif' })),
    trait(RENARD.marques, 'ouv-r-vif-trait', { 'stroke-width': 7 }), trait(RENARD.moustaches, 'ouv-r-vif-trait', { 'stroke-width': 5 }), s('path', { d: RENARD.truffe, class: 'ouv-r-encre' }),
    ...RENARD.yeux.map((d) => s('path', { d, class: 'ouv-r-encre' })), trait(RENARD.bouche, 'ouv-r-encre-trait', { 'stroke-width': 4 })), 2.72, 0.45);
  const emblemeEchelle = centre(s('g', {}, ...f.avant, disque, ...anneaux, graine ?? '', ...f.apres, pleins, ...traces), 'center');
  an(emblemeEchelle, [{ transform: 'scale(1)' }, { transform: 'scale(1.03)', offset: 0.3 }, { transform: 'scale(1)' }], 2.72, 0.6, 'ease-out');
  const embleme = s('g', { transform: `translate(${ex} ${ey}) scale(${es}) translate(${-cx} ${-cy})` }, emblemeEchelle);

  // ——— KOTONOHA : capitales de Shippori Mincho, très espacées ———
  const pas = lm / MOT.length;
  const lettres = [...MOT].map((c, i) => {
    const [images, duree, easing] = entreeLettre(saison, i);
    return an(centre(s('text', { class: 'ouv-lettre', x: xm + pas * (i + 0.5), y: ym, 'text-anchor': 'middle', 'font-size': taille }, c), 'center bottom'), images, 3.2 + 0.075 * i, duree, easing);
  });
  const motPose = centre(s('g', { 'aria-hidden': 'true' }, ...lettres), 'center');
  an(motPose, [{ transform: 'translateY(0px)' }, { transform: 'translateY(4px)', offset: 0.3 }, { transform: 'translateY(0px)' }], 4.0, 0.4, 'ease-out');

  // ——— filets et 言の葉 ———
  const yj = m.yJp, demi = lm / 2 - pas * 0.2, vide = paysage ? 120 : 112;
  const filets = [[-demi, -vide], [vide, demi]].map(([a, b], k) => an(centre(s('rect', { class: 'ouv-filet', x: W / 2 + a, y: yj - 13, width: b - a, height: 2 }), k ? 'left center' : 'right center'),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.2, 0.55, 'cubic-bezier(.3,0,.2,1)'));
  const jp = an(centre(s('text', { class: 'ouv-jp', x: W / 2, y: yj, 'text-anchor': 'middle', lang: 'ja' }, '言の葉')),
    [{ opacity: 0, transform: 'scale(.94)', letterSpacing: '4px' }, { opacity: 1, transform: 'scale(1)', letterSpacing: '14px' }], 4.35, 0.7, 'cubic-bezier(.2,.7,.2,1)');

  // ——— bouquet de la saison ———
  const fleurs = bouquet(saison, { s, an, centre, W, H, zone: [xm, ym - taille * 0.75, lm, taille] });

  const scn = s('g', {},
    s('defs', {},
      s('filter', { id: 'ouv-lueur', x: '-150%', y: '-150%', width: '400%', height: '400%' },
        s('feGaussianBlur', { stdDeviation: 3.5, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      s('clipPath', { id: 'ouv-clip-soleil' }, s('circle', { cx, cy, r: R }))),
    couche, horizon, embleme, motPose, ...filets, jp, ...fleurs);
  const svg = s('svg', { class: `ouv-svg ouv-${saison}`, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false', 'data-saison': saison }, scn);
  return { svg, anims, ambiances, saison };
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
  const { svg, anims, ambiances } = scene(paysage());
  document.fonts?.load('800 100px "Shippori Mincho B1"', 'KOTONOHA言の葉').catch(() => {}); // le mot arrive à 3,2 s : police prête
  const btnSon = bouton('ouv-btn ouv-btn-son', '♪ Activer le son');
  const btnPasser = bouton('ouv-btn ouv-btn-passer', 'Passer');
  const actions = document.createElement('div');
  actions.className = 'ouv-actions';
  actions.append(btnSon, btnPasser);
  const porte = son && !geste;
  // porte : un ensō tracé au pinceau qui respire, 始 au centre, « Entrer » dessous ; rien d'autre
  const btnCommencer = bouton('ouv-commencer', '');
  const enso = s('svg', { class: 'ouv-commencer-enso', viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' },
    s('circle', { cx: 50, cy: 50, r: 44, pathLength: 1, 'stroke-dasharray': '0.9 1', transform: 'rotate(-60 50 50)' }),
    s('circle', { class: 'ouv-commencer-enso-fin', cx: 50, cy: 50, r: 47.5, pathLength: 1, 'stroke-dasharray': '0.3 1', transform: 'rotate(150 50 50)' }));
  btnCommencer.append(enso, Object.assign(document.createElement('span'), { className: 'ouv-commencer-kanji', lang: 'ja', textContent: '始' }),
    Object.assign(document.createElement('span'), { className: 'ouv-commencer-mot', textContent: 'Entrer' }));
  btnCommencer.querySelector('.ouv-commencer-kanji').setAttribute('aria-hidden', 'true');
  const titre = document.createElement('p');
  titre.className = 'kds-masque';
  titre.textContent = 'KOTONOHA, 言の葉 : ouverture';
  rideau.append(svg, titre, actions);
  if (porte) { rideau.classList.add('ouv-porte'); rideau.dataset.ouverture = 'porte'; btnSon.hidden = true; rideau.append(btnCommencer); }
  document.body.append(rideau);
  document.documentElement.removeAttribute('data-ouverture'); // le rideau est en place : la page peut se dessiner dessous
  try { sessionStorage.setItem(CLE_VUE, '1'); } catch { /* sans mémoire de session */ }

  let debut = performance.now(), lance = false;
  const ecoule = () => (performance.now() - debut) / 1000;
  const animations = [];
  let bande = null, fini = false;
  const creer = () => { if (!reduit && !animations.length) for (const [el, images, opts] of anims) animations.push(el.animate(images, opts)); };
  // particules de la saison : elles tournent dès la porte, jusqu'à la fin
  const particules = reduit ? [] : ambiances.map(([el, images, opts]) => el.animate(images, opts));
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
    for (const a of [...animations, ...particules]) a.cancel();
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
    creer();
    for (const a of animations) a.play();
    debut = performance.now();
    minuteurs.push(setTimeout(sortir, (reduit ? DUREE_REDUITE - 0.55 : SORTIE) * 1000));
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
      // l'image est posée à son premier instant (scène vide) et arrêtée ; seules les particules de la saison bougent
      creer();
      for (const a of animations) { a.pause(); a.currentTime = 0; }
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

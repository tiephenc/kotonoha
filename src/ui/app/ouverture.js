// KOTONOHA · ouverture animée, jouée pendant le vrai chargement (6,4 s). Une scène et une musique différentes par saison, dans
// l'esprit des génériques lumineux des années 80, toujours avec un renard (ouverture/printemps.js, ete.js, automne.js, hiver.js ;
// musiques dans ouverture/musiques.js). Les couleurs viennent du thème en cours (jour ou nuit, palette de la saison) : chaque
// forme porte une classe « k-… » de ouverture.css qui lit les jetons du site.
// - Décision avant le premier rendu (theme-tot.js) : une fois par session d'onglet, sauf si désactivée (Réglages) ; `?ouverture` la
//   force, `?ouverture=hiver` (ou printemps, ete, automne) force aussi la saison ; sinon les Réglages peuvent fixer une saison.
// - Porte quand le son est actif (les navigateurs n'autorisent le son qu'après un geste) : la scène vide, ses particules de saison,
//   et un seul bouton, un ensō marqué 始 « Entrer » ; le geste (clic, toucher, Entrée, Espace) lance image et musique ensemble ;
//   Échap ou « Passer » ferment sans jouer.
// - Passable : bouton « Passer », Échap, clic ou toucher hors des boutons.
// - Mouvement réduit (système ou Réglages) : image fixe, sans particules, fondu, 1,7 s.
// - Son (ouverture-son.js) : lancé par le geste de la porte ; si le navigateur le refuse quand même, l'image continue et le
//   bouton « ♪ Activer le son » le relance, calé sur l'image en cours. Désactivable dans les Réglages (pas de porte alors).
// Tout est construit par le DOM et animé par l'API Web Animations : aucun style en ligne, conforme à la politique de sécurité.
import { SAISONS, saisonOuverture, s, atelier, ambiance } from './ouverture/commun.js';
import { printemps } from './ouverture/printemps.js';
import { ete } from './ouverture/ete.js';
import { automne } from './ouverture/automne.js';
import { hiver } from './ouverture/hiver.js';
import { FETES, decorFete } from './ouverture/fetes.js';

export const CLE_ACTIVE = 'kotonoha2.ouverture'; // « non » : désactivée sur cet appareil
export const CLE_SON = 'kotonoha2.ouverture-son'; // « non » : sans le son
export const CLE_VUE = 'kotonoha2.ouverture-vue'; // session : déjà jouée dans cet onglet
export const CLE_CHOIX = 'kotonoha2.ouverture-choix'; // « printemps », « ete », « automne », « hiver », « hasard » ; absent : selon la saison
export const CLE_VOLUME = 'kotonoha2.ouverture-volume'; // 0 à 100 ; absent : 100
export const DUREE = 6.4; // secondes, effacement compris
export const DUREE_REDUITE = 1.7;
const SORTIE = 5.85;

export const mouvementReduit = () => document.documentElement.dataset.mouvement === 'reduit'
  || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const lire = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrire = (cle, on) => { try { if (on) localStorage.removeItem(cle); else localStorage.setItem(cle, 'non'); return true; } catch { return false; } };
export const ouvertureActive = () => lire(CLE_ACTIVE) !== 'non';
export const reglerOuverture = (on) => ecrire(CLE_ACTIVE, on);
export const sonActif = () => lire(CLE_SON) !== 'non';
export const reglerSon = (on) => ecrire(CLE_SON, on);
/** Ouverture choisie dans les Réglages : une saison, « hasard », ou « saison » (celle du site). */
const CHOIX = [...SAISONS, 'hasard'];
export const choixOuverture = () => { const v = lire(CLE_CHOIX); return CHOIX.includes(v) ? v : 'saison'; };
export const reglerChoix = (v) => { try { if (CHOIX.includes(v)) localStorage.setItem(CLE_CHOIX, v); else localStorage.removeItem(CLE_CHOIX); return true; } catch { return false; } };
/** Volume de la musique d'ouverture, de 0 à 100. */
export const volumeOuverture = () => { const v = Number.parseInt(lire(CLE_VOLUME) ?? '', 10); return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 100; };
export const reglerVolume = (v) => { try { if (v >= 100) localStorage.removeItem(CLE_VOLUME); else localStorage.setItem(CLE_VOLUME, String(Math.max(0, Math.round(v)))); return true; } catch { return false; } };

/**
 * Réglages de l'ouverture dans le journal : ils suivent le compte d'un appareil à l'autre. Le stockage local en reste la copie,
 * seule lisible au lancement (theme-tot.js décide avant l'ouverture du journal).
 */
export const PREFS_OUVERTURE = Object.freeze({
  'ouverture.active': { lire: ouvertureActive, poser: (v) => reglerOuverture(v !== false), defaut: true },
  'ouverture.son': { lire: sonActif, poser: (v) => reglerSon(v !== false), defaut: true },
  'ouverture.choix': { lire: choixOuverture, poser: (v) => reglerChoix(v), defaut: 'saison' },
  'ouverture.volume': { lire: volumeOuverture, poser: (v) => reglerVolume(Number.isFinite(v) ? v : 100), defaut: 100 },
});
/** Recopie dans le stockage local les réglages présents dans le journal (`prefs` : vue du journal). */
export function recopierPrefsOuverture(prefs) {
  for (const [sujet, r] of Object.entries(PREFS_OUVERTURE)) if (prefs?.[sujet] && prefs[sujet].v !== r.lire()) r.poser(prefs[sujet].v);
}
/** Réglages locaux que le journal n'a pas encore (appareil réglé avant la synchronisation) : [sujet, valeur] à enregistrer. */
export function prefsOuvertureAEnvoyer(prefs) {
  return Object.entries(PREFS_OUVERTURE).filter(([sujet, r]) => !prefs?.[sujet] && r.lire() !== r.defaut).map(([sujet, r]) => [sujet, r.lire()]);
}

/**
 * Fête du jour (Nouvel An, Tanabata, Obon) : `?fete=tanabata` dans l'adresse, sinon la date, mais seulement quand l'ouverture
 * suit la saison du site (un choix fixe ou « au hasard » dans les Réglages est respecté).
 */
export function feteDuJour(date = new Date()) {
  const m = /[?&]fete=([a-z-]+)/.exec(location.search);
  if (m) return FETES.find((f) => f.id === m[1]) ?? null;
  if (choixOuverture() !== 'saison') return null;
  return FETES.find((f) => f.jours(date.getMonth() + 1, date.getDate())) ?? null;
}

/** Saison de l'image : `?ouverture=hiver` dans l'adresse, sinon le choix des Réglages, sinon la fête du jour, sinon la saison du site (ou de la date). */
export function saisonDemandee() {
  const m = /[?&]ouverture=([a-z]+)/.exec(location.search);
  if (m && SAISONS.includes(m[1])) return m[1];
  const choix = choixOuverture();
  if (choix === 'hasard') return SAISONS[Math.floor(Math.random() * SAISONS.length)];
  if (choix === 'saison') return feteDuJour()?.saison ?? saisonOuverture();
  return choix;
}

const SCENES = { printemps, ete, automne, hiver };

/** Construit la scène (SVG) et la liste de ses animations, sans les démarrer. Les attributs donnent l'état final (mouvement réduit). */
export function scene(paysage, saison = saisonDemandee()) {
  const W = paysage ? 1600 : 900, H = paysage ? 900 : 1600;
  const outils = atelier();
  const { defs, contenu } = SCENES[saison]({ W, H, paysage, outils });
  // décor de la fête du jour, s'il y en a une pour cette saison
  const fete = feteDuJour();
  const decor = fete?.saison === saison ? decorFete(fete.id, { W, H, paysage, outils }) : null;
  // ambiance de la saison (particules en boucle, sous tout le reste)
  const couche = s('g', { class: 'ouv-ambiance' });
  const ambiances = ambiance(saison, { W, H, couche });
  const svg = s('svg', { class: `ouv-svg ouv-${saison}`, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false', 'data-saison': saison },
    s('defs', {},
      s('filter', { id: 'k-lueur', x: '-150%', y: '-150%', width: '400%', height: '400%' },
        s('feGaussianBlur', { stdDeviation: 3.5, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      defs),
    couche, decor?.fond, contenu, decor?.devant);
  if (decor) svg.dataset.fete = fete.id;
  return { svg, anims: outils.anims, ambiances, saison };
}

let enCours = null;
const paysage = () => (window.innerWidth || 1) >= (window.innerHeight || 1);

/** Joue l'ouverture. `son` : avec la musique ; `geste` : appelée depuis un geste (Réglages), donc sans porte. */
export function jouerOuverture({ son = sonActif(), geste = false, saison = saisonDemandee() } = {}) {
  enCours?.arreter(true);
  const reduit = mouvementReduit();
  const rideau = document.createElement('div');
  rideau.className = `ouv${reduit ? ' ouv-reduite' : ''}`;
  rideau.dataset.ouverture = 'muette';
  const { svg, anims, ambiances } = scene(paysage(), saison);
  // le mot arrive vers 3 s : polices prêtes
  for (const p of ['800 100px "Shippori Mincho B1"', '700 100px "Zen Kaku Gothic New"', '100px "Anton"', '100px "Dela Gothic One"']) document.fonts?.load(p, 'KOTONOHA言の葉').catch(() => {});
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
  const preparerSon = () => (bandeP ??= import('./ouverture-son.js').then((m) => { bande = m.creerBande({ reduit, saison, volume: volumeOuverture() / 100 }); }));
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

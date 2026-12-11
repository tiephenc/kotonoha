// KOTONOHA · présentation de premier lancement : le « film ». Une scène par étape (décor en calques à parallaxe, illustration de ce
// que le renard explique, Kitsune en pied), des transitions de cinéma entre les scènes (fondu au noir, volet, iris, travelling latéral,
// zoom) et une caméra lente pendant la scène. Seules la scène courante et celle qui la remplace sont dans la page ; les scènes sont
// peintes à la demande par code (tuto-decors-*.js). Mouvement réduit : aucun mouvement, changement net. Tout est décoratif (aria-hidden).
import { renardPied, FW, FH } from './art/renard-pied.js';
import { el } from './art/toile.js';
import { L, H, LS, SOL } from './tuto-peinture.js';
import { DECORS } from './tuto-decors.js';

/** Transition d'entrée de chaque scène (depuis la précédente) : fondu, volet, iris, travelling, zoom. */
export const TRANSITIONS = Object.freeze({ bonjour: 'aucune', but: 'fondu', apprendre: 'volet', pratiquer: 'travelling', explorer: 'iris', secrets: 'fondu', conseils: 'zoom',
  session: 'travelling', depart: 'volet', rythme: 'iris', perso: 'fondu', compte: 'zoom', regles: 'travelling', createur: 'volet', fin: 'iris' });
const DUREE = { fondu: 800, volet: 800, iris: 900, travelling: 900, zoom: 800, aucune: 0 };
export const NB_NOEUDS_MAX = 4000;

const div = (classe) => { const d = document.createElement('div'); d.className = classe; return d; };
const svgRacine = (vb, classe, ratio) => el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: vb, preserveAspectRatio: ratio, class: classe, focusable: 'false', 'aria-hidden': 'true' });

/** Le renard d'une scène : groupe animé (entrée, saut…) > groupe de position (miroir) > feuille de dessins. */
function fabriquerRenard(pose, x, miroir) {
  const sprite = renardPied(pose);
  sprite.setAttribute('x', 0); sprite.setAttribute('y', 0); sprite.setAttribute('width', FW); sprite.setAttribute('height', FH);
  const y = SOL - 46;
  const pos = el('g', { class: 'rp-pos', transform: miroir ? `translate(${x + FW} ${y}) scale(-1 1)` : `translate(${x} ${y})` }, el('g', { class: 'rp-mouv' }, sprite));
  return el('g', { class: 'tuto-renard', 'data-pose': pose }, pos);
}

/** Peint une scène : { noeud, renard }. */
function construire(id, retard = 0) {
  const d = DECORS[id] ?? DECORS.bonjour;
  const noeud = div('film-scene'); noeud.dataset.scene = id;
  const calques = d.fond();
  const fond = div('film-fond');
  calques.forEach((c, i) => {
    const s = c.t.svg(`tuto-calque film-plan ${c.classe ?? ''}`.trim(), 'xMidYMax slice');
    s.dataset.plan = String(i); s.style.setProperty('--k', String(c.k)); if (c.extra) s.append(c.extra);
    fond.append(s);
  });
  const plateau = svgRacine(`0 0 ${LS} ${H}`, 'film-plateau', 'xMidYMax meet');
  const acc = el('g', { class: 'film-acc' }, ...(d.plateau?.() ?? []));
  const r = d.renard ?? { pose: 'debout', x: 6 };
  const renard = fabriquerRenard(r.pose, r.x, !!r.miroir);
  plateau.append(acc, renard);
  const ciel = d.ciel ?? 'jour';
  noeud.dataset.ciel = ciel;
  noeud.append(fond, plateau);
  void retard;
  return { noeud, renard, id };
}

/**
 * @param {HTMLElement} racine conteneur (`.tuto-scene`)
 * @param {{reduit: () => boolean}} o
 */
export function creerFilm(racine, { reduit }) {
  const rideau = div('film-rideau');
  racine.append(rideau);
  let courante = null, transition = null;
  const prets = new Map();
  const peindre = (id) => { let s = prets.get(id); if (!s) { try { s = construire(id); } catch { s = { noeud: div('film-scene'), renard: el('g', { class: 'tuto-renard' }), id }; } prets.set(id, s); } return s; };
  const oublier = (garder) => { for (const k of [...prets.keys()]) if (!garder.includes(k)) prets.delete(k); };
  const finirTransition = () => {
    if (!transition) return;
    const t = transition; transition = null;
    clearTimeout(t.minuteur); t.ancien?.noeud.remove(); t.nouveau.noeud.classList.remove('film-entre'); t.nouveau.noeud.removeAttribute('data-trans');
    rideau.className = 'film-rideau'; rideau.removeAttribute('data-trans');
  };

  return {
    get renard() { return courante?.renard ?? null; },
    get id() { return courante?.id ?? null; },
    /** Prépare à l'avance (hors de la page) la scène suivante. */
    preparer(id) { if (id && !prets.has(id)) { try { peindre(id); } catch { /* sera repeinte à la demande */ } } },
    /** Change de pose du renard dans la scène courante (pose d'arrivée, salut…). */
    pose(nom) {
      if (!courante) return;
      const g = courante.renard.querySelector('.rp-mouv'); if (!g) return;
      const r = DECORS[courante.id]?.renard ?? {};
      const neuf = fabriquerRenard(nom, r.x ?? 6, !!r.miroir);
      courante.renard.dataset.pose = nom;
      g.replaceChildren(neuf.querySelector('.rp-mouv').firstElementChild);
    },
    /** Montre la scène `id`. `sens` : 1 en avant, -1 en arrière. */
    montrer(id, { sens = 1, premiere = false, renardPose = null, suivante = null } = {}) {
      finirTransition();
      const nouveau = peindre(id);
      if (renardPose && DECORS[id]) { /* pose de départ imposée (entrée de la première scène) */ }
      const ancien = courante;
      courante = nouveau;
      nouveau.noeud.classList.remove('film-sort', 'film-entre', 'film-cache'); nouveau.noeud.removeAttribute('data-trans');
      nouveau.noeud.dataset.sens = String(sens);
      racine.insertBefore(nouveau.noeud, rideau);
      const type = premiere || !ancien || reduit() ? 'aucune' : (TRANSITIONS[id] ?? 'fondu');
      if (type === 'aucune') { ancien?.noeud.remove(); }
      else if (type === 'fondu') {
        nouveau.noeud.classList.add('film-cache');
        rideau.dataset.trans = 'fondu'; void rideau.offsetWidth; rideau.classList.add('film-joue');
        transition = { ancien, nouveau, minuteur: setTimeout(() => { ancien?.noeud.remove(); nouveau.noeud.classList.remove('film-cache'); transition = { ancien: null, nouveau, minuteur: setTimeout(finirTransition, DUREE.fondu * 0.5) }; }, DUREE.fondu * 0.5) };
      } else {
        const dir = sens < 0 ? '-r' : '';
        nouveau.noeud.dataset.trans = type + dir; nouveau.noeud.classList.add('film-entre');
        if (ancien) { ancien.noeud.dataset.trans = `sort-${type}${dir}`; ancien.noeud.classList.add('film-sort'); }
        transition = { ancien, nouveau, minuteur: setTimeout(finirTransition, DUREE[type] + 80) };
      }
      oublier([id, suivante, ancien?.id].filter(Boolean));
      return nouveau;
    },
    /** Nombre de nœuds SVG de la scène courante (contrôle de poids). */
    noeuds() { return courante ? courante.noeud.querySelectorAll('*').length : 0; },
    detruire() { finirTransition(); courante?.noeud.remove(); courante = null; prets.clear(); rideau.remove(); },
  };
}
export { L };

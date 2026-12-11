// KOTONOHA · présentation de premier lancement : le « film ». Une scène par étape : un décor calme (quelques calques peints par code,
// atténués pour que le renard et l'accessoire principal ressortent), les accessoires de ce que le renard explique, et Kitsune en
// pied. Seules la scène courante et celle qui la remplace sont dans la page ; les scènes sont peintes à la demande (tuto-decors-*.js).
// Une seule échelle pour le décor et le plateau (variable --u de tuto-scenes.css). Entre deux scènes : un fondu au noir. Mouvement
// réduit : aucun mouvement, changement net. Tout est décoratif (aria-hidden).
import { renardPied, FW, PIED } from './art/renard-pied.js';
import { el } from './art/toile.js';
import { LS, H, SOL, attenuer, couleurDeRangee } from './tuto-peinture.js';
import { DECORS } from './tuto-decors.js';

const DUREE_FONDU = 800;
const div = (classe) => { const d = document.createElement('div'); d.className = classe; return d; };
const svgRacine = (vb, classe, ratio) => el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: vb, preserveAspectRatio: ratio, class: classe, focusable: 'false', 'aria-hidden': 'true' });

/** Le renard d'une scène : groupe animé (entrée) > groupe de position (miroir) > groupe d'images. */
function fabriquerRenard(pose, x, miroir) {
  const y = SOL - PIED;
  const pos = el('g', { class: 'rp-pos', transform: miroir ? `translate(${x + FW} ${y}) scale(-1 1)` : `translate(${x} ${y})` }, el('g', { class: 'rp-mouv' }, renardPied(pose)));
  return el('g', { class: 'tuto-renard', 'data-pose': pose }, pos);
}

/** Atténuation d'un calque de décor selon sa profondeur : désaturation et brume, plus fortes au loin. */
const reglage = (k, i) => (i === 0 ? { sat: 0.2, f: 0 } : k < 0.15 ? { sat: 0.5, f: 0.5 } : k < 0.35 ? { sat: 0.42, f: 0.4 } : { sat: 0.32, f: 0.3 });

/** Peint une scène : { noeud, renard, id }. */
function construire(id) {
  const d = DECORS[id] ?? DECORS.bonjour;
  const noeud = div('film-scene'); noeud.dataset.scene = id;
  // les calques de premier plan (troncs, feuillages qui encadrent l'image) sont écartés : ils rognent la scène et distraient
  const calques = d.fond().filter((c) => c.k < 0.85);
  const fond = div('film-fond');
  const base = calques[0]?.t;
  const brume = (base && couleurDeRangee(base, Math.min(base.h - 1, 92))) || '#C8C0B0';
  fond.style.setProperty('--haut', (base && couleurDeRangee(base, 0)) || brume);
  calques.forEach((c, i) => {
    const { sat, f } = reglage(c.k, i); attenuer(c.t, sat, f, brume);
    const s = c.t.svg(`film-plan ${c.classe ?? ''}`.trim(), 'xMidYMax slice');
    s.dataset.plan = String(i);
    fond.append(s);
  });
  const plateau = svgRacine(`0 0 ${LS} ${H}`, 'film-plateau', 'xMidYMax meet');
  const acc = el('g', { class: 'film-acc' }, ...(d.plateau?.() ?? []));
  const r = d.renard ?? { pose: 'debout', x: 2 };
  const renard = fabriquerRenard(r.pose, r.x, !!r.miroir);
  plateau.append(acc, renard);
  noeud.append(fond, plateau);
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
    clearTimeout(t.minuteur); t.ancien?.noeud.remove(); t.nouveau.noeud.classList.remove('film-cache');
    rideau.className = 'film-rideau';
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
      g.replaceChildren(renardPied(nom));
      courante.renard.dataset.pose = nom;
    },
    /** Montre la scène `id`. */
    montrer(id, { premiere = false, suivante = null } = {}) {
      finirTransition();
      const nouveau = peindre(id);
      const ancien = courante;
      courante = nouveau;
      nouveau.noeud.classList.remove('film-cache');
      racine.insertBefore(nouveau.noeud, rideau);
      if (premiere || !ancien || reduit()) ancien?.noeud.remove();
      else {
        // fondu au noir : à mi-course la scène change, sans aucun mouvement du renard ni du décor
        nouveau.noeud.classList.add('film-cache');
        void rideau.offsetWidth; rideau.classList.add('film-joue');
        transition = { ancien, nouveau, minuteur: setTimeout(() => {
          ancien.noeud.remove(); nouveau.noeud.classList.remove('film-cache');
          transition = { ancien: null, nouveau, minuteur: setTimeout(finirTransition, DUREE_FONDU * 0.5) };
        }, DUREE_FONDU * 0.5) };
      }
      oublier([id, suivante, ancien?.id].filter(Boolean));
      return nouveau;
    },
    /** Nombre de nœuds SVG de la scène courante (contrôle de poids). */
    noeuds() { return courante ? courante.noeud.querySelectorAll('*').length : 0; },
    detruire() { finirTransition(); courante?.noeud.remove(); courante = null; prets.clear(); rideau.remove(); },
  };
}

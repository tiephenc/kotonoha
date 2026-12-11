// KOTONOHA · jalons de maîtrise, couche interface : détection (après les événements où la maîtrise peut changer), marqueurs écrits au
// journal (opération `pref` existante, voir core/jalons.js) et scène du renard. La scène est une carte non modale (aucun plein écran),
// annoncée par un `role="status"`, sans son, sans confettis ; l'animation dure trois à quatre secondes, une seule fois, et elle
// disparaît avec le mouvement réduit (préférence du site ou du système). Aucune récompense ne dépend de l'activité.
import { h } from './dom.js';
import { lien } from './composants-app.js';
import { renard } from './art/renard.js';
import { consolidate } from '../../core/consolidation.js';
import { jourLocal } from '../../core/revision.js';
import { etatLecon, prochaineLecon } from '../../core/parcours.js';
import { etatsRevision } from '../../core/revision-lecons.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { jalonsAtteints, planifierJalons, ecrituresScene, lireMarques, indexLexique, NIVEAUX_JALONS } from '../../core/jalons.js';
import { poolLexique } from '../../core/lexique.js';
import { texteJalon, bilanJalon, dernieresReponsesFacettes, TEXTE_RENARD } from '../../core/jalons-bilan.js';
import { questionsDuParcours } from './revision-banque.js';
import { suiviComplet, degreLecon } from './espaces/profil/calculs.js';
import { etiquetteLecon } from './routeur.js';

const ATTENTE_MS = 1500;

/** Entrées de tous les calculs de jalons, lues dans le journal et le catalogue (rien n'est stocké). */
export function entreesJalons(ctx) {
  const journal = ctx.journal, prefs = ctx.prefs();
  const lecons = ctx.cat.lecons().filter((l) => NIVEAUX_JALONS.includes(l.niveau)).sort((a, b) => a.numero - b.numero);
  const { facets } = consolidate(journal.derived, { dayOf: jourLocal });
  const banque = questionsDuParcours(ctx), sv = suiviComplet(facets, banque);
  const etats = etatsRevision(journal.derived, lecons, { dayOf: jourLocal });
  const degres = new Map(lecons.map((l) => [l.numero, degreLecon(etatLecon(l, prefs).etat, sv.parLecon.get(l.numero))]));
  const marques = lireMarques(prefs);
  const lexique = indexLexique(lecons, poolLexique);
  const atteints = jalonsAtteints({ lecons, etats, degres, facets, marques: marques.keys(), lexique });
  return { lecons, lexique, facets, banque, sv, etats, degres, marques, atteints, prochaine: prochaineLecon(lecons, prefs) };
}

/** Nom du module d'un jalon `module.<m>` (table des modules du catalogue). */
export const nomModule = (ctx, m) => ctx.modules?.[m]?.[2] ?? '';

/** Bilan d'un jalon, recalculé à l'instant d'après l'état actuel. */
export function bilanDe(ctx, id, entrees = entreesJalons(ctx)) {
  return bilanJalon(id, { lecons: entrees.lecons, etats: entrees.etats, facets: entrees.facets, parLecon: entrees.sv.parLecon, erreurs: entrees.sv.erreurs, banque: entrees.banque, lexique: entrees.lexique,
    derniere: dernieresReponsesFacettes(ctx.journal.derived), jour: jourLocal(ctx.maintenant()), prochaine: entrees.prochaine, nomsModules: (m) => nomModule(ctx, m), etiquette: etiquetteLecon });
}

let scene = null;
/** Ferme la scène ouverte, s'il y en a une, et rend le focus à l'élément qui l'avait avant. */
export function fermerScene() {
  if (!scene) return;
  const { carte, precedent, surTouche } = scene;
  scene = null;
  document.removeEventListener('keydown', surTouche, true);
  const avait = carte.contains(document.activeElement);
  carte.remove();
  if (avait && precedent?.isConnected && precedent !== document.body) precedent.focus({ preventScroll: true });
}

/**
 * Montre la scène d'un jalon. Non modale : le focus n'est pas déplacé, la région `status` annonce le texte ; Échap ou le bouton la ferme.
 * @param {any} ctx @param {string} id
 */
export function montrerScene(ctx, id) {
  fermerScene();
  const t = texteJalon(id, { nomModule: id.startsWith('module.') ? nomModule(ctx, Number(id.split('.')[1])) : '', etiquette: etiquetteLecon });
  const precedent = document.activeElement;
  const fermer = h('button', { type: 'button', class: 'btn btn-secondaire jalon-scene-fermer' }, 'Fermer');
  const carte = h('section', { class: 'jalon-scene', role: 'status', 'data-jalon': id });
  const surTouche = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermerScene(); } };
  fermer.addEventListener('click', () => fermerScene());
  scene = { carte, precedent, surTouche };
  document.addEventListener('keydown', surTouche, true);
  document.body.append(carte);
  // Le contenu arrive après l'insertion de la région : les lecteurs d'écran annoncent alors son texte.
  setTimeout(() => {
    if (scene?.carte !== carte) return;
    carte.append(h('div', { class: 'jalon-scene-renard', 'aria-hidden': 'true' }, renard('celebration')),
      h('div', { class: 'jalon-scene-texte' }, h('h2', { class: 'jalon-scene-titre' }, t.titre), h('p', {}, t.texte), h('p', { class: 'jalon-sr' }, TEXTE_RENARD),
        h('div', { class: 'jalon-scene-actions' }, lien('#/progres', 'Voir mes jalons', 'lnk jalon-scene-lien'), fermer)));
  }, 60);
  return carte;
}

/**
 * Installe la détection. `ctx.jalons.planifier()` déclenche un calcul différé (regroupe les enregistrements rapprochés) ;
 * `ctx.jalons.detecter()` le fait tout de suite. Une détection qui n'a rien de nouveau n'écrit rien.
 */
export function installerJalons(ctx) {
  let minuteur = 0, enCours = false, derniereCle = '';
  const cle = () => `${ctx.journal.ops.length}:${ctx.cat ? 1 : 0}`;
  async function detecter({ force = false } = {}) {
    if (enCours || !ctx.cat || !ctx.journal) return null;
    const prefs = ctx.prefs();
    if (lirePref(ctx.journal, 'jalon.actif', true) === false) return null;
    if (!force && derniereCle === cle()) return null;
    enCours = true;
    try {
      const jour = jourLocal(ctx.maintenant());
      const e = entreesJalons(ctx);
      const plan = planifierJalons({ atteints: e.atteints, prefs, jour, activite: ctx.journal.ops.some((o) => o.type === 'answer') });
      for (const [sujet, v] of plan.ecritures) await reglerPref(ctx.journal, sujet, v);
      derniereCle = cle();
      if (plan.scene) {
        montrerScene(ctx, plan.scene);
        for (const [sujet, v] of ecrituresScene(plan.scene, jour)) await reglerPref(ctx.journal, sujet, v);
        derniereCle = cle();
      }
      return plan;
    } catch { return null; /* lecture seule, actions en attente, catalogue incomplet : le calcul est refait au prochain événement */ } finally { enCours = false; }
  }
  const planifier = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { detecter(); }, ATTENTE_MS); };
  ctx.journal.on((ev) => { if (ev.type === 'saved' || ev.type === 'change') planifier(); });
  return { planifier, detecter, fermerScene };
}

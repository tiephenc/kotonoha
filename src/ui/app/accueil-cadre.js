// KOTONOHA · accueil « comme la première version » : bandeau de chiffres de l'affiche (V1 app/home.js hero : séance du jour, à réviser,
// parcours, JLPT J-n, en voyage), « Journal de la semaine » (V1 home.js week) et présentation du premier lancement
// (V1 index.html viewBienvenue). Tous les chiffres viennent du journal V2 (temps actif mesuré, réponses, fiches dues) : rien
// n'est inventé, aucun XP ni série. Les préférences écrites sont celles qui existent déjà (profil.*, seance.duree).
import { h, NB } from './dom.js';
import { lien } from './composants-app.js';
import { lirePref } from '../../app/etude.js';
import { etatLecon } from '../../core/parcours.js';
import { jourLocal } from '../../core/revision.js';
import { estRepos } from '../../core/seance.js';
import { fileDuJour } from '../../core/fiches/index.js';
import { reglagesDe } from './revision-banque.js';
import { NIVEAUX_OUVERTS } from './routeur.js';
import { mesures, activiteDuJour, semaineDe, indexerPlan, etatDuJour } from './espaces/profil/calculs.js';
import { jourComplet, jourCourt, jourAbrege } from './espaces/profil/commun.js';
import { compteARebours, heuresMinutes, semaineJournal, sectionsParJour } from './cadre-logique.js';
import { tutoAttendu } from './tuto-logique.js';


// ——————————————————————————————— Bandeau de chiffres ———————————————————————————————
/** Cartes dues aujourd'hui : fiches KOTONOHA (corpus) et cartes Anki importées, comme le tableau de l'espace Fiches. */
async function fichesDues(ctx) {
  const { charger } = await import('./espaces/fiches/donnees.js');
  const D = await charger(ctx);
  const c = fileDuJour(D.cartes, { maintenant: ctx.maintenant(), ...D.generaux }).compteurs;
  return c.aRevoir + c.apprentissage;
}
/** Étape du voyage où se trouve la lanterne (espace Voyage, dérivé du journal). */
async function etapeVoyage(ctx) {
  const v = await import('./espaces/voyage/voyage-journal.js');
  await v.relireDocuments(ctx);
  const et = v.etatVoyage(ctx).et;
  return v.LIEU[v.iciDe(ctx, et)]?.name ?? null;
}

/** Bandeau de l'affiche : cinq faits réels. `maj()` les recalcule (journal changé). */
export function bandeau(ctx) {
  const fait = (cle, titre) => {
    const dd = h('dd', {}), petit = h('small', {});
    const el = h('div', { class: 'fait', 'data-fait': cle }, h('dt', {}, titre), dd);
    return { el, poser(valeur, detail) { dd.replaceChildren(h('span', { class: 'fait-valeur' }, valeur), petit); petit.textContent = detail; } };
  };
  const F = { seance: fait('seance', 'Séance du jour'), reviser: fait('reviser', 'À réviser'), parcours: fait('parcours', 'Parcours'), jlpt: fait('jlpt', 'JLPT'), voyage: fait('voyage', 'En voyage') };
  const element = h('dl', { class: 'tn-faits', id: 'acc-faits', 'aria-label': 'Repères du jour' }, Object.values(F).map((f) => f.el));
  let tour = 0;
  function maj() {
    const n = ++tour, jour = jourLocal(ctx.maintenant()), prefs = ctx.prefs(), reg = reglagesDe(ctx);
    const faites = activiteDuJour(mesures(ctx.journal.ops), jour).minutes;
    if (estRepos(jour, reg.repos)) F.seance.poser('Repos', faites ? `${heuresMinutes(faites)} d’étude malgré tout` : 'jour de repos prévu');
    else F.seance.poser(heuresMinutes(reg.duree), `${heuresMinutes(faites)} déjà ${faites > 1 ? 'faites' : 'faite'}`);
    const lecons = NIVEAUX_OUVERTS.flatMap((niv) => ctx.cat.lecons().filter((l) => l.niveau === niv));
    const terminees = lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
    F.parcours.poser(`${terminees}/${lecons.length}`, terminees > 1 ? 'leçons terminées' : 'leçon terminée');
    const c = compteARebours(lirePref(ctx.journal, 'profil.examen', null), jour);
    F.jlpt.poser(c.valeur, c.detail);
    if (!F.reviser.el.dataset.pret) F.reviser.poser('…', 'calcul en cours');
    fichesDues(ctx).then((d) => { if (n === tour) { F.reviser.poser(String(d), d > 1 ? 'fiches dues' : 'fiche due'); F.reviser.el.dataset.pret = '1'; } },
      () => { if (n === tour) F.reviser.poser('—', 'fiches indisponibles'); });
    if (!F.voyage.el.dataset.pret) F.voyage.poser('…', 'carte du Japon');
    etapeVoyage(ctx).then((nom) => { if (n === tour) { F.voyage.poser(nom ?? 'Tokyo', 'carte du Japon'); F.voyage.el.dataset.pret = '1'; } },
      () => { if (n === tour) F.voyage.poser('Tokyo', 'carte du Japon'); });
  }
  maj();
  return { element, maj, fin: () => { tour++; } };
}

// ——————————————————————————————— Journal de la semaine ———————————————————————————————
/** Journal de la semaine (lundi à dimanche), navigable vers les semaines passées. */
export function journalSemaine(ctx) {
  const corps = h('div', { class: 'sj-corps' });
  const element = h('section', { class: 'carte journal-semaine', 'aria-labelledby': 'acc-journal' },
    h('h2', { id: 'acc-journal' }, 'Journal de la semaine'), corps);
  let decalage = 0, docs = null, actif = true;
  async function chargerDocs() {
    try { const [seance, repos] = await Promise.all([ctx.docs.lister('seance'), ctx.docs.lister('repos')]); docs = { seance, repos }; } catch { docs = { seance: [], repos: [] }; }
    if (actif) dessiner();
  }
  function dessiner(focus = null) {
    const aujourdhui = jourLocal(ctx.maintenant()), ref = aujourdhui + 7 * decalage;
    const m = mesures(ctx.journal.ops), plan = indexerPlan(docs?.seance ?? [], docs?.repos ?? []);
    const repos = reglagesDe(ctx).repos, sections = sectionsParJour(ctx.journal.ops, jourLocal);
    const premiers = [...m.reponses.slice(0, 1).map((r) => r.jour), ...m.sessions.slice(-1).map((s) => s.jour)];
    const depuis = premiers.length ? Math.min(...premiers) : aujourdhui;
    const jours = semaineDe(ref);
    const S = semaineJournal({ jours, aujourdhui, activite: (j) => activiteDuJour(m, j), sections: (j) => sections.get(j) ?? 0,
      etatDe: (j) => etatDuJour(j, { plan, reposSemaine: repos, activite: activiteDuJour(m, j), aujourdhui, depuis }) });
    const precedente = h('button', { type: 'button', class: 'btn btn-secondaire btn-discret sj-nav', id: 'sj-prec', 'aria-label': 'Semaine précédente' }, '‹');
    const suivante = h('button', { type: 'button', class: 'btn btn-secondaire btn-discret sj-nav', id: 'sj-suiv', 'aria-label': 'Semaine suivante', disabled: decalage >= 0 }, '›');
    precedente.addEventListener('click', () => { decalage--; dessiner('sj-prec'); });
    suivante.addEventListener('click', () => { if (decalage < 0) { decalage++; dessiner(decalage < 0 ? 'sj-suiv' : 'sj-prec'); } });
    corps.replaceChildren(
      h('div', { class: 'sj-tete' }, precedente, h('h3', { id: 'sj-titre', 'aria-live': 'polite' }, `Semaine du ${jourCourt(jours[0])} au ${jourCourt(jours[6])}`), suivante),
      h('ol', { class: 'sj-jours', 'aria-labelledby': 'sj-titre' }, S.jours.map((d) => h('li', { class: `sj-jour sj-${d.etat}${d.aujourdhui ? ' sj-auj' : ''}` },
        h('p', { class: 'sj-date' }, h('span', { class: 'kds-masque' }, `${d.aujourdhui ? 'Aujourd’hui, ' : ''}${jourComplet(d.jour)}${NB}: `),
          h('span', { class: 'sj-nom', 'aria-hidden': 'true' }, jourAbrege(d.jour)), h('span', { class: 'sj-num', 'aria-hidden': 'true' }, String(new Date(d.jour * 864e5).getUTCDate()))),
        h('span', { class: 'sj-marque', lang: 'ja', 'aria-hidden': 'true' }, d.marque),
        h('p', { class: 'sj-etat' }, d.libelle),
        d.minutes >= 1 ? h('p', { class: 'sj-min' }, `${heuresMinutes(d.minutes)} actives`) : null,
        d.faits.length ? h('ul', { class: 'sj-faits' }, d.faits.map((f) => h('li', {}, f))) : null))),
      h('p', { class: 'sj-somme' }, h('b', {}, heuresMinutes(S.minutes)), ' d’étude active · ', h('b', {}, String(S.etudies)), ` ${S.etudies > 1 ? 'jours' : 'jour'} d’étude · `, h('b', {}, String(S.reponses)), ` ${S.reponses > 1 ? 'réponses' : 'réponse'}`),
      h('p', { class: 'aide-courte' }, 'Temps actif mesuré par KOTONOHA pendant l’étude ; les données importées (première version, Anki) n’ont pas de durée. Les jours de repos et les jours libres font partie du voyage : ils ne sont jamais comptés comme des échecs. ', lien('#/calendrier', 'Planifier ma semaine'), '.'));
    if (focus) document.getElementById(focus)?.focus();
  }
  dessiner();
  chargerDocs();
  return { element, maj: () => { if (actif) dessiner(); }, fin: () => { actif = false; } };
}


// ——————————————————————————————— Présentation de premier lancement ———————————————————————————————
/**
 * Présentation (le renard dans la forêt, tuto.js) à ouvrir ? Elle remplace l'ancien écran « Bienvenue » : mêmes conditions de premier
 * lancement (voir `bienvenueAttendue`), plus la préférence `tuto.vu`. Les questions et les préférences écrites sont les mêmes.
 */
export const bienvenueAAfficher = (ctx) => tutoAttendu({ ops: ctx.journal.ops, prefs: ctx.prefs(), compte: !!ctx.remote });

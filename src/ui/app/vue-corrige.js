// KOTONOHA · corrigé de l'examen d'entraînement, façon manuel (affichage seul : le calcul est dans core/corrige-examen.js).
// Par partie : les questions manquées d'abord, avec leur support, la règle en jeu, l'explication et des exemples de la leçon,
// puis les réponses justes mais lentes, puis les justes (repliées), puis une fiche d'erreurs. Rien n'est écrit au journal ici :
// la fiche lit l'état de consolidation déjà dérivé ; seule la série de reprise (`rejouer`) enregistre des réponses, par le chemin habituel.
// Aucun contenu n'est inventé : exemples et règles viennent du catalogue ; un QCM n'est jamais rattaché à un point par supposition.
import { h, melange, jaFurigana } from './dom.js';
import { bouton, lien } from './composants-app.js';
import { consolidate } from '../../core/consolidation.js';
import { jourLocal } from '../../core/revision.js';
import { sectionsDeLecon } from '../../core/parcours.js';
import { classerQuestions, differenceOrdre, explicationCiteChoix, pointDeOrdonner, pointsDeLecon, sectionPour, ficheErreurs, serieReprise, TYPES_ERREUR, MAX_REPRISE } from '../../core/corrige-examen.js';
import { pointFinal } from './vue-exercices.js';
import { signalerQuestion } from './signalements.js';
import { supportQuestion } from './support.js';
import { hashPour, etiquetteLecon, etiquetteModule } from './routeur.js';

const NB = ' ';
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

/** Texte de la réponse donnée et de la bonne réponse d'un item (options ou phrase à ordonner). */
export function textesReponse(q, choix) {
  if (q.type === 'ordonner') {
    const affiche = q.ordre.map((k) => q.segments[k]);
    return { donnee: choix ? choix.map((p) => affiche[p]).join('') : '—', bonne: q.segments.join(''), segmentsDonnes: choix ? choix.map((p) => affiche[p]) : null };
  }
  return { donnee: choix === null || choix === undefined ? '—' : q.options[choix], bonne: q.options[q.reponse], segmentsDonnes: null };
}

/**
 * @param {any} ctx
 * @param {{parties: {cle: string, titre: string, items: any[]}[]}} ex parties et questions abordées seulement
 * @param {{reponses: Map<string, any>, justes: Map<string, boolean>, durees: Map<string, number>, rejouer: (parties: any[]) => void}} o
 */
export function corrigeExamen(ctx, ex, { reponses, justes, durees, rejouer }) {
  let facets = {};
  try { facets = consolidate(ctx.journal.derived, { dayOf: jourLocal }).facets; } catch { facets = {}; }
  const nomLecon = (n) => { const l = ctx.cat.lecon(n); return l ? `Leçon ${etiquetteLecon(n)} · ${l.titre}` : `Leçon ${n}`; };
  const moduleDe = (n) => ctx.cat.lecon(n)?.module;
  const serie = serieReprise(ex.parties, justes);
  const nbSerie = serie.reduce((s, p) => s + p.items.length, 0);
  let compteur = 0, boutonPose = false;

  /** Renvoi vers la section de la leçon où revoir la question. */
  function renvoi(q) {
    const l = ctx.cat.lecon(q.lecon);
    if (!l) return null;
    const existantes = [...sectionsDeLecon(l).map((s) => s.cle), ...(l.ordreChamps.includes('quiz') ? ['quiz'] : [])];
    const cle = sectionPour(q, existantes);
    const libelle = cle === 'quiz' ? 'Exercices' : sectionsDeLecon(l).find((s) => s.cle === cle)?.libelle;
    return h('p', { class: 'corrige-renvoi' }, lien(hashPour('lecon', q.lecon, cle ?? undefined), cle ? `Revoir la leçon ${etiquetteLecon(q.lecon)}, section « ${libelle} »` : `Revoir la leçon ${etiquetteLecon(q.lecon)}`),
      h('span', { class: 'aide-courte' }, ` (${l.titre})`));
  }
  const rubrique = (titre, ...contenu) => h('div', { class: 'corrige-bloc' }, h('p', { class: 'corrige-rubrique' }, titre), ...contenu);
  const liste = (segments) => h('ol', { class: 'corrige-ordre', lang: 'ja' }, ...segments.map((s) => h('li', { class: `corrige-seg${s.malPlace ? ' corrige-seg-mal' : ''}` },
    jaFurigana(s.texte, 'span'), s.malPlace ? h('span', { class: 'corrige-sr' }, ' (mal placé)') : null)));

  function reponses_(q) {
    const t = textesReponse(q, reponses.get(q.id));
    if (q.type === 'ordonner' && t.segmentsDonnes) {
      const d = differenceOrdre(q.segments, q.variantes, t.segmentsDonnes);
      return h('dl', { class: 'corrige-reponses' },
        h('dt', {}, 'Ordre donné'), h('dd', {}, liste(d.donnee), h('p', { class: 'aide-courte' }, `${pluriel(d.nbMalPlaces, 'élément mal placé', 'éléments mal placés')} (soulignés).`)),
        h('dt', {}, 'Ordre juste'), h('dd', {}, liste(d.juste.map((texte) => ({ texte, malPlace: false })))));
    }
    return h('dl', { class: 'corrige-reponses' },
      h('dt', {}, 'Votre réponse'), h('dd', {}, melange(t.donnee), pointFinal(t.donnee)),
      h('dt', {}, 'Bonne réponse'), h('dd', {}, melange(t.bonne), pointFinal(t.bonne)));
  }

  function questionManquee(e) {
    const q = e.q, id = `corr-${++compteur}`, l = ctx.cat.lecon(q.lecon);
    const point = pointDeOrdonner(l, q);
    const choix = reponses.get(q.id);
    const blocs = [
      h('p', { class: 'question' }, melange(q.question)),
      supportQuestion(ctx, q, id, { ouvert: true }),
      reponses_(q),
      point ? rubrique('La règle en jeu', h('p', { class: 'corrige-regle' }, jaFurigana(point.motif, 'strong'), point.sens ? h('span', {}, ' : ', melange(point.sens)) : null)) : null,
      q.explication || point?.explication ? rubrique('Pourquoi cette réponse',
        q.explication ? h('p', { class: 'ex-explication' }, melange(q.explication)) : null,
        point?.explication ? h('p', { class: 'ex-explication' }, melange(point.explication)) : null) : null,
    ];
    if (q.type !== 'ordonner' && choix !== null && choix !== undefined && q.options?.[choix] !== undefined) {
      const cite = explicationCiteChoix(q.explication, q.options[choix]);
      blocs.push(h('div', { class: `corrige-bloc corrige-choix${cite ? ' corrige-choix-cite' : ''}` }, h('p', { class: 'corrige-rubrique' }, 'Votre choix'),
        h('p', {}, melange(q.options[choix]), pointFinal(q.options[choix])),
        h('p', { class: 'aide-courte' }, cite ? 'L’explication ci-dessus évoque ce choix.' : 'Une explication propre à ce choix n’a pas encore été rédigée.')));
    }
    if (point?.exemples.length) {
      blocs.push(rubrique('Exemples de la leçon', h('ul', { class: 'corrige-exemples' }, ...point.exemples.map((x) => h('li', {}, jaFurigana(x.jp, 'p', { class: 'ex-jp' }), h('p', { class: 'ex-fr' }, melange(x.fr)))))));
    } else if (q.type !== 'ordonner') {
      const pts = pointsDeLecon(l);
      if (pts.length) blocs.push(h('details', { class: 'corrige-bloc corrige-points' }, h('summary', {}, 'Points de cette leçon'),
        h('ul', {}, ...pts.map((p) => h('li', {}, jaFurigana(p.motif, 'strong'), p.sens ? h('span', {}, ' : ', melange(p.sens)) : null)))));
    }
    blocs.push(renvoi(q), signalerQuestion(q));
    return h('li', { class: 'corrige-q corrige-faux', id }, ...blocs);
  }

  const questionLente = (e) => h('li', { class: 'corrige-q corrige-lente', id: `corr-${++compteur}` },
    h('p', { class: 'question' }, melange(e.q.question)),
    h('p', {}, h('strong', {}, 'Juste, avec hésitation.'), ' Un rappel espacé consolidera ce point.'),
    renvoi(e.q), signalerQuestion(e.q));

  function questionJuste(e) {
    const q = e.q, t = textesReponse(q, reponses.get(q.id));
    return h('li', { class: 'corrige-q corrige-juste', id: `corr-${++compteur}` },
      h('p', { class: 'question' }, melange(q.question)),
      h('p', {}, h('strong', {}, 'Juste. '), 'Votre réponse : ', melange(t.donnee), pointFinal(t.donnee)),
      q.explication ? h('p', { class: 'ex-explication' }, h('strong', {}, 'Explication : '), melange(q.explication)) : null,
      h('p', { class: 'aide-courte' }, 'Vu dans ', lien(hashPour('lecon', q.lecon), nomLecon(q.lecon)), '.'),
      signalerQuestion(q));
  }

  function fiche(fi, idx) {
    const titreId = `fiche-${idx}`;
    const bloc = h('section', { class: 'corrige-fiche', 'aria-labelledby': titreId }, h('h4', { id: titreId }, 'Fiche d’erreurs'),
      h('p', {}, `${pluriel(fi.manquees, 'question manquée', 'questions manquées')} dans cette partie.`),
      h('ul', { class: 'fiche-types' }, ...fi.types.map((t) => h('li', {}, h('strong', {}, `${TYPES_ERREUR[t.cle].libelle}${NB}: `), `${t.n}. `, TYPES_ERREUR[t.cle].sens))),
      fi.priorites.length ? rubrique('À revoir en priorité', h('ol', { class: 'fiche-priorites' }, ...fi.priorites.map((p) => h('li', {},
        lien(hashPour('lecon', p.q.lecon), nomLecon(p.q.lecon)), ` : ${TYPES_ERREUR[p.type].libelle.toLowerCase()}.`)))) : null,
      rubrique('Par module, puis par leçon', h('ul', { class: 'fiche-modules' }, ...fi.modules.map((g) => h('li', {},
        h('strong', {}, g.module === undefined ? 'Hors module' : `Module ${etiquetteModule(g.module, ctx.modules)}${ctx.modules?.[g.module]?.[2] ? ` · ${ctx.modules[g.module][2]}` : ''}`),
        h('ul', {}, ...g.lecons.map((x) => h('li', {}, lien(hashPour('lecon', x.lecon), nomLecon(x.lecon)), ` : ${pluriel(x.entrees.length, 'question', 'questions')}.`))))))));
    if (!boutonPose && nbSerie > 0) {
      boutonPose = true;
      bloc.append(h('div', { class: 'barre-actions' }, bouton('Rejouer ces questions', 'btn-principal', async () => rejouer(serie))),
        h('p', { class: 'aide-courte' }, `Jusqu’à ${MAX_REPRISE} questions manquées de cet examen (${nbSerie} ici), reprises dans l’ordre de l’épreuve. Les réponses sont enregistrées comme toute réponse d’entraînement.`));
    }
    return bloc;
  }

  return h('section', { class: 'examen-corrige', 'aria-labelledby': 'exam-corrige' }, h('h3', { id: 'exam-corrige' }, 'Corrigé'),
    ...ex.parties.map((p, idx) => {
      const classees = classerQuestions(p.items, { justes, durees });
      const fi = ficheErreurs(classees, { facets, moduleDe });
      const justesListe = classees.filter((e) => e.statut === 'juste');
      return h('details', { class: 'corrige-partie', open: true }, h('summary', {}, p.titre),
        h('ol', { class: 'corrige-liste' }, ...classees.filter((e) => e.statut !== 'juste').map((e) => (e.statut === 'manquee' ? questionManquee(e) : questionLente(e)))),
        justesListe.length ? h('details', { class: 'corrige-justes' }, h('summary', {}, `${pluriel(justesListe.length, 'réponse juste', 'réponses justes')}`), h('ol', { class: 'corrige-liste' }, ...justesListe.map(questionJuste))) : null,
        fi ? fiche(fi, idx) : null);
    }));
}

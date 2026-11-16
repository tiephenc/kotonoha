// KOTONOHA 2.0 · séries d'exercices (PX-03, PX-04 ; ET-08, ET-12). `sectionExercices` : section « Exercices » d'une leçon ; tout passe
// par `preparer` (core/exercices.js), donc par `selectionner` en mode entraînement : la règle des 10 % n'est jamais contournée.
// `jouerSerie` : déroulement d'une série (question, enregistrement AVANT le retour visuel, retour expliqué), partagé avec la révision.
import { h, melange } from './dom.js';
import { bouton, note, ligne } from './composants-app.js';
import { preparer, creerSession, MESSAGE_INDISPONIBLE } from '../../core/exercices.js';
import { enregistrerReponse } from '../../app/reponses.js';
import { melangerOptions } from '../../core/melange.js';
import { graineSession } from './graine.js';

const LIBELLE_STATUT = { 'estime-v1': 'niveau estimé', 'estime-un-repere': 'niveau estimé, une seule référence', 'estime-editorial-nouveau': 'niveau estimé, choix éditorial', verifie: 'niveau vérifié' };

/**
 * Déroule une série dans `zone`. Chaque réponse est écrite au journal avant d'être corrigée à l'écran ; si l'écriture échoue,
 * le retour est retenu (le tampon garde la réponse) et « Réessayer l'enregistrement » est proposé.
 * @param {any} ctx @param {HTMLElement} zone @param {any[]} items items déjà mélangés
 * @param {{prefixe: string, arreter?: boolean, resume: (r: any, partiel: boolean, aff: (e: any) => void) => void}} o
 */
export function jouerSerie(ctx, zone, items, { prefixe, arreter = false, resume }) {
  const aff = (el) => zone.replaceChildren(...[].concat(el).filter(Boolean));
  const s = creerSession(items);
  const fin = (partiel) => resume(partiel ? s.resumePartiel() : s.resume(), partiel, aff);
  const question = () => {
    const q = s.courant, n = `${prefixe}-${s.index}`, debut = performance.now();
    const retour = h('div', { id: `${n}-retour`, role: 'status', class: 'note-zone' });
    const groupe = h('fieldset', { class: 'chk-groupe', id: n }, h('legend', { id: `${n}-q`, class: 'question' }, melange(q.question)));
    const radios = q.options.map((o, k) => {
      const input = h('input', { type: 'radio', class: 'chk-input', name: n, value: String(k), id: `${n}-o${k}` });
      groupe.append(h('label', { class: 'chk chk-radio', for: `${n}-o${k}` }, input, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, melange(o))));
      return input;
    });
    const entete = h('p', { class: 'ex-position', id: `${n}-pos` }, `Question ${s.index + 1} sur ${s.total}`);
    let choix = null;
    const montrer = () => {
      const r = s.repondre(choix);
      radios.forEach((x) => { x.disabled = true; });
      ligne(groupe, { type: r.juste ? 'succes' : 'erreur', texte: r.juste ? 'Bonne réponse.' : h('span', {}, 'Ce n’est pas la bonne réponse. Il fallait : ', melange(q.options[r.bonne]), '.') });
      if (r.explication) retour.append(h('p', { class: 'ex-explication' }, h('strong', {}, 'Explication : '), melange(r.explication)));
      verifier.hidden = true; reessayer.hidden = true; suivante.hidden = false; suivante.focus();
    };
    const reessayer = bouton('Réessayer l’enregistrement', 'btn-secondaire', async () => {
      const ok = await ctx.journal.retry();
      if (ok || ctx.journal.canStartActivity()) { ligne(groupe, { type: 'succes', texte: 'Réponse enregistrée.' }); montrer(); } else ctx.signaler('L’enregistrement a encore échoué. Exportez les actions en attente depuis le bandeau, puis continuez.');
    });
    reessayer.hidden = true;
    const verifier = bouton('Vérifier', 'btn-principal', async () => {
      const c = radios.find((r) => r.checked);
      if (!c) { ligne(groupe, { type: 'avertissement', texte: 'Choisissez d’abord une réponse.' }); return; }
      if (choix === null) choix = Number(c.value);
      let res;
      try { res = await enregistrerReponse(ctx.journal, q, { ok: choix === q.reponse, ms: Math.round(performance.now() - debut) }); } catch (e) { choix = null; ctx.echec(e); return; }
      if (!res.saved) {
        radios.forEach((x) => { x.disabled = true; });
        ligne(groupe, { type: 'avertissement', texte: 'Votre réponse n’est pas encore enregistrée sur cet appareil. Elle est gardée en attente : réessayez ou exportez-la avant de continuer.' });
        verifier.hidden = true; reessayer.hidden = false; reessayer.focus();
        return;
      }
      montrer();
    });
    const suivante = bouton(s.index + 1 < s.total ? 'Question suivante' : 'Voir le résumé', 'btn-principal', async () => { s.suivante(); s.fini ? fin(false) : question(); });
    suivante.hidden = true;
    const stop = arreter ? bouton('Arrêter ici', 'btn-secondaire', async () => { if (s.repondue) s.suivante(); fin(true); }) : null;
    const origine = q.statut === 'verifie' ? null : h('p', { class: 'aide-courte' }, `Contenu d’entraînement, ${LIBELLE_STATUT[q.statut] ?? q.statut}.`);
    aff([entete, groupe, origine, retour, h('div', { class: 'barre-actions' }, verifier, reessayer, suivante, stop)]);
    radios[0].focus();
  };
  question();
}

export function sectionExercices(ctx, lecon, pool) {
  const zone = h('div', { class: 'exercices' });
  const prep = preparer(pool, { graine: lecon.numero });
  if (!prep.disponible) {
    zone.append(note({ type: 'info', texte: MESSAGE_INDISPONIBLE }),
      h('p', { class: 'aide-courte' }, `Motif : ${prep.motif ?? 'aucun item admissible.'}`),
      h('p', { class: 'aide-courte' }, 'Ces contenus restent lisibles dans les autres sections de la leçon.'));
    return { element: zone, indisponible: true };
  }
  let serie = 0;
  const demarrer = () => {
    // Options mélangées par la graine de session et le numéro de série : jamais la clé toujours au même rang.
    const graine = `${graineSession()}|${serie++}`;
    jouerSerie(ctx, zone, prep.items.map((it) => melangerOptions(it, graine)), {
      prefixe: `ex-${lecon.numero}`,
      resume: (r, _partiel, aff) => {
        const t = h('h4', { tabindex: '-1', class: 'ex-titre' }, 'Résumé de la série');
        aff([t, h('p', { class: 'ex-score' }, `Vous avez répondu juste à ${r.justes} question${r.justes > 1 ? 's' : ''} sur ${r.total}.`),
          h('ul', {}, ...r.detail.map((d, k) => h('li', {}, `Question ${k + 1} : ${d.juste ? 'juste' : 'à revoir'}`))),
          h('div', { class: 'barre-actions' }, bouton('Refaire une série', 'btn-secondaire', async () => demarrer()))]);
        t.focus();
      },
    });
  };
  zone.append(h('p', {}, `Une série de ${prep.items.length} questions, sans note. Chaque réponse est expliquée.`),
    h('div', { class: 'barre-actions' }, bouton('Commencer la série', 'btn-principal', async () => demarrer())));
  return { element: zone, indisponible: false };
}

// KOTONOHA · examen d'entraînement d'un niveau (`#/examen/<niveau>`). Quatre parties dans l'ordre de l'épreuve, consignes,
// une question à la fois sans correction immédiate, puis résultat par partie, questions manquées par leçon et corrigé expliqué.
// Étude personnelle seulement (niveau estimé, non certifié) : ce n'est ni un examen noté ni une simulation (Q-12, `selectionnerExamen`).
// Chaque réponse est écrite au journal comme une réponse d'entraînement (elle alimente les révisions), avant de passer à la suivante.
// Options (V1, renderExam) : format court ou complet ; mode strict (chaque partie a un temps imparti et s'arrête d'elle-même,
// sans retour en arrière, correction à la fin). Différence voulue avec la première version : une question non abordée à la fin du temps n'est
// pas comptée fausse. Options gardées en préférences du journal (`examens.format`, `examens.strict`, op `pref` existante).
// Le résultat porte un repère INFORMATIF (taux de bonnes réponses ici), jamais un score JLPT ni une équivalence sur 180.
import { h, melange } from './dom.js';
import { bouton, note, lien, ligne } from './composants-app.js';
import { lirePref, reglerPref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { composerExamen, resultatExamen, PARTIES_EXAMEN, FORMATS_EXAMEN, repereInformatif } from '../../core/examen-entrainement.js';
import { corrigeExamen } from './vue-corrige.js';
import { poolComplet, creerSession, ETIQUETTE_PERSONNEL } from '../../core/exercices.js';
import { melangerItem } from '../../core/melange.js';
import { enregistrerReponse } from '../../app/reponses.js';
import { graineSession } from './graine.js';
import { reponseOptions, reponseOrdre } from './vue-exercices.js';
import { supportQuestion } from './support.js';
import { hashPour, etiquetteLecon } from './routeur.js';

const NB = ' ';
const pourcent = (x) => `${Math.round(x * 100)}${NB}%`;
const duree = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m}${NB}min ${String(s % 60).padStart(2, '0')}${NB}s` : `${s}${NB}s`; };

// Marque-page d'un examen en cours (page fermée, coupure, appareil éteint) : mêmes questions, même mélange, reprise à la première
// question non répondue ; en mode strict, le temps déjà passé dans la partie est décompté. Effacé à l'affichage du résultat.
const CLE_EXAMEN = 'kotonoha2.examen-en-cours.';
const DUREE_EXAMEN = 7 * 864e5;
function ecrireExamen(cle, v) {
  try { if (v) globalThis.localStorage?.setItem(cle, JSON.stringify(v)); else globalThis.localStorage?.removeItem(cle); } catch { /* stockage refusé : pas de reprise, rien ne casse */ }
}
/** Marque-page lisible et récent ; sa cohérence avec l'examen recomposé est vérifiée par `reprendreExamen`. */
function lireExamen(cle) {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(cle) ?? 'null');
    if (!v || v.v !== 1 || !(Date.now() - v.at < DUREE_EXAMEN) || typeof v.graine !== 'string' || typeof v.graineMelange !== 'string') return null;
    if (!Array.isArray(v.ids) || !Array.isArray(v.reponses) || !v.reponses.length || !Number.isInteger(v.ip) || !Number.isInteger(v.index)) return null;
    return v;
  } catch { return null; }
}

/** @param {any} ctx @param {{niveau: string}} r */
export function vueExamen(ctx, r) {
  const niv = r.niveau;
  const racine = h('div', { class: 'vue vue-examen' });
  const zone = h('div', { class: 'examen', 'aria-live': 'polite' });
  const aff = (...n) => zone.replaceChildren(...n.filter((x) => x !== null && x !== undefined && x !== false));
  const titre = `Examen d’entraînement ${niv}`;
  racine.append(h('h1', { tabindex: '-1' }, titre), zone);
  const lecons = ctx.cat.lecons().filter((l) => l.niveau === niv);
  const nomLecon = (n) => { const l = ctx.cat.lecon(n); return l ? `Leçon ${etiquetteLecon(n)} · ${l.titre}` : `Leçon ${n}`; };
  let essai = 0, minuteur = null;
  const couperMinuteur = () => { if (minuteur) { clearInterval(minuteur); minuteur = null; } };
  const optFormat = () => (lirePref(ctx.journal, 'examens.format', 'court') === 'complet' ? 'complet' : 'court');
  const optStrict = () => lirePref(ctx.journal, 'examens.strict', false) === true;

  function accueil() {
    const personnel = lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
    if (!personnel) {
      aff(note({ type: 'info', texte: 'L’examen d’entraînement fait partie de l’étude personnelle, désactivée sur cet appareil.' }),
        h('p', {}, 'Vous pouvez l’activer dans ', lien('#/reglages', 'les réglages'), '.'));
      return;
    }
    const format = optFormat(), strict = optStrict();
    const graine = `${graineSession()}|${niv}|${essai}`;
    const ex = { ...composerExamen(lecons.flatMap((l) => poolComplet(l)), { graine, format }), graine };
    const reprise = reprendreExamen();
    if (!ex.total) { aff(note({ type: 'info', texte: `Aucune question n’est disponible pour le niveau ${niv}.` })); return; }
    const t = h('h2', { tabindex: '-1' }, 'Déroulement');
    aff(h('p', { class: 'chapeau' }, `Un examen tiré de tout le parcours ${niv}, dans l’ordre de l’épreuve : ${ex.total} questions en ${ex.parties.length} parties. Chaque essai est différent.`),
      h('p', {}, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL), ' ',
        h('span', { class: 'aide-courte' }, 'Le résultat indique ce qui est acquis et ce qu’il faut revoir ; ce n’est pas une note JLPT.')),
      t,
      h('table', { class: 'examen-structure' }, h('caption', {}, 'Parties de l’examen'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Partie'), h('th', { scope: 'col' }, 'Questions'), h('th', { scope: 'col' }, 'Durée indicative'))),
        h('tbody', {}, ...ex.parties.map((p) => h('tr', {}, h('th', { scope: 'row' }, p.titre), h('td', {}, String(p.items.length)), h('td', {}, `${p.minutes}${NB}min`))))),
      options(format, strict),
      h('ul', { class: 'conseils-examen' },
        h('li', {}, 'Une question à la fois ; la correction vient à la fin, avec une explication pour chaque question.'),
        strict ? h('li', {}, 'Mode strict : chaque partie a un temps imparti (la durée indiquée) et s’arrête d’elle-même ; pas de retour en arrière. Les questions non abordées ne sont pas comptées fausses : elles sont signalées comme telles.')
          : h('li', {}, 'Le temps n’est pas limité : le temps passé est indiqué à la fin de chaque partie, à comparer à la durée indicative.'),
        h('li', {}, 'Vous pouvez arrêter à tout moment : les réponses déjà données sont corrigées, et toutes sont enregistrées pour vos révisions. Si l’examen est interrompu (page fermée, coupure), vous pourrez le reprendre là où il s’était arrêté.')),
      ex.complet ? null : note({ type: 'info', texte: `Examen incomplet : ${ex.manques.join(' ; ')}.` }),
      reprise ? note({ type: 'info', texte: `Un examen a été interrompu à la partie ${reprise.etat.ip + 1}, question ${reprise.etat.index + 1}${reprise.etat.strict ? ' (mode strict)' : ''}. Vos réponses sont enregistrées.` }) : null,
      h('div', { class: 'barre-actions' },
        reprise ? bouton('Reprendre l’examen', 'btn-principal', async () => derouler(reprise.ex, reprise.etat.strict, false, reprise.etat)) : null,
        bouton('Commencer l’examen', reprise ? 'btn-secondaire' : 'btn-principal', async () => derouler(ex, strict))));
  }

  /** Format et mode strict : préférences du journal, l'accueil est redessiné après chaque choix. */
  function options(format, strict) {
    const ecrire = async (sujet, v) => { try { await reglerPref(ctx.journal, sujet, v); } catch (e) { ctx.echec(e); } accueil(); racine.querySelector(`#${sujet === 'examens.format' ? `exo-${v}` : 'exo-strict'}`)?.focus(); };
    const radio = (cle) => {
      const F = FORMATS_EXAMEN[cle], nq = Object.values(F.n).reduce((a, b) => a + b, 0), mn = Object.values(F.minutes).reduce((a, b) => a + b, 0);
      const i = h('input', { type: 'radio', class: 'chk-input', name: 'exo-format', id: `exo-${cle}`, value: cle });
      i.checked = format === cle; i.addEventListener('change', () => { if (i.checked) ecrire('examens.format', cle); });
      return h('label', { class: 'chk chk-radio', for: i.id }, i, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, `${F.libelle} : environ ${nq} questions, ${mn}${NB}min`));
    };
    const c = h('input', { type: 'checkbox', class: 'chk-input', id: 'exo-strict' });
    c.checked = strict; c.addEventListener('change', () => ecrire('examens.strict', c.checked));
    return h('fieldset', { class: 'chk-groupe examen-options' }, h('legend', {}, 'Options'), radio('court'), radio('complet'),
      h('label', { class: 'chk chk-case', for: 'exo-strict' }, c, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, 'Mode strict : temps imparti par partie, arrêt automatique à la fin du temps')));
  }

  /** Examen interrompu à reprendre : recomposé avec la même graine et le même format, et identique au marque-page, sinon rien. */
  function reprendreExamen() {
    const etat = lireExamen(CLE_EXAMEN + niv);
    if (!etat || !FORMATS_EXAMEN[etat.format]) return null;
    const ex = { ...composerExamen(lecons.flatMap((l) => poolComplet(l)), { graine: etat.graine, format: etat.format }), graine: etat.graine };
    const ids = ex.parties.map((p) => p.items.map((it) => it.id));
    const ok = ids.length === etat.ids.length && ids.every((l, k) => Array.isArray(etat.ids[k]) && l.length === etat.ids[k].length && l.every((id, j) => id === etat.ids[k][j]))
      && etat.ip < ids.length && etat.index < ids[etat.ip].length;
    if (!ok) { ecrireExamen(CLE_EXAMEN + niv, null); return null; }
    return { ex, etat };
  }

  /** `rejeu` : série de reprise des questions manquées (jamais en mode strict ; mêmes réponses enregistrées, même résultat).
   * `reprise` : marque-page d'un examen interrompu (partie, question, réponses et temps déjà passés). */
  function derouler(ex, strict = false, rejeu = false, reprise = null) {
    const graine = reprise?.graineMelange ?? `${graineSession()}|ex|${essai}`;
    const parties = ex.parties.map((p) => ({ ...p, items: p.items.map((it) => melangerItem(it, graine)) }));
    const reponses = new Map(reprise?.reponses ?? []), justes = new Map(reprise?.justes ?? []), durees = new Map(reprise?.durees ?? []), temps = [...(reprise?.temps ?? [])];
    let ip = reprise?.ip ?? 0;
    let annonce = null;
    // position et temps déjà passé dans la partie en cours, pour le marque-page
    let depart = reprise?.index ?? 0, ecoule = reprise?.ecoule ?? 0, mesure = () => ecoule;
    const cle = CLE_EXAMEN + niv, garder = !rejeu && ex.graine;
    const noter = (index) => {
      if (!garder || !reponses.size) return;
      ecrireExamen(cle, { v: 1, at: Date.now(), graine: ex.graine, graineMelange: graine, format: ex.format, strict, ids: ex.parties.map((p) => p.items.map((it) => it.id)),
        ip, index, ecoule: Math.round(mesure()), reponses: [...reponses], justes: [...justes], durees: [...durees], temps });
    };
    let indexCourant = depart;
    const surCache = () => { if (document.visibilityState === 'hidden') noter(indexCourant); };
    if (garder) document.addEventListener('visibilitychange', surCache);
    if (garder && !reprise) ecrireExamen(cle, null); // un nouvel examen remplace le marque-page
    const finir = () => { couperMinuteur(); document.removeEventListener('visibilitychange', surCache); if (garder) ecrireExamen(cle, null); essai++; resultat({ parties }, reponses, justes, temps, { format: ex.format, strict, rejeu, durees }); };

    function introPartie() {
      const p = parties[ip];
      const t = h('h2', { tabindex: '-1' }, `Partie ${ip + 1} sur ${parties.length} · ${p.titre}`);
      aff(t, annonce ? note({ type: 'info', texte: annonce }) : null, h('p', { class: 'consigne' }, p.consigne), h('p', { class: 'aide-courte' }, `${p.items.length} question${p.items.length > 1 ? 's' : ''}, ${strict ? 'temps imparti' : 'durée indicative'} ${p.minutes}${NB}min.`),
        h('div', { class: 'barre-actions' }, bouton('Commencer la partie', 'btn-principal', async () => questions()), bouton('Arrêter l’examen', 'btn-secondaire', async () => finir())));
      annonce = null;
      t.focus();
    }

    function questions() {
      const p = parties[ip], dec = depart, deja = ecoule, s = creerSession(p.items.slice(dec)), debutPartie = performance.now() - deja;
      depart = 0; ecoule = 0;
      mesure = () => performance.now() - debutPartie;
      let tempsEcoule = false, enregistrement = false;
      const montre = strict ? h('p', { class: 'ex-minuteur', role: 'timer', 'aria-live': 'off' }) : null;
      const finPartie = () => {
        couperMinuteur();
        temps[ip] = performance.now() - debutPartie;
        const restantes = s.total - s.index - (s.repondue ? 1 : 0);
        mesure = () => 0;
        if (tempsEcoule && restantes > 0) annonce = `Temps écoulé pour « ${p.titre} » : ${restantes} question${restantes > 1 ? 's' : ''} non abordée${restantes > 1 ? 's' : ''}, non comptée${restantes > 1 ? 's' : ''}.`;
        ip++;
        if (ip < parties.length) { indexCourant = 0; noter(0); introPartie(); } else finir();
      };
      if (strict) {
        const limite = debutPartie + p.minutes * 60_000;
        const maj = () => {
          const reste = Math.max(0, limite - performance.now());
          montre.textContent = `Temps restant : ${duree(reste)}`;
          if (reste <= 0 && !tempsEcoule) { tempsEcoule = true; if (!enregistrement) finPartie(); }
        };
        couperMinuteur(); maj(); minuteur = setInterval(maj, 1000);
      }
      const question = () => {
        const q = s.courant, n = `exam-${ip}-${dec + s.index}`, debut = performance.now();
        indexCourant = dec + s.index;
        let msQuestion = 0; // temps de réflexion, mesuré à la validation (sert à repérer les réponses justes mais lentes)
        const retour = h('div', { id: `${n}-retour`, role: 'status', class: 'note-zone' }); // messages en ligne (réponse manquante, enregistrement)
        const groupe = h('fieldset', { class: 'chk-groupe', id: n }, h('legend', { id: `${n}-q`, class: 'question' }, melange(q.question)));
        const rep = q.type === 'ordonner' ? reponseOrdre(q, n, groupe) : reponseOptions(q, n, groupe);
        const entete = h('p', { class: 'ex-position' }, `${p.titre} · question ${dec + s.index + 1} sur ${dec + s.total}`);
        const derniere = () => s.index + 1 >= s.total;
        const avancer = () => {
          if (tempsEcoule) { s.suivante(); return finPartie(); }
          s.suivante();
          if (!s.fini) return question();
          finPartie();
        };
        const valider = bouton(derniere() ? (ip + 1 < parties.length ? 'Valider et passer à la partie suivante' : 'Valider et voir le résultat') : 'Valider la réponse', 'btn-principal', async () => {
          const c = rep.lire();
          if (c === null) { ligne(groupe, { type: 'avertissement', texte: rep.manque }); return; }
          // une seule écriture par question : pendant l'enregistrement, ni « Arrêter » ni un second envoi
          valider.disabled = true; arreter.disabled = true;
          let res;
          enregistrement = true;
          msQuestion = Math.round(performance.now() - debut);
          try { res = await enregistrerReponse(ctx.journal, q, { ok: s.evaluer(c), ms: msQuestion }); } catch (e) { enregistrement = false; valider.disabled = false; arreter.disabled = false; ctx.echec(e); if (tempsEcoule) finPartie(); return; } finally { enregistrement = false; }
          if (!res.saved) {
            // la réponse est gardée en attente par le journal : on fige le choix et on propose de réessayer l'enregistrement (comme les séries)
            rep.figer(); valider.hidden = true; reessayer.hidden = false; arreter.disabled = false; reessayer.focus();
            ligne(groupe, { type: 'avertissement', texte: 'Votre réponse n’est pas encore enregistrée sur cet appareil. Elle est gardée en attente : réessayez, ou exportez-la depuis le bandeau.' });
            choixEnAttente = c;
            return;
          }
          conclure(c);
        });
        let choixEnAttente = null;
        const conclure = (c) => { const r = s.repondre(c); reponses.set(q.id, c); justes.set(q.id, r.juste); durees.set(q.id, msQuestion); noter(dec + s.index + 1); avancer(); };
        const reessayer = bouton('Réessayer l’enregistrement', 'btn-principal', async () => {
          const ok = await ctx.journal.retry();
          if (ok || ctx.journal.canStartActivity()) conclure(choixEnAttente);
          else ctx.signaler('L’enregistrement a encore échoué. Exportez les actions en attente depuis le bandeau, puis réessayez.');
        });
        reessayer.hidden = true;
        const arreter = bouton('Arrêter l’examen', 'btn-secondaire', async () => { couperMinuteur(); temps[ip] = performance.now() - debutPartie; finir(); });
        rep.valider = () => valider.click();
        aff(entete, montre, supportQuestion(ctx, q, n), groupe, retour, h('div', { class: 'barre-actions' }, valider, reessayer, arreter));
        rep.focus();
      };
      question();
    }
    if (reprise && depart > 0) questions(); else introPartie();
  }

  function resultat(ex, reponses, justes, temps, { format = 'court', strict = false, rejeu = false, durees = new Map() } = {}) {
    // seules les questions vues comptent : un arrêt ne transforme pas les questions non abordées en erreurs
    const vues = { parties: ex.parties.map((p) => ({ ...p, items: p.items.filter((it) => reponses.has(it.id)) })).filter((p) => p.items.length) };
    const r = resultatExamen(vues, justes);
    const t = h('h2', { tabindex: '-1' }, 'Résultat');
    const nonAbordees = ex.parties.reduce((s, p) => s + p.items.length, 0) - r.total;
    aff(t,
      r.total ? h('p', { class: 'ex-score' }, `${r.justes} bonne${r.justes > 1 ? 's' : ''} réponse${r.justes > 1 ? 's' : ''} sur ${r.total} (${pourcent(r.taux)}).`) : h('p', {}, 'Aucune question n’a été abordée.'),
      nonAbordees > 0 ? h('p', { class: 'aide-courte' }, `${nonAbordees} question${nonAbordees > 1 ? 's' : ''} non abordée${nonAbordees > 1 ? 's' : ''} : ${nonAbordees > 1 ? 'elles ne sont pas comptées' : 'elle n’est pas comptée'}.`) : null,
      h('p', {}, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL), ' ', h('span', { class: 'aide-courte' }, `${rejeu ? 'Reprise des questions manquées' : FORMATS_EXAMEN[format].libelle}${strict ? ', mode strict' : ''}. Résultat indicatif, pas une note JLPT.`)),
      r.total ? h('p', { class: 'ex-repere', id: 'exam-repere' }, h('strong', {}, 'Repère informatif : '), repereInformatif(r.taux, r.total).texte, ' Ce repère porte sur les questions de KOTONOHA, pas sur l’épreuve officielle : aucune équivalence de score JLPT.') : null,
      r.total ? h('table', { class: 'examen-resultat' }, h('caption', {}, 'Résultat par partie'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Partie'), h('th', { scope: 'col' }, 'Bonnes réponses'), h('th', { scope: 'col' }, 'Repère informatif'), h('th', { scope: 'col' }, 'Temps passé'))),
        h('tbody', {}, ...r.parties.map((p) => {
          const i = ex.parties.findIndex((x) => x.cle === p.cle), indic = ex.parties[i].minutes;
          return h('tr', {}, h('th', { scope: 'row' }, p.titre), h('td', {}, `${p.justes} sur ${p.total} (${pourcent(p.taux)})`), h('td', {}, repereInformatif(p.taux, p.total).texte),
            h('td', {}, temps[i] !== undefined ? `${duree(temps[i])} (${strict ? 'imparti' : 'indicatif'} : ${indic}${NB}min)` : '—'));
        }))) : null,
      r.manqueesParLecon.length ? h('section', { class: 'examen-a-revoir', 'aria-labelledby': 'exam-revoir' }, h('h3', { id: 'exam-revoir' }, 'Leçons à revoir'),
        h('ul', {}, ...r.manqueesParLecon.map(([n, k]) => h('li', {}, lien(hashPour('lecon', n), nomLecon(n)), ` : ${k} question${k > 1 ? 's' : ''} manquée${k > 1 ? 's' : ''}`)))) : null,
      r.total ? corrigeExamen(ctx, vues, { reponses, justes, durees, rejouer: (parties) => derouler({ parties, format, total: parties.reduce((s, p) => s + p.items.length, 0) }, false, true) }) : null,
      h('div', { class: 'barre-actions' }, bouton('Passer un nouvel examen', 'btn-principal', async () => accueil()), lien(hashPour('parcours', niv), `Retour au parcours ${niv}`)));
    t.focus();
  }

  accueil();
  return { titre, element: racine, fin: couperMinuteur };
}

export const NOMBRE_QUESTIONS_EXAMEN = PARTIES_EXAMEN.reduce((s, p) => s + p.n, 0);

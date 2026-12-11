// KOTONOHA · présentation de premier lancement : Kitsune, le renard, entre dans une forêt en pixel art et présente le site.
// Chargé seulement à l'ouverture (import dynamique, voir tuto-lanceur.js). Une boîte de dialogue modale (<dialog>) : la scène en
// calques SVG (tuto-scene.js), le renard (art/renard.js), une boîte de dialogue façon jeu de rôle en bas (feuille du bas sur mobile),
// un texte qui s'écrit lettre à lettre (effet visuel : le texte complet est lu par une région vocale, jamais bloquant), des boutons
// Précédent / Suivant / Passer, le balayage gauche-droite, le clavier (← → Entrée Échap). Les réponses écrivent les mêmes préférences
// que l'ancien écran « Bienvenue » et que les Réglages (voir tuto-logique.js).
import { h, fr, melange } from './dom.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { jourLocal } from '../../core/revision.js';
import { THEMES, THEME_DEFAUT } from './theme.js';
import { modeFurigana, valeurFurigana, SUJET_FURIGANA } from '../../core/furigana-niveau.js';
import { ouvertureActive, reglerOuverture, sonActif, volumeOuverture } from './ouverture.js';
import { NIVEAUX_OUVERTS } from './routeur.js';
import { creerFilm } from './tuto-film.js';
import { DECORS } from './tuto-decors.js';
import { AMBIANCE_DE } from './tuto-musique.js';
import { ETAPES, NB_ETAPES, momentDuCiel, texteDeLEtape, voisine, libelleProgression, optionsSession, optionsDepart, optionsRythme,
  reponsesInitiales, ecritures, ecrituresPassage, versPositionnement, geste, visibles } from './tuto-logique.js';

const NB = ' ';
const LIB_THEME = { jour: 'Jour', nuit: 'Nuit', heure: 'Selon l’heure', auto: 'Selon l’appareil' };
const LIB_FURI = { tous: 'Tous', niveau: 'Selon mon niveau', aucun: 'Aucun' };

/** Feuille de style de la présentation : ajoutée une fois, avant celle du visage ; attendue (au plus 2 s) pour éviter un éclair sans style. */
function chargerStyle() {
  let l = document.querySelector('link[data-tuto]');
  if (l) return Promise.resolve();
  const attente = [];
  for (const nom of ['tuto.css', 'tuto-scenes.css']) {
    l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(`./${nom}`, import.meta.url).href; l.dataset.tuto = '1';
    document.head.insertBefore(l, document.querySelector('link[data-visage]'));
    attente.push(new Promise((ok) => { l.addEventListener('load', ok, { once: true }); l.addEventListener('error', ok, { once: true }); setTimeout(ok, 2000); }));
  }
  return Promise.all(attente);
}
const mouvementReduit = () => document.documentElement.dataset.mouvement === 'reduit' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/**
 * Ouvre la présentation. La promesse se résout à la fermeture.
 * @param {any} ctx contexte de l'application
 * @param {{relecture?: boolean, surFini?: (versTitre: boolean) => void}} [o] `relecture` : depuis les Réglages (valeurs actuelles, rien d'écrit sans changement)
 */
export async function ouvrirTuto(ctx, { relecture = false, surFini = () => {} } = {}) {
  await chargerStyle();
  if (!ctx.cat) { try { await ctx.chargerCatalogue?.(); } catch { /* sans catalogue : les niveaux ne sont pas détaillés, le test reste proposé */ } }
  const j = ctx.journal, html = document.documentElement;
  const aujourdhui = jourLocal(ctx.maintenant());
  const rep = reponsesInitiales({ prefs: ctx.prefs(), aujourdhui, relecture });
  const heure = new Date(ctx.maintenant()).getHours();
  const ciel = html.dataset.theme === 'nuit' ? 'nuit' : momentDuCiel(heure);
  let i = 0, termine = false, enCours = false, destination = null, typage = null, balayageRecent = false, marche = null, preparation = 0;

  // ——— Structure ———
  const scene = h('div', { class: 'tuto-scene', 'aria-hidden': 'true' });
  const film = creerFilm(scene, { reduit: mouvementReduit });
  const titre = h('h2', { class: 'tuto-titre', tabindex: '-1' });
  const ja = h('p', { class: 'tuto-ja', lang: 'ja' });
  const parole = h('div', { class: 'tuto-parole', 'aria-hidden': 'true' });
  const controles = h('div', { class: 'tuto-controles' });
  const erreur = h('p', { class: 'tuto-erreur', role: 'alert' });
  const corps = h('div', { class: 'tuto-corps' }, titre, ja, parole, controles, erreur);
  const vivant = h('p', { class: 'kds-masque', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const indice = h('span', { class: 'tuto-suite', 'aria-hidden': 'true' });
  const progression = h('p', { class: 'tuto-prog' });
  const points = h('div', { class: 'tuto-points', 'aria-hidden': 'true' }, ETAPES.map(() => h('span', { class: 'tuto-point' })));
  const btnMusique = h('button', { type: 'button', class: 'tuto-musique', 'aria-pressed': 'false' });
  const btnPasser = h('button', { type: 'button', class: 'tuto-passer' }, 'Passer');
  const btnPrec = h('button', { type: 'button', class: 'tuto-btn tuto-btn-sec', id: 'tuto-precedent' }, 'Précédent');
  const btnSuiv = h('button', { type: 'button', class: 'tuto-btn tuto-btn-pri', id: 'tuto-suivant' }, 'Suivant');
  const aideClavier = h('p', { class: 'tuto-clavier', 'aria-hidden': 'true' }, '← → pour naviguer · Entrée pour continuer · Échap pour passer');
  const pied = h('div', { class: 'tuto-pied' }, h('div', { class: 'tuto-prog-bloc' }, progression, points), h('div', { class: 'tuto-nav' }, btnPrec, btnSuiv));
  const confirmation = h('div', { class: 'tuto-confirm', role: 'group', 'aria-labelledby': 'tuto-confirm-titre', hidden: true },
    h('p', { id: 'tuto-confirm-titre', class: 'tuto-confirm-titre' }, 'Passer la présentation ?'),
    h('p', { class: 'tuto-confirm-texte' }, 'Vous pourrez la revoir à tout moment : Réglages, puis « Revoir la présentation ».'));
  const btnConfirmer = h('button', { type: 'button', class: 'tuto-btn tuto-btn-sec', id: 'tuto-passer-oui' }, 'Oui, passer');
  const btnContinuer = h('button', { type: 'button', class: 'tuto-btn tuto-btn-pri', id: 'tuto-passer-non' }, 'Continuer');
  confirmation.append(h('div', { class: 'tuto-nav' }, btnConfirmer, btnContinuer));
  const boite = h('div', { class: 'tuto-boite' },
    h('div', { class: 'tuto-tete' }, h('span', { class: 'tuto-nom' }, 'Kitsune'), h('span', { class: 'tuto-outils' }, btnMusique, btnPasser)),
    corps, indice, vivant, pied, confirmation, aideClavier);
  const dlg = h('dialog', { class: 'tuto', id: 'tuto', 'aria-label': 'Présentation de KOTONOHA', 'data-ciel': ciel }, scene, boite);

  // ——— Musique : jamais avant un geste dans la présentation ; réglage de départ = son de l'ouverture ———
  let musique = null, voulue = sonActif(), gesteFait = false, lancement = null;
  const etatMusique = () => { btnMusique.setAttribute('aria-pressed', String(voulue)); btnMusique.textContent = `Musique${NB}: ${voulue ? 'activée' : 'coupée'}`; };
  const ambianceDe = () => AMBIANCE_DE[ETAPES[i].id] ?? 'foret';
  async function lancerMusique() {
    if (!voulue || !gesteFait || termine || document.hidden || lancement) return;
    lancement = (async () => {
      try {
        const m = await import('./tuto-musique.js');
        if (termine) return;
        musique ??= m.creerMusiqueTuto({ volume: volumeOuverture() / 100 });
        musique.ambiance(ambianceDe());
        if (voulue && !document.hidden) await musique.demarrer();
        if (termine || !voulue) musique.arreter();
      } catch { /* pas de son : la présentation continue */ }
    })().finally(() => { lancement = null; });
  }
  const coupureMusique = () => musique?.arreter();
  const surGeste = (ev) => { if (ev.target.closest?.('.tuto-musique')) return; gesteFait = true; lancerMusique(); };
  const surVisibilite = () => { if (document.hidden) coupureMusique(); else lancerMusique(); };
  btnMusique.addEventListener('click', () => { gesteFait = true; voulue = !voulue; etatMusique(); if (voulue) lancerMusique(); else coupureMusique(); });
  dlg.addEventListener('pointerdown', surGeste, true); dlg.addEventListener('keydown', surGeste, true);
  document.addEventListener('visibilitychange', surVisibilite);
  etatMusique();

  // ——— Effet machine à écrire : le texte complet est déjà dans la page (même mise en page), seule sa visibilité avance ———
  const ecrire = (n) => { let reste = n; for (const u of typage?.unites ?? []) { const k = Math.min(reste, u.texte.length); u.tv.textContent = u.texte.slice(0, k); u.tc.textContent = u.texte.slice(k); reste -= k; } };
  const arreterMarche = () => { marche?.(); marche = null; const r = film.renard; if (r?.classList.contains('entre')) { r.classList.remove('entre'); film.pose(DECORS[ETAPES[i].id]?.renard?.pose ?? 'debout'); } };
  const finir = () => { arreterMarche(); if (!typage) return; cancelAnimationFrame(typage.frame); clearTimeout(typage.attente); ecrire(typage.total); typage.fini = true; parole.dataset.fini = '1'; };
  function demarrerEcriture() {
    if (!typage || typage.fini) return;
    cancelAnimationFrame(typage.frame);
    if (mouvementReduit()) { finir(); return; }
    const t = typage, debut = performance.now();
    const boucle = (maintenant) => {
      if (typage !== t) return;
      const n = visibles(maintenant - debut, t.total);
      ecrire(n);
      if (n >= t.total) finir(); else t.frame = requestAnimationFrame(boucle);
    };
    t.frame = requestAnimationFrame(boucle);
  }

  // ——— Questions et réglages ———
  const dire = (t) => { erreur.textContent = t ? fr(t) : ''; };
  const ecrirePref = async (sujet, valeur) => {
    try { await reglerPref(j, sujet, valeur); dire(''); return true; } catch (e) { dire(`Ce réglage n’a pas pu être enregistré${NB}: ${e.code === 'read-only' ? 'cet onglet est en lecture seule, rechargez la page' : e.message}.`); return false; }
  };
  /** Cartes à choix unique (questions) : un radio natif par option, la carte entière est la cible. */
  const cartes = (nom, legende, options, valeur, surChoix) => h('fieldset', { class: 'tuto-cartes' }, h('legend', { class: 'kds-masque' }, legende),
    options.map((o) => {
      const input = h('input', { type: 'radio', name: nom, value: o.valeur, class: 'tuto-radio' });
      input.checked = String(o.valeur) === String(valeur);
      input.addEventListener('change', () => { if (input.checked) surChoix(o.valeur); });
      return h('label', { class: 'tuto-opt' }, input, h('span', { class: 'tuto-opt-texte' }, h('b', {}, o.titre), o.detail ? h('small', {}, o.detail) : null));
    }));
  /** Puces à choix unique (réglages d'affichage appliqués tout de suite). */
  const puces = (nom, legende, options, valeur, surChoix) => h('fieldset', { class: 'tuto-puces' }, h('legend', {}, legende),
    h('div', { class: 'tuto-puces-liste' }, options.map(([v, lib]) => {
      const input = h('input', { type: 'radio', name: nom, value: v, class: 'tuto-radio' });
      input.checked = v === valeur;
      input.addEventListener('change', () => { if (input.checked) surChoix(v); });
      return h('label', { class: 'tuto-puce' }, input, h('span', {}, lib));
    })));
  const interrupt = (id, libelle, actif, surChoix) => {
    const input = h('input', { type: 'checkbox', id, class: 'tuto-radio' });
    input.checked = actif;
    input.addEventListener('change', () => surChoix(input.checked, input));
    return h('label', { class: 'tuto-puce tuto-puce-case', for: id }, input, h('span', {}, libelle));
  };
  function controlesDe(e) {
    switch (e.type) {
      case 'session': return [cartes('tuto-session', 'Session visée', optionsSession(aujourdhui, relecture ? rep.session : null), rep.session, (v) => { rep.session = v; })];
      case 'depart': return [cartes('tuto-depart', 'Point de départ', optionsDepart(NIVEAUX_OUVERTS.map((n) => ctx.cat?.niveaux?.[n]).filter(Boolean), { relecture, courant: lirePref(j, 'profil.depart', null) }), rep.depart, (v) => { rep.depart = v; })];
      case 'rythme': return [cartes('tuto-rythme', 'Durée par jour', optionsRythme(), rep.rythme, (v) => { rep.rythme = Number(v); })];
      case 'perso': return [
        puces('tuto-theme', 'Thème', THEMES.map((v) => [v, LIB_THEME[v]]), lirePref(j, 'affichage.theme', THEME_DEFAUT), (v) => { ecrirePref('affichage.theme', v); }),
        puces('tuto-furigana', 'Furigana (petites lectures au-dessus des kanji)', Object.entries(LIB_FURI), modeFurigana(lirePref(j, SUJET_FURIGANA, true)), (v) => { ecrirePref(SUJET_FURIGANA, valeurFurigana(v)); }),
        h('div', { class: 'tuto-puces-liste tuto-cases' },
          interrupt('tuto-mouvement', 'Réduire les animations', !!lirePref(j, 'mouvement.reduit', false), (on) => { ecrirePref('mouvement.reduit', on); }),
          interrupt('tuto-ouverture', 'Ouverture animée au lancement', ouvertureActive(), async (on, input) => {
            if (!reglerOuverture(on)) { dire('Ce réglage n’a pas pu être enregistré sur cet appareil.'); input.checked = !on; return; }
            await ecrirePref('ouverture.active', on);
          }))];
      case 'compte': {
        if (ctx.remote) return [h('p', { class: 'tuto-note' }, 'Votre compte est déjà connecté : votre travail est synchronisé.')];
        const creer = h('button', { type: 'button', class: 'tuto-btn tuto-btn-pri', id: 'tuto-compte-creer' }, 'Créer un compte');
        const dejaUn = h('button', { type: 'button', class: 'tuto-btn tuto-btn-sec', id: 'tuto-compte-connecter' }, 'J’ai déjà un compte');
        const plusTard = h('button', { type: 'button', class: 'tuto-btn tuto-btn-sec', id: 'tuto-compte-plus-tard' }, 'Plus tard');
        const vers = () => { destination = '#/compte'; terminer(); };
        creer.addEventListener('click', vers); dejaUn.addEventListener('click', vers);
        plusTard.addEventListener('click', () => suivant());
        return [h('div', { class: 'tuto-actions' }, creer, dejaUn, plusTard)];
      }
      default: return [];
    }
  }

  // ——— Affichage d'une étape ———
  function afficher(n, { premiere = false } = {}) {
    arreterMarche(); cancelAnimationFrame(typage?.frame); clearTimeout(typage?.attente);
    const sens = n >= i ? 1 : -1;
    i = n;
    const e = ETAPES[i];
    dlg.dataset.etape = e.id; dlg.dataset.type = e.type; dlg.dataset.scene = e.id; dlg.style.setProperty('--t-sol', DECORS[e.id]?.sol ?? '#3E7A42');
    musique?.ambiance(ambianceDe());
    film.montrer(e.id, { sens, premiere, suivante: ETAPES[i + 1]?.id ?? null });
    clearTimeout(preparation); preparation = setTimeout(() => { if (!termine) film.preparer(ETAPES[i + 1]?.id); }, 700);
    titre.textContent = fr(e.titre);
    ja.hidden = !e.ja; ja.replaceChildren(e.ja ? melange(e.ja) : '');
    // les paragraphes et les puces ; chaque texte = partie écrite + partie à écrire
    const unites = e.blocs.map((b) => { const texte = fr(b.texte); return { b, texte, tv: h('span', { class: 'tv' }), tc: h('span', { class: 'tc' }) }; });
    const rendu = []; let liste = null;
    for (const u of unites) {
      const noeud = h(u.b.t === 'li' ? 'li' : 'p', {}, u.tv, u.tc);
      if (u.b.t === 'li') { if (!liste) { liste = h('ul', { class: 'tuto-liste' }); rendu.push(liste); } liste.append(noeud); } else { liste = null; rendu.push(noeud); }
    }
    parole.replaceChildren(...rendu); delete parole.dataset.fini;
    typage = { unites, total: unites.reduce((s, u) => s + u.texte.length, 0), frame: 0, attente: 0, fini: false };
    ecrire(0);
    controles.replaceChildren(...controlesDe(e)); dire('');
    const dernier = i === NB_ETAPES - 1;
    progression.textContent = libelleProgression(i);
    points.querySelectorAll('.tuto-point').forEach((p, k) => { p.classList.toggle('fait', k < i); p.classList.toggle('ici', k === i); });
    btnPrec.disabled = i === 0;
    btnSuiv.textContent = dernier ? (versPositionnement(rep) ? 'Commencer le test' : 'Commencer') : 'Suivant';
    btnSuiv.hidden = false;
    vivant.textContent = fr(`Étape ${i + 1} sur ${NB_ETAPES}${NB}: ${e.titre}. ${texteDeLEtape(e)}`);
    corps.scrollTop = 0;
    const actif = document.activeElement;
    if (premiere) titre.focus({ preventScroll: true }); else if (!dlg.contains(actif) || actif === dlg || actif.disabled) btnSuiv.focus({ preventScroll: true });
    if (premiere && !mouvementReduit()) {
      // le renard entre en marchant dans la forêt, puis s'arrête et salue (l'écriture du texte commence alors)
      const zoneRenard = film.renard;
      film.pose('marche'); zoneRenard.classList.add('entre');
      const t = typage;
      const lancer = () => { arreterMarche(); if (typage === t) demarrerEcriture(); };
      const fin = (ev) => { if (ev.target === zoneRenard) { clearTimeout(t.attente); lancer(); } };
      zoneRenard.addEventListener('animationend', fin);
      marche = () => { zoneRenard.removeEventListener('animationend', fin); clearTimeout(t.attente); };
      t.attente = setTimeout(lancer, 3400);
    } else demarrerEcriture();
  }

  // ——— Navigation ———
  const suivant = () => { if (i >= NB_ETAPES - 1) terminer(); else afficher(voisine(i, 1)); };
  const precedent = () => { if (i > 0) afficher(voisine(i, -1)); };
  btnSuiv.addEventListener('click', suivant);
  btnPrec.addEventListener('click', precedent);

  async function terminer({ passe = false } = {}) {
    if (termine || enCours) return;
    enCours = true;
    const prefs = ctx.prefs();
    const liste = passe ? ecrituresPassage({ prefs, relecture }) : ecritures(rep, { prefs, relecture });
    const resultats = [];
    try { for (const [sujet, valeur] of liste) resultats.push(await reglerPref(j, sujet, valeur)); } catch (e) {
      if (passe) { termine = true; fermer(); ctx.echec?.(e); return; }
      enCours = false; dire(`L’enregistrement a échoué${NB}: ${e.message}. Rien n’est perdu : réessayez.`); confirmation.hidden = true; pied.hidden = false; return;
    }
    termine = true;
    const versTest = !passe && versPositionnement(rep) && (!relecture || rep.depart === 'test');
    const sauve = resultats.every((r) => r.saved !== false);
    fermer();
    if (!passe && !relecture) ctx.confirmer?.({ saved: sauve }, versTest ? 'C’est parti : quelques questions pour trouver votre point de départ.' : 'C’est parti : votre première étape vous attend.');
    if (!passe && relecture) ctx.confirmer?.({ saved: sauve }, 'Présentation terminée : vos réponses sont enregistrées.');
    if (destination && !passe) { surFini(false); location.hash = destination; }
    else if (versTest) { surFini(false); location.hash = '#/positionnement'; }
    else surFini(!relecture);
  }

  // Passer : confirmation légère dans la boîte, jamais une seconde fenêtre.
  const confirmer = (ouvrir) => {
    confirmation.hidden = !ouvrir; pied.hidden = ouvrir; btnPasser.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) { vivant.textContent = fr('Passer la présentation ? Vous pourrez la revoir à tout moment dans les Réglages.'); btnContinuer.focus({ preventScroll: true }); } else btnSuiv.focus({ preventScroll: true });
  };
  btnPasser.addEventListener('click', () => confirmer(confirmation.hidden));
  btnContinuer.addEventListener('click', () => confirmer(false));
  btnConfirmer.addEventListener('click', () => terminer({ passe: true }));

  // ——— Clavier, toucher, balayage ———
  const action = () => { if (typage && !typage.fini) { finir(); return; } suivant(); };
  dlg.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); confirmer(confirmation.hidden); return; }
    if (!confirmation.hidden || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const radio = ev.target instanceof HTMLInputElement && ev.target.type === 'radio';
    if (ev.key === 'ArrowRight' && !radio) { ev.preventDefault(); if (typage && !typage.fini) finir(); suivant(); }
    else if (ev.key === 'ArrowLeft' && !radio) { ev.preventDefault(); precedent(); }
    else if (ev.key === 'Enter' && !(ev.target instanceof HTMLElement && ev.target.closest('button, a, input, select, textarea'))) { ev.preventDefault(); action(); }
  });
  dlg.addEventListener('cancel', (ev) => { ev.preventDefault(); confirmer(confirmation.hidden); });
  // fermeture imprévue (second Échap rapproché, certains navigateurs) : équivaut à « Passer »
  dlg.addEventListener('close', () => { if (!termine) terminer({ passe: true }); });
  const toucher = (ev) => {
    if (balayageRecent || !confirmation.hidden || ev.target.closest('button, a, input, label, select, fieldset')) return;
    if (typage && !typage.fini) { finir(); return; }
    if (ETAPES[i].type === 'texte') suivant();
  };
  corps.addEventListener('click', toucher); scene.addEventListener('click', toucher);
  let depart = null;
  dlg.addEventListener('pointerdown', (ev) => { if (ev.isPrimary && ev.pointerType !== 'mouse') depart = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }; });
  dlg.addEventListener('pointerup', (ev) => {
    if (!depart) return;
    const g = geste(ev.clientX - depart.x, ev.clientY - depart.y, ev.timeStamp - depart.t); depart = null;
    if (!g || !confirmation.hidden) return;
    balayageRecent = true; setTimeout(() => { balayageRecent = false; }, 350);
    if (g === 'suivant') { if (typage && !typage.fini) finir(); suivant(); } else precedent();
  });
  dlg.addEventListener('pointercancel', () => { depart = null; });

  // ——— Ouverture et fermeture ———
  function fermer() {
    cancelAnimationFrame(typage?.frame); clearTimeout(typage?.attente); clearTimeout(preparation);
    film.detruire();
    document.removeEventListener('visibilitychange', surVisibilite); musique?.detruire();
    delete html.dataset.tuto;
    if (dlg.open) dlg.close();
    dlg.remove();
  }
  document.body.append(dlg);
  html.dataset.tuto = '1';
  dlg.showModal();
  afficher(0, { premiere: true });
  return new Promise((ok) => { dlg.addEventListener('close', () => ok(), { once: true }); if (!dlg.isConnected) ok(); });
}

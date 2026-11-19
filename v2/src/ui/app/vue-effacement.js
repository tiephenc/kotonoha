// KOTONOHA 2.0 · écran « Effacement définitif » (PH-2, lot L20-01 ; 04 §15.6 PX-07, ET-16, ET-16b ; 08 §19.16). Interface du module
// `infra/effacement.js` : déclencher l'effacement de textes enregistrés sur l'appareil, suivre l'état de chaque effacement (préparé E2,
// en attente E3 avec son terme, définitif E4, détruit, annulé, refusé), l'annuler tant que c'est permis, et CONFIRMER sur l'appareil auteur
// une annulation faite depuis un autre appareil. Règles :
//  - le terme vient de l'heure du serveur déjà portée par le lot (`decrire().terme`) ; l'horloge de l'appareil n'intervient jamais ;
//  - jamais le texte d'un effacement n'est affiché : seuls des comptes (« 2 textes ») ; un texte effacé reste masqué tant que
//    l'annulation n'est pas confirmée EXPLICITEMENT sur cet appareil (`confirmerAnnulationDistante`) ;
//  - aucune lecture de l'état par la vue du journal seule : `decrire`, `masque` et `annulationsDistantes` du module.
// L'interface ne modifie aucune garantie ANO-016 : elle n'appelle que l'API publique du module et `journal.erase`.
import { h, brut } from './dom.js';
import { note, caseACocher } from './composants-app.js';
import { EFF } from '../../infra/effacement-etat.js';
import { presenter, RANG, nbTextes, DELAI_HEURES } from './effacement-etats.js';

const NB = ' ';
const MAX_LISTE = 200, EXTRAIT = 60;
const extrait = (t) => { const s = String(t).replace(/\s+/g, ' ').trim(); return s.length > EXTRAIT ? s.slice(0, EXTRAIT - 1) + '…' : s || '(texte vide)'; };

export function vueEffacement(ctx) {
  const j = ctx.journal, er = ctx.effacement, actif = !!ctx.effacementDistant;
  const racine = h('div', { class: 'vue vue-effacement' });
  const etat = h('p', { id: 'eff-etat', class: 'etat-compte', role: 'status' });
  const retour = h('div', { id: 'eff-retour', role: 'status', 'aria-live': 'polite' });
  const zoneChoix = h('div', {});
  const titreListe = h('h2', { id: 'eff-liste-titre', tabindex: '-1' }, 'Effacements en cours et passés');
  const liste = h('ul', { class: 'eff-liste', 'aria-labelledby': 'eff-liste-titre' });
  const choisis = new Set(), maintenus = new Set(); // sélection ; demandes laissées en attente (pour cette ouverture de l'écran seulement)
  let signature = '', enCours = 0;

  const dire = (type, texte) => retour.replaceChildren(note({ type, texte }));
  const rafraichirTout = async () => { await maj(); ctx.effacementChange?.(); };
  const cycler = async () => { if (!ctx.effacementDistant) return; try { await ctx.cycle(); } catch { /* l'état du module le dit */ } await rafraichirTout(); };

  // ——— Dialogue de confirmation (double : case à cocher, puis bouton) ———
  const dlg = h('dialog', { class: 'dlg', 'aria-labelledby': 'eff-dlg-titre', 'aria-describedby': 'eff-dlg-texte' });
  const oui = h('button', { type: 'button', class: 'btn btn-principal', id: 'eff-dlg-oui', disabled: true }, 'Effacer définitivement');
  const dlgCase = caseACocher('eff-dlg-case', `Je comprends que l’effacement sera définitif dans ${DELAI_HEURES}${NB}heures et ne pourra plus être annulé.`, false, (on) => { oui.disabled = !on; });
  const non = h('button', { type: 'button', class: 'btn btn-secondaire', id: 'eff-dlg-non' }, 'Garder les textes');
  const dlgTexte = h('div', { id: 'eff-dlg-texte' });
  dlg.append(h('h2', { id: 'eff-dlg-titre' }, 'Effacer définitivement ?'), dlgTexte, dlgCase.element, h('div', { class: 'barre-actions' }, oui, non));
  const reinit = () => { dlgCase.input.checked = false; oui.disabled = true; };
  const fermer = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => { // le navigateur rend le focus au déclencheur ; si l'écran l'a reconstruit entre-temps, on le retrouve
    reinit();
    if (!document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected) document.getElementById('eff-lancer')?.focus();
  });
  non.addEventListener('click', fermer);
  oui.addEventListener('click', async () => {
    const ids = [...choisis]; if (!ids.length || !dlgCase.input.checked) return;
    fermer(); retour.replaceChildren();
    try {
      const r = await j.erase(ids);
      choisis.clear();
      ctx.confirmer(r, `Effacement préparé${NB}: ${nbTextes(ids.length)} masqué${ids.length > 1 ? 's' : ''}. Il deviendra définitif dans ${DELAI_HEURES}${NB}heures sauf annulation.`);
    } catch (e) { ctx.echec(e); }
    await maj();
    titreListe.focus();
    await cycler();
  });

  function ouvrirDialogue() {
    const n = choisis.size;
    dlgTexte.replaceChildren(
      h('p', {}, `Vous allez effacer ${nbTextes(n)}. Ils seront masqués tout de suite, sur cet appareil et sur ceux de votre compte.`),
      h('ul', {}, h('li', {}, `Pendant ${DELAI_HEURES}${NB}heures, vous pouvez annuler : les textes redeviennent visibles.`),
        h('li', {}, 'Passé ce délai, mesuré sur l’heure du serveur, l’effacement est définitif : les copies sont détruites et KOTONOHA ne pourra pas les rétablir.'),
        h('li', {}, 'Vos exports et sauvegardes faits avant ce moment contiennent encore ces textes.')));
    reinit();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    non.focus();
  }

  // ——— Choix des textes à effacer ———
  async function majChoix() {
    if (!actif) {
      zoneChoix.replaceChildren(note({ type: 'info', texte: 'L’effacement définitif passe par votre compte : sans lui, rien ne peut être détruit de façon sûre sur vos appareils. Aucun compte n’est configuré ici ; vos textes restent donc intacts. Créez une sauvegarde dans les réglages si besoin.' }));
      return;
    }
    const masques = await er.masque();
    const objets = (await j.objects()).filter((o) => !masques.has(o.id)).sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const id of [...choisis]) if (!objets.some((o) => o.id === id)) choisis.delete(id);
    if (!objets.length) { zoneChoix.replaceChildren(h('p', { id: 'eff-aucun' }, 'Aucun texte enregistré sur cet appareil.')); return; }
    const btn = h('button', { type: 'button', id: 'eff-lancer', class: 'btn btn-principal', disabled: !choisis.size, on: { click: () => ouvrirDialogue() } }, 'Effacer les textes choisis…');
    const fs = h('fieldset', { class: 'eff-choix' }, h('legend', {}, 'Textes enregistrés sur cet appareil'));
    objets.slice(0, MAX_LISTE).forEach((o, i) => {
      const c = caseACocher(`eff-c-${i}`, brut(extrait(o.content)), choisis.has(o.id), (on) => { if (on) choisis.add(o.id); else choisis.delete(o.id); btn.disabled = !choisis.size; });
      c.input.dataset.obj = o.id; fs.append(c.element);
    });
    zoneChoix.replaceChildren(...[fs, objets.length > MAX_LISTE ? h('p', { class: 'aide-courte' }, `Les ${MAX_LISTE} premiers textes sur ${objets.length} sont affichés.`) : null,
      h('p', { class: 'aide-courte' }, 'Choisissez ce que vous voulez effacer ; une confirmation vous sera demandée.'), h('div', { class: 'barre-actions' }, btn)].filter(Boolean));
  }

  // ——— Liste des effacements ———
  async function lister() {
    const recs = new Map((await j.store.listMeta(EFF)).map((r) => [r.id, r]));
    const pendants = new Map(j.pendingErases().map((p) => [p.id, p]));
    const distants = new Set((await er.annulationsDistantes()).map((d) => d.id));
    const sortie = [];
    for (const id of [...new Set([...recs.keys(), ...pendants.keys()])].sort()) {
      const rec = recs.get(id) || null, desc = await er.decrire(id);
      if (desc.sub === 'inconnu') continue;
      const objs = rec?.objs ?? pendants.get(id)?.objs ?? [];
      sortie.push({ id, n: objs.length, distant: distants.has(id), ...presenter(desc, rec) });
    }
    return sortie.sort((a, b) => RANG[a.cle] - RANG[b.cle] || (a.id < b.id ? -1 : 1));
  }

  const erreurAnnulation = (e) => {
    if (e.code === 'erase-definitif') return e.message;
    if (e.code === 'offline') return 'L’annulation n’a pas pu être envoyée : pas de connexion. Votre demande est conservée sur cet appareil et sera renvoyée automatiquement au retour de la connexion ; en attendant, le texte reste masqué.';
    if (e.code === 'auth') return 'L’annulation n’a pas pu être envoyée : votre session a expiré. Reconnectez-vous ; le texte reste masqué en attendant.';
    return `L’annulation a échoué${NB}: ${e.message}. Le texte reste masqué ; réessayez.`;
  };
  async function annuler(id) {
    retour.replaceChildren();
    try { await er.annuler(id); ctx.notifier('Effacement annulé. Les textes redeviennent visibles.', 'succes'); } catch (e) { dire('erreur', erreurAnnulation(e)); }
    await rafraichirTout();
    await cycler();
  }
  async function confirmer(id) {
    retour.replaceChildren();
    try {
      const r = await er.confirmerAnnulationDistante(id);
      if (r) ctx.notifier('Annulation confirmée : les textes redeviennent visibles et sont renvoyés à votre compte.', 'succes');
      else dire('info', 'Cette demande n’est plus en attente.');
    } catch (e) { dire('erreur', `La confirmation a échoué${NB}: ${e.message}. Le texte reste masqué ; réessayez.`); }
    await rafraichirTout();
    await cycler();
  }

  function demande(it, k) {
    const idT = `eff-d-${k}-t`;
    if (maintenus.has(it.id)) {
      return h('div', { class: 'eff-demande', role: 'group', 'aria-labelledby': idT },
        h('p', { id: idT }, h('strong', {}, 'Effacement maintenu pour l’instant')),
        h('p', {}, 'Le texte reste masqué sur cet appareil et n’est pas renvoyé. L’annulation demandée ailleurs reste enregistrée sur le serveur : le module n’a pas de commande pour la rejeter, la demande reste donc en attente de votre décision.'),
        h('div', { class: 'barre-actions' }, h('button', { type: 'button', class: 'btn btn-secondaire', 'data-act': 'revoir', on: { click: () => { maintenus.delete(it.id); maj(); } } }, 'Revoir la demande')));
    }
    return h('div', { class: 'eff-demande', role: 'group', 'aria-labelledby': idT },
      h('p', { id: idT }, h('strong', {}, 'Confirmation demandée sur cet appareil')),
      h('p', {}, `Un autre appareil a demandé l’annulation de cet effacement (${nbTextes(it.n)}). Ce texte reste masqué ici : il n’est ni réaffiché ni renvoyé tant que vous n’avez pas confirmé.`),
      h('p', { class: 'aide-courte' }, 'Confirmer rend le texte de nouveau visible et le renvoie à votre compte. Il n’y a pas de date limite de ce côté : le serveur a accepté l’annulation avant le terme, donc l’effacement n’aboutira pas même si vous confirmez plus tard. Si l’annulation avait été demandée après le terme, le serveur l’aurait refusée et l’effacement serait resté définitif.'),
      h('div', { class: 'barre-actions' },
        h('button', { type: 'button', class: 'btn btn-principal', 'data-act': 'confirmer', on: { click: (e) => { e.currentTarget.disabled = true; confirmer(it.id); } } }, 'Confirmer l’annulation'),
        h('button', { type: 'button', class: 'btn btn-secondaire', 'data-act': 'maintenir', on: { click: () => { maintenus.add(it.id); maj(); } } }, 'Maintenir l’effacement')));
  }

  function carte(it, k) {
    const idT = `eff-i-${k}-t`;
    return h('li', { class: 'carte eff-item', dataset: { eff: it.id, etat: it.cle } },
      h('h3', { id: idT }, `Effacement n°${NB}${k + 1} · ${nbTextes(it.n)}`),
      h('p', { class: 'eff-etat' }, h('strong', {}, it.etat), it.etranger ? ' · reçu d’un autre appareil' : ''),
      h('p', {}, it.detail),
      it.annulationEnAttente ? h('p', { class: 'aide-courte' }, 'Votre demande d’annulation est enregistrée ; elle sera envoyée dès que la connexion le permet. Le texte reste masqué en attendant.') : null,
      it.cle === 'distant' ? demande(it, k) : null,
      it.annulable ? h('div', { class: 'barre-actions' }, h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-describedby': idT, 'data-act': 'annuler', on: { click: (e) => { e.currentTarget.disabled = true; annuler(it.id); } } }, it.cle === 'refuse' ? 'Abandonner cet effacement' : 'Annuler l’effacement')) : null);
  }

  function texteEtat() {
    if (!actif) return 'Sur cet appareil uniquement : aucun effacement n’est envoyé.';
    if (er.state === 'hors-ligne') return 'Hors connexion : les envois et les annulations reprendront au retour du réseau. Les textes effacés restent masqués ; une annulation faite sur un autre appareil n’est pas encore connue ici.';
    if (er.state === 'session-expiree') return 'Session expirée : reconnectez-vous pour poursuivre les effacements. Les textes effacés restent masqués.';
    if (er.state === 'erreur') return `Erreur de synchronisation des effacements${NB}: ${er.lastError?.message ?? 'inconnue'}. Les textes effacés restent masqués ; réessayez depuis l’indicateur de synchronisation.`;
    if (er.state === 'suppression-compte') return 'Suppression du compte arrivée à son terme : plus aucun effacement n’est synchronisé.';
    return er.state === 'a-jour' ? 'Effacements à jour avec le serveur.' : 'Synchronisation des effacements en attente.';
  }

  async function maj() {
    const mon = ++enCours;
    const items = await lister();
    const choix = actif ? `${[...(await er.masque())].sort().join(',')}|${(await j.objects()).map((o) => o.id).sort().join(',')}` : 'sans-compte';
    if (mon !== enCours) return;
    const sig = JSON.stringify([items, [...maintenus], texteEtat(), choix]);
    if (sig === signature) return;
    signature = sig;
    const actuel = document.activeElement, sousFocus = racine.contains(actuel) && actuel !== racine ? actuel : null;
    const cle = sousFocus?.closest?.('[data-eff]')?.dataset.eff, act = sousFocus?.dataset?.act, idFocus = sousFocus?.id;
    etat.replaceChildren(h('strong', {}, texteEtat()));
    await majChoix();
    liste.replaceChildren(...(items.length ? items.map(carte) : [h('li', { class: 'eff-vide' }, 'Aucun effacement pour le moment.')]));
    if (sousFocus && !sousFocus.isConnected && !dlg.open) { // le nœud a été remplacé : le focus ne se perd pas
      const retrouve = (cle && act && liste.querySelector(`[data-eff="${CSS.escape(cle)}"] [data-act="${act}"]`)) || (idFocus && document.getElementById(idFocus)) || titreListe;
      retrouve.focus?.();
    }
  }

  racine.append(h('h1', { tabindex: '-1' }, 'Effacement définitif'),
    h('p', {}, `Effacer définitivement un texte le masque tout de suite sur tous vos appareils. Pendant ${DELAI_HEURES}${NB}heures, vous pouvez annuler ; ensuite, l’effacement est définitif et irréversible.`),
    etat, retour,
    h('section', { class: 'carte', 'aria-labelledby': 'eff-choix-titre' }, h('h2', { id: 'eff-choix-titre' }, 'Effacer des textes'), zoneChoix),
    h('section', { 'aria-labelledby': 'eff-liste-titre', class: 'eff-section' }, titreListe, liste), dlg);
  maj();
  const off = ctx.surEffacement?.(() => { maj(); });
  return { titre: 'Effacement définitif', element: racine, maj, fin: () => { off?.(); fermer(); } };
}

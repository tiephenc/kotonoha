// KOTONOHA · section « Jalons » de Progrès : la liste des jalons obtenus (date d'obtention), le bilan de chacun, recalculé à l'instant
// d'après l'état actuel (rien n'en est stocké), et la scène à revoir. La section reste accessible même si les jalons sont désactivés
// dans les Réglages : dans ce cas rien ne s'affiche de lui-même, ni scène ni marquage.
import { h } from '../../dom.js';
import { lien } from '../../composants-app.js';
import { etiquetteLecon } from '../../routeur.js';
import { entreesJalons, bilanDe, montrerScene, nomModule } from '../../jalons.js';
import { lirePref } from '../../../../app/etude.js';
import { comparerJalons, aUneScene } from '../../../../core/jalons.js';
import { texteJalon, jourLong } from '../../../../core/jalons-bilan.js';

const bouton = (texte, nom, run, extra = {}) => h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-label': `${texte}${String.fromCharCode(160)}: ${nom}`, on: { click: run }, ...extra }, texte);

/** Bilan d'un jalon : quatre blocs, mention fixe, date du calcul. */
export function carteBilan(b, fermer) {
  const liste = (xs) => h('ul', { class: 'jalon-bilan-liste' }, xs.map((x) => h('li', {}, x)));
  return h('article', { class: 'jalon-bilan', 'aria-labelledby': 'jalon-bilan-titre' },
    h('h3', { id: 'jalon-bilan-titre', tabindex: '-1' }, `Bilan : ${b.nom}`),
    h('p', { class: 'aide-courte jalon-bilan-etat' }, `${b.etat}. Ce bilan est recalculé à chaque affichage.`),
    h('h4', {}, 'Ce qui est maîtrisé'), liste(b.maitrise), h('p', { class: 'aide-courte' }, b.mentionRevision),
    h('h4', {}, 'Ce qui reste fragile'),
    b.fragile.length ? h('ul', { class: 'jalon-bilan-liste' }, b.fragile.map((x) => h('li', {}, lien(x.href, x.texte)))) : h('p', {}, b.videFragile),
    h('h4', {}, 'La suite conseillée'), h('p', {}, lien(b.suite.href, b.suite.texte)),
    h('h4', {}, 'Pour consolider'), h('p', {}, lien(b.activite.href, b.activite.texte)),
    h('p', { class: 'aide-courte jalon-bilan-mention' }, b.mention),
    h('p', {}, h('button', { type: 'button', class: 'btn btn-discret', on: { click: fermer } }, 'Fermer le bilan')));
}

/**
 * Section « Jalons ». @param {any} ctx
 * @param {{ouvert?: string|null, surOuvrir?: (id: string|null) => void}} [o] `ouvert` : bilan resté ouvert quand la page est redessinée
 * @returns {HTMLElement}
 */
export function sectionJalons(ctx, { ouvert = null, surOuvrir = () => {} } = {}) {
  const e = entreesJalons(ctx), actif = lirePref(ctx.journal, 'jalon.actif', true) !== false;
  const ids = [...new Set([...e.marques.keys(), ...e.atteints])].sort(comparerJalons);
  const zone = h('div', { class: 'jalon-zone' });
  const afficher = (id, { focus = true } = {}) => {
    if (id === null) { zone.replaceChildren(); surOuvrir(null); return; }
    const carte = carteBilan(bilanDe(ctx, id, entreesJalons(ctx)), () => { afficher(null); document.getElementById(`jalon-bilan-${id}`)?.focus(); });
    zone.replaceChildren(carte);
    surOuvrir(id);
    if (focus) carte.querySelector('h3').focus();
  };
  const ligne = (id) => {
    const t = texteJalon(id, { nomModule: id.startsWith('module.') ? nomModule(ctx, Number(id.split('.')[1])) : '', etiquette: etiquetteLecon });
    const jour = e.marques.get(id);
    const btnBilan = bouton('Revoir le bilan', t.nom, () => afficher(id));
    btnBilan.id = `jalon-bilan-${id}`;
    return h('li', { class: 'jalon-ligne', 'data-jalon': id },
      h('div', { class: 'jalon-ligne-texte' }, h('strong', {}, t.nom), h('span', { class: 'aide-courte' }, jour === undefined ? ' · atteint, date non enregistrée' : ` · obtenu le ${jourLong(jour)}`)),
      h('div', { class: 'jalon-ligne-actions' }, btnBilan, aUneScene(id) ? bouton('Revoir la scène', t.nom, () => montrerScene(ctx, id)) : null));
  };
  const section = h('section', { class: 'feuillet jalons', 'aria-labelledby': 'pg-jalons' }, h('h2', { id: 'pg-jalons' }, 'Jalons'),
    h('p', { class: 'aide-courte' }, 'Un jalon marque une maîtrise prouvée : une leçon retrouvée de mémoire après plusieurs semaines, un module, un niveau, des mots et des kanji qui tiennent dans la durée. Rien ici ne dépend du temps passé ni du nombre de réponses, et un jalon obtenu n’est jamais retiré.'),
    actif ? null : h('p', { class: 'aide-courte', id: 'jalons-desactives' }, 'Les jalons sont désactivés dans les Réglages : rien ne s’affiche de lui-même. Cette liste reste consultable.'),
    ids.length ? h('ul', { class: 'jalon-liste' }, ids.map(ligne)) : h('p', { id: 'jalons-vide' }, 'Aucun jalon pour l’instant. Le premier arrive quand une leçon, étudiée il y a plusieurs semaines, est retrouvée de mémoire à la révision.'),
    zone);
  if (ouvert && ids.includes(ouvert)) afficher(ouvert, { focus: false });
  return section;
}

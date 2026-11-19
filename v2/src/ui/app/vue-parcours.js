// KOTONOHA 2.0 · vues Accueil et Parcours N4 (PX-01, PX-02 ; ET-01, ET-05). L'état de chaque leçon vient du journal.
import { h, ja } from './dom.js';
import { barre, lien } from './composants-app.js';
import { etatLecon, groupesParModule, prochaineLecon, LIBELLES_ETAT } from '../../core/parcours.js';
import { hashPour, NIVEAU_PREM1, NB_LECONS_PREM1 } from './routeur.js';

const pastille = (etat) => h('span', { class: 'prog-pastille', 'aria-hidden': 'true' });

function texteEtat(l, e) {
  return e.etat === 'en-cours' ? `en cours, ${e.faites} section${e.faites > 1 ? 's' : ''} sur ${e.total}` : LIBELLES_ETAT[e.etat];
}

export function vueAccueil(ctx) {
  const lecons = ctx.cat.lecons().filter((l) => l.niveau === NIVEAU_PREM1);
  const racine = h('div', { class: 'vue vue-accueil' });
  const titre = h('h1', { tabindex: '-1' }, h('span', { lang: 'ja' }, '言の葉'), ' KOTONOHA');
  const zoneReprise = h('section', { class: 'carte', 'aria-labelledby': 'acc-reprise' });
  const zoneBilan = h('section', { class: 'carte', 'aria-labelledby': 'acc-bilan' });
  const rendre = () => {
    const prefs = ctx.prefs();
    const faites = lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
    const commence = lecons.some((l) => etatLecon(l, prefs).etat !== 'non-commencee');
    const suite = prochaineLecon(lecons, prefs);
    zoneReprise.replaceChildren(h('h2', { id: 'acc-reprise' }, commence ? 'Reprendre où vous en étiez' : 'Commencer'));
    if (!lecons.length) zoneReprise.append(h('p', {}, 'Aucune leçon à afficher pour l’instant.'));
    else if (!suite) zoneReprise.append(h('p', {}, `Vous avez terminé les ${lecons.length} leçons de ce niveau.`), lien(hashPour('parcours'), 'Revoir le parcours', 'btn btn-secondaire'));
    else zoneReprise.append(
      h('p', {}, commence ? 'Prochaine leçon du parcours :' : 'Vous n’avez pas encore commencé. La première leçon vous attend :'),
      h('p', { class: 'reprise-titre' }, `Leçon ${suite.numero} · ${suite.titre}`),
      lien(hashPour('lecon', suite.numero), commence ? `Reprendre la leçon ${suite.numero}` : 'Commencer la leçon 1', 'btn btn-principal'));
    zoneBilan.replaceChildren(h('h2', { id: 'acc-bilan' }, 'Votre progression'));
    const b = barre('acc-prog', 'Leçons terminées', faites, lecons.length || NB_LECONS_PREM1, 'Leçons terminées');
    zoneBilan.append(b.element, h('p', {}, lien(hashPour('parcours'), 'Voir tout le parcours')));
  };
  rendre();
  racine.append(titre,
    h('p', { class: 'chapeau' }, 'Préparation gratuite à l’examen JLPT, en français. Cette version propose le niveau N4 : ', `${lecons.length || NB_LECONS_PREM1} leçons de grammaire, de vocabulaire, de kanji, de lecture et d’écoute.`),
    h('p', {}, h('span', { class: 'etiquette' }, 'Niveau estimé N4')),
    zoneReprise, zoneBilan,
    h('p', {}, lien('#/positionnement', 'Faire le point sur mon niveau')),
    h('p', {}, 'Vous débutez ? ', lien('#/kana', 'Les kana')),
    h('section', { class: 'carte', 'aria-labelledby': 'acc-limites' }, h('h2', { id: 'acc-limites' }, 'Ce que cette version ne fait pas encore'),
      h('ul', {}, h('li', {}, 'Les exercices : ils ne sont proposés que pour un contenu dont le niveau est vérifié par deux repères indépendants, et aucun ne l’est pour l’instant.'),
        h('li', {}, 'Les révisions : l’écran existe, mais il n’a rien à proposer tant qu’aucun exercice n’est disponible, donc rien n’y est encore planifié.'),
        h('li', {}, 'Les niveaux N3 et N2 et les examens blancs.'),
        h('li', {}, 'La connexion à un compte : votre travail reste sur cet appareil.'))));
  return { titre: 'Accueil', element: racine, maj: rendre };
}

export function vueParcours(ctx) {
  const racine = h('div', { class: 'vue vue-parcours' });
  const groupes = groupesParModule(ctx.cat, ctx.modules, NIVEAU_PREM1);
  const niveau = ctx.cat.niveaux[NIVEAU_PREM1];
  const resume = h('div', { class: 'carte' });
  const liste = h('div', { class: 'modules' });
  racine.append(h('h1', { tabindex: '-1' }, `Parcours ${NIVEAU_PREM1}`),
    h('p', { class: 'chapeau' }, niveau ? niveau.goal : 'Les leçons du niveau N4.'),
    h('p', {}, h('span', { class: 'etiquette' }, 'Niveau estimé N4'), ' ', h('span', { class: 'aide-courte' }, 'Estimation tirée du contenu d’origine, pas un classement JLPT.')),
    resume, liste);
  const rendre = () => {
    const prefs = ctx.prefs(), toutes = groupes.flatMap((g) => g.lecons);
    resume.replaceChildren();
    liste.replaceChildren();
    if (!toutes.length) { liste.append(h('p', { class: 'vide' }, 'Aucune leçon à afficher pour l’instant. Rechargez la page ; si le problème continue, vos données ne sont pas touchées.')); return; }
    const faites = toutes.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
    resume.append(barre('par-prog', 'Leçons terminées', faites, toutes.length, 'Leçons terminées').element);
    if (faites === 0 && !toutes.some((l) => etatLecon(l, prefs).etat === 'en-cours')) resume.append(h('p', {}, 'Vous n’avez pas encore commencé. Commencez par la leçon 1 : les états ci-dessous se mettront à jour au fur et à mesure.'));
    for (const g of groupes) {
      const id = `mod-${g.module}`;
      const fait = g.lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      liste.append(h('section', { class: 'module', 'aria-labelledby': id },
        h('h2', { id }, `Module ${g.module + 1} · ${g.nom}`, h('span', { class: 'module-bilan' }, ` ${fait} sur ${g.lecons.length}`)),
        h('ol', { class: 'prog-segments lecons' }, ...g.lecons.map((l) => {
          const e = etatLecon(l, prefs);
          return h('li', { dataset: { etat: e.etat }, class: 'lecon-ligne' }, pastille(e.etat),
            h('a', { class: 'lnk', href: hashPour('lecon', l.numero) }, h('span', { class: 'nom-lecon' }, `Leçon ${l.numero} · ${l.titre}`), h('span', { class: 'kds-masque' }, ` : ${texteEtat(l, e)}`)),
            h('span', { class: 'prog-etat', 'aria-hidden': 'true' }, texteEtat(l, e)));
        }))));
    }
  };
  rendre();
  return { titre: `Parcours ${NIVEAU_PREM1}`, element: racine, maj: rendre };
}

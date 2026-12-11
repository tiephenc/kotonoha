// KOTONOHA · HISTOIRE DU JAPON. Adresses :
//  #/histoire                      sommaire : portes (carte, récits, personnages, lieux) et chapitres par grande partie ;
//  #/histoire/<chapitre>           chapitre court, vocabulaire, points discutés, « Autour de ce chapitre » ;
//  #/histoire/carte[/<époque>[/<lieu>]]  carte interactive époque par époque ;
//  #/histoire/personnages | lieux | recits                index d'une famille de fiches ;
//  #/histoire/personnage/<id> | lieu/<id> | recit/<id>     fiche.
// Données : donnees.js (chapitres), personnages.js, lieux.js, recits.js, epoques.js ; liens réciproques : index.js.
import { h, fr, melange, jaFurigana } from '../../dom.js';
import { segmenterFurigana } from '../../../../core/catalogue.js';
import { lire } from '../../voix.js';
import { PARTIES, SYMBOLES, SOURCES, LIENS, META } from './donnees.js';
import { CHAPITRES, PERSONNAGES, LIEUX, RECITS, EPOQUES, FAMILLES, trouver, liensDe, premiereEpoqueLieu, lieuxDeLEpoque } from './index.js';
import { EPOQUE_DU_CHAPITRE } from './epoques.js';
import { carteHistoire } from './carte.js';
import { IMAGES } from './images.js';

/** Illustration d'une époque : image locale, légende, auteur, licence et lien vers la page de l'œuvre sur Commons. */
export function figureEpoque(id) {
  const im = IMAGES[id];
  if (!im) return null;
  return h('figure', { class: 'hi-illustration' },
    h('img', { class: 'hi-illustration-img', src: new URL(`./images/${im.fichier}`, import.meta.url).href, width: String(im.largeur), height: String(im.hauteur), alt: fr(im.alt), loading: 'lazy', decoding: 'async' }),
    h('figcaption', {}, h('span', { class: 'hi-illustration-legende' }, fr(im.legende)), ' ',
      h('span', { class: 'hi-illustration-credit' }, fr(`${im.auteur}. `),
        h('a', { href: im.source, target: '_blank', rel: 'noopener noreferrer' }, fr(`Source : Wikimedia Commons, ${im.licence}`)), '.')));
}

/** Lecture en kana d'un mot noté avec furigana (« 幕府{ばくふ} » → « ばくふ ») : ce que la voix prononce. */
export const lectureKana = (s) => { try { return segmenterFurigana(s).map((x) => x.lecture ?? x.base).join(''); } catch { return s.replace(/\{[^}]*\}/g, ''); } };
const parId = new Map(CHAPITRES.map((c, i) => [c.id, i]));
const RENVOI = /⟦(\d+)⟧/g;
const TYPES_RECIT = Object.freeze({ mythe: ['Mythes', 'Mythe'], croyance: ['Croyances', 'Croyance'], legende: ['Légendes', 'Légende'] });
const TYPES_LIEU = Object.freeze({ capitale: 'Capitale', ville: 'Ville', port: 'Port', sanctuaire: 'Sanctuaire shintō', temple: 'Temple bouddhique', chateau: 'Château', bataille: 'Champ de bataille', site: 'Site historique', montagne: 'Montagne', ile: 'Île' });
const epoque = (id) => EPOQUES.find((e) => e.id === id);

/** Paragraphe : texte français avec japonais en ligne ; chaque ⟦n⟧ devient un renvoi vers le point discuté n. */
function paragraphe(texte, discute, racine) {
  const p = h('p', {});
  let dernier = 0;
  for (const m of texte.matchAll(RENVOI)) {
    if (m.index > dernier) p.append(melange(fr(texte.slice(dernier, m.index).replace(/ $/, ''))));
    const n = Number(m[1]), d = discute[n - 1];
    if (d) {
      const b = h('button', { type: 'button', class: 'hi-renvoi', 'aria-label': `Point discuté ${n} : ${SYMBOLES[d.s]}`, title: SYMBOLES[d.s] }, d.s);
      b.addEventListener('click', () => { const cible = racine.querySelector(`#hi-note-${n}`); if (cible) { cible.scrollIntoView({ block: 'center' }); cible.focus(); } });
      p.append(' ', b);
    }
    dernier = m.index + m[0].length;
  }
  if (dernier < texte.length) p.append(melange(fr(texte.slice(dernier))));
  return p;
}

function legende() {
  return h('dl', { class: 'hi-legende' }, Object.entries(SYMBOLES).map(([s, t]) => h('div', {}, h('dt', { 'aria-hidden': 'true' }, s), h('dd', {}, fr(t)))));
}

const entete = (kanji, titre, chapeau) => h('header', { class: 'hi-tete' }, h('p', { class: 'hi-kanji', lang: 'ja', 'aria-hidden': 'true' }, kanji),
  h('h1', { tabindex: '-1' }, fr(titre)), chapeau ? h('p', { class: 'chapeau' }, fr(chapeau)) : null);
const fil = (...etapes) => h('nav', { class: 'hi-fil', 'aria-label': 'Fil d’Ariane' }, etapes.flatMap((e, i) => [i ? ' › ' : null, typeof e === 'string' ? fr(e) : h('a', { href: e[1] }, fr(e[0]))]));

function sommaire() {
  const porte = (href, kanji, titre, texte) => h('li', {}, h('a', { href, class: 'hi-porte' }, h('span', { class: 'hi-porte-kanji', lang: 'ja', 'aria-hidden': 'true' }, kanji),
    h('span', { class: 'hi-porte-titre' }, fr(titre)), h('span', { class: 'hi-porte-texte' }, fr(texte))));
  return [
    entete('日本史', 'Histoire du Japon', `L’histoire du Japon des premiers habitants à nos jours, en ${CHAPITRES.length} chapitres courts, avec ses mythes, ses croyances et ses légendes, ${PERSONNAGES.length} personnages, ${LIEUX.length} lieux et une carte époque par époque. Chaque page apporte le vocabulaire japonais utile, avec sa lecture et sa prononciation.`),
    h('nav', { class: 'hi-portes-nav', 'aria-label': 'Explorer l’histoire' }, h('ul', { class: 'hi-portes' },
      porte('#/histoire/carte', '地図', 'Carte des époques', `${EPOQUES.length} époques, de Jōmon à Reiwa : capitales et lieux marquants sur la carte.`),
      porte('#/histoire/recits', '神話', 'Mythes, croyances et légendes', `${RECITS.length} récits : les dieux du Kojiki, le shintō, le bouddhisme, les renards d’Inari…`),
      porte('#/histoire/personnages', '人物', 'Personnages', `${PERSONNAGES.length} fiches, de la reine Himiko à Tezuka Osamu.`),
      porte('#/histoire/lieux', '名所', 'Lieux', `${LIEUX.length} fiches : capitales, sanctuaires, temples, châteaux, champs de bataille.`))),
    h('section', { class: 'hi-carte', 'aria-labelledby': 'hi-leg-t' }, h('h2', { id: 'hi-leg-t' }, 'Lire les symboles'),
      h('p', {}, fr('Quand les sources ne s’accordent pas, un petit symbole le signale dans le texte ; la page explique le désaccord en fin de page.')), legende()),
    ...PARTIES.map((pa) => h('section', { class: 'hi-partie', 'aria-labelledby': `hi-p-${pa.id}` },
      h('h2', { id: `hi-p-${pa.id}` }, fr(pa.titre), ' ', jaFurigana(pa.ja, 'span', { class: 'hi-partie-ja' })),
      h('ol', { class: 'hi-liste', start: String(CHAPITRES.findIndex((c) => c.partie === pa.id) + 1) }, CHAPITRES.filter((c) => c.partie === pa.id).map((c) => h('li', {},
        h('a', { href: `#/histoire/${c.id}`, class: 'hi-lien' },
          h('span', { class: 'hi-lien-titre' }, fr(c.titre)),
          h('span', { class: 'hi-lien-meta' }, jaFurigana(c.ja), h('span', {}, ' · ', fr(c.bornes)))))))),
    ),
    sourcesBloc(Object.keys(SOURCES), [], true),
  ];
}

/** Libellé d'une URL consultée : « Wikipédia (fr) : Minamoto no Yoritomo ». */
function libelleLien(url) {
  try {
    const u = new URL(url), langue = u.hostname.split('.')[0];
    const titre = decodeURIComponent(u.pathname.split('/').pop() || '').replace(/_/g, ' ');
    return u.hostname.endsWith('wikipedia.org') ? `Wikipédia (${langue}) : ${titre}` : `${u.hostname} : ${titre}`;
  } catch { return url; }
}

function sourcesBloc(cles, urls = [], general = false) {
  const lien = (href, texte) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, fr(texte));
  const articles = urls.filter((u) => /^https:\/\//.test(u));
  return h('section', { class: 'hi-sources', 'aria-labelledby': 'hi-src-t' }, h('h2', { id: 'hi-src-t' }, general ? 'Sources et méthode' : 'Sources recoupées'),
    general ? h('p', {}, fr('Les textes ont été écrits pour KOTONOHA : ils ne reproduisent aucun passage des ouvrages ci-dessous, avec lesquels les faits des chapitres ont été recoupés. Chaque fiche cite les articles qu’elle a consultés. Quand les sources divergent, la page le dit au lieu de trancher.')) : null,
    h('ul', {}, articles.length
      ? articles.map((u) => h('li', {}, lien(u, libelleLien(u))))
      : cles.map((k) => h('li', {}, LIENS[k] ? lien(LIENS[k], SOURCES[k]) : fr(SOURCES[k])))),
    general ? h('p', { class: 'hi-note' }, fr(`Textes mis à jour le ${new Date(META.misAJour + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`)) : null);
}

function blocVocab(vocab, etat) {
  if (!vocab?.length) return null;
  const ecouter = (texte, b) => {
    etat.arret?.(); b.setAttribute('aria-pressed', 'true');
    etat.arret = lire([texte], { fin: () => b.setAttribute('aria-pressed', 'false'), erreur: () => { b.setAttribute('aria-pressed', 'false'); window.KDS?.toast?.('Aucune voix japonaise n’est disponible sur cet appareil.', { type: 'info' }); } });
  };
  return h('aside', { class: 'hi-carte hi-vocab', 'aria-labelledby': 'hi-voc-t' }, h('h2', { id: 'hi-voc-t' }, 'Vocabulaire utile'),
    h('ul', {}, vocab.map(([mot, sens]) => {
      const b = h('button', { type: 'button', class: 'hi-ecouter', 'aria-pressed': 'false', 'aria-label': `Écouter ${lectureKana(mot)}` }, '▶');
      b.addEventListener('click', () => ecouter(lectureKana(mot), b));
      return h('li', {}, jaFurigana(mot, 'span', { class: 'hi-mot' }), h('span', { class: 'hi-sens' }, fr(sens)), b);
    })));
}

function blocDiscute(discute) {
  if (!discute?.length) return null;
  return h('section', { class: 'hi-discute', 'aria-labelledby': 'hi-disc-t' }, h('h2', { id: 'hi-disc-t' }, 'Points discutés'),
    h('ol', {}, discute.map((d, n) => h('li', { id: `hi-note-${n + 1}`, tabindex: '-1' }, h('span', { class: 'hi-symbole', title: SYMBOLES[d.s], 'aria-label': SYMBOLES[d.s] }, d.s), ' ', melange(fr(d.t))))),
    legende());
}

/** Puces vers les fiches liées, par famille ; `avant` : liens placés en tête (carte de l'époque…). */
function blocLiens(liens, titre, avant = []) {
  const groupes = [['recits', 'Mythes, croyances et légendes'], ['personnages', 'Personnages'], ['lieux', 'Lieux'], ['chapitres', 'Chapitres']]
    .filter(([k]) => liens?.[k]?.length);
  if (!groupes.length && !avant.length) return null;
  return h('section', { class: 'hi-autour', 'aria-labelledby': 'hi-aut-t' }, h('h2', { id: 'hi-aut-t' }, fr(titre)),
    avant.length ? h('p', { class: 'hi-autour-tete' }, avant) : null,
    groupes.map(([k, nom]) => h('div', { class: 'hi-groupe' }, h('h3', {}, nom),
      h('ul', { class: 'hi-puces' }, liens[k].map((x) => h('li', {}, h('a', { href: FAMILLES[k].route(x.id), class: 'hi-puce' }, fr(FAMILLES[k].nom(x)))))))));
}

const lienCarte = (epoqueId, lieuId) => h('a', { href: `#/histoire/carte/${epoqueId}${lieuId ? '/' + lieuId : ''}`, class: 'btn btn-secondaire hi-vers-carte' },
  h('span', { 'aria-hidden': 'true' }, '◎ '), fr(`Voir ${lieuId ? 'sur la carte' : 'l’époque sur la carte'} : ${epoque(epoqueId).titre}`));

function chapitre(i, racine, etat) {
  const c = CHAPITRES[i], prec = CHAPITRES[i - 1], suiv = CHAPITRES[i + 1];
  const partie = PARTIES.find((p) => p.id === c.partie), ep = EPOQUE_DU_CHAPITRE[c.id];
  return [
    fil(['Histoire du Japon', '#/histoire'], partie?.titre ?? ''),
    h('header', { class: 'hi-tete hi-tete-chap' },
      h('p', { class: 'hi-num' }, `Chapitre ${i + 1} sur ${CHAPITRES.length}`),
      h('h1', { tabindex: '-1' }, fr(c.titre)),
      h('p', { class: 'hi-epoque' }, jaFurigana(c.ja, 'span', { class: 'hi-epoque-ja' }), h('span', { class: 'hi-bornes' }, fr(c.bornes)))),
    ep ? figureEpoque(ep) : null,
    h('div', { class: 'hi-corps' },
      h('article', { class: 'hi-texte' }, c.texte.map((t) => paragraphe(t, c.discute, racine))),
      blocVocab(c.vocab, etat)),
    blocDiscute(c.discute),
    blocLiens(liensDe('chapitres', c.id), 'Autour de ce chapitre', ep ? [lienCarte(ep)] : []),
    sourcesBloc(c.sources),
    h('nav', { class: 'hi-suite', 'aria-label': 'Chapitres' },
      prec ? h('a', { href: `#/histoire/${prec.id}`, class: 'btn btn-secondaire', rel: 'prev' }, '← ', fr(prec.titre)) : h('a', { href: '#/histoire', class: 'btn btn-secondaire' }, '← Sommaire'),
      suiv ? h('a', { href: `#/histoire/${suiv.id}`, class: 'btn btn-principal', rel: 'next' }, fr(suiv.titre), ' →') : h('a', { href: '#/histoire', class: 'btn btn-principal' }, 'Retour au sommaire')),
  ];
}

// ——— Fiches ———
const INDEX = Object.freeze({
  personnages: { titre: 'Personnages', kanji: '人物' },
  lieux: { titre: 'Lieux', kanji: '名所' },
  recits: { titre: 'Mythes, croyances et légendes', kanji: '神話' },
});
const FICHE_VERS_FAMILLE = Object.freeze({ personnage: 'personnages', lieu: 'lieux', recit: 'recits' });

function fiche(famille, x, racine, etat) {
  const ix = INDEX[famille], liens = liensDe(famille, x.id);
  let meta, avant = [], extra = null, carte = null;
  if (famille === 'personnages') {
    meta = [h('span', { class: 'hi-bornes' }, fr(x.dates)), h('span', { class: 'hi-role' }, fr(x.role))];
    avant = x.epoques.filter(epoque).map((e) => lienCarte(e));
  } else if (famille === 'lieux') {
    meta = [h('span', { class: 'hi-bornes' }, fr(TYPES_LIEU[x.type] ?? '')), h('span', { class: 'hi-role' }, fr(x.region))];
    const eps = EPOQUES.filter((e) => x.epoques[e.id]);
    extra = h('section', { class: 'hi-carte hi-epoques-lieu', 'aria-labelledby': 'hi-ep-t' }, h('h2', { id: 'hi-ep-t' }, 'À travers les époques'),
      h('dl', {}, eps.map((e) => h('div', {}, h('dt', {}, h('a', { href: `#/histoire/carte/${e.id}/${x.id}` }, fr(e.titre))), h('dd', {}, melange(fr(x.epoques[e.id])))))));
    carte = h('figure', { class: 'hi-situer' }, carteHistoire({ points: [{ id: x.id, nom: x.nom, lat: x.lat, lon: x.lon }], fond: LIEUX.filter((l) => l.id !== x.id),
      selection: x.id, classe: 'hc-petite', description: `Carte du Japon situant ${x.nom} (${x.region}).` }).element,
    h('figcaption', {}, fr(`${x.nom}, ${x.region}.`)));
  } else {
    meta = [h('span', { class: 'hi-bornes' }, TYPES_RECIT[x.type]?.[1] ?? ''), h('span', { class: 'hi-role' }, fr(x.origine))];
    if (x.sens) extra = h('section', { class: 'hi-carte hi-sens', 'aria-labelledby': 'hi-sens-t' }, h('h2', { id: 'hi-sens-t' }, 'Ce que le récit fonde'), h('p', {}, melange(fr(x.sens))));
  }
  return [
    fil(['Histoire du Japon', '#/histoire'], [ix.titre, `#/histoire/${famille}`]),
    h('header', { class: 'hi-tete hi-tete-chap' },
      h('h1', { tabindex: '-1' }, fr(x.nom ?? x.titre)),
      h('p', { class: 'hi-epoque' }, jaFurigana(x.ja, 'span', { class: 'hi-epoque-ja' }), ...meta),
      x.resume ? h('p', { class: 'chapeau' }, melange(fr(x.resume))) : null),
    h('div', { class: 'hi-corps' },
      h('article', { class: 'hi-texte' }, x.texte.map((t) => paragraphe(t, x.discute ?? [], racine)), extra, carte),
      blocVocab(x.vocab, etat)),
    blocDiscute(x.discute),
    blocLiens(liens, 'Pour aller plus loin', avant),
    sourcesBloc(x.sources ?? [], x.liens ?? []),
  ];
}

function indexFamille(famille) {
  const ix = INDEX[famille];
  const carteFiche = (x, ...details) => h('li', {}, h('a', { href: FAMILLES[famille].route(x.id), class: 'hi-fiche-lien' },
    h('span', { class: 'hi-lien-titre' }, fr(x.nom ?? x.titre)), jaFurigana(x.ja, 'span', { class: 'hi-fiche-ja' }),
    h('span', { class: 'hi-lien-meta' }, details.filter(Boolean).map((d) => fr(d)).join(' · '))));
  let groupes;
  if (famille === 'recits') groupes = Object.entries(TYPES_RECIT).map(([t, [nom]]) => [t, nom, null, RECITS.filter((r) => r.type === t).map((r) => carteFiche(r, r.origine))]);
  else {
    const premiere = famille === 'personnages' ? (p) => p.epoques[0] : premiereEpoqueLieu;
    const table = famille === 'personnages' ? PERSONNAGES : LIEUX;
    groupes = EPOQUES.map((e) => [e.id, e.titre, e.ja, table.filter((x) => premiere(x) === e.id)
      .map((x) => (famille === 'personnages' ? carteFiche(x, x.dates, x.role) : carteFiche(x, TYPES_LIEU[x.type], x.region)))]).filter((g) => g[3].length);
  }
  const chapeau = { personnages: `${PERSONNAGES.length} figures de l’histoire du Japon, classées par l’époque où elles ont agi.`,
    lieux: `${LIEUX.length} lieux, classés par l’époque où ils entrent dans l’histoire. La carte des époques les montre en situation.`,
    recits: `${RECITS.length} récits : les mythes des premières chroniques, les croyances qui ont façonné le pays et les légendes que tout Japonais connaît.` }[famille];
  return [
    fil(['Histoire du Japon', '#/histoire'], ix.titre),
    entete(ix.kanji, ix.titre, chapeau),
    famille === 'lieux' ? h('p', {}, h('a', { href: '#/histoire/carte', class: 'btn btn-secondaire' }, '◎ Ouvrir la carte des époques')) : null,
    ...groupes.map(([gid, nom, jaNom, items]) => h('section', { class: 'hi-partie', 'aria-labelledby': `hi-g-${gid}` },
      h('h2', { id: `hi-g-${gid}` }, fr(nom), jaNom ? ' ' : null, jaNom ? jaFurigana(jaNom, 'span', { class: 'hi-partie-ja' }) : null),
      h('ul', { class: 'hi-fiches' }, items))),
  ];
}

// ——— Carte des époques ———
function vueCarte(racine, epoqueId, lieuId) {
  let courante = epoque(epoqueId) ? epoqueId : EPOQUES[0].id;
  let choisi = lieuId ?? null;
  const annonce = h('p', { class: 'kds-masque', 'aria-live': 'polite' });
  const frise = h('ol', { class: 'hi-frise' });
  const boutons = new Map(EPOQUES.map((e) => {
    const b = h('button', { type: 'button', class: 'hi-frise-ep', 'aria-pressed': 'false' },
      jaFurigana(e.ja, 'span', { class: 'hi-frise-ja' }), h('span', { class: 'hi-frise-titre' }, fr(e.titre)), h('span', { class: 'hi-frise-bornes' }, fr(e.bornes)));
    b.addEventListener('click', () => { choisi = null; montrer(e.id, true); });
    frise.append(h('li', {}, b));
    return [e.id, b];
  }));
  const prec = h('button', { type: 'button', class: 'hi-frise-fleche', 'aria-label': 'Époque précédente' }, '‹');
  const suiv = h('button', { type: 'button', class: 'hi-frise-fleche', 'aria-label': 'Époque suivante' }, '›');
  const pas = (d) => { const i = EPOQUES.findIndex((e) => e.id === courante) + d; if (EPOQUES[i]) { choisi = null; montrer(EPOQUES[i].id, true); } };
  prec.addEventListener('click', () => pas(-1)); suiv.addEventListener('click', () => pas(1));
  const zoneCarte = h('figure', { class: 'hi-carte-fig' });
  const navFrise = h('nav', { class: 'hi-frise-nav', 'aria-label': 'Époques' }, frise);
  // Fait défiler la frise (et elle seule, jamais la page) pour amener l'époque choisie au centre, une fois la vue affichée.
  const centrer = (b) => requestAnimationFrame(() => { navFrise.scrollLeft = b.offsetLeft - (navFrise.clientWidth - b.offsetWidth) / 2; });
  const panneau = h('div', { class: 'hi-panneau' });
  const adresse = () => { const cible = `#/histoire/carte/${courante}${choisi ? '/' + choisi : ''}`; if (location.hash !== cible) history.replaceState(history.state, '', cible); };

  function montrer(id, annoncer = false) {
    courante = id;
    const e = epoque(id), lieux = lieuxDeLEpoque(id);
    if (choisi && !lieux.some((l) => l.id === choisi)) choisi = null;
    for (const [k, b] of boutons) b.setAttribute('aria-pressed', String(k === id));
    centrer(boutons.get(id));
    prec.disabled = id === EPOQUES[0].id; suiv.disabled = id === EPOQUES.at(-1).id;

    const detail = h('div', { class: 'hi-detail' });
    const listeBoutons = new Map();
    const carte = carteHistoire({ points: lieux, fond: LIEUX.filter((l) => !l.epoques[id]), selection: choisi, cadrer: true,
      surChoix: (lid) => choisir(lid), description: `Carte du Japon, époque ${e.titre} : ${lieux.length} lieux numérotés, détaillés dans la liste à côté de la carte.` });
    function choisir(lid) {
      choisi = lid; carte.choisir(lid); adresse();
      for (const [k, b] of listeBoutons) b.setAttribute('aria-pressed', String(k === lid));
      const l = lieux.find((x) => x.id === lid);
      detail.replaceChildren(...(l ? [
        h('h3', {}, fr(l.nom), ' ', jaFurigana(l.ja, 'span', { class: 'hi-detail-ja' })),
        h('p', { class: 'hi-detail-type' }, fr([l.capitale ? 'Capitale de l’époque' : TYPES_LIEU[l.type], l.region].filter(Boolean).join(' · '))),
        h('p', {}, melange(fr(l.role.charAt(0).toUpperCase() + l.role.slice(1)))),
        h('a', { href: `#/histoire/lieu/${l.id}`, class: 'btn btn-principal' }, fr(`Lire la fiche : ${l.nom}`)),
      ] : [h('p', { class: 'hi-detail-vide' }, 'Choisissez un lieu sur la carte ou dans la liste.')]));
      if (l) annonce.textContent = fr(`${l.nom} : ${l.role}`);
    }
    zoneCarte.replaceChildren(carte.element, h('figcaption', { class: 'hi-legende-carte' },
      h('span', { class: 'hi-l hi-l-pastille', 'aria-hidden': 'true' }), ' lieu de l’époque ', h('span', { class: 'hi-l hi-l-capitale', 'aria-hidden': 'true' }), ' capitale ',
      h('span', { class: 'hi-l hi-l-fond', 'aria-hidden': 'true' }), ' autre lieu'));
    carte.element.querySelectorAll('.hc-pastille').forEach((g, i) => g.style.setProperty('--i', String(i)));
    const liste = h('ol', { class: 'hi-lieux' }, lieux.map((l, i) => {
      const b = h('button', { type: 'button', class: `hi-lieu${l.capitale ? ' hi-lieu-capitale' : ''}`, 'aria-pressed': 'false' },
        h('span', { class: 'hi-lieu-num', 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, fr(l.nom), l.capitale ? h('span', { class: 'kds-masque' }, ' (capitale)') : null));
      b.addEventListener('click', () => choisir(l.id));
      listeBoutons.set(l.id, b);
      return h('li', {}, b);
    }));
    panneau.replaceChildren(
      h('h2', { class: 'hi-ep-titre' }, fr(e.titre), ' ', jaFurigana(e.ja, 'span', { class: 'hi-partie-ja' })),
      h('p', { class: 'hi-bornes' }, fr(e.bornes)),
      figureEpoque(id),
      h('p', {}, fr(e.resume)),
      e.chapitres.length ? h('p', { class: 'hi-ep-chap' }, 'Lire : ', e.chapitres.flatMap((cid, i) => { const c = trouver('chapitres', cid); return c ? [i ? ', ' : null, h('a', { href: `#/histoire/${cid}` }, fr(c.titre))] : []; })) : null,
      detail,
      h('h3', { class: 'hi-lieux-t' }, `Lieux de l’époque (${lieux.length})`),
      liste);
    choisir(choisi);
    if (annoncer) annonce.textContent = fr(`Époque : ${e.titre}, ${e.bornes}. ${lieux.length} lieux.`);
  }

  racine.append(
    fil(['Histoire du Japon', '#/histoire'], 'Carte des époques'),
    h('header', { class: 'hi-tete hi-tete-carte' }, h('div', { class: 'hi-titre-ligne' }, h('span', { class: 'hi-kanji-ligne', lang: 'ja', 'aria-hidden': 'true' }, '地図'), h('h1', { tabindex: '-1' }, 'Carte des époques')),
      h('p', { class: 'chapeau' }, fr('Choisissez une époque sur la frise : la carte montre ses capitales et ses lieux marquants. Chaque lieu ouvre sa fiche.'))),
    h('div', { class: 'hi-frise-bloc' }, prec, navFrise, suiv),
    h('div', { class: 'hi-carte-corps' }, zoneCarte, panneau),
    annonce);
  montrer(courante);
}

export function vue(ctx, r) {
  const racine = h('div', { class: 'vue vue-histoire' }), etat = { arret: null };
  const [a, b, c] = r?.args ?? [];
  const fin = () => etat.arret?.();
  const introuvable = (titre, texte) => { racine.append(h('h1', { tabindex: '-1' }, titre), h('p', {}, texte, ' ', h('a', { href: '#/histoire', class: 'lnk' }, 'Revenir au sommaire'), '.')); return { titre: 'Histoire du Japon', element: racine }; };
  if (!a) { racine.append(...sommaire()); return { titre: 'Histoire du Japon', element: racine, fin }; }
  if (a === 'carte') {
    if (b && !epoque(b)) return introuvable('Époque introuvable', 'Cette époque n’existe pas.');
    racine.classList.add('vue-histoire-carte');
    vueCarte(racine, b, c && trouver('lieux', c)?.epoques[b] ? c : null);
    return { titre: 'Carte des époques · Histoire', element: racine, fin };
  }
  if (INDEX[a] && !b) { racine.append(...indexFamille(a)); return { titre: `${INDEX[a].titre} · Histoire`, element: racine, fin }; }
  if (FICHE_VERS_FAMILLE[a] && b) {
    const famille = FICHE_VERS_FAMILLE[a], x = trouver(famille, b);
    if (!x) return introuvable('Fiche introuvable', 'Cette fiche n’existe pas.');
    racine.append(...fiche(famille, x, racine, etat));
    return { titre: `${x.nom ?? x.titre} · Histoire`, element: racine, fin };
  }
  const i = parId.get(a);
  if (i === undefined || b) return introuvable('Chapitre introuvable', 'Ce chapitre n’existe pas.');
  racine.append(...chapitre(i, racine, etat));
  return { titre: `${CHAPITRES[i].titre} · Histoire`, element: racine, fin };
}

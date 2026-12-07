// La maison : pièces, poses d'objets, compagnons, récompenses (trophées, carnets), teintes de l'avatar et géométrie des pièces
// (sans navigateur). Les valeurs écrites dans le journal doivent passer sa validation (minuscules, 32 caractères au plus).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { possede, choixValide } from '../../src/core/boutique.js';
import { TROPHEES } from '../../src/core/jeu.js';
import { OBJETS, OBJET, ECHOPPES, PIECES, PIECES_MAISON, PIECE_ID, RECOMPENSES, EFFETS, SURFACES, surfaceDe } from '../../src/ui/app/espaces/maison/catalogue.js';
import { lirePose, textePose, sujetPose, sujetCompagnon, sujetAvatar, piecesOuvertes, imageObjet } from '../../src/ui/app/espaces/maison/etat.js';
import { PEAUX, CHEVEUX, teinteValide, marcher, pattes, miroir, COMPAGNONS } from '../../src/ui/app/espaces/maison/avatar.js';
import { PALETTE, taille } from '../../src/ui/app/espaces/maison/pixel.js';
import * as IM from '../../src/ui/app/espaces/maison/images-maison.js';
import { W, H, GEOMETRIE, borner, destination, chemin, dansObstacle, meubleEn, passages, passageVers, inverse } from '../../src/ui/app/espaces/maison/geometrie.js';
import { calculerLumiere, lumiereEn } from '../../src/ui/app/espaces/maison/lumiere.js';
import { DISQUES, DISQUE_PAR_DEFAUT, SECTIONS, section, tour, melodie, batterie, alea } from '../../src/ui/app/espaces/maison/radio.js';

import { DESTINATIONS, LIEUX_ESCALE } from '../../src/ui/app/espaces/maison/voyages.js';
import { PEINTRES } from '../../src/ui/app/espaces/maison/lieux.js';
import { LIEU } from '../../src/ui/app/espaces/voyage/voyage-journal.js';
import { SUJETS, contenu, lireArchive, chercher, rendezVous, conclure, conclusion, jourDe, parole } from '../../src/ui/app/espaces/maison/archives.js';
import { REPLIQUES } from '../../src/ui/app/espaces/maison/pnj.js';

const SUJET = /^[a-z][a-z0-9._-]{0,63}$/, VALEUR = /^[a-z0-9][a-z0-9._-]{0,31}$/;

test('les récompenses ne s’achètent pas : elles sont à soi seulement une fois débloquées', () => {
  const daruma = OBJET.daruma, parapluie = OBJET.parapluie;
  assert.equal(possede(daruma, new Map()), false);
  assert.equal(possede(daruma, new Map([['daruma', 0]])), false);
  assert.equal(possede(daruma, new Map(), new Set(['daruma'])), true);
  assert.equal(possede(parapluie, new Map(), new Set(['parapluie'])), true);
  assert.equal(choixValide('compagnon-lapin', OBJETS, new Map(), null), null);
  assert.equal(choixValide('compagnon-lapin', OBJETS, new Map(), null, new Set(['compagnon-lapin'])), 'compagnon-lapin');
});

test('chaque récompense renvoie à un trophée existant ou à un carnet du coin cinéma', () => {
  const trophees = new Set(TROPHEES.map((t) => t.id));
  for (const o of RECOMPENSES) {
    assert.equal(o.prix, 0, o.id);
    assert.ok(!!o.succes !== !!o.film, `${o.id} : trophée ou carnet`);
    if (o.succes) assert.ok(trophees.has(o.succes), `${o.id} : trophée ${o.succes}`);
    if (o.film) assert.equal(OBJET[o.film]?.type, 'recos', `${o.id} : carnet ${o.film}`);
    assert.ok(imageObjet(o), `${o.id} : image`);
  }
  assert.ok(Object.values(ECHOPPES).flat().every((o) => !o.succes && !o.film), 'rien de tout cela en échoppe');
});

test('les pièces : salon et chambre ouverts, jardin et toit avec une clé vendue en voyage, le quartier ouvert', () => {
  const quartier = PIECES.filter((p) => p.zone).map((p) => p.id);
  assert.deepEqual(piecesOuvertes(new Map()), ['salon', 'chambre', ...quartier]);
  assert.deepEqual(PIECES_MAISON.map((p) => p.id), ['salon', 'chambre', 'jardin', 'toit']);
  for (const p of PIECES.filter((x) => x.cle)) {
    const cle = OBJET[p.cle];
    assert.equal(cle?.type, 'piece', p.id); assert.equal(cle.piece, p.id); assert.ok(cle.prix > 0 && cle.ville, `${p.id} : clé en vente`);
  }
  assert.deepEqual(piecesOuvertes(new Map([['cle-toit', 60]])), ['salon', 'chambre', 'toit', ...quartier]);
  for (const p of PIECES) assert.ok(GEOMETRIE[p.id], `${p.id} : géométrie`);
});

test('les préférences de la maison passent la validation du journal', () => {
  for (const o of OBJETS) { assert.match(sujetPose(o.id), SUJET, o.id); assert.match(sujetCompagnon(o.id), SUJET, o.id); }
  for (const p of ['tenue', 'coiffure', 'coiffe', 'accessoire', 'peau', 'cheveux', 'compagnon']) assert.match(sujetAvatar(p), SUJET);
  for (const [v] of [...PEAUX, ...CHEVEUX]) assert.match(v, VALEUR, v);
  for (const p of PIECES) for (const [x, y] of [[0, 0], [W, H], [383.6, 215.4]]) {
    const v = textePose(p.id, x, y); assert.match(v, VALEUR, v); assert.deepEqual(lirePose(v), { piece: p.id, x: Math.round(x), y: Math.round(y) });
  }
  assert.equal(lirePose('aucun'), null); assert.equal(lirePose('cave.1.2'), null); assert.equal(lirePose('salon.1'), null); assert.equal(lirePose(42), null);
});

test('teintes de l’avatar : les anciens réglages (lettres de palette) sont repris, l’inconnu revient au défaut', () => {
  assert.equal(teinteValide(PEAUX, 'f'), 'mate'); assert.equal(teinteValide(PEAUX, 'd'), 'foncee'); assert.equal(teinteValide(PEAUX, 'F'), 'claire');
  assert.equal(teinteValide(CHEVEUX, 'S'), 'gris'); assert.equal(teinteValide(CHEVEUX, 'roux'), 'roux');
  assert.equal(teinteValide(PEAUX, 'vert'), 'claire'); assert.equal(teinteValide(CHEVEUX, null), 'noirs');
});

test('décorations : surface connue, effet sur une image existante, images de la maison bien formées', () => {
  for (const o of OBJETS.filter((x) => x.type === 'deco')) assert.ok(SURFACES[surfaceDe(o)], o.id);
  const cles = new Set(OBJETS.map((o) => o.cle));
  for (const k of Object.keys(EFFETS)) assert.ok(cles.has(k), `effet sans objet : ${k}`);
  for (const [groupe, liste] of Object.entries(IM)) for (const [k, img] of Object.entries(liste)) {
    const t = taille(img);
    img.forEach((l, y) => { assert.equal(l.length, t.w, `${groupe}.${k} : ligne ${y}`); for (const ch of l) assert.ok(ch === '.' || PALETTE[ch], `${groupe}.${k} : « ${ch} »`); });
  }
  for (const [k, img] of Object.entries(COMPAGNONS)) {
    assert.equal(taille(img).w, 16, k); assert.equal(taille(img).h, 10, k);
    for (const f of [pattes(img, 1), pattes(img, 2), miroir(img)]) assert.deepEqual(taille(f), taille(img), k);
  }
});

test('l’avatar a deux images de marche de même taille', () => {
  const a = Array.from({ length: 24 }, () => 'FFFFFFFFFFFFFFFF');
  for (const p of [1, 2]) { const m = marcher(a, p); assert.equal(m.length, 24); assert.ok(m.every((l) => l.length === 16)); }
});

test('géométrie : sols, surfaces et meubles dans le canvas ; on pose borné, on marche hors des obstacles', () => {
  for (const [id, g] of Object.entries(GEOMETRIE)) {
    assert.ok(g.sol.x0 >= 0 && g.sol.x1 <= W && g.sol.y0 >= 0 && g.sol.y1 <= H, `${id} : sol`);
    for (const m of g.meubles) {
      assert.ok(m.x >= 0 && m.y >= 0 && m.x + m.w <= W && m.y + m.h <= H, `${id}.${m.id} : dans le canvas`);
      assert.ok(m.coin || m.action || m.passage, `${id}.${m.id} : coin, action ou passage`);
      assert.equal(meubleEn(id, m.x + 1, m.y + 1)?.id, m.id);
      const d = destination(id, m.acces[0], m.acces[1]);
      assert.ok(!dansObstacle(id, d.x, d.y), `${id}.${m.id} : accès praticable`);
    }
    for (const s of Object.keys(g.surfaces)) assert.ok(SURFACES[s], `${id} : surface ${s}`);
  }
  assert.deepEqual(borner('salon', 'sol', -50, 999), { x: 16, y: 212 });
  assert.deepEqual(borner('salon', 'plafond', 200, 150), { x: 200, y: 10 });
  assert.equal(borner('jardin', 'mur', 10, 10), null);
  const d = destination('jardin', 112, 172);
  assert.ok(!dansObstacle('jardin', d.x, d.y), 'le centre du bassin renvoie au bord');
  const etapes = chemin('jardin', { x: 30, y: 170 }, { x: 200, y: 172 });
  assert.ok(etapes.length === 3, 'on contourne le bassin');
  for (const e of etapes) assert.ok(!dansObstacle('jardin', e.x, e.y));
  assert.deepEqual(chemin('salon', { x: 30, y: 170 }, { x: 200, y: 180 }), [{ x: 200, y: 180 }]);
});

test('les pièces fermées ne sont pas des pièces inconnues', () => {
  for (const p of PIECES) assert.equal(PIECE_ID[p.id], p);
});

test('passages : chaque escalier, échelle ou porte mène à un passage qui revient, et l’on peut aller partout depuis le salon', () => {
  for (const id of Object.keys(GEOMETRIE)) for (const m of passages(id)) {
    const { vers, entree, sortie, sens, choix, retour: escale, aller } = m.passage;
    if (choix || escale || aller) {
      // départs au choix (train, avion) et retour d'escale : la vue les complète ; l'entrée visée existe bien
      assert.ok(GEOMETRIE[vers]?.meubles.some((x) => x.id === entree), `${id}.${m.id} : entrée ${entree}`);
      continue;
    }
    assert.ok(GEOMETRIE[vers], `${id}.${m.id} : pièce ${vers}`);
    const retour = GEOMETRIE[vers].meubles.find((x) => x.id === entree);
    assert.ok(retour?.passage, `${id}.${m.id} : entrée ${entree}`);
    if (retour.passage.choix) continue; // la navette arrive au train de la gare, qui part au choix
    assert.equal(retour.passage.vers, id); assert.equal(retour.passage.entree, m.id);
    assert.equal(retour.passage.sens, inverse(sens));
    assert.ok(Array.isArray(sortie) && sortie.length === 2 && sortie.every(Number.isFinite));
  }
  const vus = new Set(['salon']), file = ['salon'];
  const cibles = (m) => [m.passage.vers, ...(m.passage.choix === 'train' ? ['aeroport'] : [])];
  while (file.length) for (const m of passages(file.shift())) for (const v of cibles(m)) if (!vus.has(v)) { vus.add(v); file.push(v); }
  assert.deepEqual([...vus].sort(), Object.keys(GEOMETRIE).sort());
  assert.equal(passageVers('chambre', 'toit')?.id, 'echelle');
  assert.equal(passageVers('jardin', 'toit'), null);
});

test('lumière : neutre en plein jour sans lampe, sombre la nuit loin des lampes, plus claire sous une lampe', () => {
  const n = 8 * 8 * 4, mul = new Uint8ClampedArray(n), add = new Uint8ClampedArray(n);
  assert.equal(calculerLumiere({ ambiant: [1, 1, 1] }, 8, 8, mul, add), true);
  const nuit = { ambiant: [0.2, 0.22, 0.4], lampes: [{ x: 50, y: 50, r: 40, c: [1, 0.8, 0.5], i: 1.2 }] };
  assert.ok(lumiereEn(nuit, 50, 50, 384)[0] > 1); assert.ok(lumiereEn(nuit, 200, 50, 384)[0] < 0.3);
  assert.equal(calculerLumiere(nuit, 8, 8, mul, add), false);
});

test('radio : disques jouables, forme intro-A-B-pause, mélodie dans la gamme et reproductible', () => {
  assert.ok(DISQUES[DISQUE_PAR_DEFAUT]);
  assert.deepEqual([0, 3, 4, 11, 12, 19, 20, 23, 24, 44].map(section), ['intro', 'intro', 'a', 'a', 'b', 'b', 'pause', 'pause', 'a', 'a']);
  assert.deepEqual([3, 4, 23, 24].map(tour), [0, 0, 0, 1]);
  for (const s of new Set(Object.keys(SECTIONS))) assert.ok(SECTIONS[s].filtre > 200);
  const r = alea(5), x = [r(), r()]; assert.ok(x.every((v) => v >= 0 && v < 1)); assert.deepEqual([alea(5)(), 0].slice(0, 1), [x[0]]);
  for (const [id, d] of Object.entries(DISQUES)) {
    assert.ok(d.nom && d.desc && d.tempo >= 60 && d.tempo <= 140 && d.accords.length === 4);
    for (const n of [0, 1, 2]) {
      const m = melodie(id, n);
      assert.ok(m.length >= 16);
      for (const k of m) { assert.ok(d.gamme.includes(k.midi % 12), `${id} : ${k.midi} hors gamme`); assert.ok(k.pas >= 0 && k.pas + k.dur <= 128 && k.dur > 0); }
      assert.deepEqual(melodie(id, n), m);
    }
    assert.notDeepEqual(melodie(id, 0), melodie(id, 1));
  }
  // quatre temps de la boîte de nuit : grosse caisse sur chaque temps, claps sur 2 et 4
  for (const m of [0, 1]) { const b = batterie(m, 'house'); assert.deepEqual(b.filter((c) => c.inst === 'kick').map((c) => c.pas).slice(0, 4), [0, 4, 8, 12]); }
  for (const m of [0, 3]) { const b = batterie(m); assert.ok(b.some((c) => c.inst === 'kick' && c.pas === 0)); assert.ok(b.filter((c) => c.inst === 'caisse' && c.vel === 1).map((c) => c.pas).join() === '4,12'); assert.ok(b.every((c) => c.pas >= 0 && c.pas < 16)); }
});

test('voyages : chaque destination est une étape du voyage, avec son paysage d’escale ; chaque lieu a ses cinq faces', () => {
  for (const [id, d] of Object.entries(DESTINATIONS)) {
    assert.ok(LIEU[id], id); assert.ok(LIEUX_ESCALE.includes(id), `${id} : paysage`);
    assert.ok(['train', 'avion'].includes(d.par)); assert.match(d.tableau, /^[A-Z ]{1,13}$/);
    if (d.par === 'avion') assert.ok(d.aeroport, id);
  }
  assert.deepEqual(Object.entries(DESTINATIONS).filter(([, d]) => d.par === 'train').map(([id]) => id), ['kamakura', 'hakone', 'nikko']);
  for (const p of PIECES) for (const f of ['ciel', 'fond', 'sol', 'eclairage', 'reflets']) assert.equal(typeof PEINTRES[p.id]?.[f], 'function', `${p.id}.${f}`);
});

const journalDe = (prefs) => ({ view: { prefs: Object.fromEntries(Object.entries(prefs).map(([k, v]) => [k, { v }])) } });
/** L'état du carnet (version 2) avec les notes `notes` et les rendez-vous `ev` (choix 1 à 3, par index). */
const etatDe = (notes = [], ev = {}, autres = {}) => {
  let bas = 0, haut = 0; for (const n of notes) { if (n < 30) bas |= 1 << n; else haut |= 1 << (n - 30); }
  const c = Object.entries(ev).reduce((t, [i, k]) => t + k * 4 ** Number(i), 0);
  return lireArchive(journalDe({ 'maison.archive.v': 2, 'maison.archive.i': bas, 'maison.archive.j': haut, 'maison.archive.c': c, ...autres }));
};

test('carnet : chaque papier a sa place dans le décor, ses préférences sont valides', () => {
  for (const s of Object.values(SUJETS)) assert.match(s, SUJET);
  const C = contenu();
  assert.equal(C.chapitres.length, 5); assert.equal(C.evenements.length, 9); assert.equal(C.fins.length, 10);
  // chaque papier du décor est sur un meuble qui existe, dans sa pièce, et cliquable
  C.indices.forEach((d, n) => {
    assert.ok(d.titre && d.court && d.long, `indice ${n}`);
    if (d.ev) return;
    const m = GEOMETRIE[d.lieu]?.meubles.find((x) => x.id === d.m);
    assert.ok(m, `indice ${n} : ${d.lieu}.${d.m}`);
    assert.equal(meubleEn(d.lieu, m.x + 1, m.y + 1)?.id, m.id, `${d.lieu}.${m.id} : cliquable`);
    if (d.quand || d.meteo || d.lanterne) assert.ok(d.pasEncore, `indice ${n} : un mot quand ce n’est pas l’heure`);
    for (const a of d.apres ?? []) assert.ok(C.indices[a].ch <= d.ch, `indice ${n} : dépend d’un chapitre ouvert`);
  });
  // chaque cachette du décor sert l'histoire
  const cachettes = Object.keys(GEOMETRIE).flatMap((p) => GEOMETRIE[p].meubles.filter((m) => m.action === 'indice').map((m) => `${p}.${m.id}`));
  for (const c of cachettes) assert.ok(C.indices.some((d) => `${d.lieu}.${d.m}` === c), c);
  // chaque papier de rendez-vous est donné par un seul choix
  const dons = C.evenements.flatMap((e) => e.choix.map((k) => k.indice).filter((x) => x !== undefined));
  assert.deepEqual([...dons].sort((a, b) => a - b), C.indices.map((d, n) => (d.ev ? n : null)).filter((n) => n !== null));
  for (const e of C.evenements) { assert.ok(e.rappel && e.titre && e.texte, e.titre); assert.ok(e.choix.length >= 2 && e.choix.length <= 3, e.titre); }
  // les habitants : une réplique ordinaire pour chacun, rien de plus tant qu'on ne cherche pas
  const vierge = lireArchive(journalDe({}));
  const pnj = Object.values(GEOMETRIE).flatMap((p) => p.meubles.filter((m) => m.action === 'pnj').map((m) => m.id));
  assert.deepEqual([...pnj].sort(), Object.keys(REPLIQUES).sort());
  for (const id of pnj) { assert.ok(REPLIQUES[id].length >= 3, id); assert.equal(parole(vierge, id, true), null); assert.ok(C.pnj[id].etapes.length && C.pnj[id].apres, id); }
});

test('carnet : on trouve à son heure, les chapitres s’ouvrent, rien ne se montre d’avance', () => {
  const vierge = lireArchive(journalDe({}));
  assert.equal(vierge.actif, false); assert.equal(vierge.nb, 0); assert.equal(vierge.ch, 0); assert.deepEqual(rendezVous(vierge), []);
  const jour = { piece: 'rue', moment: 'jour', meteo: 'beau', lanterne: false, escale: null };
  assert.equal(chercher(vierge, 'pied-distributeur', jour).n, 0);
  // la latte du salon : pas de jour ; la nuit, oui
  assert.ok(chercher(vierge, 'latte', { ...jour, piece: 'salon' }).attente);
  assert.equal(chercher(vierge, 'latte', { ...jour, piece: 'salon', moment: 'nuit' }).n, 2);
  // le chapitre 2 est fermé : sa cachette ne dit rien encore
  assert.equal(chercher(vierge, 'siege-f13', { ...jour, piece: 'cinema' }), null);
  // les carnets de l'ancienne histoire sont ignorés
  assert.equal(lireArchive(journalDe({ 'maison.archive.i': 255 })).nb, 0);
  // cinq notes du premier chapitre ouvrent le deuxième
  const A = etatDe([0, 1, 2, 3, 4]);
  assert.equal(A.ch, 1); assert.equal(chercher(A, 'siege-f13', { ...jour, piece: 'cinema' }).n, 9);
  // les rendez-vous s'ouvrent quand l'histoire y mène, et une fois vécus ne reviennent pas
  assert.deepEqual(rendezVous(A), [0, 1]);
  assert.deepEqual(rendezVous(etatDe([0, 1, 2, 3, 4], { 0: 1, 1: 2 })), []);
  // l'escale : seulement à Hakodate
  const B = etatDe([...Array(34).keys()]);
  assert.equal(B.ch, 3);
  assert.equal(chercher(B, 'paysage', { ...jour, piece: 'escale', escale: 'kyoto' }), null);
  assert.equal(chercher(B, 'paysage', { ...jour, piece: 'escale', escale: 'hakodate' }).n, 45);
  // le jizō ne parle que sous la pluie ou dans la brume
  const pluie = { ...jour, piece: 'foret', meteo: 'pluie' };
  assert.ok(chercher(etatDe([...Array(21).keys()]), 'jizo', { ...pluie, meteo: 'beau' }).attente);
  assert.equal(chercher(etatDe([...Array(21).keys()]), 'jizo', pluie).n, 28);
});

test('carnet : de la première note à la vraie fin, en jouant (aucun chemin bloqué)', () => {
  const C = contenu();
  const notes = new Set(), ev = {};
  const MOMENTS = ['matin', 'jour', 'soir', 'nuit'], METEOS = ['beau', 'pluie'];
  for (let tour = 0; tour < 40; tour++) {
    const A = etatDe([...notes], ev);
    // tout ce qu'on peut chercher, à toute heure et par tout temps
    C.indices.forEach((d, n) => {
      if (d.ev) return;
      for (const moment of MOMENTS) for (const meteo of METEOS) {
        const r = chercher(A, d.m, { piece: d.lieu, moment, meteo, lanterne: true, escale: d.escale ?? null });
        if (r?.nouveau) notes.add(r.n);
      }
    });
    // les rendez-vous ouverts : le premier choix qui donne un papier
    for (const i of rendezVous(A)) { const k = C.evenements[i].choix.findIndex((c) => c.indice !== undefined); ev[i] = k + 1; notes.add(C.evenements[i].choix[k].indice); }
  }
  const A = etatDe([...notes], ev);
  assert.equal(A.ch, 4); assert.equal(A.nb, C.indices.filter((d) => !d.ev).length + C.evenements.length, 'chaque rendez-vous donne un seul de ses papiers');
  const r = { jetee: 'pere', feu: 'pere', hana: 'mori', kono: 'pere', carnet: 'mori' };
  assert.equal(conclure(A, r).fin, 8);
  // les fausses pistes
  assert.equal(conclure(A, { ...r, jetee: 'mer' }).fin, 0);
  assert.equal(conclure(A, { ...r, feu: 'haneda' }).fin, 1);
  assert.equal(conclure(A, { ...r, kono: 'voisin' }).fin, 2);
  assert.equal(conclure(A, { ...r, hana: 'noyee' }).fin, 3);
  assert.equal(conclure(A, { ...r, carnet: 'ishida' }).fin, 4);
  // sans le soir des lanternes, la preuve manque
  const sansJetee = etatDe([...notes].filter((n) => n !== 48), { ...ev, 8: 3 });
  assert.equal(conclure(sansJetee, r).fin, 7);
  // refermer le carnet : le soir ou la nuit, une fois par jour, à partir du troisième chapitre
  const t = Date.UTC(2026, 11, 7, 20);
  assert.equal(conclusion(etatDe([0]), 'nuit', t).visible, false);
  assert.equal(conclusion(A, 'jour', t).ok, false); assert.equal(conclusion(A, 'nuit', t).ok, true);
  const deja = etatDe([...notes], ev, { 'maison.archive.d': jourDe(t) });
  assert.equal(conclusion(deja, 'nuit', t).ok, false); assert.ok(conclusion(deja, 'nuit', t).raison);
});

test('le nom d’un compagnon est nettoyé : sans chevron ni contrôle, espaces resserrés, 20 caractères au plus', async () => {
  const { nettoyerNom } = await import('../../src/ui/app/espaces/maison/etat.js');
  assert.equal(nettoyerNom('  Mo   chi  '), 'Mo chi');
  assert.equal(nettoyerNom('<b>Tama</b>'), 'bTama/b');
  assert.equal(nettoyerNom('a\u0000b\nc'), 'abc');
  assert.equal(nettoyerNom('ねこねこねこねこねこねこねこねこねこねこねこ').length, 20);
  assert.equal(nettoyerNom(null), '');
});

test('les rendez-vous du carnet ont leur lieu et leur moment', async () => {
  const { nuitIciMaintenant, LIEUX_NUITS } = await import('../../src/ui/app/espaces/maison/nuits.js');
  assert.equal(LIEUX_NUITS.length, contenu().evenements.length);
  assert.ok(nuitIciMaintenant(0, 'salon', 'matin')); assert.ok(!nuitIciMaintenant(0, 'salon', 'nuit'));
  assert.ok(nuitIciMaintenant(1, 'rue', 'nuit')); assert.ok(!nuitIciMaintenant(1, 'rue', 'jour')); assert.ok(!nuitIciMaintenant(1, 'salon', 'nuit'));
  assert.ok(nuitIciMaintenant(2, 'jardin', 'soir')); assert.ok(!nuitIciMaintenant(2, 'club', 'nuit'));
  assert.ok(nuitIciMaintenant(5, 'foret', 'soir')); assert.ok(!nuitIciMaintenant(5, 'foret', 'nuit'));
  for (const l of LIEUX_NUITS) for (const p of l.pieces ?? []) assert.ok(GEOMETRIE[p], p);
});

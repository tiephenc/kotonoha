// Lot B+D1 : statistiques (rétention réelle d'Anki, révisions par jour, prévision, répartitions, cartes par état, temps) et recherche
// (syntaxe courante d'Anki) sur les cartes unifiées. Domaine pur, sans horloge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statistiquesFiches, chercher, analyser, jetons, cartesAnki } from '../../src/core/fiches/index.js';
import { contexteJour, etatInitial } from '../../src/core/planif/index.js';
import { chargerScripts, chargerSqlJs, collectionAnki, jeuEtude } from '../lib/anki-synthetique.mjs';
import * as A from '../../src/core/anki.js';

const JOUR = { heureDebut: 4, decalageMinutes: 60 };
const NOW = Date.UTC(2026, 10, 20, 12), DAY = 864e5;
const AUJ = contexteJour(NOW, JOUR).jour;
const h = (jours, g, type, lastIvl, ms = 1000, source = 'kotonoha') => ({ t: NOW - jours * DAY, g, type, ivl: 1, lastIvl, ms, avant: type === 1 ? 'revision' : 'apprentissage', source });
function carte(sujet, o = {}) {
  const etat = { ...etatInitial(sujet), type: o.type ?? 'revision', intervalle: o.ivl ?? 10, repetitions: o.reps ?? 3, oublis: o.lapses ?? 0, facilite: o.ease ?? 2.5, memoire: o.memoire ?? null, echeanceJour: o.echeanceJour ?? AUJ + 3, echeance: o.echeance ?? 0 };
  const genre = etat.type === 'nouvelle' ? 'nouvelle' : etat.type === 'revision' ? 'revision' : 'apprentissage';
  return { sujet, source: o.source ?? 'natif', paquet: o.paquet ?? 'fiches.vocabulaire', paquetNom: o.paquetNom ?? 'Vocabulaire', paquets: ['fiches'], soeur: sujet, etiquettes: o.etiquettes ?? [], type: o.typeFiche ?? 'vocabulaire', facette: o.facette ?? 'V-SEN', niveau: o.niveau ?? 'N5', lecon: o.lecon ?? 1, etat, genre, intrajour: o.intrajour ?? false, echeance: etat.echeance, echeanceJour: genre === 'nouvelle' ? null : etat.echeanceJour, suspendue: !!o.suspendue, enfouieJour: o.enfouieJour ?? null, drapeau: o.drapeau ?? 0, position: 0, texte: o.texte ?? '', historique: o.historique ?? [], limites: [] };
}

test('rétention réelle (True Retention d’Anki) : révisions seules, jeunes < 21 j, mûres ≥ 21 j, réussite = note > 1, sur la période', () => {
  const c = [
    carte('a', { historique: [h(1, 3, 1, 5), h(2, 1, 1, 5), h(3, 2, 1, 30), h(4, 4, 1, 40), h(5, 1, 1, 25), h(1, 1, 0, 0), h(1, 3, 2, -600)] }),
    carte('b', { historique: [h(40, 1, 1, 30), h(0, 3, 1, 21, 2500, 'anki')] }),
  ];
  const s = statistiquesFiches(c, { maintenant: NOW, jour: JOUR, periode: 30 });
  assert.deepEqual(s.vraieRetention.jeunes, { reussies: 1, echouees: 1, taux: 0.5 });
  assert.deepEqual(s.vraieRetention.mures, { reussies: 3, echouees: 1, taux: 0.75 });
  assert.equal(s.vraieRetention.total.taux, 4 / 6);
  // hors période (40 j) non compté ; apprentissage et réapprentissage non comptés
  assert.equal(statistiquesFiches(c, { maintenant: NOW, jour: JOUR, periode: 1 }).vraieRetention.total.reussies, 1);
  assert.equal(statistiquesFiches([], { maintenant: NOW, jour: JOUR }).vraieRetention.total.taux, null);
});

test('révisions par jour, temps passé, prévision à 30 jours, cartes par état, répartitions', () => {
  const c = [
    carte('r1', { ivl: 5, echeanceJour: AUJ - 2, historique: [h(0, 3, 1, 3, 4000), h(0, 1, 0, 0, 6000)] }),
    carte('r2', { ivl: 30, echeanceJour: AUJ + 3, memoire: { stabilite: 40, difficulte: 5.5 }, historique: [h(2, 3, 1, 20, null)] }),
    carte('r3', { ivl: 400, echeanceJour: AUJ + 40, memoire: { stabilite: 500, difficulte: 1 } }),
    carte('l1', { type: 'apprentissage', echeanceJour: AUJ, intrajour: true }),
    carte('rl', { type: 'reapprentissage', ivl: 2, echeanceJour: AUJ }),
    carte('n', { type: 'nouvelle' }), carte('s', { suspendue: true }), carte('e', { enfouieJour: AUJ, ivl: 3 }),
  ];
  const s = statistiquesFiches(c, { maintenant: NOW, jour: JOUR, periode: 7, prevision: 30 });
  assert.deepEqual(s.cartesParEtat, { total: 8, nouvelles: 1, apprentissage: 1, reapprentissage: 1, jeunes: 2, mures: 2, suspendues: 1, enfouies: 1 });
  assert.equal(s.revisionsParJour.length, 7);
  const auj = s.revisionsParJour.at(-1);
  assert.deepEqual([auj.jour, auj.n, auj.revision, auj.apprentissage, auj.ms], [AUJ, 2, 1, 1, 10000]);
  assert.deepEqual(s.temps, { totalMs: 10000, revisions: 3, avecDuree: 2, moyenneParRevisionMs: 5000 });
  assert.equal(s.prevision.length, 30);
  assert.equal(s.prevision[0].n, 3, 'en retard (r1) + apprentissage et réapprentissage du jour');
  assert.equal(s.prevision[3].n, 2, 'r2 et e'); assert.equal(s.prevision.reduce((a, x) => a + x.n, 0), 5, 'r3 (40 j) hors prévision');
  assert.equal(s.intervalles.n, 5); assert.equal(s.intervalles.mediane, 5);
  assert.equal(s.difficulte.n, 2); assert.equal(s.difficulte.histogramme[0].n, 1); assert.equal(s.difficulte.histogramme[5].n, 1);
  assert.equal(s.stabilite.histogramme.find((x) => x.min === 30).n, 1); assert.equal(s.stabilite.histogramme.find((x) => x.min === 365).n, 1);
});

test('statistiques des cartes Anki importées : revlog d’origine compris (temps `time`, types), sans rien modifier', async () => {
  const { KAnki } = chargerScripts(); const SQL = await chargerSqlJs();
  const j = jeuEtude({ maintenant: NOW }), d = KAnki.extraire(SQL, collectionAnki(SQL, j));
  const LIG = 'ku:lin:0190aaaa-0000-7000-8000-000000000000', v = 'r'.repeat(64), ident = A.identifierCartes(d, [], v, LIG);
  const s = { versions: [{ id: v, lignee: LIG, importeLe: 1, crt: d.crt, modeles: d.modeles, paquets: d.paquets, compte: {} }], lignees: [{ id: LIG, nom: 'E' }], notes: d.notes.map((n) => ({ version: v, ...n })), cartes: d.cartes.map((c) => ({ version: v, ...c, ...ident.carte.get(c.id) })), revisions: d.revisions.map((r) => ({ version: v, ...r })), masques: new Set() };
  const cartes = cartesAnki(A.assemblerCorpus(s, null, { fuseau: 60 }).items);
  const st = statistiquesFiches(cartes, { maintenant: NOW, jour: JOUR, periode: 60 });
  assert.equal(st.revisionsParJour.reduce((a, x) => a + x.n, 0), d.revisions.length);
  assert.equal(st.cartesParEtat.total, d.cartes.length); assert.equal(st.cartesParEtat.suspendues, 1);
});

test('recherche : analyse (jetons, guillemets, négation, or, parenthèses)', () => {
  assert.deepEqual(jetons('deck:"Mon paquet" -tag:x (a or b)').map((x) => x.k + (x.t ? `:${x.t}` : '') + (x.neg ? '!' : '')), ['terme:deck:Mon paquet', 'terme:tag:x!', '(', 'terme:a', 'or', 'terme:b', ')']);
  assert.ok(analyser('a b').et); assert.ok(analyser('a or b').ou); assert.ok(analyser('-a').non);
});

test('recherche : texte libre, deck:, tag:, is:, flag:, prop:, rated:, champs propres (type, facette, niveau, lecon, source)', () => {
  const c = [
    carte('a', { texte: '起きる おきる se lever', paquetNom: 'Japonais::Verbes', etiquettes: ['verbe', 'jlpt::n5'], ivl: 30, lapses: 2, drapeau: 1, historique: [h(0, 3, 1, 20)] }),
    carte('b', { texte: '寝る ねる dormir', paquetNom: 'Japonais::Verbes', etiquettes: ['verbe'], ivl: 3, echeanceJour: AUJ - 1, historique: [h(2, 1, 1, 3)] }),
    carte('c', { type: 'nouvelle', texte: '日 soleil', paquetNom: 'Kanji', facette: 'K-SEN', typeFiche: 'kanji', niveau: 'N4', lecon: 7 }),
    carte('d', { texte: 'sens 4', paquetNom: 'Autre', suspendue: true, source: 'anki' }),
    carte('e', { type: 'apprentissage', intrajour: true, echeance: NOW - 1000, texte: 'x', enfouieJour: AUJ, memoire: { stabilite: 2, difficulte: 8.2 } }),
  ];
  const q = (r) => chercher(c, r, { maintenant: NOW, jour: JOUR }).map((x) => x.sujet);
  assert.deepEqual(q(''), ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(q('おきる'), ['a']); assert.deepEqual(q('SE LEVER'), ['a']); assert.deepEqual(q('"se lever"'), ['a']); assert.deepEqual(q('so*il'), ['c']);
  assert.deepEqual(q('deck:Japonais'), ['a', 'b'], 'sous-paquets compris'); assert.deepEqual(q('deck:japonais::verbes'), ['a', 'b']); assert.deepEqual(q('deck:Kan*'), ['c']);
  assert.deepEqual(q('tag:verbe'), ['a', 'b']); assert.deepEqual(q('tag:jlpt'), ['a'], 'tag:a couvre a::b'); assert.deepEqual(q('-tag:verbe'), ['c', 'd', 'e']);
  assert.deepEqual(q('is:new'), ['c']); assert.deepEqual(q('is:learn'), ['e']); assert.deepEqual(q('is:review'), ['a', 'b', 'd']);
  assert.deepEqual(q('is:due'), ['b', 'e']); assert.deepEqual(q('is:suspended'), ['d']); assert.deepEqual(q('is:buried'), ['e']);
  assert.deepEqual(q('flag:1'), ['a']); assert.deepEqual(q('flag:0 -is:suspended'), ['b', 'c', 'e']);
  assert.deepEqual(q('prop:ivl>=21'), ['a']); assert.deepEqual(q('prop:ivl<5'), ['b']); assert.deepEqual(q('prop:lapses=2'), ['a']); assert.deepEqual(q('prop:due=-1'), ['b']);
  assert.deepEqual(q('prop:d>0.7'), ['e']); assert.deepEqual(q('prop:s<3'), ['e']);
  assert.deepEqual(q('rated:1'), ['a']); assert.deepEqual(q('rated:3'), ['a', 'b']); assert.deepEqual(q('rated:3:1'), ['b']);
  assert.deepEqual(q('type:kanji facette:K-SEN niveau:n4 lecon:7'), ['c']); assert.deepEqual(q('source:anki'), ['d']);
  assert.deepEqual(q('(tag:verbe or deck:Kanji) -is:due'), ['a', 'c']);
  assert.deepEqual(q('prop:inconnu>1'), []); assert.deepEqual(q('rated:x'), []);
  assert.throws(() => chercher(c, 'a', {}), /instant manquant/);
});

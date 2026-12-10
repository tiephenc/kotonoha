// Présentation « à la V1 » de l'espace Fiches : arbre des paquets (hiérarchie des noms d'Anki, familles des fiches KOTONOHA),
// quatre compteurs en un passage, file du jour répartie par paquet, étape suivante, clés d'adresse. Domaine pur, cartes factices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arbrePaquets, cleDe, emblemeDe, etapeSuivante, ancetres } from '../../src/ui/app/espaces/fiches/arbre.js';
import { SEGMENT } from '../../src/ui/app/routeur.js';

const FAM = { vocabulaire: 'Vocabulaire', kanji: 'Kanji', grammaire: 'Grammaire' };
let n = 0;
const anki = (paquetNom, type, intervalle = 0, o = {}) => ({ sujet: `anki:${++n}`, source: 'anki', paquet: `anki:x#${paquetNom}`, paquetNom, genre: type === 'nouvelle' ? 'nouvelle' : type === 'revision' ? 'revision' : 'apprentissage', etat: { type, intervalle }, suspendue: false, ...o });
const natif = (fam, type, intervalle = 0) => ({ sujet: `natif:${++n}`, source: 'natif', paquet: `fiches.${fam}`, paquetNom: FAM[fam], genre: type === 'nouvelle' ? 'nouvelle' : 'revision', etat: { type, intervalle }, suspendue: false });

test('arbre : hiérarchie des noms, compteurs cumulés aux parents, suspendues écartées, fiches KOTONOHA en dernier', () => {
  const D = {
    anki: [
      anki('Core 2k::Étape 02', 'nouvelle'), anki('Core 2k::Étape 01', 'revision', 30), anki('Core 2k::Étape 01', 'revision', 4),
      anki('Core 2k::Étape 01', 'apprentissage'), anki('Core 2k::Étape 01', 'nouvelle', 0, { suspendue: true }), anki('Kanjis', 'nouvelle'),
    ],
    natives: [natif('kanji', 'nouvelle'), natif('vocabulaire', 'revision', 21)],
  };
  const F = { file: [{ sujet: D.anki[2].sujet, genre: 'revision', carte: D.anki[2] }, { sujet: D.anki[0].sujet, genre: 'nouvelle', carte: D.anki[0] }] };
  const { racines, parCle } = arbrePaquets(D, F, FAM);
  assert.deepEqual(racines.map((x) => x.nom), ['Core 2k', 'Kanjis', 'Fiches KOTONOHA']);
  const core = racines[0];
  assert.deepEqual(core.enfants.map((x) => x.nom), ['Étape 01', 'Étape 02']); // tri naturel
  const b = (x) => ({ n: x.bilan.n, nouveaux: x.bilan.nouveaux, enCours: x.bilan.enCours, maitrises: x.bilan.maitrises, aReviser: x.bilan.aReviser });
  assert.deepEqual(b(core), { n: 4, nouveaux: 1, enCours: 2, maitrises: 1, aReviser: 1 });
  assert.deepEqual(b(core.enfants[0]), { n: 3, nouveaux: 0, enCours: 2, maitrises: 1, aReviser: 1 });
  assert.deepEqual(core.bilan.nouvellesJour, [D.anki[0].sujet]);
  assert.equal(core.requete, 'deck:"Core 2k"');
  assert.equal(core.enfants[1].requete, 'deck:"Core 2k::Étape 02"');
  // Fiches KOTONOHA : familles dans l'ordre (vocabulaire, kanji, grammaire), mûre à partir de 21 jours.
  const k = racines[2];
  assert.deepEqual(k.enfants.map((x) => x.nom), ['Vocabulaire', 'Kanji']);
  assert.deepEqual(b(k), { n: 2, nouveaux: 1, enCours: 0, maitrises: 1, aReviser: 0 });
  assert.equal(k.enfants[1].requete, 'source:natif type:kanji');
  // Étape suivante : la première étape qui a des nouvelles du jour ; fil d'Ariane.
  assert.equal(etapeSuivante(core).nom, 'Étape 02');
  assert.equal(etapeSuivante(racines[1]), null);
  assert.deepEqual(ancetres(core.enfants[1], parCle).map((x) => x.nom), ['Core 2k', 'Étape 02']);
});

test('clés d’adresse : stables, distinctes, valides comme segment de route ; emblèmes', () => {
  const a = cleDe('anki|Core 2k'), b = cleDe('anki|Core 6k');
  assert.equal(a, cleDe('anki|Core 2k'));
  assert.notEqual(a, b);
  for (const c of [a, b, cleDe('anki|日本語::語彙 « test »')]) assert.match(c, SEGMENT);
  assert.equal(emblemeDe('Core 2k'), '二千');
  assert.equal(emblemeDe('Core 6000'), '六千');
  assert.equal(emblemeDe('Kanjis N5'), '漢字');
  assert.equal(emblemeDe('日本語'), '日本');
  assert.equal(emblemeDe('Divers'), '札');
});

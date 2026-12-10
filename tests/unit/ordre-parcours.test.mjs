// Ordre du parcours (N5 d'abord) pour les nouveautés : kanji, mots, fiches. Les leçons N5 portent les numéros 211 à 225, après le
// corpus N4-N2 de la V1 : trier par numéro proposait d'abord du N4 (et des mots N2 tirés au hasard) à un débutant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordreParcours } from '../../src/core/carte-parcours.js';
import { construireKanji } from '../../src/ui/app/espaces/kanji/logique.js';
import { construireMots, choisirMotsSeance } from '../../src/ui/app/espaces/vocab/logique.js';

const lecons = [
  { numero: 1, niveau: 'N4', titre: 'N4-1', kanji: [{ caractere: '起', sens: 'se lever', on: 'キ', kun: 'お-きる', exemples: '' }, { caractere: '人', sens: 'personne', on: 'ジン', kun: 'ひと', exemples: '' }],
    vocabulaire: [{ mot: '起きる', lecture: 'おきる', sens: 'se lever' }, { mot: '人', lecture: 'ひと', sens: 'personne' }] },
  { numero: 150, niveau: 'N2', titre: 'N2-1', kanji: [], vocabulaire: [{ mot: '把握', lecture: 'はあく', sens: 'saisir' }] },
  { numero: 211, niveau: 'N5', titre: 'N5-1', kanji: [{ caractere: '人', sens: 'personne', on: 'ジン', kun: 'ひと', exemples: '' }],
    vocabulaire: [{ mot: '人', lecture: 'ひと', sens: 'personne' }, { mot: '学生', lecture: 'がくせい', sens: 'étudiant' }] },
];

test('ordreParcours : niveau N5 → N1, puis numéro ; niveau inconnu en dernier', () => {
  const tri = [...lecons, { numero: 0, niveau: null }].sort(ordreParcours).map((l) => l.numero);
  assert.deepEqual(tri, [211, 1, 150, 0]);
});

test('kanji : N5 d\'abord, un kanji prend le niveau de sa première leçon du parcours, identifiant inchangé', () => {
  const { liste } = construireKanji(lecons);
  assert.deepEqual(liste.map((k) => k.car), ['人', '起']);
  assert.equal(liste[0].niveau, 'N5');
  assert.equal(liste[0].id, 'u4eba');
  assert.deepEqual(liste[0].lecons, [211, 1]);
});

test('vocabulaire : identifiant de la première leçon par numéro (journal inchangé), rang dans le parcours N5 d\'abord', () => {
  const { mots, parId } = construireMots(lecons);
  const hito = mots.find((m) => m.mot === '人');
  assert.equal(hito.id, 'l1-1', 'identifiant historique conservé');
  assert.equal(hito.rangParcours, 0, 'rang de la leçon N5');
  assert.equal(parId.get('l211-1').rangParcours, 0);
  assert.equal(parId.get('l150-0').rangParcours, 2);
});

test('séance « apprendre » : les mots nouveaux suivent l\'ordre du parcours, quelle que soit la graine', () => {
  const { mots } = construireMots(lecons);
  for (const graine of ['a', 'b', 'c', 'd']) {
    const choisis = choisirMotsSeance(mots, new Map(), 100, { mode: 'apprendre', n: 4, graine });
    assert.deepEqual(choisis.map((m) => m.mot).slice(0, 2).sort(), ['人', '学生'].sort(), `graine ${graine}`);
    assert.equal(choisis.at(-1).mot, '把握', `graine ${graine} : le mot N2 vient en dernier`);
  }
});

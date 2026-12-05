// KOTONOHA 2 · lot BD : test de fin d'unité, « Prolonger la leçon », carte du parcours, furigana selon le niveau, lanternes du Focus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { poolComplet } from '../../src/core/exercices.js';
import { poolLexique } from '../../src/core/lexique.js';
import { composerTest, bilanTest, estNote, familleDe, minutesIndicatives, pourcentage, NB_QUESTIONS_TEST, SEUIL_TEST } from '../../src/core/test-unite.js';
import { liensProlonger } from '../../src/core/prolonger-lecon.js';
import { relationsLecon, leconsDuNiveau } from '../../src/core/carte-parcours.js';
import { modeFurigana, valeurFurigana, attributFurigana, kanjiConnus, baseConnue } from '../../src/core/furigana-niveau.js';
import { lanternesAllumees, NB_LANTERNES } from '../../src/ui/app/vue-focus.js';

const donnees = new URL('../../donnees/', import.meta.url), v1 = new URL('catalogue-v1/', donnees);
const lire = (d) => (n) => readFile(new URL(n, d), 'utf8');
const catalogue = () => chargerCatalogue(lire(v1), { lireSupplement: lire(donnees) });
const item = (id, source, statut = 'estime-v1') => ({ id, source, statut, question: id, options: ['a', 'b'], reponse: 0 });
const pool = [
  ...Array.from({ length: 6 }, (_, i) => item(`q${i}`, 'quiz')), ...Array.from({ length: 3 }, (_, i) => item(`o${i}`, 'ordonner')),
  ...Array.from({ length: 5 }, (_, i) => item(`v${i}`, 'vocabulaire')), ...Array.from({ length: 2 }, (_, i) => item(`k${i}`, 'kanji')),
  ...Array.from({ length: 3 }, (_, i) => item(`l${i}`, 'lecture')), item('e0', 'ecoute'), item('x0', 'demo'),
];

test('test d’unité : 12 questions dans la composition de la V1, sans doublon, déterministe pour une graine', () => {
  const a = composerTest(pool, { graine: 7 }), b = composerTest(pool, { graine: 7 });
  assert.equal(a.items.length, NB_QUESTIONS_TEST);
  assert.deepEqual(a.items.map((q) => q.id), b.items.map((q) => q.id));
  assert.equal(new Set(a.items.map((q) => q.id)).size, 12);
  assert.deepEqual(a.parFamille, { grammaire: 4, phrases: 2, vocabulaire: 3, kanji: 1, comprehension: 2 });
  assert.ok(!a.items.some((q) => q.source === 'demo'), 'un item sans famille connue n’entre jamais dans le test');
  assert.notDeepEqual(composerTest(pool, { graine: 8 }).items.map((q) => q.id), a.items.map((q) => q.id));
});

test('test d’unité : une famille trop courte cède sa place ; peu d’items donnent un test plus court, jamais d’item inventé', () => {
  const peu = composerTest([...pool.filter((q) => q.source === 'quiz'), item('k0', 'kanji')], { graine: 1 });
  assert.equal(peu.items.length, 7);
  assert.ok(peu.items.every((q) => pool.some((p) => p.id === q.id)));
  assert.equal(composerTest([], { graine: 1 }).items.length, 0);
  assert.equal(composerTest(pool, { n: 5, graine: 1 }).items.length, 5);
});

test('test d’unité : bilan par compétence, seuil de 70 %, noté seulement si tout est vérifié', () => {
  const items = composerTest(pool, { graine: 3 }).items;
  const tout = items.map((q) => ({ id: q.id, juste: true }));
  const b = bilanTest(items, tout);
  assert.equal(b.pct, 100); assert.equal(b.atteint, true);
  assert.equal(b.parFamille.reduce((s, f) => s + f.total, 0), 12);
  assert.deepEqual(b.parFamille.map((f) => f.famille), ['grammaire', 'phrases', 'vocabulaire', 'kanji', 'comprehension']);
  const dix = items.map((q, i) => ({ id: q.id, juste: i < 8 })), e = bilanTest(items, dix);
  assert.equal(e.pct, 67); assert.equal(e.atteint, false);
  assert.equal(bilanTest(items, items.map((q, i) => ({ id: q.id, juste: i < 9 }))).atteint, true, '9 sur 12 = 75 %');
  assert.equal(SEUIL_TEST, 70); assert.equal(pourcentage(0, 0), 0); assert.equal(minutesIndicatives(12), 15);
  assert.equal(estNote(items), false); assert.equal(estNote(items.map((q) => ({ ...q, statut: 'verifie' }))), true); assert.equal(estNote([]), false);
  assert.equal(familleDe({ source: 'autre' }), null);
});

test('catalogue réel : le test d’unité se compose depuis les items existants de la leçon 1', async () => {
  const cat = await catalogue(), l = cat.lecon(1);
  const p = [...poolComplet(l), ...poolLexique(l)], t = composerTest(p, { graine: 1 });
  assert.ok(t.items.length >= 5 && t.items.length <= NB_QUESTIONS_TEST, `taille ${t.items.length}`);
  const ids = new Set(p.map((q) => q.id));
  assert.ok(t.items.every((q) => ids.has(q.id)));
});

test('prolonger la leçon : seulement des espaces existants, selon le contenu de la leçon', async () => {
  const cat = await catalogue(), l = cat.lecon(1), liens = liensProlonger(l);
  assert.ok(liens.length >= 3);
  for (const x of liens) assert.match(x.hash, /^#\/(ecoute|atelier|lire|vocab|carte|kanji)(\/[a-z0-9]+)*$/);
  assert.ok(liens.some((x) => x.hash === `#/carte/${l.numero}`));
  const nu = liensProlonger({ numero: 9, niveau: 'N4', kanji: [], vocabulaire: [] });
  assert.deepEqual(nu.map((x) => x.hash), ['#/atelier', '#/carte/9']);
});

test('carte : avant / après dans le niveau, kanji partagés, leçon inconnue', async () => {
  const cat = await catalogue(), lecons = cat.lecons();
  const r = relationsLecon(2, lecons);
  assert.equal(r.avant?.numero, 1); assert.equal(r.apres?.numero, 3);
  assert.equal(relationsLecon(1, lecons).avant, null);
  const niveau = leconsDuNiveau(lecons, 'N4');
  assert.equal(relationsLecon(niveau.at(-1).numero, lecons).apres, null);
  for (const l of lecons.slice(0, 40)) { const x = relationsLecon(l.numero, lecons); assert.ok(x.partages.length <= 6); for (const p of x.partages) assert.notEqual(p.lecon.numero, l.numero); }
  assert.equal(relationsLecon(9999, lecons), null);
});

test('furigana selon mon niveau : anciennes valeurs booléennes conservées, kanji des leçons étudiées seulement', () => {
  assert.equal(modeFurigana(true), 'tous'); assert.equal(modeFurigana(false), 'aucun'); assert.equal(modeFurigana('niveau'), 'niveau'); assert.equal(modeFurigana(undefined), 'tous'); assert.equal(modeFurigana('n’importe quoi'), 'tous');
  assert.equal(valeurFurigana('tous'), true); assert.equal(valeurFurigana('aucun'), false); assert.equal(valeurFurigana('niveau'), 'niveau');
  assert.deepEqual(['tous', 'niveau', 'aucun'].map(attributFurigana), ['visible', 'niveau', 'masque']);
  const lecons = [{ numero: 1, kanji: [{ caractere: '日' }, { caractere: '本' }], grammaire: [], vocabulaire: [], ordreChamps: ['kanji'], champs: {}, quiz: [] }, { numero: 2, kanji: [{ caractere: '水' }], ordreChamps: ['kanji'], champs: {} }];
  assert.equal(kanjiConnus(lecons, {}).size, 0);
  const c = kanjiConnus(lecons, { 'etude.l1.kanji': { v: true } });
  assert.deepEqual([...c].sort(), ['日', '本'].sort());
  assert.equal(kanjiConnus(lecons, { 'etude.l2': { v: true } }).has('水'), true, 'leçon marquée étudiée');
  assert.equal(baseConnue('日本', c), true); assert.equal(baseConnue('日水', c), false); assert.equal(baseConnue('日', new Set()), false);
});

test('Focus : les lanternes s’allument au fil du bloc, bornées, sans total ni série', () => {
  assert.equal(NB_LANTERNES, 5);
  assert.deepEqual([0, 0.19, 0.2, 0.5, 0.99, 1, 1.5, -1, NaN].map(lanternesAllumees), [0, 0, 1, 2, 4, 5, 5, 0, 0]);
});

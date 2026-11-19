// NIV-0, lot L21-C : logique pure des leçons de kana (groupes, état, seuil [Hyp] de 90 %, items bornés aux signes déjà vus) et route #/kana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupesParcours, etatGroupe, groupeReussi, confondables, itemsDuGroupe, itemsLongueurs, sujetsDuGroupe, sujetGroupe, SEUIL_GROUPE, NB_QUESTIONS_LONGUEURS } from '../../src/core/niv0-lecon.js';
import { analyser, hashPour, entreeCourante, SANS_CATALOGUE } from '../../src/ui/app/routeur.js';

const lire = (p) => JSON.parse(readFileSync(new URL(`../../donnees/${p}`, import.meta.url), 'utf8'));
const DOC = lire('niv0/kana.json'), MOTS = lire('niv0/mots-longueurs.json');
const GROUPES = groupesParcours(DOC);

test('groupes : 86, dans l’ordre du parcours, hiragana puis katakana, 5 signes au plus', () => {
  assert.equal(GROUPES.length, 86);
  assert.equal(GROUPES[0].id, 'g01');
  const premiereKata = GROUPES.findIndex((g) => g.ecriture === 'katakana');
  assert.ok(GROUPES.slice(0, premiereKata).every((g) => g.ecriture === 'hiragana'));
  assert.ok(GROUPES.slice(premiereKata).every((g) => g.ecriture === 'katakana'));
  assert.ok(GROUPES.every((g) => g.signes.length >= 1 && g.signes.length <= 5));
});

test('état d’un groupe : non commencé, en cours (réponse au journal), terminé (préférence)', () => {
  const g = GROUPES[0];
  assert.equal(etatGroupe(g, { prefs: {}, learn: {} }), 'non-commencee');
  const k = sujetsDuGroupe(g)[0];
  assert.match(k, /^kc:niv0:item:lecture:hira:a$/);
  assert.equal(etatGroupe(g, { prefs: {}, learn: { [k]: { n: 1, ok: 0 } } }), 'en-cours');
  assert.equal(etatGroupe(g, { prefs: { [sujetGroupe('g01')]: { v: 'termine' } }, learn: {} }), 'terminee');
  assert.equal(etatGroupe(GROUPES[1], { prefs: { [sujetGroupe('g01')]: { v: 'termine' } }, learn: { [k]: { n: 3, ok: 3 } } }), 'non-commencee');
  assert.match(sujetGroupe('g86'), /^[a-z][a-z0-9._-]{0,63}$/);
});

test('seuil [Hyp] : 90 % de réussite', () => {
  assert.equal(SEUIL_GROUPE, 0.9);
  assert.equal(groupeReussi(9, 10), true);
  assert.equal(groupeReussi(8, 10), false);
  assert.equal(groupeReussi(6, 6), true);
  assert.equal(groupeReussi(5, 6), false);
  assert.equal(groupeReussi(0, 0), false);
});

test('signes proches signalés, sans le signe lui-même', () => {
  const a = DOC.entrees.find((e) => e.caractere === 'あ'), shi = DOC.entrees.find((e) => e.caractere === 'シ');
  assert.ok(confondables(a).includes('お'));
  assert.ok(!confondables(a).includes('あ'));
  assert.ok(confondables(shi).includes('ツ'));
  assert.ok(confondables(shi).every((c) => /[゠-ヿ]/.test(c)));
});

test('items d’un groupe : deux sens, hors-niveau, clé unique, distracteurs limités aux signes déjà vus', () => {
  const parId = new Map(DOC.entrees.map((e) => [e.id, e]));
  let total = 0;
  for (const g of GROUPES) {
    const items = itemsDuGroupe(DOC, g, 'graine');
    const attendus = g.signes.filter((s) => s.romanisation).length + g.signes.filter((s) => s.romanisation && !s.secondaire).length;
    assert.equal(items.length, attendus, g.id);
    total += items.length;
    const vus = new Set(DOC.entrees.filter((e) => e.ecriture === g.ecriture && e.ordre <= g.ordreMax && e.parcours !== false).flatMap((e) => [e.caractere, e.romanisation]));
    for (const it of items) {
      assert.equal(it.statut, 'hors-niveau'); assert.equal(it.niveau, null);
      assert.ok(it.options.length >= 2 && it.options.length <= 4);
      assert.equal(new Set(it.options).size, it.options.length);
      assert.ok(Number.isInteger(it.reponse) && it.reponse >= 0 && it.reponse < it.options.length);
      for (const o of it.options) assert.ok(vus.has(o), `${g.id} : « ${o} » pas encore vu`);
      assert.ok(it.explication.length > 0);
    }
    assert.deepEqual(items.map((i) => i.id), itemsDuGroupe(DOC, g, 'graine').map((i) => i.id), 'déterministe');
  }
  assert.equal(total, 410);
  assert.ok(parId.size > 0);
});

test('groupes de petits signes : aucune question isolée', () => {
  for (const id of ['g29', 'g41', 'g85']) assert.deepEqual(itemsDuGroupe(DOC, GROUPES.find((g) => g.id === id), 'x'), []);
});

test('premier groupe : 3 signes, 3 options au plus (pas assez de signes vus pour 4)', () => {
  const items = itemsDuGroupe(DOC, GROUPES[0], 'x');
  assert.equal(items.length, 6);
  assert.ok(items.every((i) => i.options.length === 3));
});

test('paires minimales : 8 questions, bonne réponse dans les options', () => {
  const items = itemsLongueurs(MOTS, 'graine');
  assert.equal(items.length, NB_QUESTIONS_LONGUEURS);
  assert.equal(new Set(items.map((i) => i.id)).size, 8);
  for (const it of items) { assert.equal(it.statut, 'hors-niveau'); assert.equal(it.options.length, 4); assert.ok(it.options[it.reponse]); }
  assert.notDeepEqual(items.map((i) => i.id), itemsLongueurs(MOTS, 'autre').map((i) => i.id));
});

test('route #/kana : liste, groupe, longueurs ; sans catalogue ; adresses invalides introuvables', () => {
  assert.deepEqual(analyser('#/kana'), { vue: 'kana' });
  assert.deepEqual(analyser('#/kana/g01'), { vue: 'kana', groupe: 'g01' });
  assert.deepEqual(analyser('#/kana/longueurs/'), { vue: 'kana', groupe: 'longueurs' });
  for (const h of ['#/kana/g1', '#/kana/xyz', '#/kana/g01/x', '#/kana/G01']) assert.equal(analyser(h).vue, 'introuvable', h);
  assert.equal(hashPour('kana'), '#/kana');
  assert.equal(hashPour('kana', 'g12'), '#/kana/g12');
  assert.equal(entreeCourante({ vue: 'kana', groupe: 'g01' }), 'kana');
  assert.ok(SANS_CATALOGUE.includes('kana'));
});

// Dictée de l'espace Écoute : lecture en kana, tolérance, comparaison caractère par caractère, dictée à trous.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lectureKana, comparerDictee, dicteeATrous, verifierTrous, dicteePossible, jetons } from '../../src/ui/app/espaces/ecoute/dictee.js';
import { dureeRepetition } from '../../src/ui/app/espaces/ecoute/ecoutes.js';

const T = '毎朝{まいあさ}何時{なんじ}に起{お}きますか。';

test('lecture en kana tirée des furigana, complète ou non', () => {
  assert.deepEqual(lectureKana(T), { kana: 'まいあさなんじにおきますか。', complet: true, texte: '毎朝何時に起きますか。' });
  assert.equal(lectureKana('学校へ行きます').complet, false);
});
test('saisie exacte ou tolérée : espaces, ponctuation, katakana, tiret long, を/お', () => {
  assert.equal(comparerDictee(T, 'まいあさ なんじに おきますか').juste, true);
  assert.equal(comparerDictee(T, 'マイアサナンジニオキマスカ？').juste, true);
  assert.equal(comparerDictee('お茶{ちゃ}を飲{の}みます', 'おちゃおのみます').juste, true);
  assert.equal(comparerDictee('コーヒー', 'こおひい').juste, true);
});
test('saisie avec les kanji acceptée (comparée au texte d’origine)', () => {
  const r = comparerDictee(T, '毎朝何時に起きますか');
  assert.equal(r.juste, true);
  assert.equal(r.reference, 'texte');
});
test('erreurs : faux, manquant, en trop, sans tolérance sur les sons', () => {
  const faux = comparerDictee('五時半{ごじはん}です', 'ごしはんです');
  assert.equal(faux.juste, false);
  assert.deepEqual(faux.segments.filter((s) => s.etat !== 'ok'), [{ c: 'じ', etat: 'faux', saisi: 'し' }]);
  assert.equal(faux.presque, true);
  const manque = comparerDictee('五時半{ごじはん}です', 'ごじはんす');
  assert.ok(manque.segments.some((s) => s.etat === 'manque' && s.c === 'で'));
  const trop = comparerDictee('五時半{ごじはん}です', 'ごじはんですよ');
  assert.ok(trop.segments.some((s) => s.etat === 'en-trop' && s.c === 'よ'));
  assert.ok(faux.taux > 0.8 && faux.taux < 1);
});
test('saisie vide : pas de verdict', () => {
  const r = comparerDictee(T, '  、。 ');
  assert.equal(r.vide, true);
  assert.equal(r.juste, false);
});
test('dictée possible seulement si la lecture est complète et de longueur raisonnable', () => {
  assert.equal(dicteePossible(T), true);
  assert.equal(dicteePossible('学校へ行きます'), false);
  assert.equal(dicteePossible('はい。'), false);
});
test('dictée à trous : premier et dernier mots à kanji, vérification tolérante', () => {
  const t = dicteeATrous(T);
  assert.equal(t.trous.length, 2);
  assert.deepEqual(t.trous.map((x) => x.lecture), ['まいあさ', 'お']);
  const v = verifierTrous(t.trous, ['マイアサ', 'ほ']);
  assert.deepEqual(v.ok, [true, false]);
  assert.equal(v.juste, false);
  assert.equal(verifierTrous(t.trous, ['まいあさ', '起']).juste, true);
  assert.equal(dicteeATrous('はい、そうです。'), null);
  assert.equal(jetons('あ ー').length, 2);
});
test('durée de répétition : plancher et facteur', () => {
  assert.equal(dureeRepetition('はい。'), 2000);
  assert.ok(dureeRepetition(T, 1.6) > dureeRepetition(T, 1));
});

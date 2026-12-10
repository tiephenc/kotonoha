// Lectures on et kun tirées du contenu des paquets Anki (formats réels : « La grande épopée » N5 à N1, Core 2k/6k).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lecturesDepuisAnki, fusionnerLectures } from '../../src/core/fiches/lectures-anki.js';

const CORPUS = new Map([
  ['行', { on: 'コウ・ギョウ', kun: 'い-く' }], ['触', { on: 'ショク', kun: 'さわ-る' }], ['心', { on: 'シン', kun: 'こころ' }],
  ['月', { on: 'ゲツ・ガツ', kun: 'つき' }], ['一', { on: 'イチ', kun: 'ひと-つ' }], ['人', { on: 'ジン・ニン', kun: 'ひと' }],
  ['密', { on: 'ミツ', kun: '—' }], ['伝', { on: 'デン', kun: 'つた-える' }], ['書', { on: 'ショ', kun: 'か-く' }],
]);
const connu = (c) => CORPUS.get(c) ?? null;
const lire = (notes) => lecturesDepuisAnki(notes, connu);

test('katakana : lecture on d’un mot d’un seul kanji ; okurigana : lecture kun', () => {
  const m = lire([['Distribuer / Livrer', '配る (くばる / ハイ)', 'Une jarre de saké…'], ['Maison / Famille', '家 (いえ / カ)', '…']]);
  assert.deepEqual(m.get('配'), { on: ['ハイ'], kun: ['くば-る'] });
  assert.deepEqual(m.get('家'), { on: ['カ'], kun: ['いえ'] });
});

test('point de l’auteur comme marque d’okurigana ; suffixe スル retiré d’une lecture on', () => {
  const m = lire([['Revenir', '戻 (もど・る / レイ)', ''], ['Détruire', '滅 (メツスル)', '']]);
  assert.deepEqual(m.get('戻'), { on: ['レイ'], kun: ['もど-る'] });
  assert.deepEqual(m.get('滅'), { on: ['メツ'], kun: [] });
});

test('mot composé : le kanji inconnu prend la lecture restante, de même nature que ses voisins', () => {
  const m = lire([['Acte courageux', '勇敢な行為 (こうい)', ''], ['Enfreindre la loi', '法に抵触する (ていしょく)', '']]);
  assert.deepEqual(m.get('為'), { on: ['イ'], kun: [] });
  assert.deepEqual(m.get('抵'), { on: ['テイ'], kun: [] });
  assert.equal(m.has('法'), false, 'un kanji que la lecture ne couvre pas n’apprend rien');
  assert.equal(m.has('勇'), false);
});

test('okurigana d’un verbe dans une phrase : 抑える ; une forme conjuguée ne garde que le radical', () => {
  const m = lire([['Contenir sa colère', '怒りを抑える (おさえる)', ''], ['Gronder', '叱っている (しかっている)', '']]);
  assert.deepEqual(m.get('抑'), { on: [], kun: ['おさ-える'] });
  assert.deepEqual(m.get('叱'), { on: [], kun: ['しか'] });
  assert.equal(m.has('怒'), false);
});

test('furigana d’Anki (Core) : 一[ひと]つ, 会[あ]う ; un chiffre devant le kanji n’est pas lu', () => {
  const m = lire([['一つ', '一[ひと]つ', 'ひとつ'], ['会う', '会[あ]う', 'あう'], ['15分', '15分[じゅうごふん]', '']]);
  assert.deepEqual(m.get('一')?.kun, ['ひと-つ']);
  assert.deepEqual(m.get('会'), { on: [], kun: ['あ-う'] });
  assert.equal(m.has('分'), false);
});

test('deux mots séparés par « ・ » : lectures appariées une à une', () => {
  const m = lire([['Tomes', '上巻・下巻 (じょうかん・げかん)', '']]);
  assert.equal(m.get('下')?.on.includes('ジョウ') ?? false, false);
});

test('garde-fous : sonorisation d’un composé, forme impossible d’une lecture on, verbe sino-japonais', () => {
  const m = lire([['Pigeon voyageur', '伝書鳩 (でんしょばと)', ''], ['Ordonner', '命じる (めいじる)', '']]);
  assert.equal(m.has('鳩'), false, 'ばと : sonorisation de はと, jamais une lecture de base');
  assert.deepEqual(m.get('命'), { on: ['メイ'], kun: [] });
});

test('une lecture on redite en hiragana n’est pas une lecture kun ; une seule kana tirée d’un composé est écartée', () => {
  const m = lire([['Lune', '月 (つき / げつ)', ''], ['Une personne', '一人 (ひとり)', '']]);
  assert.equal(m.get('月')?.kun.includes('げつ') ?? false, false);
  assert.equal(m.get('人')?.kun.includes('り') ?? false, false);
});

test('fusion : corpus d’abord, puis paquets ; pas de doublon, radical seul effacé par la forme à okurigana ; « — » ignoré', () => {
  assert.deepEqual(fusionnerLectures({ on: 'ゴ', kun: 'かた-る' }, { on: ['ゴ', 'ギョ'], kun: ['かた', 'かた-らう'] }), { on: ['ゴ', 'ギョ'], kun: ['かた-る', 'かた-らう'] });
  assert.deepEqual(fusionnerLectures({ on: 'ミツ', kun: '—' }, { on: [], kun: ['ひそ-か'] }), { on: ['ミツ'], kun: ['ひそ-か'] });
  assert.deepEqual(fusionnerLectures(null, { on: ['ハイ'], kun: ['くば', 'くば-る'] }), { on: ['ハイ'], kun: ['くば-る'] });
  assert.deepEqual(fusionnerLectures(null, null), { on: [], kun: [] });
});

test('déterministe : mêmes notes, même résultat', () => {
  const n = [['a', '配る (くばる / ハイ)'], ['b', '行為 (こうい)']];
  assert.deepEqual([...lire(n)], [...lire(n)]);
});

// Fiches natives : règles de correspondance exactes (aucune fiche ne repose sur une ressemblance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masquerKanji, MASQUE, unitesDePhrase, occurrencesDuMot, contientLeMot, motAvecLecture, phrases, nuancesEtRestrictions, sansFurigana } from '../../src/core/fiches/correspondance.js';

test('unitesDePhrase : groupes de furigana, caractères isolés, phrases mal formées', () => {
  assert.deepEqual(unitesDePhrase('食{た}べる'), [{ t: '食', r: 'た' }, { t: 'べ', r: 'べ' }, { t: 'る', r: 'る' }]);
  assert.deepEqual(unitesDePhrase('毎日{まいにち}'), [{ t: '毎日', r: 'まいにち' }]);
  assert.deepEqual(unitesDePhrase('水'), [{ t: '水', r: null }]);
  for (const mal of ['a}', '{か}', '書{か', '書{か{き}}', '書{KA}']) assert.equal(unitesDePhrase(mal), null, mal);
});

test('occurrencesDuMot : écriture exacte ET lecture exacte ET groupes de furigana respectés', () => {
  assert.equal(contientLeMot('起きる', 'おきる', '明日{あした}は六時{ろくじ}に起{お}きる。'), true);
  // 日 n'est pas dans 毎日 : le groupe 毎日{まいにち} ne se coupe pas
  assert.equal(contientLeMot('日', 'ひ', '毎日{まいにち}走{はし}る。'), false);
  // même écriture, autre lecture : refusé
  assert.equal(contientLeMot('日', 'にち', '今日{きょう}は日{ひ}が長{なが}い。'), false);
  assert.equal(contientLeMot('日', 'ひ', '今日{きょう}は日{ひ}が長{なが}い。'), true);
  // 学生 dans 大学生{だいがくせい} : refusé (groupe unique)
  assert.equal(contientLeMot('学生', 'がくせい', '大学生{だいがくせい}です。'), false);
  // forme conjuguée : l'écriture du dictionnaire n'est pas dans la phrase
  assert.equal(contientLeMot('起きる', 'おきる', '六時{ろくじ}に起{お}きます。'), false);
  // mot en kana seul : jamais reconnu
  assert.equal(contientLeMot('きれい', 'きれい', 'きれいです。'), false);
  // kanji sans furigana dans la phrase : lecture inconnue, refusé
  assert.equal(contientLeMot('水', 'みず', '水を飲む。'), false);
  assert.equal(occurrencesDuMot('水', 'みず', '水{みず}と水{みず}。'), 2);
  assert.equal(occurrencesDuMot('水', 'みず', 'phrase { mal formée'), 0);
});

test('motAvecLecture : lecture complète d’un mot du champ « vocabulaire » des kanji', () => {
  assert.deepEqual(motAvecLecture('起{お}きる'), { ecriture: '起きる', lecture: 'おきる' });
  assert.deepEqual(motAvecLecture('閉店{へいてん}'), { ecriture: '閉店', lecture: 'へいてん' });
  assert.equal(motAvecLecture('閉店'), null, 'un kanji sans lecture : pas de lecture devinée');
});

test('phrases : coupe sans casser les citations ; le texte est conservé', () => {
  const t = 'Première phrase. On dit 「A. B」 et non « C. D ». Troisième ?';
  assert.deepEqual(phrases(t), ['Première phrase.', 'On dit 「A. B」 et non « C. D ».', 'Troisième ?']);
  assert.deepEqual(phrases(''), []);
});

test('nuancesEtRestrictions : citations exactes, marqueurs explicites seulement', () => {
  const e = 'Sert à lier. Ne s’emploie pas avec un nom. Contrairement à 「A」, il est neutre. Opposition simple, sans nuance de déception. Le locuteur ne peut pas, à cause de sa situation.';
  const r = nuancesEtRestrictions(e);
  assert.deepEqual(r.restrictions, ['Ne s’emploie pas avec un nom.']);
  assert.deepEqual(r.nuances, ['Contrairement à 「A」, il est neutre.']);
  for (const s of [...r.restrictions, ...r.nuances]) assert.ok(e.includes(s), 'citation exacte de l’explication');
  assert.deepEqual(nuancesEtRestrictions('Une phrase neutre.'), { nuances: [], restrictions: [], registres: [] });
  assert.deepEqual(nuancesEtRestrictions('Forme courte : 食べれる est à éviter à l’écrit.').registres, ['Forme courte : 食べれる est à éviter à l’écrit.']);
  assert.equal(sansFurigana('食{た}べる'), '食べる');
});

test('masquerKanji : masque non numérique ; refus si ambigu, numérique ou trop court', () => {
  assert.equal(MASQUE, '＿');
  assert.equal(masquerKanji('起きる', 'おきる', '起', []), '＿きる');
  assert.equal(masquerKanji('二階', 'にかい', '階', []), null, 'partie visible numérique');
  assert.equal(masquerKanji('食', 'しょく', '食', []), null, 'un seul caractère');
  // un autre mot connu, même lecture, qui ne diffère que là où est le kanji visé : fiche ambiguë
  assert.equal(masquerKanji('学校', 'がっこう', '校', [{ ecriture: '学校', lecture: 'がっこう' }, { ecriture: '学行', lecture: 'がっこう' }]), null);
  assert.equal(masquerKanji('学校', 'がっこう', '校', [{ ecriture: '学校', lecture: 'がっこう' }, { ecriture: '学校', lecture: 'がっこ' }]), '学＿');
});

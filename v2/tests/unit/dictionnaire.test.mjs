// Dictionnaire de lecture : priorité des sources, dé-flexion, découpage qui respecte les furigana, données réelles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { construireDico, decouper, deflechir, chercher, entreesAnki, EMPREINTE_JMV, EMPREINTE_JMDICT } from '../../src/core/dictionnaire.js';

const lire = (f) => readFileSync(new URL(`../../donnees/${f.includes('/') ? f : `catalogue-v1/${f}`}`, import.meta.url), 'utf8');

test('dé-flexion : formes polies, passées, négatives, en て, adjectifs', () => {
  for (const [lu, base] of [['帰ります', '帰る'], ['帰りませんでした', '帰る'], ['食べています', '食べる'], ['読んだ', '読む'], ['書いて', '書く'],
    ['言わない', '言う'], ['多かった', '多い'], ['早く', '早い'], ['勉強します', '勉強する'], ['行った', '行く'], ['きれいな', 'きれい']]) {
    assert.ok(deflechir(lu).includes(base), `${lu} -> ${base}`);
  }
});

test('le vocabulaire des leçons (français) passe avant JMdict ; kanji isolé en dernier recours ; fiches Anki', () => {
  const jmv = { notes: [['j1', '', 0, 'jm', 1, 1, 0, '帰る', '', 'かえる', 'to return home', '', 'Verb']] };
  const d = construireDico([{ mot: '帰る', lecture: 'かえる', sens: 'rentrer', lecon: '3' }], jmv,
    { kanji: [{ caractere: '夜', sens: 'nuit', on: 'ヤ', kun: 'よる', lecon: '1' }], anki: entreesAnki([{ champs: ['<b>仕事</b>', 'しごと', 'travail'] }, { champs: ['phrase sans japonais', 'x'] }], (s) => s.replace(/<[^>]*>/g, '')) });
  const r = chercher(d, '帰りました');
  assert.equal(r.base, '帰る');
  assert.deepEqual(r.entrees.map((e) => e.langue), ['fr', 'en']);
  assert.equal(r.entrees[0].source, 'leçon 3');
  assert.equal(chercher(d, '夜').entrees[0].kanji, true);
  assert.equal(chercher(d, '仕事').entrees[0].sens, 'travail');
});

test('découpage : plus longue correspondance, sans couper un mot à furigana, particules isolées non proposées', () => {
  const d = construireDico([{ mot: '毎朝', sens: 'chaque matin' }, { mot: '毎', sens: 'chaque' }, { mot: '起きる', sens: 'se lever' }, { mot: 'は', sens: 'particule' }]);
  const j = decouper(d, 'わたしは毎朝{まいあさ}六時{ろくじ}に起{お}きます。');
  const mots = j.filter((x) => x.entrees).map((x) => [x.brut, x.base]);
  assert.deepEqual(mots, [['毎朝', '毎朝'], ['起きます', '起きる']]);
  assert.equal(j.map((x) => x.texte).join(''), 'わたしは毎朝{まいあさ}六時{ろくじ}に起{お}きます。'); // rien de perdu, furigana conservés
  // un groupe à furigana n'est jamais coupé : 毎 seul n'est pas retenu dans 毎朝{まいあさ}
  const d2 = construireDico([{ mot: '毎', sens: 'chaque' }]);
  assert.equal(decouper(d2, '毎朝{まいあさ}').filter((x) => x.entrees).length, 0);
});

test('données réelles : empreintes des deux sources JMdict, textes de lecture (V1, N5, N1) découpés sans perte, kanji couverts', () => {
  const brut = lire('v1-jmv.json'), commun = lire('dictionnaire/jmdict-commun.json');
  assert.equal(createHash('sha256').update(brut).digest('hex'), EMPREINTE_JMV);
  assert.equal(createHash('sha256').update(commun).digest('hex'), EMPREINTE_JMDICT);
  const supp = ['catalogue-n5/n5.json', 'catalogue-n1/n1.json'].map((f) => JSON.parse(lire(f)));
  const voc = [JSON.parse(lire('v1-vocabulaire.json')), ...supp.map((x) => x.vocabulaire)].flat().map((x) => ({ mot: x.valeur[0], lecture: x.valeur[1], sens: x.valeur[2] }));
  const kanji = [JSON.parse(lire('v1-kanji.json')), ...supp.map((x) => x.kanji)].flat().map((x) => ({ caractere: x.valeur[0], sens: x.valeur[1] }));
  const d = construireDico(voc, JSON.parse(brut).valeur, { kanji, jmdict: JSON.parse(commun) });
  let reconnus = 0, total = 0;
  for (const l of [JSON.parse(lire('v1-lectures.json')), ...supp.map((x) => x.lectures)].flat()) for (const p of l.valeur.paras) {
    const j = decouper(d, p);
    assert.equal(j.map((x) => x.texte).join(''), p);
    for (const x of j) { total += [...x.brut].filter((c) => /[㐀-鿿]/u.test(c)).length; if (x.entrees) reconnus += [...x.brut].filter((c) => /[㐀-鿿]/u.test(c)).length; }
  }
  console.log(`kanji couverts : ${reconnus} / ${total}`);
  assert.ok(reconnus / total > 0.9, `kanji couverts : ${reconnus} / ${total}`);
});

// Espace Lire : logique pure (validation des textes personnels, statistiques, mots retenus, recherche, adresses).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validerTexte, statistiques, phraseContenant, donneesMot, motsRetenus, dejaRetenu, chercherTextes, docDeSegment, segmentDeDoc, dateFr, dateValide, urlSure, TEXTE_MAX } from '../../src/ui/app/espaces/lire/logique.js';

test('validerTexte : titre et texte japonais obligatoires, messages par champ', () => {
  const v = validerTexte({ titre: '', texte: 'hello' });
  assert.equal(v.ok, false);
  assert.ok(v.erreurs.titre); assert.match(v.erreurs.texte, /japonais/);
  assert.equal(validerTexte({ titre: 'a', texte: '' }).erreurs.texte.includes('Collez'), true);
});
test('validerTexte : accepte un texte japonais, nettoie les espaces, refuse adresse et date invalides', () => {
  const v = validerTexte({ titre: '  公園   の一日 ', source: ' journal ', texte: '今日は公園へ行きました。', date: '2026-02-30', url: 'ftp://x' });
  assert.equal(v.ok, false); assert.ok(v.erreurs.date); assert.ok(v.erreurs.url);
  const ok = validerTexte({ titre: '  公園   の一日 ', source: ' journal ', texte: '今日は公園へ行きました。', date: '2026-03-01', url: 'https://exemple.org/a' });
  assert.equal(ok.ok, true); assert.equal(ok.data.titre, '公園 の一日'); assert.equal(ok.data.source, 'journal');
});
test('validerTexte : texte trop long refusé', () => {
  assert.ok(validerTexte({ titre: 'a', texte: '日'.repeat(TEXTE_MAX + 1) }).erreurs.texte);
});
test('urlSure, dateValide, dateFr', () => {
  assert.ok(!urlSure('javascript:alert(1)')); assert.equal(urlSure('https://exemple.org/a'), 'https://exemple.org/a');
  assert.ok(!dateValide('2026-02-29')); assert.ok(dateValide('2028-02-29'));
  assert.equal(dateFr('2026-03-01'), '01/03/2026'); assert.equal(dateFr('nimporte'), '');
});
test('statistiques : chiffres de lecture sans estimation de niveau', () => {
  const s = statistiques('日本語を勉強します。\n\n今日は雨です。');
  assert.equal(s.paragraphes, 2); assert.ok(s.caracteres > 10); assert.ok(s.tauxKanji > 0 && s.tauxKanji < 1);
  assert.equal(statistiques('').caracteres, 0);
});
test('phraseContenant : la phrase qui contient la forme, sans furigana', () => {
  assert.equal(phraseContenant('朝{あさ}起きた。公園へ行く。', '公園'), '公園へ行く。');
  assert.equal(phraseContenant('abc', 'z'), 'abc');
});
test('mots retenus : document note de genre mot, doublon détecté par mot et lecture', () => {
  const d = donneesMot({ mot: '公園', lecture: 'こうえん', sens: 'parc', langue: 'fr', source: { sorte: 'texte', ref: 'abc', titre: 'Mon texte' }, phrase: '公園へ行く。' });
  assert.equal(d.genre, 'mot'); assert.equal(d.texte, 'こうえん · parc');
  const notes = [{ data: d }, { data: { genre: 'observation-lecture' } }];
  assert.equal(motsRetenus(notes).length, 1);
  assert.equal(dejaRetenu(notes, '公園', 'こうえん'), true); assert.equal(dejaRetenu(notes, '公園', 'x'), false);
});
test('chercherTextes : par titre, source ou contenu', () => {
  const docs = [{ id: 'a', t: 2, data: { titre: '公園の一日', source: 'Journal', texte: '雨' } }, { id: 'b', t: 1, data: { titre: '駅', source: 'Blog', texte: '電車' } }];
  assert.equal(chercherTextes(docs, '電車').length, 1); assert.equal(chercherTextes(docs, 'journal').length, 1); assert.equal(chercherTextes(docs, '').length, 2);
});
test('adresses : segments de document sûrs', () => {
  assert.equal(docDeSegment('abc-1'), 'ku:doc:abc-1'); assert.equal(docDeSegment('../x'), null); assert.equal(segmentDeDoc('ku:doc:abc'), 'abc');
});

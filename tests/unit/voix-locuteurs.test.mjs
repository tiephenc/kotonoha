// Une voix par locuteur : la femme (F, F2) a une voix de femme, l'homme (M, M2) une voix d'homme ; avec une seule voix
// installée, la femme est plus aiguë que l'homme, quelle que soit la place du locuteur dans le dialogue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genreVoix, genreLocuteur, voixLocuteur } from '../../src/ui/app/voix.js';

const HARUKA = { name: 'Microsoft Haruka - Japanese (Japan)', lang: 'ja-JP' }, ICHIRO = { name: 'Microsoft Ichiro - Japanese (Japan)', lang: 'ja-JP' };
const GOOGLE = { name: 'Google 日本語', lang: 'ja-JP' }, INCONNUE = { name: 'Voix de test', lang: 'ja-JP' }, OTOYA = { name: 'Otoya', lang: 'ja-JP' };

test('genre des voix et des locuteurs', () => {
  assert.equal(genreVoix(HARUKA), 'f'); assert.equal(genreVoix(ICHIRO), 'm'); assert.equal(genreVoix(GOOGLE), 'f');
  assert.equal(genreVoix(OTOYA), 'm'); assert.equal(genreVoix(INCONNUE), null); assert.equal(genreVoix({ name: 'Kyoko (Female)' }), 'f');
  for (const l of ['F', 'F2', 'Femme']) assert.equal(genreLocuteur(l), 'f');
  for (const l of ['M', 'M2', 'Homme']) assert.equal(genreLocuteur(l), 'm');
  assert.equal(genreLocuteur('店員'), null);
});

test('deux voix installées : chacun la sienne, quelle que soit la voix choisie', () => {
  for (const defaut of [HARUKA, ICHIRO]) {
    assert.equal(voixLocuteur('F', [HARUKA, ICHIRO], defaut).voix, HARUKA);
    assert.equal(voixLocuteur('M', [HARUKA, ICHIRO], defaut).voix, ICHIRO);
  }
  const f1 = voixLocuteur('F', [HARUKA, ICHIRO], HARUKA), f2 = voixLocuteur('F2', [HARUKA, ICHIRO], HARUKA);
  assert.notEqual(f1.hauteur, f2.hauteur, 'deux femmes : deux hauteurs');
});

test('une seule voix : la femme plus aiguë que l’homme, et une voix d’homme tirée vers l’aigu pour la femme', () => {
  for (const v of [INCONNUE, HARUKA, ICHIRO]) {
    const f = voixLocuteur('F', [v], v), m = voixLocuteur('M', [v], v);
    assert.ok(f.hauteur > m.hauteur, v.name);
    assert.ok(f.hauteur >= 1 && m.hauteur <= 1, v.name);
    assert.equal(f.voix, v);
  }
  assert.ok(voixLocuteur('F', [ICHIRO], ICHIRO).hauteur > 1.3);
});

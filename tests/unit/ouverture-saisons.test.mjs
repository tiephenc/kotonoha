// Ouverture animée : choix de la saison (palette du site, sinon date) et hasard déterministe des particules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAISONS, saisonOuverture, hasard, entreeLettre } from '../../src/ui/app/ouverture-saisons.js';

const html = (saison) => ({ dataset: saison ? { saison } : {} });

test('la saison de la palette du site prime ; sans palette (« classique »), celle de la date', () => {
  for (const s of SAISONS) assert.equal(saisonOuverture(html(s), 1), s);
  const attendu = ['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'ete', 'ete', 'ete', 'automne', 'automne', 'automne', 'hiver'];
  attendu.forEach((s, i) => assert.equal(saisonOuverture(html(null), i + 1), s, `mois ${i + 1}`));
  assert.equal(saisonOuverture(html('inconnue'), 7), 'ete');
});

test('hasard déterministe, dans [0, 1[', () => {
  const a = hasard(11), b = hasard(11);
  for (let i = 0; i < 200; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); }
});

test('chaque saison a sa propre entrée des lettres', () => {
  const formes = SAISONS.map((s) => JSON.stringify(entreeLettre(s, 0)[0]));
  assert.equal(new Set(formes).size, SAISONS.length);
  for (const s of SAISONS) { const [images, duree] = entreeLettre(s, 3); assert.equal(images.at(-1).opacity, 1); assert.ok(duree > 0 && duree < 1); }
});

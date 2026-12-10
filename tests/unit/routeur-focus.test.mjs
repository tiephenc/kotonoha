// Route #/focus (PH-4, navigation Focus) : analyse, adresse, entrée de navigation, indépendance du catalogue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyser, hashPour, entreeCourante, SANS_CATALOGUE } from '../../src/ui/app/routeur.js';
import { VUE_FOCUS } from '../../src/ui/focus.js';

test('#/focus est reconnue (avec ou sans barre finale), pas ses variantes', () => {
  assert.deepEqual(analyser('#/focus'), { vue: 'focus' });
  assert.deepEqual(analyser('#/focus/'), { vue: 'focus' });
  assert.equal(analyser('#/focus/2').vue, 'introuvable');
  assert.equal(analyser('#/focus-x').vue, 'introuvable');
});
test('la route déclarée par le module Focus est celle du routeur', () => {
  assert.equal(hashPour('focus'), VUE_FOCUS.route);
  assert.equal(analyser(VUE_FOCUS.route).vue, 'focus');
});
test('l’entrée de navigation courante est « focus » et la vue ne dépend pas du catalogue', () => {
  assert.equal(entreeCourante(analyser('#/focus')), 'focus');
  assert.ok(SANS_CATALOGUE.includes('focus'));
});

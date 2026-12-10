// La radio de la maison : chaque style a son rythme (dans la mesure, des instruments connus), et la musique choisie selon le
// lieu et le moment est toujours un disque qui existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rythme, STYLES, musiquePour } from '../../src/ui/app/espaces/maison/rythmes.js';
import { DISQUES } from '../../src/ui/app/espaces/maison/radio.js';
import { PIECES } from '../../src/ui/app/espaces/maison/catalogue.js';

const INSTRUMENTS = new Set(['kick', 'caisse', 'hat', 'ouvert', 'crash', 'ride', 'tom', 'rim', 'clap', 'taiko', 'shime', 'kane']);

test('rythmes : coups dans la mesure, instruments connus, un temps fort par style', () => {
  for (const style of STYLES) for (let m = 0; m < 8; m++) {
    for (const c of rythme(m, style)) {
      assert.ok(Number.isInteger(c.pas) && c.pas >= 0 && c.pas < 16, `${style} : pas ${c.pas}`);
      assert.ok(INSTRUMENTS.has(c.inst), `${style} : ${c.inst}`);
      assert.ok(c.vel > 0 && c.vel <= 1);
    }
  }
  assert.ok(rythme(0, 'rock').some((c) => c.inst === 'caisse' && c.pas === 4));
  assert.deepEqual(rythme(0, 'reggae').filter((c) => c.inst === 'kick').map((c) => c.pas), [8], 'one drop : la grosse caisse sur le troisième temps seulement');
  assert.deepEqual(rythme(1, 'pop').filter((c) => c.inst === 'kick').map((c) => c.pas), [0, 4, 8, 12]);
  assert.ok(rythme(0, 'matsuri').some((c) => c.inst === 'taiko'));
  for (const m of [0, 1, 3]) assert.deepEqual(rythme(m, 'techno').filter((c) => c.inst === 'kick').map((c) => c.pas), [0, 4, 8, 12], 'techno : quatre temps');
  assert.equal(DISQUES.club.style, 'techno'); assert.ok(DISQUES.club.tempo >= 125, 'la boîte de nuit joue de la techno');
  assert.deepEqual(rythme(1, 'sanctuaire'), [], 'le taiko du sanctuaire bat une mesure sur deux');
  assert.deepEqual(rythme(0, 'prelude'), []);
});

test('chaque style de la radio a au moins un disque ; la musique d’un lieu existe toujours', () => {
  const styles = new Set(Object.values(DISQUES).map((d) => d.style));
  for (const s of STYLES) assert.ok(styles.has(s), s);
  for (const p of PIECES) for (const moment of ['matin', 'jour', 'soir', 'nuit']) for (const saison of ['printemps', 'ete', 'automne', 'hiver']) {
    assert.ok(DISQUES[musiquePour(p.id, moment, saison)], `${p.id} ${moment} ${saison}`);
  }
  assert.equal(musiquePour('foret', 'nuit'), 'sanctuaire');
  assert.equal(musiquePour('club', 'jour'), 'club');
});

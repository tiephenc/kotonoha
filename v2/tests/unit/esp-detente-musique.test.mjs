// Salle lofi : logique musicale pure, normalisation des compositions, mélangeur d'ambiances et minuterie (sans navigateur).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliser, exemple, vierge, basculer, fusionner, notesDuPas, nbNotes, midiDuDegre, GAMMES, PAS, TEMPO, SCENES } from '../../src/ui/app/espaces/detente/musique.js';
import { creerMelangeur, creerMinuterie, AMBIANCES } from '../../src/ui/app/espaces/detente/ambiances.js';

test('gammes : cinq degrés, tonique ré, octave après le cinquième degré', () => {
  for (const g of Object.values(GAMMES)) assert.equal(g.iv.length, 5);
  assert.equal(midiDuDegre('yo', 57, 0) % 12, 2);
  assert.equal(midiDuDegre('yo', 57, 5), midiDuDegre('yo', 57, 0) + 12);
  assert.ok(midiDuDegre('in', 69, 4) > midiDuDegre('in', 69, 0));
});
test('normaliser : valeurs hostiles ramenées à des valeurs sûres, jamais d’exception', () => {
  for (const x of [null, undefined, 3, 'x', [], { pistes: 4 }]) { const c = normaliser(x); assert.equal(c.v, 1); assert.equal(c.pistes.koto.length, 6); assert.ok(c.pistes.koto.every((s) => /^[01]{16}$/.test(s))); }
  const c = normaliser({ nom: '  a\u0000\n b  '.repeat(40), tempo: 9999, swing: -3, gamme: 'zzz', scene: '<x>', pistes: { koto: ['1x1', 7, null], flute: 'non' }, volumes: { koto: 5, flute: 'a' } });
  assert.ok(c.nom.length <= 60 && !/[\u0000-\u001f]/.test(c.nom));
  assert.equal(c.tempo, TEMPO.max); assert.equal(c.swing, 0); assert.equal(c.gamme, 'yo'); assert.equal(c.scene, 'soir');
  assert.equal(c.pistes.koto[0], '101' + '0'.repeat(13)); assert.equal(c.volumes.koto, 1); assert.equal(c.volumes.flute, 0.6);
  assert.deepEqual(normaliser(normaliser(c)), normaliser(c));
});
test('exemples : une boucle par pièce, non vide, jouable', () => {
  for (const s of Object.keys(SCENES)) { const c = exemple(s); assert.equal(c.scene, s); assert.ok(nbNotes(c) > 5); assert.ok([...Array(PAS).keys()].some((i) => notesDuPas(c, i).length)); }
  assert.equal(nbNotes(vierge()), 0);
});
test('basculer et fusionner : sans effet de bord, union des notes', () => {
  const a = vierge(), b = basculer(a, 'koto', 2, 5);
  assert.equal(nbNotes(a), 0); assert.equal(nbNotes(b), 1); assert.equal(nbNotes(basculer(b, 'koto', 2, 5)), 0);
  const c = basculer(a, 'perc', 0, 0), f = fusionner(b, c);
  assert.equal(nbNotes(f), 2); assert.equal(f.pistes.koto[2][5], '1'); assert.equal(f.pistes.perc[0][0], '1');
  const n = notesDuPas(f, 5)[0]; assert.equal(n.piste, 'koto'); assert.ok(Number.isInteger(n.midi));
});
test('compositions : sérialisables en document (JSON simple et court)', () => { assert.ok(JSON.stringify(exemple('tatami')).length < 3000); });

test('mélangeur : rien ne joue sans basculer ; volumes bornés ; pause et reprise ; détruire arrête tout', () => {
  const faux = [];
  const creer = (url) => { const a = { url, volume: 0, paused: true, loop: false, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }, removeAttribute() {} }; faux.push(a); return a; };
  const m = creerMelangeur({ base: 'sons/', creer, volumes: {} });
  assert.equal(faux.length, 0); assert.equal(m.enLecture(), 0);
  assert.equal(m.basculer('pluie'), true); assert.equal(m.basculer('vent'), true);
  assert.equal(m.enLecture(), 2); assert.equal(faux[0].url, 'sons/rain.mp3');
  m.volume('pluie', 9); assert.ok(faux[0].volume <= 1); m.volumeGeneral(0.5); assert.ok(faux[0].volume <= 0.5);
  m.pause(); assert.equal(m.enLecture(), 0); assert.equal(m.enPause(), true); assert.deepEqual(m.actifs().sort(), ['pluie', 'vent']);
  m.reprendre(); assert.equal(m.enLecture(), 2);
  assert.equal(m.basculer('pluie'), false); assert.equal(m.enLecture(), 1);
  m.detruire(); assert.ok(faux.every((a) => a.paused));
  assert.equal(AMBIANCES.length, 9); assert.ok(AMBIANCES.every((a) => a.credit && a.licence && a.url.startsWith('https://')));
});
test('minuterie : une seule échéance, annulable, jamais sans demande', () => {
  let t = 0, tache = null, fin = 0;
  const m = creerMinuterie({ planifier: (f) => { tache = f; return 7; }, annuler: () => { tache = null; }, maintenant: () => t, surFin: () => { fin++; } });
  assert.equal(m.active(), false); assert.equal(fin, 0);
  m.demarrer(15); assert.equal(m.active(), true); t = 5 * 60000; assert.equal(m.reste(), 10 * 60000);
  m.arreter(); assert.equal(tache, null); assert.equal(m.active(), false);
  m.demarrer(1); tache(); assert.equal(fin, 1); assert.equal(m.active(), false);
});

// PH-4 : types d'interaction du catalogue V1 repris (quiz, lecture, écoute, phrases à ordonner, unités de méthode 52 et 53).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { poolDeLecon, poolOrdonner, poolSpecial, poolComplet, creerSession, preparer } from '../../src/core/exercices.js';
import { melangerItem } from '../../src/core/melange.js';
import { formatDe } from '../../src/app/reponses.js';

const DIR = new URL('../../donnees/catalogue-v1/', import.meta.url);
const cat = await chargerCatalogue(async (n) => readFileSync(new URL(n, DIR), 'utf8'));

test('phrases à ordonner : reprises du catalogue, segments dans l’ordre juste, traduction en explication', () => {
  const p = poolOrdonner(cat.lecon(1));
  assert.equal(p.length, cat.lecon(1).ordonner.length);
  assert.ok(p.every((i) => i.type === 'ordonner' && i.segments.length >= 2 && i.statut === 'estime-v1' && i.id.startsWith('v1:ordonner:')));
  assert.match(p[0].explication, /^Traduction : /);
  assert.equal(formatDe(p[0]).fmt, 'ordonner');
  let n = 0; for (const l of cat.lecons()) n += poolOrdonner(l).length;
  assert.equal(n, 1795);   // entrées non nulles du catalogue ; aucune phrase inventée
});

test('unités de méthode : 8 questions de lecture (unité 52) et 8 d’écoute (unité 53), rien ailleurs', () => {
  assert.equal(poolSpecial(cat.lecon(52)).length, 8); assert.ok(poolSpecial(cat.lecon(52)).every((i) => i.source === 'lecture'));
  assert.equal(poolSpecial(cat.lecon(53)).length, 8); assert.ok(poolSpecial(cat.lecon(53)).every((i) => i.source === 'ecoute'));
  for (const n of [1, 6, 54, 55]) assert.equal(poolSpecial(cat.lecon(n)).length, 0);
  assert.equal(poolComplet(cat.lecon(1)).length, poolDeLecon(cat.lecon(1)).length + poolOrdonner(cat.lecon(1)).length);
  const ids = poolComplet(cat.lecon(52)).map((i) => i.id); assert.equal(new Set(ids).size, ids.length);
});

test('tout le catalogue reste estimé : aucune interaction n’est servie par la sélection (Q-12)', () => {
  for (const n of [1, 7, 52, 53]) { const r = preparer(poolComplet(cat.lecon(n))); assert.equal(r.disponible, false, String(n)); }
});

test('série de phrases à ordonner : correction sur l’ordre d’affichage mélangé, jamais l’ordre d’origine présenté', () => {
  const items = poolOrdonner(cat.lecon(1)).slice(0, 4).map((i) => melangerItem(i, 'sess'));
  for (const q of items) assert.notDeepEqual(q.ordre, q.segments.map((_, k) => k));
  const s = creerSession(items);
  // bon ordre : positions d'affichage qui redonnent les segments dans l'ordre
  const bon = (q) => q.segments.map((_, k) => q.ordre.indexOf(k));
  assert.throws(() => s.repondre([0]), RangeError);
  assert.throws(() => s.repondre([0, 0, 1]), RangeError);
  assert.equal(s.evaluer(bon(items[0])), true);
  assert.equal(s.repondre(bon(items[0])).juste, true); s.suivante();
  const faux = [...bon(items[1])].reverse();
  assert.equal(s.repondre(faux).juste, false); s.suivante();
  assert.deepEqual(s.repondre(bon(items[2])).bonne, items[2].segments); s.suivante();
  s.repondre(bon(items[3])); s.suivante();
  assert.equal(s.resume().justes, 3);
});

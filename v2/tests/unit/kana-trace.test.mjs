// Écriture interactive des kana : reconnaissance et correction d'un tracé (core/kana-trace.js), sur les VRAIS tracés KanjiVG de donnees/niv0/kana-traces.json.
// Les seuils sont provisoires [Hyp] : ces tests fixent le comportement attendu (un tracé fidèle réussit, chaque erreur a son diagnostic), pas une validation pédagogique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparerModele, corriger, traceDuModele, polylignePourChemin, reechantillonner, longueur, NB_POINTS, SEUILS } from '../../src/core/kana-trace.js';

const TRACES = JSON.parse(readFileSync(new URL('../../donnees/niv0/kana-traces.json', import.meta.url), 'utf8'));
const modeleDe = (id) => preparerModele(TRACES.kana[id].traits);
const A = modeleDe('niv0:hira:a');            // あ : 3 traits
const KA = modeleDe('niv0:hira:ka');          // か : 3 traits
const SHI = modeleDe('niv0:kata:shi');        // シ : 3 traits
const reverse = (t) => [...t].reverse();
/** Générateur reproductible, pour un tremblement lisse et déterministe. */
function alea(graine) { let a = graine; return () => (a = (a * 1664525 + 1013904223) >>> 0) / 2 ** 32; }
const trembler = (trace, amp, g = alea(7)) => trace.map((t) => { let ox = 0, oy = 0; return t.map(([x, y]) => { ox = ox * 0.7 + (g() - 0.5) * amp; oy = oy * 0.7 + (g() - 0.5) * amp; return [x + ox, y + oy]; }); });
const transformer = (trace, s, dx, dy) => trace.map((t) => t.map(([x, y]) => [x * s + dx, y * s + dy]));

test('chemins SVG : polyligne dense, rééchantillonnage à 32 points équidistants', () => {
  const poly = polylignePourChemin('M0,0c0,0,10,0,10,0l0,10');
  assert.deepEqual(poly[0], [0, 0]);
  assert.deepEqual(poly[poly.length - 1], [10, 10]);
  const pts = reechantillonner(poly);
  assert.equal(pts.length, NB_POINTS);
  assert.deepEqual(pts[0], [0, 0]); assert.deepEqual(pts[NB_POINTS - 1], [10, 10]);
  const pas = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  assert.ok(Math.max(...pas) - Math.min(...pas) < 0.8, 'pas à peu près réguliers');
  assert.equal(reechantillonner([[3, 3]]).length, NB_POINTS);
  assert.throws(() => polylignePourChemin('M1'), /invalide/);
});

test('tous les tracés des 163 signes se lisent et se rééchantillonnent', () => {
  assert.equal(Object.keys(TRACES.kana).length, 163);
  for (const [id, k] of Object.entries(TRACES.kana)) {
    const m = preparerModele(k.traits);
    assert.equal(m.traits.length, k.traits.length, id);
    assert.ok(m.traits.every((t) => t.pts.length === NB_POINTS && t.longueur > 0), id);
  }
});

test('un tracé qui reproduit le modèle réussit (score 100)', () => {
  const r = corriger(A, traceDuModele(A));
  assert.equal(r.reussi, true); assert.equal(r.score, 100); assert.deepEqual(r.diagnostics, []); assert.deepEqual(r.fautifs, []);
  assert.equal(r.nbAttendus, 3); assert.equal(r.nbTraces, 3);
});

test('le recalage tolère la taille et la position dans la zone, et un léger tremblement', () => {
  const modele = traceDuModele(A);
  assert.equal(corriger(A, transformer(modele, 0.6, 20, 30)).reussi, true);
  assert.equal(corriger(A, transformer(modele, 3, -50, -80)).reussi, true);
  assert.equal(corriger(A, trembler(transformer(modele, 0.8, 10, 10), 4)).reussi, true);
  // sans recalage, un tracé réduit n'est plus dans le cadre : échec
  assert.equal(corriger(A, transformer(modele, 0.4, 10, 10), { recalage: false }).reussi, false);
});

test('tous les signes tracés : le tracé du modèle, décalé et réduit, réussit', () => {
  for (const [id, k] of Object.entries(TRACES.kana)) {
    const m = preparerModele(k.traits);
    const r = corriger(m, transformer(traceDuModele(m), 0.7, 15, 12));
    assert.equal(r.reussi, true, `${id} ${k.caractere} : ${r.diagnostics.map((d) => d.message)}`);
  }
});

test('trait manquant : « 3 traits attendus, 2 tracés » et le trait manquant est désigné', () => {
  const t = traceDuModele(A);
  const r = corriger(A, [t[0], t[2]]);
  assert.equal(r.reussi, false);
  assert.equal(r.diagnostics[0].type, 'nombre');
  assert.equal(r.diagnostics[0].message, '3 traits attendus, 2 tracés.');
  assert.ok(r.diagnostics.some((d) => d.type === 'manquant' && d.trait === 2), JSON.stringify(r.diagnostics));
  assert.deepEqual(r.fautifs, [2]);
});

test('trait en trop : le nombre est signalé', () => {
  const t = traceDuModele(A);
  const r = corriger(A, [...t, [[10, 10], [40, 90], [90, 20]]]);
  assert.equal(r.reussi, false);
  assert.equal(r.diagnostics[0].message, '3 traits attendus, 4 tracés.');
  assert.equal(r.nbTraces, 4);
});

test('ordre inversé : les deux traits inversés sont nommés', () => {
  const t = traceDuModele(A);
  const r = corriger(A, [t[1], t[0], t[2]]);
  assert.equal(r.reussi, false);
  assert.equal(r.diagnostics.length, 1);
  assert.equal(r.diagnostics[0].type, 'ordre');
  assert.match(r.diagnostics[0].message, /traits 1 et 2 sont inversés/);
  assert.deepEqual(r.fautifs, [1, 2]);
});

test('sens inversé : « le trait 2 est tracé à l’envers »', () => {
  const t = traceDuModele(A);
  const r = corriger(A, [t[0], reverse(t[1]), t[2]]);
  assert.equal(r.reussi, false);
  assert.equal(r.diagnostics.length, 1);
  assert.equal(r.diagnostics[0].type, 'sens');
  assert.match(r.diagnostics[0].message, /^Le trait 2 est tracé à l’envers/);
  assert.deepEqual(r.fautifs, [2]);
  // le trait 1 inversé de か, aussi
  const k = traceDuModele(KA);
  assert.equal(corriger(KA, [reverse(k[0]), k[1], k[2]]).diagnostics[0].type, 'sens');
});

test('tracé aberrant : un gribouillis est « trop éloigné du modèle »', () => {
  const t = traceDuModele(A);
  const grib = [[[5, 5], [100, 100]]];
  const r = corriger(A, [t[0], t[1], [[10, 100], [100, 100], [10, 10], [100, 10]]]);
  assert.equal(r.reussi, false);
  assert.ok(r.diagnostics.some((d) => d.type === 'forme' && d.trait === 3), JSON.stringify(r.diagnostics));
  assert.match(r.diagnostics.find((d) => d.trait === 3).message, /trop éloigné du modèle/);
  assert.equal(corriger(A, grib).reussi, false);
});

test('trait bien formé mais mal placé : distingué d’une forme fausse', () => {
  const t = traceDuModele(A);
  const decale = t[0].map(([x, y]) => [x - 8, y + 42]);
  const r = corriger(A, [decale, t[1], t[2]]);
  assert.equal(r.reussi, false);
  assert.ok(r.diagnostics.some((d) => d.type === 'position' && d.trait === 1), JSON.stringify(r.diagnostics));
});

test('un signe tracé à la place d’un autre échoue (シ et ツ ont le même nombre de traits)', () => {
  const tsu = traceDuModele(modeleDe('niv0:kata:tsu'));
  const r = corriger(SHI, tsu);
  assert.equal(r.reussi, false);
});

test('rien tracé, trop petit, touche accidentelle : échec explicite, jamais d’exception', () => {
  assert.equal(corriger(A, []).diagnostics[0].type, 'vide');
  assert.equal(corriger(A, [[[50, 50]]]).diagnostics[0].type, 'vide');            // une touche
  assert.equal(corriger(A, [[[50, 50], [50.5, 50.5]]]).diagnostics[0].type, 'vide'); // trait plus court que SEUILS.longueurMin
  const minuscule = traceDuModele(A).map((t) => t.map(([x, y]) => [50 + x * 0.06, 50 + y * 0.06]));
  assert.equal(corriger(A, minuscule).diagnostics[0].type, 'trop-petit');
  // les touches accidentelles sont ignorées : un tracé fidèle suivi d'un point reste réussi
  assert.equal(corriger(A, [...traceDuModele(A), [[20, 20]]]).reussi, true);
});

test('score : 100 au tracé exact, décroît avec l’écart, borné à 99 quand le verdict est « à revoir »', () => {
  const t = traceDuModele(A);
  const proche = corriger(A, trembler(t, 6, alea(3)));
  assert.ok(proche.score < 100);
  const faux = corriger(A, [t[0], reverse(t[1]), t[2]]);
  assert.ok(faux.score <= 99 && faux.score >= 0);
  assert.equal(corriger(A, []).score, 0);
});

test('les seuils provisoires sont figés et documentés', () => {
  assert.ok(Object.isFrozen(SEUILS));
  assert.equal(NB_POINTS, 32);
  const src = readFileSync(new URL('../../src/core/kana-trace.js', import.meta.url), 'utf8');
  assert.match(src, /SEUILS PROVISOIRES \[Hyp\]/);
});

test('longueur d’une polyligne', () => {
  assert.equal(longueur(polylignePourChemin('M0,0L3,4')), 5);
});

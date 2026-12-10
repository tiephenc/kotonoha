// K-5 (critique du 09/12/2026) : « Ordonner » accepte les autres ordres naturels relus par le linguiste (surcouche VARIANTES.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, appliquerVariantes, appliquerCorrections } from '../../src/core/catalogue.js';
import { poolOrdonner, creerSession } from '../../src/core/exercices.js';
import { melangerItem } from '../../src/core/melange.js';

const donnees = new URL('../../donnees/', import.meta.url);
const lire = (n) => readFile(new URL(`catalogue-v1/${n}`, donnees), 'utf8');
const lireSupplement = (f) => readFile(new URL(f, donnees), 'utf8');
const json = async (f) => JSON.parse(await readFile(new URL(f, donnees), 'utf8'));
const v1 = await chargerCatalogue(lire);
const o0 = v1.lecon(1).ordonner.find((o) => o.segments.length >= 3);
const inverse = [1, 0, ...o0.segments.slice(2).map((_, k) => k + 2)];

/** Répond dans l'ordre de segments voulu, quel que soit le mélange d'affichage. */
const repondre = (item, segs) => {
  const affiche = item.ordre.map((k) => item.segments[k]), pris = new Set();
  return creerSession([item]).repondre(segs.map((s) => { const p = affiche.findIndex((x, i) => x === s && !pris.has(i)); pris.add(p); return p; }));
};

test('variante appliquée : la phrase reçoit ses autres ordres, les autres phrases et le catalogue restent identiques', () => {
  const c = appliquerVariantes(v1, { variantes: { [o0.loc]: { ordres: [inverse] } } });
  const o = c.lecon(1).ordonner.find((x) => x.loc === o0.loc);
  assert.deepEqual(o.variantes, [inverse.map((k) => o0.segments[k])]);
  assert.deepEqual(o.segments, o0.segments);
  assert.equal(c.lecon(2), v1.lecon(2));
  assert.equal(c.nombre, v1.nombre); assert.equal(c.niveaux, v1.niveaux);
  assert.equal(appliquerVariantes(v1, { variantes: {} }), v1);
});

test('variante refusée : localisateur inconnu, ordre incomplet, répété, identique à l’original, en double, liste vide', () => {
  const n = o0.segments.length, id = o0.segments.map((_, k) => k);
  const essai = (ordres, loc = o0.loc) => () => appliquerVariantes(v1, { variantes: { [loc]: { ordres } } });
  assert.throws(essai([inverse], 'v1:ordonner:999#9'), /localisateur/);
  assert.throws(essai([inverse.slice(1)]), /ordre invalide/);
  assert.throws(essai([Array(n).fill(0)]), /ordre invalide/);
  assert.throws(essai([[...inverse.slice(0, -1), n]]), /ordre invalide/);
  assert.throws(essai([id]), /identique/);
  assert.throws(essai([inverse, inverse]), /double/);
  assert.throws(essai([]), /aucun ordre/);
});

test('correction : l’ordre d’origine et chaque variante sont justes, un autre ordre est faux ; la bonne réponse montrée reste l’originale', () => {
  const c = appliquerVariantes(v1, { variantes: { [o0.loc]: { ordres: [inverse] } } });
  const item = melangerItem(poolOrdonner(c.lecon(1)).find((i) => i.id === o0.loc), 7);
  assert.equal(repondre(item, o0.segments).juste, true);
  const r = repondre(item, inverse.map((k) => o0.segments[k]));
  assert.equal(r.juste, true); assert.deepEqual(r.bonne, o0.segments);
  assert.equal(repondre(item, [...o0.segments].reverse()).juste, false);
  const sans = melangerItem(poolOrdonner(v1.lecon(1)).find((i) => i.id === o0.loc), 7);
  assert.deepEqual(sans.variantes, []);
  assert.equal(repondre(sans, inverse.map((k) => o0.segments[k])).juste, false);
});

test('surcouche servie : chaque variante relue s’applique au catalogue complet corrigé, avec sa source et son autorisation', async () => {
  const s = await json('ordonner/VARIANTES.json');
  assert.ok(s.autorisation?.date && /^« [\s\S]+ »$/.test(s.autorisation.citation) && s.source);
  const complet = appliquerCorrections(await chargerCatalogue(lire, { lireSupplement }), await json('corrections/CORRECTIONS.json'));
  const c = appliquerVariantes(complet, s);
  const par = new Map(c.lecons().flatMap((l) => l.ordonner.map((o) => [o.loc, o])));
  for (const [loc, v] of Object.entries(s.variantes)) assert.equal(par.get(loc).variantes.length, v.ordres.length, loc);
  // Sur la V1 seule, les variantes des phrases N5 et N1 (`v2:`) sont ignorées, sans erreur.
  appliquerVariantes(v1, s);
});

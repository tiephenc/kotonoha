// KOTONOHA 2.0 · surcouche de corrections de contenu : ajout seul, autorisation exigée, texte « avant » vérifié.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, elementsDeLecon } from '../../src/core/catalogue.js';
import { tableCorrections, corrigerElement, correctionsOrphelines } from '../../src/core/corrections.js';

const dossier = new URL('../../donnees/catalogue-v1/', import.meta.url);
const lire = (n) => readFile(new URL(n, dossier), 'utf8');
const AUTO = { date: '2026-11-15', citation: 'essai, jeu de test seulement' };
const c0001 = { id: 'C-0001', loc: 'v1:exemple:g3-3#2', chemin: ['fr'], avant: "Ce café n'est pas très calme.", apres: "Ce magasin n'est pas très calme.", autorisation: AUTO };

test('surcouche servie : vide, aucune correction autorisée à ce jour', async () => {
  const s = JSON.parse(await readFile(new URL('../../donnees/corrections/CORRECTIONS.json', import.meta.url), 'utf8'));
  assert.deepEqual(s.corrections, []);
  assert.equal(tableCorrections(s).size, 0);
});

test('correction autorisée : copie « adapté », original intact, localisateur et fondement conservés', async () => {
  const c = await chargerCatalogue(lire);
  const el = elementsDeLecon(c.lecon(3)).find((x) => x.loc === 'v1:exemple:g3-3#2').el;
  const t = tableCorrections({ corrections: [c0001] });
  const k = corrigerElement(el, t);
  assert.equal(k.fr, "Ce magasin n'est pas très calme.");
  assert.equal(k.origine, 'adapté'); assert.deepEqual(k.corrections, ['C-0001']);
  assert.equal(k.loc, el.loc); assert.equal(k.fondement, el.fondement); assert.equal(k.jp, el.jp);
  assert.ok(Object.isFrozen(k));
  assert.equal(el.fr, "Ce café n'est pas très calme.");
  assert.equal(elementsDeLecon(c.lecon(3)).find((x) => x.loc === 'v1:exemple:g3-3#2').el.fr, "Ce café n'est pas très calme.");
  const autre = elementsDeLecon(c.lecon(3)).find((x) => x.loc === 'v1:exemple:g3-3#1').el;
  assert.equal(corrigerElement(autre, t), autre);
});

test('correction refusée : sans autorisation, texte avant différent, chemin absent, provenance, doublon, orpheline', async () => {
  const c = await chargerCatalogue(lire);
  const el = elementsDeLecon(c.lecon(3)).find((x) => x.loc === 'v1:exemple:g3-3#2').el;
  assert.throws(() => tableCorrections({ corrections: [{ ...c0001, autorisation: undefined }] }), /autorisation explicite absente/);
  assert.throws(() => tableCorrections({ corrections: [{ ...c0001, autorisation: { date: '2026-11-15', citation: ' ' } }] }), /autorisation/);
  assert.throws(() => corrigerElement(el, tableCorrections({ corrections: [{ ...c0001, avant: "Ce cafe n'est pas très calme." }] })), /n'est pas celui attendu/);
  assert.throws(() => corrigerElement(el, tableCorrections({ corrections: [{ ...c0001, chemin: ['x', 'y'] }] })), /chemin introuvable/);
  assert.throws(() => tableCorrections({ corrections: [{ ...c0001, chemin: ['loc'] }] }), /provenance/);
  assert.throws(() => tableCorrections({ corrections: [c0001, { ...c0001 }] }), /en double/);
  assert.throws(() => tableCorrections({ corrections: [{ ...c0001, id: 'X1' }] }), /identifiant invalide/);
  assert.throws(() => tableCorrections({ corrections: [{ ...c0001, apres: c0001.avant }] }), /différents/);
  const t = tableCorrections({ corrections: [{ ...c0001, loc: 'v1:exemple:g99-9#9' }] });
  const connus = new Set([1, 2, 3, 4, 5].flatMap((n) => elementsDeLecon(c.lecon(n)).map((e) => e.loc)));
  assert.deepEqual(correctionsOrphelines(t, connus), ['v1:exemple:g99-9#9']);
});

test('correction dans un tableau : option 3 de la lecture 5, Q2 (forme de C-0004)', async () => {
  const c = await chargerCatalogue(lire);
  const el = elementsDeLecon(c.lecon(5)).find((x) => x.loc === 'v1:lecture:5').el;
  const avant = el.qs[1].o[3];
  const k = corrigerElement(el, tableCorrections({ corrections: [{ id: 'C-0004', loc: 'v1:lecture:5', chemin: ['qs', 1, 'o', 3], avant, apres: '駅{えき}の北口{きたぐち}を出{で}ること', autorisation: AUTO }] }));
  assert.equal(k.qs[1].o[3], '駅{えき}の北口{きたぐち}を出{で}ること'); assert.equal(el.qs[1].o[3], avant); assert.equal(k.qs[1].a ?? k.qs[1].reponse, el.qs[1].a ?? el.qs[1].reponse);
});

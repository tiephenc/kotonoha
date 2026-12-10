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

const surcoucheServie = async () => JSON.parse(await readFile(new URL('../../donnees/corrections/CORRECTIONS.json', import.meta.url), 'utf8'));

test('surcouche servie : C-0001 à C-0127 dans l\'ordre, autorisées les 19, 20, 30/11 et 10/12/2026, table valide', async () => {
  const s = await surcoucheServie();
  assert.deepEqual(s.corrections.map((c) => c.id), Array.from({ length: 127 }, (_, i) => `C-${String(i + 1).padStart(4, '0')}`));
  for (const c of s.corrections) { assert.ok(['2026-11-19', '2026-11-20', '2026-11-30', '2026-12-10'].includes(c.autorisation.date)); assert.match(c.autorisation.citation, /^« [\s\S]+ »$/); assert.ok(c.justification && c.source); }
  assert.equal(tableCorrections(s).size, 98); // 98 éléments distincts visés (corrections enchaînées comprises)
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

test('catalogue corrigé : les corrections de la V1 (C-0001 à C-0111, C-0115, C-0116 à C-0120) se chargent sur la V1 seule, enchaînées dans l\'ordre du registre, chaque texte figure dans la leçon concernée, « adapté » + corrections', async () => {
  const { appliquerCorrections } = await import('../../src/core/catalogue.js');
  const base = await chargerCatalogue(lire);
  const surcouche = await surcoucheServie();
  const c = appliquerCorrections(base, surcouche);
  assert.equal(c.nombre, 210);
  const parLoc = (cat) => new Map(cat.lecons().flatMap((l) => elementsDeLecon(l).map((e) => [e.loc, e.el])));
  const apres = parLoc(c), avant = parLoc(base);
  // par champ : le rendu porte l'« après » de la dernière correction, le corpus l'« avant » de la première
  const parChamp = new Map();
  for (const k of surcouche.corrections.filter((x) => x.loc.startsWith('v1:') && x.chemin)) { const cle = k.loc + JSON.stringify(k.chemin); if (!parChamp.has(cle)) parChamp.set(cle, []); parChamp.get(cle).push(k); }
  for (const liste of parChamp.values()) {
    const [p0, dn] = [liste[0], liste.at(-1)];
    for (let i = 1; i < liste.length; i++) assert.equal(liste[i].avant, liste[i - 1].apres, `${liste[i].id} enchaîne sur ${liste[i - 1].id}`);
    let v = apres.get(dn.loc); for (const p of dn.chemin) v = v?.[p];
    assert.equal(v, dn.apres, `${dn.id} présent dans le rendu`);
    let o = avant.get(p0.loc); for (const p of p0.chemin) o = o?.[p];
    assert.equal(o, p0.avant, `${p0.id} : le corpus d'origine reste intact`);
    for (const k of liste) assert.ok(c.corrections.de(k.loc).includes(k.id));
  }
  // C-0058 rétablit exactement le texte d'origine visé par C-0002
  assert.equal(apres.get('v1:exemple:g2-1#2').fr, avant.get('v1:exemple:g2-1#2').fr);
  assert.equal(c.corrections.taille, 88); // éléments V1 visés, dont l'exemple rattaché par C-0115 et les trois QCM du lot D ; les corrections v2: ne visent pas la V1 seule
  assert.deepEqual(c.corrections.ids(), surcouche.corrections.filter((k) => k.loc.startsWith('v1:')).map((k) => k.id));
  // éléments imbriqués et synthétiques : marqués « adapté », répercutés dans les champs lus par l'affichage
  assert.equal(apres.get('v1:exemple:g59-4#0').origine, 'adapté');
  assert.equal(c.lecon(59).grammaire.find((g) => g.loc === 'v1:grammaire:g59-4').exemples[0].fr, "À partir de 18 h, il devient difficile d'obtenir la ligne.");
  assert.equal(c.lecon(56).champs.prod[0][0], "Mangez le gâteau tant qu'il est bon. (〜うちに)");
  assert.equal(c.lecon(56).champs.prod[0][1], 'おいしいうちに、ケーキを食{た}べてください。');
  assert.match(c.lecon(56).champs.nuance, /on préfère 「若{わか}いうちに」/);
  assert.match(c.lecon(58).ecoute.lines[3][1], /帰{かえ}ったら渡{わた}そう/);
  assert.equal(c.lecon(5).lecture.qs[1].o[3], '駅{えき}の北口{きたぐち}を出{で}ること');
  assert.equal(base.lecon(56).champs.prod[0][1], '新鮮{しんせん}なうちに、ケーキを食{た}べてください。');
  assert.equal(c.lecon(2).titre, base.lecon(2).titre);
});

test('catalogue servi : charge les corrections ; « avant » altéré ou localisateur orphelin font échouer le chargement', async () => {
  const { chargerCatalogueServi } = await import('../../src/infra/catalogue-fetch.js');
  const racine = new URL('../../donnees/', import.meta.url);
  const fauxFetch = (alterer) => async (adresse) => {
    const nom = adresse.slice(adresse.lastIndexOf('/donnees/') + '/donnees/'.length);
    return { ok: true, status: 200, text: async () => alterer(nom, await readFile(new URL(nom, racine), 'utf8')) };
  };
  const o = (alterer) => ({ base: 'http://x/v2/donnees/catalogue-v1/', manifesteBloques: 'http://x/v2/donnees/identifiants-bloques-1890.tsv', corrections: 'http://x/v2/donnees/corrections/CORRECTIONS.json', fetch: fauxFetch(alterer) });
  const c = await chargerCatalogueServi(o((n, t) => t));
  assert.equal(c.corrections.taille, 88);
  assert.equal(c.lecon(1).grammaire.length > 0, true);
  const modifier = (f) => (n, t) => { if (!n.endsWith('CORRECTIONS.json')) return t; const j = JSON.parse(t); f(j); return JSON.stringify(j); };
  await assert.rejects(chargerCatalogueServi(o(modifier((j) => { j.corrections[0].avant = "Ce cafe n'est pas très calme."; }))), /n'est pas celui attendu/);
  await assert.rejects(chargerCatalogueServi(o(modifier((j) => { j.corrections[0].loc = 'v1:exemple:g99-9#9'; }))), /inconnu/);
  await assert.rejects(chargerCatalogueServi(o(modifier((j) => { delete j.corrections[1].autorisation; }))), /autorisation/);
  // les empreintes du corpus d'origine restent vérifiées malgré les corrections
  await assert.rejects(chargerCatalogueServi(o((n, t) => n === 'catalogue-v1/v1-quiz.json' ? t.replace('書{か}きます', '書{か}きまず') : t)), /altéré/);
});

// Surcouche de corrections étendue (décision du coordinateur, autorisation du 30/11/2026) : éléments rédigés pour KOTONOHA 2 (`v2:`)
// et rattachement d'un exemple à une autre grammaire. Corrections C-0112 à C-0115 : catalogue, leçon, fiches, progression.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, appliquerCorrections, elementsDeLecon } from '../../src/core/catalogue.js';
import { tableCorrections } from '../../src/core/corrections.js';
import { chargerFiches, cartesNatives } from '../../src/core/fiches/index.js';
import { contexteJour } from '../../src/core/planif/index.js';
import { derive } from '../../src/core/derive.js';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';

const donnees = new URL('../../donnees/', import.meta.url);
const lire = (n) => readFile(new URL(`catalogue-v1/${n}`, donnees), 'utf8');
const lireSupplement = (f) => readFile(new URL(f, donnees), 'utf8');
const surcouche = JSON.parse(await readFile(new URL('corrections/CORRECTIONS.json', donnees), 'utf8'));
const jusqua = (id) => ({ corrections: surcouche.corrections.filter((c) => c.id <= id) });
const brut = await chargerCatalogue(lire, { lireSupplement });
const corrige = appliquerCorrections(brut, surcouche);
const element = (cat, loc) => { for (const l of cat.lecons()) for (const e of elementsDeLecon(l)) if (e.loc === loc) return e.el; return null; };
const AUTO = { date: '2026-11-30', citation: 'essai, jeu de test seulement' };
const NB = ' ';

const EXPL_AVANT = `この, その, あの, どの ne s’emploient jamais seuls${NB}: ils sont toujours suivis d’un nom. On dit この本 (ce livre-ci), mais pas この seul. Pour demander le prix${NB}: いくらですか.`;
const EXPL_APRES = `この, その, あの, どの sont toujours suivis d’un nom${NB}: on dit この本{ほん} (ce livre), jamais この seul. Pour un objet seul, on emploie これ, それ, あれ, どれ. (「あの…」 d’hésitation, «${NB}euh…${NB}», est un autre mot.)`;
const TEXTE = [
  ['C-0112', 'v2:grammaire:n5g2-2', 'explication', EXPL_AVANT, EXPL_APRES, ['fiche:G-COMP:v2:grammaire:n5g2-2', 'fiche:G-PROD:v2:grammaire:n5g2-2']],
  ['C-0113', 'v2:kanji:234#5', 'kun', 'ゆる-い', 'ゆる-い・ゆる-やか・ゆる-む・ゆる-める', ['fiche:K-SEN:v2:kanji:234#5', 'fiche:K-ECR:v2:kanji:234#5']],
  ['C-0114', 'v2:kanji:223#5', 'sens', 'embrasser, défendre', 'étreindre, protéger, défendre',
    ['fiche:K-SEN:v2:kanji:223#5', 'fiche:K-ECR:v2:kanji:223#5', 'fiche:K-LCT:v2:kanji:223#5@0', 'fiche:K-REC:v2:kanji:223#5@0', 'fiche:K-LCT:v2:kanji:223#5@1']],
];
const EX = 'v1:exemple:g31-2#2';
const CTX_AVANT = `fiche:ctx:G-COMP:v1:grammaire:g31-2@${EX}`, CTX_APRES = `fiche:ctx:G-COMP:v1:grammaire:g31-1@${EX}`;
const SUJET_31_1 = 'kf:v1:grammaire:g31-1#G-COMP', SUJET_31_2 = 'kf:v1:grammaire:g31-2#G-COMP';

test('C-0112 à C-0115 : dans la surcouche servie, autorisation du 30/11/2026 citée, avant et après conformes au relevé', () => {
  for (const [id, loc, champ, avant, apres] of TEXTE) {
    const c = surcouche.corrections.find((k) => k.id === id);
    assert.deepEqual([c.loc, c.chemin, c.avant, c.apres, c.autorisation.date], [loc, [champ], avant, apres, '2026-11-30'], id);
    assert.match(c.autorisation.citation, /^« J'autorise la correction des erreurs linguistiques et structurelles réellement confirmées dans les fiches\. [\s\S]+ »$/, id);
  }
  const r = surcouche.corrections.find((k) => k.id === 'C-0115');
  assert.deepEqual([r.loc, r.rattacher, r.chemin, r.avant, r.apres, r.autorisation.date], [EX, { avant: 'g31-2', apres: 'g31-1' }, undefined, undefined, undefined, '2026-11-30']);
});

test('éléments v2 corrigés : texte après dans le catalogue, avant dans le corpus vérifié ; origine « produit » conservée, liste des corrections', () => {
  for (const [id, loc, champ, avant, apres] of TEXTE) {
    assert.notEqual(avant, apres, id);
    assert.equal(element(brut, loc)[champ], avant, `${id} brut`);
    const k = element(corrige, loc);
    assert.equal(k[champ], apres, `${id} corrigé`);
    assert.equal(k.origine, 'produit', `${id} : un contenu rédigé pour KOTONOHA 2 n'est pas « adapté de la V1 »`);
    assert.deepEqual(k.corrections, [id]);
    assert.deepEqual(corrige.corrections.de(loc), [id]);
  }
  // un élément V1 corrigé reste « adapté »
  assert.equal(element(corrige, 'v1:kanji:149#3').origine, 'adapté');
});

test('éléments v2 corrigés : chaque fiche concernée affiche le texte après, et seulement ces fiches changent entre C-0111 et C-0114', async () => {
  const avant = await chargerFiches(lire, { lireSupplement, corrections: jusqua('C-0111') });
  const apres = await chargerFiches(lire, { lireSupplement, corrections: jusqua('C-0114') });
  assert.deepEqual([...avant.parId.keys()], [...apres.parId.keys()]);
  const texte = (f) => JSON.stringify([f.recto, f.verso]);
  const changees = [...apres.parId.keys()].filter((k) => texte(avant.parId.get(k)) !== texte(apres.parId.get(k)));
  assert.deepEqual(changees.sort(), TEXTE.flatMap((t) => t[5]).sort());
  const lignes = (f) => [...f.recto.lignes, ...f.verso.lignes].map((l) => l.texte);
  for (const [id, , champ, av, ap, ids] of TEXTE) for (const fid of ids) {
    const l = lignes(apres.parId.get(fid)).join('\n'), m = lignes(avant.parId.get(fid)).join('\n');
    if (champ === 'kun') { assert.match(l, /ゆる-い ; ゆる-やか ; ゆる-む ; ゆる-める/, fid); assert.doesNotMatch(m, /ゆる-やか/, fid); continue; }
    assert.ok(l.includes(champ === 'sens' ? ap : ap.slice(0, 40)), `${id} ${fid} corrigée`);
    assert.ok(!l.includes(av.slice(0, 40)) && m.includes(av.slice(0, 40)), `${id} ${fid}`);
  }
});

test('C-0115 : la leçon 31 range l’exemple sous g31-1 (en dernier), g31-2 ne l’a plus ; texte, traduction et phrase à ordonner inchangés', () => {
  const ex = (cat, id) => cat.lecon(31).grammaire.find((g) => g.id === id).exemples.map((e) => e.loc);
  assert.deepEqual(ex(brut, 'g31-2'), ['v1:exemple:g31-2#0', 'v1:exemple:g31-2#1', EX]);
  assert.deepEqual(ex(brut, 'g31-1'), ['v1:exemple:g31-1#0', 'v1:exemple:g31-1#1', 'v1:exemple:g31-1#2']);
  assert.deepEqual(ex(corrige, 'g31-2'), ['v1:exemple:g31-2#0', 'v1:exemple:g31-2#1']);
  assert.deepEqual(ex(corrige, 'g31-1'), ['v1:exemple:g31-1#0', 'v1:exemple:g31-1#1', 'v1:exemple:g31-1#2', EX]);
  const e0 = element(brut, EX), e1 = element(corrige, EX);
  assert.deepEqual([e1.jp, e1.fr, e1.ordonner, e1.loc, e1.fondement], [e0.jp, e0.fr, e0.ordonner, e0.loc, e0.fondement]);
  assert.equal(e1.origine, 'adapté'); assert.deepEqual(corrige.corrections.de(EX), ['C-0115']);
  assert.deepEqual(corrige.lecon(31).ordonner, brut.lecon(31).ordonner);
  // les autres leçons sont les mêmes objets d'exemples, dans le même ordre
  assert.deepEqual(corrige.lecon(30).grammaire.map((g) => g.exemples.map((e) => e.loc)), brut.lecon(30).grammaire.map((g) => g.exemples.map((e) => e.loc)));
});

test('C-0115 : la fiche de contexte change d’identifiant et de sujet ; les fiches G-COMP et G-PROD montrent l’exemple sous g31-1', async () => {
  const avant = await chargerFiches(lire, { lireSupplement, corrections: jusqua('C-0114') });
  const apres = await chargerFiches(lire, { lireSupplement, corrections: surcouche });
  assert.ok(avant.parId.has(CTX_AVANT) && !avant.parId.has(CTX_APRES));
  assert.ok(apres.parId.has(CTX_APRES) && !apres.parId.has(CTX_AVANT));
  assert.equal(avant.parId.get(CTX_AVANT).sujet, SUJET_31_2);
  assert.equal(apres.parId.get(CTX_APRES).sujet, SUJET_31_1);
  assert.deepEqual(apres.parId.get(CTX_APRES).verso.lignes.find((l) => l.etiquette === 'Motif').texte, 'Le passif direct');
  const exemples = (f, id) => f.parId.get(id).donnees.exemples.map((e) => e.loc);
  assert.ok(exemples(apres, 'fiche:G-COMP:v1:grammaire:g31-1').includes(EX) && !exemples(apres, 'fiche:G-COMP:v1:grammaire:g31-2').includes(EX));
  assert.ok(exemples(avant, 'fiche:G-COMP:v1:grammaire:g31-2').includes(EX));
  // seul l'identifiant de la fiche de contexte change ; aucune autre fiche ne naît ni ne disparaît
  const a = new Set(avant.parId.keys()), b = new Set(apres.parId.keys());
  assert.deepEqual([...a].filter((k) => !b.has(k)), [CTX_AVANT]);
  assert.deepEqual([...b].filter((k) => !a.has(k)), [CTX_APRES]);
});

test('C-0115 : aucune progression perdue — les réponses sont rangées par sujet de grammaire, pas par fiche', async () => {
  const avant = await chargerFiches(lire, { lireSupplement, corrections: jusqua('C-0114') });
  const apres = await chargerFiches(lire, { lireSupplement, corrections: surcouche });
  const NOW = Date.UTC(2026, 10, 25, 12), dev = newId('dev', undefined, NOW);
  let n = 0; const op = (s, p, t) => makeOp({ type: 'answer', subject: s, payload: p, dev, hlc: [t, n++], t });
  // une réponse donnée sur l'ancienne fiche de contexte (elle écrit sur son sujet, celui de g31-2), une sur une fiche de g31-1
  const ops = [op(avant.parId.get(CTX_AVANT).sujet, { ok: true, g: 3, ms: 1200 }, NOW), op(SUJET_31_1, { ok: false, g: 1, ms: 900 }, NOW + 1000)];
  const k = { fuseau: 60, dayOf: (t) => contexteJour(t, { heureDebut: 4, decalageMinutes: 60 }).jour };
  const carte = (f, s) => cartesNatives(f.fiches, derive(ops), k).find((c) => c.sujet === s);
  for (const s of [SUJET_31_1, SUJET_31_2]) {
    const x = carte(avant, s), y = carte(apres, s);
    assert.deepEqual(y.historique, x.historique, `${s} : même historique`);
    assert.deepEqual(y.etat, x.etat, `${s} : même état de planification`);
    assert.equal(y.historique.length, 1, s);
  }
  // la réponse donnée sur l'ancienne fiche reste acquise à g31-2 (rien n'est déplacé) ; la nouvelle fiche suit la planification de g31-1
  assert.equal(carte(apres, SUJET_31_2).historique[0].g, 3);
  assert.ok(carte(avant, SUJET_31_2).fiches.some((f) => f.id === CTX_AVANT));
  assert.ok(!carte(apres, SUJET_31_2).fiches.some((f) => f.id === CTX_AVANT));
  assert.ok(carte(apres, SUJET_31_1).fiches.some((f) => f.id === CTX_APRES));
  // nombre total de réponses comptées : identique
  const total = (f) => cartesNatives(f.fiches, derive(ops), k).reduce((s, c) => s + c.historique.length, 0);
  assert.equal(total(apres), total(avant)); assert.equal(total(apres), 2);
});

test('rattachement refusé : grammaire « avant » fausse, grammaire hors leçon, cible non exemple, texte mêlé, avant = après', () => {
  const r = (x) => ({ corrections: [{ id: 'C-9001', loc: EX, rattacher: { avant: 'g31-2', apres: 'g31-1' }, autorisation: AUTO, ...x }] });
  assert.throws(() => appliquerCorrections(brut, r({ rattacher: { avant: 'g31-3', apres: 'g31-1' } })), /rattaché à g31-2, pas à g31-3 ; rien n'est corrigé/);
  assert.throws(() => appliquerCorrections(brut, r({ rattacher: { avant: 'g31-2', apres: 'g30-1' } })), /g30-1 n'est pas dans la leçon 31/);
  assert.throws(() => tableCorrections(r({ loc: 'v1:grammaire:g31-2' })), /seul un exemple/);
  assert.throws(() => tableCorrections(r({ chemin: ['fr'], avant: 'a', apres: 'b' })), /ne remplace aucun texte/);
  assert.throws(() => tableCorrections(r({ rattacher: { avant: 'g31-2', apres: 'g31-2' } })), /différents/);
  assert.throws(() => tableCorrections(r({ autorisation: undefined })), /autorisation/);
  assert.throws(() => appliquerCorrections(brut, r({ loc: 'v1:exemple:g31-2#9' })), /inconnu/);
});

test('localisateurs : v1: et v2: seulement ; v2: ignoré sur la V1 seule, vérifié (orphelin compris) dès que les suppléments sont chargés', async () => {
  const t = (loc) => ({ corrections: [{ id: 'C-9002', loc, chemin: ['sens'], avant: 'x', apres: 'y', autorisation: AUTO }] });
  assert.throws(() => tableCorrections(t('v3:kanji:1#0')), /localisateur invalide/);
  assert.throws(() => tableCorrections(t('kanji:1#0')), /localisateur invalide/);
  const v1seule = await chargerCatalogue(lire);
  assert.equal(appliquerCorrections(v1seule, t('v2:kanji:999#0')), v1seule);
  assert.throws(() => appliquerCorrections(brut, t('v2:kanji:999#0')), /inconnu/);
  assert.throws(() => appliquerCorrections(brut, { corrections: [{ ...surcouche.corrections.find((c) => c.id === 'C-0113'), avant: 'ゆるい' }] }), /n'est pas celui attendu/);
  // la surcouche servie s'applique à la V1 seule (corrections v1: seulement)
  const c = appliquerCorrections(v1seule, surcouche);
  assert.equal(c.corrections.de('v2:kanji:234#5'), null);
  assert.deepEqual(c.corrections.de(EX), ['C-0115']);
});

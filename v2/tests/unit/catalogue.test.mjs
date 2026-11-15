// KOTONOHA 2.0 · catalogue V1 repris (PH-3a) et contrôle AC-0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, elementsDeLecon, segmenterFurigana, sansFurigana, tableValidation, MANIFESTE, SANS_CONTROLE, STATUT_NIVEAU } from '../../src/core/catalogue.js';
import { ac0, lecturesJmv, typographie, QC } from '../../src/core/controle-ac0.js';

const dossier = new URL('../../donnees/catalogue-v1/', import.meta.url);
const lire = (n) => readFile(new URL(n, dossier), 'utf8');

test('catalogue : empreintes et volumes de référence, 210 leçons N4 55, N3 74, N2 81', async () => {
  const c = await chargerCatalogue(lire);
  assert.equal(c.nombre, 210);
  assert.deepEqual(Object.fromEntries(Object.entries(c.niveaux).map(([k, v]) => [k, v.unites.length])), { N4: 55, N3: 74, N2: 81 });
  const l1 = c.lecon(1);
  assert.equal(l1.titre, 'Les verbes et leurs groupes');
  assert.equal(l1.statutNiveau, STATUT_NIVEAU);
  assert.equal(l1.origine, 'repris');
  assert.equal(l1.grammaire.length, 4);
  assert.equal(l1.grammaire[0].exemples.length, 3);
  assert.equal(c.lecon(211), null);
  // Aucun statut « verifie » ne peut sortir du catalogue V1 (D-55 non satisfait).
  assert.ok(c.lecons().every((l) => l.statutNiveau === 'estime-v1'));
});

test('catalogue : un octet modifié, un fichier manquant ou un volume faux font échouer le chargement', async () => {
  await assert.rejects(chargerCatalogue(async (n) => { const t = await lire(n); return n === 'v1-quiz.json' ? t.replace('書{か}きます', '書{か}きまず') : t; }), /altéré : v1-quiz\.json/);
  await assert.rejects(chargerCatalogue(async (n) => { if (n === 'v1-kanji.json') throw new Error('absent'); return lire(n); }), /absent/);
  assert.equal(Object.keys(MANIFESTE).length, 10);
});

test('furigana : segmentation, et refus des formes mal construites (QC-02)', () => {
  assert.deepEqual(segmenterFurigana('毎日{まいにち}七時{しちじ}に帰{かえ}ります。'), [
    { base: '毎日', lecture: 'まいにち' }, { base: '七時', lecture: 'しちじ' }, { base: 'に' }, { base: '帰', lecture: 'かえ' }, { base: 'ります。' }]);
  assert.deepEqual(segmenterFurigana('ひらがな'), [{ base: 'ひらがな' }]);
  for (const mal of ['帰{かえ', '帰かえ}', 'か{か}', '帰{カエ}', '帰{か{え}}']) assert.throws(() => segmenterFurigana(mal), /furigana/, mal);
  assert.equal(sansFurigana('帰{かえ}ります'), '帰ります');
});

test('surcouche de validation : ajout seul, résultat borné, double contrôle refusé, défaut « sans contrôle »', () => {
  const t = tableValidation([{ lot: 'L', date: '2026-11-15', elements: { 'v1:quiz:1#0': { resultat: 'conforme', passes: ['AC-0', 'AC-1'] } } }]);
  assert.equal(t.de('v1:quiz:1#0').valeur, 'autocontrole-ia');
  assert.equal(t.de('v1:quiz:1#1'), SANS_CONTROLE);
  assert.throws(() => tableValidation([{ lot: 'L', date: 'd', elements: { a: { resultat: 'validé par un humain', passes: [] } } }]), /résultat inconnu/);
  const s = { lot: 'L', date: 'd', elements: { a: { resultat: 'conforme', passes: [] } } };
  assert.throws(() => tableValidation([s, { ...s, lot: 'M' }]), /déjà contrôlé/);
});

test('AC-0 : lot N4-L1 (leçons 1 à 5), dénominateur 220, aucun bloquant ; contrôles non applicables déclarés', async () => {
  const c = await chargerCatalogue(lire);
  const jmv = lecturesJmv(JSON.parse(await lire('v1-jmv.json')));
  const r = ac0([1, 2, 3, 4, 5].map((n) => c.lecon(n)), jmv);
  assert.equal(r.denominateur, 220);
  assert.equal(r.totaux.bloquants, 0);
  assert.equal(Object.keys(QC.executes).length + Object.keys(QC.nonApplicables).length, 17);
});

test('AC-0 : défauts injectés détectés (furigana, clé, options en double, champ absent, doublon)', async () => {
  const c = await chargerCatalogue(lire);
  const l = structuredClone(c.lecon(1));
  l.grammaire[0].exemples[0].jp = '帰{かえ ります';
  l.quiz[0].reponse = 9;
  l.quiz[1].options = ['a', 'a', 'b', 'c'];
  l.vocabulaire[0].sens = '';
  l.kanji[1].caractere = l.kanji[0].caractere;
  l.quiz[2].origine = 'nouveau';
  const r = ac0([l], null);
  const b = (loc) => r.elements[loc].bloquants.join(' | ');
  assert.match(b(l.grammaire[0].exemples[0].loc), /QC-02/);
  assert.match(b(l.quiz[0].loc), /QC-04 : clé hors des options/);
  assert.match(b(l.quiz[1].loc), /QC-06/);
  assert.match(b(l.vocabulaire[0].loc), /QC-01 : champ « sens »/);
  assert.match(b(l.kanji[1].loc), /QC-11/);
  assert.match(b(l.quiz[2].loc), /QC-10/);
  assert.equal(r.totaux.bloquants, 6);
});

test('typographie française (QC-13) : espace insécable et guillemets', () => {
  assert.deepEqual(typographie('Groupe 2 : verbe'), ['« : » sans espace insécable avant']);
  assert.deepEqual(typographie('Groupe 2 : verbe ; « ok »'), []);
  assert.deepEqual(typographie('dit "oui"'), ['guillemets droits au lieu de « »']);
});

test('éléments d\'une leçon : localisateurs uniques sur tout le corpus', async () => {
  const c = await chargerCatalogue(lire);
  const locs = c.lecons().flatMap((l) => elementsDeLecon(l).map((e) => e.loc));
  assert.equal(new Set(locs).size, locs.length);
});

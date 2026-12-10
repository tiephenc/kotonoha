// Espace Kanji : logique pure (identifiants, kanji des leçons, bilan trait par trait d'une correction, recherche, choix d'une série, états).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { polylignePourChemin, reechantillonner } from '../../src/core/kana-trace.js';
import {
  idKanji, idJournal, caractereDe, ID_VALIDE, traitsKvg, construireKanji, modeleKanji, corrigerKanji, bilanTraits, phraseCorrection,
  rechercherKanji, choisirKanjiSerie, resoudreSerie, etatKanji, SOURCE_SERIE, FACETTE,
} from '../../src/ui/app/espaces/kanji/logique.js';
import { EMPREINTE_KVG } from '../../src/ui/app/espaces/kanji/donnees.js';

const BRUT = readFileSync(new URL('../../donnees/catalogue-v1/v1-kvg.json', import.meta.url));
const KVG = JSON.parse(BRUT.toString('utf8')).valeur;
const trace = (car, { envers = [] } = {}) => traitsKvg(KVG[car]).map((d, i) => {
  const p = reechantillonner(polylignePourChemin(d), 24).map(([x, y]) => [x * 0.8 + 10, y * 0.8 + 10]);
  return envers.includes(i) ? p.reverse() : p;
});

const LECONS = [
  { numero: 2, niveau: 'N4', titre: 'Deux', kanji: [{ caractere: '日', sens: 'soleil, jour', on: 'ニチ・ジツ', kun: 'ひ・か', exemples: '日{ひ}・毎日{まいにち}' }, { caractere: '起', sens: 'se lever (bis)', on: 'キ', kun: 'お-きる', exemples: '' }] },
  { numero: 1, niveau: 'N5', titre: 'Un', kanji: [{ caractere: '起', sens: 'se lever', on: 'キ', kun: 'お-きる', exemples: '起{お}きる・起床{きしょう}' }, { caractere: '食', sens: 'manger', on: 'ショク', kun: 'た-べる', exemples: '食{た}べる' }] },
  { numero: 3, niveau: 'N4', titre: 'Sans kanji', kanji: [] },
];

test('empreinte KanjiVG : le fichier de la V2 correspond à la constante vérifiée par le navigateur', () => {
  assert.equal(createHash('sha256').update(BRUT).digest('hex'), EMPREINTE_KVG);
  assert.ok(Object.keys(KVG).length >= 2000);
});

test('identifiants : point de code hexadécimal, jamais le caractère ; aller-retour', () => {
  assert.equal(idKanji('食'), 'u98df');
  assert.equal(idJournal('u98df'), 'kanji:u98df');
  assert.equal(caractereDe('u98df'), '食');
  assert.equal(caractereDe('食'), null);
  assert.equal(caractereDe('u98df; DROP'), null);
  assert.ok(ID_VALIDE.test('u20b9f') && !ID_VALIDE.test('U98df') && !ID_VALIDE.test('u98'));
  assert.ok(!/[^A-Za-z0-9._~:#@-]/.test(idJournal(idKanji('起'))));
  assert.equal(FACETTE, 'K-ECR');
});

test('kanji des leçons : sans doublon, première leçon d’abord, lectures et exemples découpés', () => {
  const d = construireKanji(LECONS);
  assert.deepEqual(d.liste.map((k) => k.car), ['起', '食', '日']);
  const k = d.parId.get('u8d77');
  assert.deepEqual(k.lecons, [1, 2]);
  assert.equal(k.sens, 'se lever');
  assert.equal(k.niveau, 'N5');
  assert.deepEqual(k.on, ['キ']);
  assert.deepEqual(k.kun, ['お-きる']);
  assert.deepEqual(k.exemples, ['起{お}きる', '起床{きしょう}']);
  assert.deepEqual(d.parId.get(idKanji('日')).on, ['ニチ', 'ジツ']);
  assert.deepEqual([...d.parLecon.keys()], [1, 2]);
  assert.deepEqual(d.parLecon.get(1).ids, ['u8d77', 'u98df']);
});

test('traits KanjiVG : chemins séparés par « | » ; chaîne vide ou absente', () => {
  assert.equal(traitsKvg(KVG['日']).length, 4);
  assert.equal(traitsKvg(KVG['起']).length, 10);
  assert.deepEqual(traitsKvg(undefined), []);
  assert.deepEqual(traitsKvg(''), []);
});

test('correction : tracé fidèle réussi, bilan trait par trait', () => {
  const m = modeleKanji(traitsKvg(KVG['日']));
  const r = corrigerKanji(m, trace('日'));
  assert.equal(r.reussi, true);
  assert.deepEqual(r.bilan.map((b) => b.statut), ['ok', 'ok', 'ok', 'ok']);
  assert.match(phraseCorrection(r), /Tracé reconnu/);
  assert.match(phraseCorrection(r, true), /Bien recopié/);
});

test('correction : trait manquant, trait en trop, sens inversé, ordre', () => {
  const m = modeleKanji(traitsKvg(KVG['起']));
  const t = trace('起');
  const manque = corrigerKanji(m, t.slice(0, -1));
  assert.equal(manque.reussi, false);
  assert.equal(manque.bilan.at(-1).statut, 'manquant');
  assert.equal(manque.bilan.length, 10);
  const trop = corrigerKanji(m, [...t, t[0]]);
  assert.equal(trop.bilan.length, 11);
  assert.equal(trop.bilan.at(-1).statut, 'en-trop');
  const envers = corrigerKanji(m, trace('起', { envers: [0] }));
  assert.equal(envers.reussi, false);
  assert.equal(envers.bilan[0].statut, 'sens');
  const echange = [...t];
  [echange[0], echange[1]] = [echange[1], echange[0]];
  const ordre = corrigerKanji(m, echange);
  assert.equal(ordre.reussi, false);
  assert.equal(ordre.bilan[0].statut, 'ordre');
  assert.match(phraseCorrection(ordre), /à revoir/);
});

test('correction : un trait mal placé est signalé', () => {
  const m = modeleKanji(traitsKvg(KVG['日']));
  const t = trace('日');
  t[3] = t[3].map(([x, y]) => [x, y - 28]);
  const r = corrigerKanji(m, t);
  assert.equal(r.reussi, false);
  assert.ok(r.bilan.some((b) => b.statut !== 'ok'), JSON.stringify(r.bilan));
});

test('bilanTraits : sans diagnostic, un trait fautif reste signalé ; abandon', () => {
  const b = bilanTraits({ nbAttendus: 3, nbTraces: 3, fautifs: [2], diagnostics: [] });
  assert.deepEqual(b.map((x) => x.statut), ['ok', 'forme', 'ok']);
  assert.match(phraseCorrection({ abandon: true }), /Pas de souci/);
});

test('recherche : caractère, sens français, lecture en kana et en rōmaji', () => {
  const d = construireKanji(LECONS);
  assert.deepEqual(rechercherKanji(d.liste, '食').map((k) => k.car), ['食']);
  assert.deepEqual(rechercherKanji(d.liste, 'manger').map((k) => k.car), ['食']);
  assert.deepEqual(rechercherKanji(d.liste, 'Soleil').map((k) => k.car), ['日']);
  assert.ok(rechercherKanji(d.liste, 'shoku').some((k) => k.car === '食'));
  assert.ok(rechercherKanji(d.liste, 'ニチ').some((k) => k.car === '日'));
  assert.ok(rechercherKanji(d.liste, 'おきる').some((k) => k.car === '起'), 'kun entier avec okurigana');
  assert.ok(rechercherKanji(d.liste, 'okiru').some((k) => k.car === '起'));
  assert.ok(rechercherKanji(d.liste, 'にち').some((k) => k.car === '日'));
  assert.deepEqual(rechercherKanji(d.liste, ''), []);
  assert.deepEqual(rechercherKanji(d.liste, 'zzzzqq'), []);
});

/** Index des facettes factice : { 'kanji:u8d77': { history: [{ ev }], state } }. */
const indexAvec = (spec) => new Map(Object.entries(spec).map(([k, r]) => [k, [{ state: 'M1', due: null, remediate: false, ...r }]]));

test('état d’un kanji dérivé des facettes : nouveau, en cours, à revoir, maîtrisé', () => {
  const idx = indexAvec({
    'kanji:u8d77': { history: [{ ev: 'echec' }], state: 'M1' },
    'kanji:u98df': { history: [{ ev: 'ok' }], state: 'M1' },
    'kanji:u65e5': { history: [{ ev: 'ok' }], state: 'M3' },
  });
  assert.equal(etatKanji(idx, 'u8d77', 100), 'a-revoir');
  assert.equal(etatKanji(idx, 'u98df', 100), 'en-cours');
  assert.equal(etatKanji(idx, 'u65e5', 100), 'maitrise');
  assert.equal(etatKanji(idx, 'u4e00', 100), 'nouveau');
});

test('séries : priorité à revoir, en cours, nouveau, maîtrisé ; sources et niveaux', () => {
  const d = construireKanji(LECONS);
  const idx = indexAvec({ 'kanji:u98df': { history: [{ ev: 'echec' }], state: 'M1' }, 'kanji:u65e5': { history: [{ ev: 'ok' }], state: 'M3' } });
  assert.deepEqual(choisirKanjiSerie(d.liste, idx, 100, 8).map((k) => k.car), ['食', '起', '日']);
  assert.deepEqual(choisirKanjiSerie(d.liste, idx, 100, 2).map((k) => k.car), ['食', '起']);
  assert.deepEqual(resoudreSerie(d, 'revoir', idx, 100).kanji.map((k) => k.car), ['食']);
  assert.deepEqual(resoudreSerie(d, 'nouveaux', idx, 100).kanji.map((k) => k.car), ['起']);
  assert.deepEqual(resoudreSerie(d, 'n4', idx, 100).kanji.map((k) => k.car), ['日']);
  assert.deepEqual(resoudreSerie(d, 'l1', idx, 100).kanji.map((k) => k.car), ['起', '食']);
  assert.equal(resoudreSerie(d, 'l9', idx, 100), null);
  assert.equal(resoudreSerie(d, 'bizarre', idx, 100), null);
  assert.ok(SOURCE_SERIE.test('revoir') && SOURCE_SERIE.test('l12') && SOURCE_SERIE.test('n3') && !SOURCE_SERIE.test('n9') && !SOURCE_SERIE.test('../x'));
});

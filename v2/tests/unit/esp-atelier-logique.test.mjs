// Espace Atelier : logique pure (compteur, vérifications de forme, registre, grille, sujets de leçon, données V1, point d'extension).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compter, brutJa, fins, registre, verifier, eclairageParCritere, CRITERES, sujetPar, scenePar, noteRegistre, melanger, sujetDeLecon, modeleDuPoint, consigneCorrection, docDeSegment } from '../../src/ui/app/espaces/atelier/logique.js';
import { ATELIER } from '../../src/ui/app/espaces/atelier/donnees.js';
import { extension, correcteurDisponible, demanderCorrection } from '../../src/ui/app/espaces/atelier/correction.js';

test('données V1 : 12 sujets d’expression et 6 scénarios, chaque tour a des réponses commentées', () => {
  assert.equal(ATELIER.sujets.length, 12); assert.equal(ATELIER.scenarios.length, 6);
  for (const s of ATELIER.sujets) { assert.ok(s.g.length >= 2 && s.len[0] < s.len[1]); assert.equal(s.m.length, s.g.length); }
  for (const sc of ATELIER.scenarios) for (const t of sc.turns) { assert.ok(t.o.length >= 3); assert.ok(t.o.some((o) => o[1] === 'ok')); for (const o of t.o) assert.ok(['ok', 'mid', 'no'].includes(o[1]) && o[2]); }
  assert.equal(sujetPar('n4-journee').lv, 'N4'); assert.equal(scenePar('resto').lv, 'N4'); assert.equal(sujetPar('x'), null);
});
test('compter : sans espaces ni notation furigana', () => {
  assert.equal(compter('食{た}べる 日本'), 5); assert.equal(brutJa('食{た}べる'), '食べる'); assert.equal(compter(''), 0);
});
test('registre : poli, neutre ou mixte', () => {
  assert.equal(registre('私は学生です。'), 'poli'); assert.equal(registre('私は学生だ。'), 'neutre');
  assert.equal(registre('私は学生です。彼は先生だ。'), 'mixte'); assert.equal(fins('行きます。食べました。').p, 2);
});
test('verifier : longueur, ponctuation, particule doublée, points visés', () => {
  const suj = sujetPar('n4-journee');
  const v = verifier('朝起きてから顔を洗います。', suj);
  assert.equal(v.find((x) => x.id === 'longueur').k, 'info');
  assert.equal(v.find((x) => x.id === 'point-0').k, 'ok'); assert.equal(v.find((x) => x.id === 'point-1').k, 'info');
  assert.ok(verifier('今日は,天気がいいです.', null).some((x) => x.id === 'virgule'));
  assert.ok(verifier('私をを見た。', null).some((x) => x.id === 'doublon'));
  assert.ok(verifier('今 日 は', null).some((x) => x.id === 'espaces'));
});
test('grille : critères cochés par l’apprenant, éclairage automatique par critère', () => {
  assert.ok(CRITERES.length >= 6); assert.equal(new Set(CRITERES.map((c) => c.id)).size, CRITERES.length);
  const m = eclairageParCritere([{ critere: 'points', k: 'ok' }, { critere: 'points', k: 'info' }, { critere: 'longueur', k: 'ok' }]);
  assert.equal(m.points, 'info'); assert.equal(m.longueur, 'ok');
});
test('conversation : note de registre et mélange stable', () => {
  const resto = scenePar('resto');
  assert.notEqual(noteRegistre('食べる。', resto), null); assert.equal(noteRegistre('食べます。', resto), null);
  assert.deepEqual(melanger([1, 2, 3, 4], 7), melanger([1, 2, 3, 4], 7));
});
test('sujetDeLecon et modeleDuPoint : points de grammaire d’une leçon', () => {
  const base = { unites: [{ unite: '3', niveau: 'N4' }, { unite: '12', niveau: 'N4' }], grammaire: [{ id: 'g3-1', unite: '3', pat: '〜てから', mean: 'après avoir', form: 'て + から' }], exemples: [{ grammaire: 'g3-1', rang: 1, valeur: ['食べてから行く。', 'Je pars après avoir mangé.'] }] };
  const s = sujetDeLecon(base, 3);
  assert.equal(s.id, 'unite-3'); assert.deepEqual(s.g, ['てから']); assert.equal(sujetDeLecon(base, 12), null);
  const m = modeleDuPoint(base, 'てから', 3);
  assert.equal(m.exemples.length, 1); assert.equal(modeleDuPoint(base, 'ほうがいい', null), null);
});
test('point d’extension : aucun correcteur par défaut, aucune correction prétendue', async () => {
  assert.equal(extension.correcteurExterne, undefined); assert.equal(correcteurDisponible(), false);
  await assert.rejects(() => demanderCorrection('日本語', {}), (e) => e.code === 'absent');
  extension.correcteurExterne = async (t) => ({ texte: `ok ${t}` });
  try { assert.equal(correcteurDisponible(), true); assert.equal(await demanderCorrection('a', {}), 'ok a'); } finally { extension.correcteurExterne = undefined; }
  assert.match(consigneCorrection('テキスト', null, 'N4'), /Tu es professeur de japonais/);
});
test('adresses : document de production', () => { assert.equal(docDeSegment('x1'), 'ku:doc:x1'); assert.equal(docDeSegment('A B'), null); });

// Non-régression : l'Atelier se nourrit du catalogue CORRIGÉ (jamais du JSON brut du corpus).
test('baseDepuisCatalogue : corrections C-0111 (traduction) et C-0115 (rattachement) visibles dans les modèles de l’Atelier', async () => {
  const { readFile } = await import('node:fs/promises');
  const { chargerCatalogue, appliquerCorrections } = await import('../../src/core/catalogue.js');
  const { baseDepuisCatalogue } = await import('../../src/ui/app/espaces/atelier/modeles.js');
  const donnees = new URL('../../donnees/', import.meta.url);
  const brut = await chargerCatalogue((n) => readFile(new URL(`catalogue-v1/${n}`, donnees), 'utf8'), { lireSupplement: (f) => readFile(new URL(f, donnees), 'utf8') });
  const corrige = appliquerCorrections(brut, JSON.parse(await readFile(new URL('corrections/CORRECTIONS.json', donnees), 'utf8')));
  const avant = baseDepuisCatalogue(brut), apres = baseDepuisCatalogue(corrige);
  // C-0111 : la traduction corrigée remplace celle du corpus brut dans le modèle de 〜ばかりに
  const fr = (b) => modeleDuPoint(b, 'ばかりに', 145).exemples.map((e) => e.fr).join('|');
  assert.match(fr(avant), /Il est venu en mettant trois heures/);
  assert.match(fr(apres), /Rien que parce que j’avais envie de te voir, j’ai mis trois heures entières à venir\./);
  assert.doesNotMatch(fr(apres), /Il est venu en mettant trois heures/);
  // C-0115 : l'exemple g31-2#2 est rangé sous g31-1
  const sous = (b, loc) => b.exemples.find((e) => e.loc === loc).grammaire;
  assert.equal(sous(avant, 'v1:exemple:g31-2#2'), 'g31-2');
  assert.equal(sous(apres, 'v1:exemple:g31-2#2'), 'g31-1');
  assert.equal(apres.exemples.length, avant.exemples.length);
});

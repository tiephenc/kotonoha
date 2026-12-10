// NIV-0 (kana) : fichier de données, contrôle AC-0 automatique (blocs Unicode, hira ↔ kata, exhaustivité, identifiants, collisions),
// items de reconnaissance. Contrôle AUTOMATIQUE : ni relecture AC-2 / AC-3 ni certification.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chargerBloques } from '../../src/core/bloques.js';
import { controlerKana, mesurerBanque, EFFECTIFS } from '../../tools/niv0/controle.mjs';
import { banqueKana, ciblesKana, entreesLisibles } from '../../src/core/niv0-items.js';
import { controlerBanque } from '../../src/core/generation-items.js';
import { STATUSES } from '../../src/core/statut-niveau.js';

const lire = (p) => readFileSync(new URL(`../../donnees/${p}`, import.meta.url), 'utf8');
const DOC = JSON.parse(lire('niv0/kana.json'));
const BLOQUES = await chargerBloques(lire('identifiants-bloques-1890.tsv'));
const copie = () => structuredClone(DOC);
const echecs = (doc, bloques = BLOQUES) => Object.entries(controlerKana(doc, bloques).controles).filter(([, c]) => !c.ok).map(([n]) => n);
const sansKana = (doc, c) => { doc.entrees = doc.entrees.filter((e) => e.caractere !== c); return doc; };

test('fichier réel : tous les contrôles automatiques passent, effectifs attendus', () => {
  const r = controlerKana(DOC, BLOQUES);
  assert.deepEqual(echecs(DOC), []); assert.equal(r.ok, true);
  assert.deepEqual(r.effectifs.parType, EFFECTIFS);
  assert.equal(r.effectifs.hiragana, 117); assert.equal(r.effectifs.katakana, 118); assert.equal(r.effectifs.total, 235);
  assert.equal(BLOQUES.size, 1890);
});
test('46 + 46 kana de base, dakuten (20), handakuten (5), yōon (36), petits (10), ー', () => {
  const n = (e, t) => DOC.entrees.filter((x) => x.ecriture === e && x.type === t).length;
  for (const e of ['hiragana', 'katakana']) { assert.equal(n(e, 'gojuon'), 46); assert.equal(n(e, 'dakuten'), 20); assert.equal(n(e, 'handakuten'), 5); assert.equal(n(e, 'yoon'), 36); assert.equal(n(e, 'petit'), 10); }
  assert.equal(n('katakana', 'allongement'), 1);
});
test('hors échelle : aucun niveau N5-N1 attribué, statut hors-niveau adopté (D2) et inscrit au registre', () => {
  assert.equal(DOC.niveau, null); assert.equal(DOC.statutNiveau.registre, true); assert.ok(STATUSES.includes('hors-niveau'));
  for (const e of DOC.entrees) { assert.equal(e.niveau, null); assert.equal(e.statutNiveau, 'hors-niveau'); assert.equal(e.origine, 'nouveau'); }
  assert.ok(!/N[1-5]/.test(JSON.stringify(DOC.entrees)));
});
test('romanisations : points discutables documentés, valeurs Hepburn modifiée, variantes conservées', () => {
  const p = (c) => DOC.entrees.find((e) => e.caractere === c);
  assert.deepEqual(['し', 'ち', 'つ', 'ふ', 'を', 'ん'].map((c) => p(c).romanisation), ['shi', 'chi', 'tsu', 'fu', 'o', 'n']);
  assert.deepEqual(p('し').variantes, ['si']); assert.deepEqual(p('を').variantes, ['wo']);
  assert.equal(p('ぢ').romanisation, 'ji'); assert.equal(p('づ').romanisation, 'zu'); assert.deepEqual(p('ぢ').variantes, ['di', 'zi']);
  assert.ok(p('を').secondaire && p('ぢ').secondaire && !p('じ').secondaire && !p('お').secondaire);
  assert.equal(p('っ').romanisation, null); assert.equal(p('ー').romanisation, null);
  const idsPoints = DOC.points.map((x) => x.id); assert.equal(new Set(idsPoints).size, idsPoints.length);
});
test('identifiants : préfixe niv0:, stables (clé), aucun des 1 890', () => {
  assert.ok(DOC.entrees.every((e) => e.id.startsWith('niv0:')));
  assert.equal(new Set(DOC.entrees.map((e) => e.id)).size, DOC.entrees.length);
  assert.ok(DOC.entrees.every((e) => !BLOQUES.has(e.id)));
  assert.equal(DOC.entrees.find((e) => e.caractere === 'ぢ').id, 'niv0:hira:di');
});

// Mutants du contrôle : chacun doit être détecté par le contrôle visé.
test('mutant : kana manquant → exhaustivité', () => {
  assert.ok(echecs(sansKana(copie(), 'ぬ')).includes('exhaustivite'));
  assert.ok(echecs(sansKana(copie(), 'ー')).includes('exhaustivite'));
});
test('mutant : kana inattendu ou en double → exhaustivité', () => {
  const d = copie(); d.entrees.push({ ...d.entrees[0], id: 'niv0:hira:zzz', cle: 'zzz', caractere: 'ゐ', paire: null }); assert.ok(echecs(d).includes('exhaustivite'));
  const e = copie(); e.entrees.push({ ...e.entrees[0], id: 'niv0:hira:aa', cle: 'aa' }); assert.ok(echecs(e).includes('exhaustivite'));
});
test('mutant : caractère hors bloc Unicode (CJK, latin, demi-chasse, diacritique combinant) → blocs-unicode', () => {
  for (const x of ['漢', 'a', 'ｱ']) { const d = copie(); d.entrees[0].caractere = x; assert.ok(echecs(d).includes('blocs-unicode'), x); }
  const d = copie(); d.entrees.find((e) => e.caractere === 'が').caractere = 'が'; assert.ok(echecs(d).includes('blocs-unicode'));
});
test('mutant : décalage hira ↔ kata rompu, paire absente → correspondance', () => {
  const d = copie(); d.entrees.find((e) => e.id === 'niv0:kata:ka').caractere = 'キ'; assert.ok(echecs(d).includes('correspondance-hira-kata'));
  const e = copie(); e.entrees.find((x) => x.id === 'niv0:hira:ka').paire = 'niv0:kata:inexistant'; assert.ok(echecs(e).includes('correspondance-hira-kata'));
});
test('mutant : collision avec un identifiant bloqué → collision-bloques ; doublon ou préfixe → identifiants-uniques', () => {
  const d = copie(); d.entrees[0].id = [...BLOQUES][0]; assert.ok(echecs(d).includes('collision-bloques'));
  assert.ok(echecs(DOC, new Set([...BLOQUES, 'niv0:hira:a'])).includes('collision-bloques'));
  const e = copie(); e.entrees[1].id = e.entrees[0].id; assert.ok(echecs(e).includes('identifiants-uniques'));
  assert.ok(controlerKana(e, BLOQUES).controles['identifiants-uniques'].ecarts.some((x) => /en double/.test(x)));
  const f = copie(); f.entrees[0].id = 'v1:a'; assert.ok(echecs(f).includes('identifiants-uniques'));
});
test('mutant : niveau attribué, point non documenté, homophone non déclaré → champs-et-niveau / points-discutables', () => {
  const d = copie(); d.entrees[0].niveau = 'N5'; assert.ok(echecs(d).includes('champs-et-niveau'));
  const e = copie(); e.points = e.points.filter((p) => !p.caracteres.includes('し')); assert.ok(echecs(e).includes('points-discutables'));
  const f = copie(); f.entrees.find((x) => x.caractere === 'を').secondaire = false; assert.ok(echecs(f).includes('points-discutables'));
});

test('items : confusions de signes proches présentes (シ/ツ, ソ/ン, ぬ/め, わ/ね/れ)', () => {
  const items = banqueKana(DOC, 'lecture', { graine: 'c', ecriture: 'katakana' });
  const it = (c) => items.find((x) => x.extra.cible === `niv0:kata:${DOC.entrees.find((e) => e.caractere === c).cle}`);
  assert.ok(it('シ').options.includes('tsu')); assert.ok(it('ソ').options.includes('n')); assert.ok(it('ツ').options.includes('shi')); assert.ok(it('ン').options.includes('so'));
  const h = banqueKana(DOC, 'kana', { graine: 'c', ecriture: 'hiragana' });
  const k = (r) => h.find((x) => x.extra.cible === `niv0:hira:${r}`);
  assert.ok(k('nu').options.includes('め')); assert.ok(k('ne').options.includes('わ') && k('ne').options.includes('れ'));
});
test('items : aucune cible ambiguë (ぢ, づ, を exclus des clés lecture → kana), aucun distracteur de même lecture que la clé', () => {
  const cl = ciblesKana(DOC, 'kana').map((c) => c.extra.cible);
  for (const id of ['niv0:hira:di', 'niv0:hira:du', 'niv0:hira:wo', 'niv0:kata:wo']) assert.ok(!cl.includes(id), id);
  const byChar = new Map(DOC.entrees.map((e) => [e.caractere, e]));
  for (const it of banqueKana(DOC, 'kana', { graine: 'amb', ecriture: 'hiragana' })) {
    const cle = byChar.get(it.reponse).romanisation;
    for (const o of it.options) if (o !== it.reponse) assert.notEqual(byChar.get(o).romanisation, cle, it.id);
  }
  for (const it of banqueKana(DOC, 'lecture', { graine: 'amb' })) assert.equal(it.options.filter((o) => o === it.reponse).length, 1);
});
test('items : kana sans lecture propre (petits, ー) exclus ; effectifs', () => {
  assert.equal(entreesLisibles(DOC).length, 235 - 21);   // 235 − 10 petits hiragana − 10 petits katakana − ー
  assert.equal(banqueKana(DOC, 'lecture', { graine: 1 }).length, 214 - 6);   // moins ぢゃ, ぢゅ, ぢょ et leurs katakana : hors parcours assert.equal(banqueKana(DOC, 'kana', { graine: 1 }).length, 202);
});
test('items : déterministes pour une graine, contrôle §5.7 conforme sur la banque réelle', () => {
  assert.deepEqual(banqueKana(DOC, 'lecture', { graine: 'd' }), banqueKana(DOC, 'lecture', { graine: 'd' }));
  assert.notDeepEqual(banqueKana(DOC, 'lecture', { graine: 'd' }), banqueKana(DOC, 'lecture', { graine: 'e' }));
  const m = mesurerBanque(DOC);
  for (const s of ['lecture', 'kana']) { assert.equal(m[s].ok, true, s); assert.ok(m[s].positions.ecartMax <= 5); }
  for (const e of ['hiragana', 'katakana']) for (const s of ['lecture', 'kana']) assert.equal(controlerBanque(banqueKana(DOC, s, { graine: 'p', ecriture: e })).ok, true, `${e}/${s}`);
});
test('rapport enregistré : sha256 du fichier et contrôles à jour', () => {
  const r = JSON.parse(lire('controles/AC0-NIV0.json'));
  assert.equal(r.sha256, createHash('sha256').update(lire('niv0/kana.json')).digest('hex')); assert.equal(r.ok, true);
});

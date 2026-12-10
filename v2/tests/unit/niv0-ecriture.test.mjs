// Écriture interactive des kana : items d'écriture (identité stable, facette S-ECR), enregistrement au journal, planification par le moteur,
// file de reprise, route, et format de l'extraction KanjiVG (donnees/niv0/kana-traces.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { enregistrerReponse, formatDe } from '../../src/app/reponses.js';
import { validate } from '../../src/core/ops.js';
import { consolidate } from '../../src/core/consolidation.js';
import { preparerRevision, jourLocal } from '../../src/core/revision.js';
import { groupesParcours } from '../../src/core/niv0-lecon.js';
import { idItemEcriture, sujetEcriture, itemEcriture, itemsEcriture, groupesEcriture, aUnTrace, avancementEcriture, ordreSeance, reinserer, MAX_REPRISES, ECART_REPRISE } from '../../src/core/niv0-ecriture.js';
import { creerSession } from '../../src/core/exercices.js';
import { melangerItem } from '../../src/core/melange.js';
import { analyser, hashEcriture } from '../../src/ui/app/routeur.js';
import { extraireTraits, codeKvg, signesUnitaires, LICENCE } from '../../tools/niv0/extraire-traces-kana.mjs';

const lire = (p) => JSON.parse(readFileSync(new URL(`../../donnees/${p}`, import.meta.url), 'utf8'));
const KANA = lire('niv0/kana.json'), TRACES = lire('niv0/kana-traces.json');
const ITEMS = itemsEcriture(KANA, TRACES);
const A = ITEMS.find((i) => i.entreeId === 'niv0:hira:a');
const T0 = Date.UTC(2026, 10, 15, 10);
const ouvrir = () => openJournal({ store: memoryStore({}), now: () => T0 });

test('extraction : licence, source, empreintes, traits ordonnés pour chaque signe d’un caractère', () => {
  assert.equal(TRACES.licence, 'CC BY-SA 3.0 — KanjiVG, Ulrich Apel');
  assert.equal(TRACES.licence, LICENCE);
  assert.match(TRACES.source.base, /^https:\/\/raw\.githubusercontent\.com\/KanjiVG\/kanjivg\/master\/kanji\/$/);
  assert.match(TRACES.source.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(TRACES.cadre, 109);
  const attendus = signesUnitaires(KANA);
  assert.equal(Object.keys(TRACES.kana).length, attendus.length);
  for (const s of attendus) {
    const k = TRACES.kana[s.id];
    assert.ok(k, s.id);
    assert.equal(k.caractere, s.caractere);
    assert.equal(k.code, codeKvg(s.caractere));
    assert.match(k.sha256, /^[0-9a-f]{64}$/);
    assert.ok(k.url.endsWith(`${k.code}.svg`));
    assert.ok(k.traits.length >= 1 && k.traits.every((d) => /^M[-\d.]/.test(d)));
  }
  // les 46 hiragana et 46 katakana de base sont tous présents
  const base = KANA.entrees.filter((e) => e.type === 'gojuon');
  assert.equal(base.length, 92);
  assert.ok(base.every((e) => TRACES.kana[e.id]));
  assert.equal(TRACES.kana['niv0:hira:a'].traits.length, 3);
  assert.equal(TRACES.kana['niv0:kata:a'].code, '030a2');
});

test('extraction : lecture d’un SVG KanjiVG, ordre des traits et refus des numérotations cassées', () => {
  const svg = '<g><path id="kvg:03042-s2" d="M1,1c1,1,2,2,3,3"/><path id="kvg:03042-s1" d="M5,5c1,1,2,2,3,3"/></g>';
  assert.deepEqual(extraireTraits(svg, '03042'), ['M5,5c1,1,2,2,3,3', 'M1,1c1,1,2,2,3,3']);
  assert.throws(() => extraireTraits('<path id="kvg:03042-s2" d="M1,1l1,1"/>', '03042'), /non continue/);
  assert.throws(() => extraireTraits('<g/>', '03042'), /aucun trait/);
  assert.throws(() => extraireTraits('<path id="kvg:0304a-s1" d="M1,1l1,1"/>', '03042'), /autre signe/);
});

test('item d’écriture : identité stable et déterministe, dans la nomenclature NIV-0, facette S-ECR, hors-niveau', () => {
  assert.equal(idItemEcriture('niv0:hira:a'), 'niv0:item:ecriture:hira:a');
  assert.equal(A.id, 'niv0:item:ecriture:hira:a');
  assert.equal(A.element, 'niv0:hira:a'); assert.equal(A.facette, 'S-ECR'); assert.equal(A.type, 'trace');
  assert.equal(A.statut, 'hors-niveau'); assert.equal(A.niveau, null);
  assert.equal(sujetEcriture('niv0:hira:a'), 'kf:niv0:hira:a#S-ECR');
  assert.deepEqual(itemsEcriture(KANA, TRACES).map((i) => i.id), ITEMS.map((i) => i.id));
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  assert.equal(A.copie, false);
  assert.match(A.question, /^Écrivez en hiragana le signe qui se lit « a »\.$/);
  // signe sans lecture propre ou à lecture partagée : le signe est montré, c'est une copie
  const ji = itemEcriture(KANA.entrees.find((e) => e.id === 'niv0:hira:dji' || (e.caractere === 'ぢ')), TRACES);
  assert.equal(ji.copie, true); assert.match(ji.question, /ぢ/);
  const petit = itemEcriture(KANA.entrees.find((e) => e.caractere === 'ぁ'), TRACES);
  assert.equal(petit.copie, true);
  // un petit kana porte une disposition à une partie (petit, en bas à gauche de sa case) ; sa consigne le dit
  assert.equal(petit.disposition.parties.length, 1); assert.equal(petit.disposition.parties[0].petit, true); assert.equal(petit.disposition.largeur, 109);
  assert.match(petit.question, /Petit signe : écrivez-le petit, en bas à gauche de la case./);
  // un yōon (きゃ) a un item, de même nomenclature, composé du tracé de き puis de celui de ゃ ; hors parcours (ぢゃ…) : pas d'item
  const kya = ITEMS.find((i) => i.entreeId === 'niv0:hira:kya');
  assert.equal(kya.id, 'niv0:item:ecriture:hira:kya'); assert.equal(kya.facette, 'S-ECR'); assert.equal(kya.copie, false);
  assert.equal(kya.traits.length, TRACES.kana['niv0:hira:ki'].traits.length + TRACES.kana['niv0:hira:xya'].traits.length);
  assert.deepEqual(kya.traits, [...TRACES.kana['niv0:hira:ki'].traits, ...TRACES.kana['niv0:hira:xya'].traits]);
  assert.equal(kya.disposition.parties.length, 2); assert.equal(kya.disposition.parties[1].petit, true); assert.ok(kya.disposition.largeur > 109);
  assert.match(kya.question, /se lit « kya ». Deux caractères/);
  assert.equal(sujetEcriture('niv0:hira:kya'), 'kf:niv0:hira:kya#S-ECR');
  assert.equal(itemEcriture(KANA.entrees.find((e) => e.id === 'niv0:hira:dya'), TRACES), null);
  // pas de tracé : pas d'item
  assert.equal(itemEcriture({ id: 'niv0:hira:zzz', caractere: 'ＸＹ', ecriture: 'hiragana', romanisation: 'zz', type: 'yoon' }, TRACES), null);
});

test('groupes d’écriture : ceux du parcours, restreints aux signes tracés', () => {
  const g = groupesEcriture(groupesParcours(KANA), TRACES);
  assert.ok(g.length > 0 && g.length <= 86);
  assert.ok(g.every((x) => x.signes.every((s) => aUnTrace(s, TRACES))));
  assert.equal(g[0].id, 'g01');
});

test('une tentative est UNE opération `answer` valide sur la facette S-ECR, avec ses preuves ; l’aide est tracée', async () => {
  const j = await ouvrir();
  const { op } = await enregistrerReponse(j, A, { ok: true, ms: 5000 });
  assert.deepEqual(validate(op), []);
  assert.equal(op.type, 'answer');
  assert.equal(op.subject, 'kf:niv0:hira:a#S-ECR');
  assert.deepEqual(op.payload, { ok: true, ctx: 'pratique', item: 'kc:niv0:item:ecriture:hira:a', fmt: 'trace', prv: 4, ms: 5000 });
  const aide = await enregistrerReponse(j, A, { ok: true, aid: 'decisive' });
  assert.equal(aide.op.payload.aid, 'decisive'); assert.deepEqual(validate(aide.op), []);
  assert.deepEqual(formatDe({ type: 'trace', copie: true }), { fmt: 'trace-copie', prv: 3 });
  assert.equal(j.view.learn['kf:niv0:hira:a#S-ECR'].n, 2);
  assert.deepEqual(avancementEcriture({ signes: [{ id: 'niv0:hira:a' }, { id: 'niv0:hira:i' }] }, j.view), { total: 2, essayes: 1, reussis: 1 });
});

test('le moteur planifie l’item d’écriture : réussi puis dû, il est proposé par la révision ; raté seul, il n’est pas ordonnancé mais repris le lendemain', async () => {
  const j = await ouvrir();
  await enregistrerReponse(j, A, { ok: true });
  const c = consolidate(j.derived);
  assert.equal(c.facets['kf:niv0:hira:a#S-ECR'].state, 'M2');
  const dans = (jours) => preparerRevision({ derived: j.derived, banque: ITEMS, maintenant: T0 + jours * 864e5 });
  assert.equal(dans(0).etat, 'vide');
  const r = dans(10);
  assert.equal(r.etat, 'a-reviser');
  assert.equal(r.file.length, 1);
  assert.equal(r.file[0].item.id, A.id);
  assert.equal(r.file[0].facette, 'S-ECR');
  // une réponse aidée ne fait pas entrer en consolidation ; un échec isolé non plus
  const j2 = await ouvrir();
  await enregistrerReponse(j2, A, { ok: true, aid: 'decisive' });
  await enregistrerReponse(j2, ITEMS[1], { ok: false });
  // cycle 22 (02 §11.6) : l'échec n'est pas ordonnancé (aucune échéance FSRS) mais le signe raté est repris le lendemain ; l'aidé ne l'est pas
  const r2 = preparerRevision({ derived: j2.derived, banque: ITEMS, maintenant: T0 + 30 * 864e5 });
  assert.equal(r2.dues, 0); assert.equal(r2.reprises, 1); assert.equal(r2.file.length, 1);
  assert.equal(r2.file[0].item.id, ITEMS[1].id); assert.equal(r2.file[0].reprise, true);
  // réussi puis raté : la facette passe en reprise et reste due
  const j3 = await ouvrir();
  await enregistrerReponse(j3, A, { ok: true });
  await enregistrerReponse(j3, A, { ok: false });
  assert.equal(preparerRevision({ derived: j3.derived, banque: ITEMS, maintenant: T0 + 10 * 864e5 }).etat, 'a-reviser');
  assert.ok(jourLocal(T0) > 0);
});

test('une session accepte l’item d’écriture (verdict de la correction) et ne le mélange pas', () => {
  const s = creerSession([A]);
  assert.throws(() => s.evaluer(0), /invalide/);
  assert.equal(s.evaluer({ reussi: true }), true);
  assert.equal(s.repondre({ reussi: false }).juste, false);
  assert.equal(s.resume().justes, 0);
  assert.equal(melangerItem(A, 'g'), A);
});

test('file de reprise : un kana raté revient plus tôt, au plus MAX_REPRISES fois ; les kana à reprendre passent en tête', async () => {
  const file = ITEMS.slice(1, 8);
  let reprises = {};
  const r1 = reinserer(file, A, reprises);
  assert.equal(r1.reinsere, true);
  assert.equal(r1.file.indexOf(A), ECART_REPRISE);
  assert.equal(r1.file.length, file.length + 1);
  assert.equal(file.length, 7);            // entrée non modifiée
  reprises = r1.reprises;
  const r2 = reinserer(file, A, reprises);
  assert.equal(r2.reinsere, true); reprises = r2.reprises;
  const r3 = reinserer(file, A, reprises);
  assert.equal(r3.reinsere, false); assert.equal(MAX_REPRISES, 2);
  assert.equal(reinserer([], A, {}).file.length, 1);   // file vide : en fin de file
  // ordre de séance : déterministe ; un kana raté (facette en échec) vient en premier
  const j = await ouvrir();
  const cible = ITEMS[5];
  await enregistrerReponse(j, cible, { ok: false });
  await enregistrerReponse(j, ITEMS[2], { ok: true });
  const facets = consolidate(j.derived).facets;
  const o1 = ordreSeance(ITEMS.slice(0, 10), { facets, learn: j.view.learn, graine: 'x' });
  assert.deepEqual(o1.map((i) => i.id), ordreSeance(ITEMS.slice(0, 10), { facets, learn: j.view.learn, graine: 'x' }).map((i) => i.id));
  assert.equal(o1.length, 10);
  assert.equal(o1[0].id, cible.id);
});

test('route : #/kana/ecrire et #/kana/ecrire/g01, groupes inconnus introuvables', () => {
  assert.deepEqual(analyser('#/kana/ecrire'), { vue: 'kana', mode: 'ecrire' });
  assert.deepEqual(analyser('#/kana/ecrire/g12'), { vue: 'kana', mode: 'ecrire', groupe: 'g12' });
  assert.equal(analyser('#/kana/ecrire/zz').vue, 'introuvable');
  assert.deepEqual(analyser('#/kana/g01'), { vue: 'kana', groupe: 'g01' });
  assert.equal(hashEcriture(), '#/kana/ecrire'); assert.equal(hashEcriture('g03'), '#/kana/ecrire/g03');
});

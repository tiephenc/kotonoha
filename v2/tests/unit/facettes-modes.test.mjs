// PROTOTYPE (proposition facettes v3, hors projet) : modes « jusqu'à M4 » et « retrait à M5 », I-1 et I-2.
// Codes définitifs (P-COMP, P-EMP, O-DIS, S-LEC, S-ECR ; anciens Z-). Le journal de référence des 11 facettes actuelles doit donner exactement les
// mêmes états et le même plan qu'avec le moteur PH-3 d'origine (non-régression).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive } from '../../src/core/derive.js';
import { consolidate, facetSubject, elementState, plan, scheduled, modeOf, FACETS } from '../../src/core/consolidation.js';
import * as ORIG from './reference/consolidation-ph3-origine.js';

const T0 = 1_794_000_000_000, DAY = 864e5;
const PHO = 'kc:pho.tsu-su', KANA = 'kc:kana.shi', PRA = 'kc:pra.kotowari';
const F3 = facetSubject(PHO, 'O-DIS'), F4 = facetSubject(KANA, 'S-LEC'), F5 = facetSubject(KANA, 'S-ECR');
const F1 = facetSubject(PRA, 'P-COMP'), F2 = facetSubject(PRA, 'P-EMP');
const BUDGET = { budgetSec: 3600 };

async function learner() {
  let t = T0; const j = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  const ans = async (d, subject, p) => { t = T0 + d * DAY; return j.record('answer', subject, p); };
  const state = () => consolidate(derive(j.ops));
  return { j, ans, state, at: (s) => state().facets[s], planAt: (d) => plan(state().facets, Math.floor(T0 / DAY) + d, BUDGET) };
}
const inPlan = (p, s) => p.due.some((x) => x.subject === s) || p.deferred.some((x) => x.subject === s);
/** M2 → M3 → M4 en trois réponses : deux occasions espacées, puis un item inédit mobilisé après ≥ 21 j. */
async function toM4(L, s, prod = false) {
  await L.ans(0, s, { ok: true, item: 'kc:ex.a', fmt: 'qcm', prv: prod ? 4 : 3 });
  await L.ans(4, s, { ok: true, item: 'kc:ex.b', fmt: 'oral', prv: prod ? 4 : 3 });
  await L.ans(30, s, { ok: true, item: 'kc:ex.c', fresh: true, mob: true, prv: 7 });
}

test('modes déclarés : 11 facettes actuelles en continu ; F3 jusqu’à M4 ; F4 et F5 retrait à M5', () => {
  for (const f of Object.keys(ORIG.FACETS)) { assert.equal(modeOf(f), 'continu', f); assert.deepEqual(FACETS[f], ORIG.FACETS[f], `${f} inchangée`); }
  assert.equal(modeOf('O-DIS'), 'jusqua-M4');
  assert.equal(modeOf('S-LEC'), 'retrait-M5'); assert.equal(modeOf('S-ECR'), 'retrait-M5');
  assert.equal(modeOf('P-COMP'), 'continu'); assert.equal(modeOf('P-EMP'), 'continu');
});

test('jusqu’à M4 : à M4, la facette sort du plan (dû et charge) mais garde son état ; jamais de M5', async () => {
  const L = await learner(); await toM4(L, F3);
  assert.equal(L.at(F3).state, 'M4');
  const p = L.planAt(2000);
  assert.ok(!inPlan(p, F3), 'hors du plan même échue');
  assert.equal(p.load7, 0, 'hors de la charge de la semaine');
  assert.equal(scheduled(L.at(F3)), false);
  // réexposition en écoute : une réussite rapide après plus de 60 jours ne donne pas M5
  await L.ans(120, F3, { ok: true, item: 'kc:ec.d', ms: 500 });
  assert.equal(L.at(F3).state, 'M4', 'pas d’état M5 pour la phonétique');
  assert.equal(elementState(L.state().facets, PHO, ['O-DIS']), 'M4', 'état maximal d’un OBJ-PHO : M4');
});

test('jusqu’à M4 : un échec en écoute applique RT-2 (MF, retour au plan), puis M4 de nouveau et nouvelle sortie', async () => {
  const L = await learner(); await toM4(L, F3);
  await L.ans(60, F3, { ok: false, item: 'kc:ec.e' });
  assert.equal(L.at(F3).state, 'MF');
  assert.ok(inPlan(L.planAt(2000), F3), 'revient dans le plan');
  await L.ans(90, F3, { ok: true, item: 'kc:ex.f' });
  assert.equal(L.at(F3).state, 'M4', 'réussite espacée de ≥ 21 j : état antérieur');
  assert.ok(!inPlan(L.planAt(2000), F3));
});

test('retrait à M5 : à M5 le kana sort du plan ; une réussite ultérieure le laisse retiré', async () => {
  const L = await learner(); await toM4(L, F4);
  await L.ans(100, F4, { ok: true, item: 'kc:ex.g', ms: 900 });
  assert.equal(L.at(F4).state, 'M5');
  assert.ok(!inPlan(L.planAt(3000), F4));
  await L.ans(400, F4, { ok: true, item: 'kc:ex.h', ms: 800 });
  assert.equal(L.at(F4).state, 'M5'); assert.ok(!inPlan(L.planAt(3000), F4));
});

test('retour en MF après retrait (proposition) : un échec ramène le kana dans le plan ; récupération selon l’intervalle', async () => {
  const L = await learner(); await toM4(L, F4);
  await L.ans(100, F4, { ok: true, item: 'kc:ex.g', ms: 900 });
  await L.ans(300, F4, { ok: false, item: 'kc:ex.shi-tsu' }); // confusion シ / ツ dans un exercice
  assert.equal(L.at(F4).state, 'MF'); assert.equal(L.at(F4).prior, 'M5');
  assert.ok(inPlan(L.planAt(3000), F4), 'de nouveau ordonnancé');
  await L.ans(310, F4, { ok: true, item: 'kc:ex.i' });
  assert.equal(L.at(F4).state, 'M3', 'intervalle de 10 j : M3, pas M5');
  assert.ok(inPlan(L.planAt(3000), F4));
});

test('retour en MF après retrait : réussite après ≥ 60 j → M5 et nouveau retrait ; deux échecs consécutifs → M2, jamais M0', async () => {
  const A = await learner(); await toM4(A, F4);
  await A.ans(100, F4, { ok: true, item: 'kc:ex.g', ms: 900 });
  await A.ans(300, F4, { ok: false, item: 'kc:ex.j' });
  await A.ans(380, F4, { ok: true, item: 'kc:ex.k' });
  assert.equal(A.at(F4).state, 'M5'); assert.ok(!inPlan(A.planAt(3000), F4));
  const B = await learner(); await toM4(B, F4);
  await B.ans(100, F4, { ok: true, item: 'kc:ex.g', ms: 900 });
  await B.ans(300, F4, { ok: false, item: 'kc:ex.j' }); await B.ans(301, F4, { ok: false, item: 'kc:ex.k' });
  assert.equal(B.at(F4).state, 'M2', 'RT-2 : MF ne revient pas à M0');
  assert.ok(inPlan(B.planAt(3000), F4));
});

test('F5 (écriture, productive) : le rappel est exigé pour M3, puis même retrait à M5', async () => {
  const L = await learner();
  await L.ans(0, F5, { ok: true, item: 'kc:ex.a', fmt: 'trace', prv: 3 });
  await L.ans(4, F5, { ok: true, item: 'kc:ex.b', fmt: 'qcm', prv: 3 });
  assert.equal(L.at(F5).state, 'M2', 'facette productive sans rappel : pas M3');
  const M = await learner(); await toM4(M, F5, true);
  assert.equal(M.at(F5).state, 'M4');
  await M.ans(100, F5, { ok: true, item: 'kc:ex.g', ms: 1500 });
  assert.equal(M.at(F5).state, 'M5'); assert.ok(!inPlan(M.planAt(3000), F5));
});

test('cas limite : F3 sur un mot (avec V-ORA) serait plafonnée à M4 ; « un élément, un genre » le refuse', async () => {
  const L = await learner(); const MOT = 'kc:w.tsuki';
  await L.ans(0, facetSubject(MOT, 'V-ORA'), { ok: true, item: 'kc:ex.a' });
  await L.ans(1, facetSubject(MOT, 'O-DIS'), { ok: true, item: 'kc:ex.b' });
  const s = L.state();
  assert.deepEqual(s.anomalies, ['genres mêlés : kc:w.tsuki (mot, phonetique)']);
  assert.equal(elementState(s.facets, MOT, ['V-ORA']), 'M2', 'le mot garde son état, non plafonné');
});

test('I-1 : un élément, un genre ; une collocation portée comme usage pragmatique sur un mot est refusée (anomalie)', async () => {
  const L = await learner(); const MOT = 'kc:w.keiken-wo-tsumu';
  await L.ans(0, facetSubject(MOT, 'V-EMP'), { ok: true, item: 'kc:ex.a' });
  await L.ans(1, facetSubject(MOT, 'P-EMP'), { ok: true, item: 'kc:ex.b' });
  const s = L.state();
  assert.deepEqual(s.anomalies, ['genres mêlés : kc:w.keiken-wo-tsumu (mot, pragmatique)']);
  assert.ok(!s.facets[facetSubject(MOT, 'P-EMP')], 'la réponse n’est pas comptée');
  assert.equal(s.facets[facetSubject(MOT, 'V-EMP')].state, 'M2', 'la facette V-EMP reste intacte');
});

test('I-2 : la compréhension pragmatique (F1) est une facette distincte de V-SEN, avec son propre calibrage', async () => {
  const L = await learner();
  for (const [d, ok] of [[0, true], [3, true], [9, false], [15, true]]) await L.ans(d, F1, { ok, item: `kc:sc.${d}`, fmt: 'situation' });
  const s = L.state();
  assert.equal(FACETS['P-COMP'].prod, false);
  assert.ok(s.calibration.pragmatique && !s.calibration.mot, 'calibrage séparé (02 §11.4)');
  assert.equal(s.facets[F1].facet, 'P-COMP');
  await L.ans(20, F2, { ok: true, item: 'kc:sc.x', prv: 4 });
  assert.ok(L.state().facets[F2], 'F2 se déclare sur le même élément OBJ-PRA (même genre)');
});

test('non-régression : sur un journal des 11 facettes actuelles, états, anomalies et plan identiques au moteur d’origine', async () => {
  const L = await learner(); let x = 7;
  const rnd = () => (x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const facets = Object.keys(ORIG.FACETS);
  const kind = { mot: 'kc:w.a', kanji: 'kc:k.b', grammaire: 'kc:g.c' };
  for (let i = 0; i < 400; i++) {
    const f = facets[Math.floor(rnd() * facets.length)], it = kind[ORIG.FACETS[f].kind];
    await L.ans(Math.floor(i * 1.7), facetSubject(it, f), { ok: rnd() > 0.25, item: `kc:ex.${Math.floor(rnd() * 9)}`, fmt: rnd() > 0.5 ? 'qcm' : 'oral', prv: 1 + Math.floor(rnd() * 7), fresh: rnd() > 0.5 || undefined, mob: rnd() > 0.7 || undefined, ms: Math.floor(rnd() * 8000) });
  }
  const d = derive(L.j.ops), a = ORIG.consolidate(d), b = consolidate(d);
  assert.deepEqual(b, a);
  const states = new Set(Object.values(a.facets).map((r) => r.state));
  assert.ok(states.size >= 3, `journal varié : ${[...states]}`);
  for (const day of [Math.floor(T0 / DAY) + 100, Math.floor(T0 / DAY) + 800]) assert.deepEqual(plan(b.facets, day, BUDGET), ORIG.plan(a.facets, day, BUDGET));
});

test('compatibilité : un moteur d’origine lit des réponses F1 à F5 sans échouer (anomalies « facette inconnue »)', async () => {
  const L = await learner(); await toM4(L, F3); await L.ans(5, F4, { ok: true, item: 'kc:ex.z' });
  const a = ORIG.consolidate(derive(L.j.ops));
  assert.equal(a.anomalies.length, 4); assert.ok(a.anomalies.every((m) => m.startsWith('facette inconnue')));
  assert.deepEqual(a.facets, {});
});

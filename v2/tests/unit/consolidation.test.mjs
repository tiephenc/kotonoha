// Tests du moteur de consolidation (MOD-04) : FSRS-4.5 identique à la V1, états M0 à M5 et MF,
// règles RT-1 à RT-4, coupures, convergence entre appareils, charge bornée, variation des items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive } from '../../src/core/derive.js';
import { validate, makeOp, SCHEMA } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { W, initial, review, interval, retrievability } from '../../src/core/fsrs.js';
import { consolidate, facetSubject, parseFacet, elementState, plan, pickItem, ORDER, THRESHOLDS } from '../../src/core/consolidation.js';

const T0 = 1_794_000_000_000, DAY = 864e5;
const day0 = Math.floor(T0 / DAY);
const MOT = 'kc:w.keiken', SEN = facetSubject(MOT, 'V-SEN'), FOR = facetSubject(MOT, 'V-FOR');

/** Journal dont l'horloge se règle au jour près. */
async function learner() {
  let t = T0; const store = memoryStore();
  const j = await openJournal({ store, now: () => (t += 1000) });
  const on = (d) => { t = T0 + d * DAY; };
  const ans = async (d, subject, p) => { on(d); return j.record('answer', subject, p); };
  const state = (o) => consolidate(derive(j.ops), o);
  return { j, store, on, ans, state, at: (s) => state().facets[s] };
}

// Formules de la V1 (index.html, bloc « FSRS-4.5 »), recopiées telles quelles comme référence.
const FW = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const FDEC = -0.5, FFAC = 19 / 81;
const fclampD = (d) => Math.min(10, Math.max(1, d)), fD0 = (g) => fclampD(FW[4] - (g - 3) * FW[5]);
const fR = (t, s) => Math.pow(1 + FFAC * t / s, FDEC);
const fNextD = (d, g) => fclampD(FW[7] * fD0(4) + (1 - FW[7]) * (d - FW[6] * (g - 3)));
const fRecall = (d, s, r, g) => s * (1 + Math.exp(FW[8]) * (11 - d) * Math.pow(s, -FW[9]) * (Math.exp((1 - r) * FW[10]) - 1) * (g === 2 ? FW[15] : 1) * (g === 4 ? FW[16] : 1));
const fForget = (d, s, r) => Math.min(s, FW[11] * Math.pow(d, -FW[12]) * (Math.pow(s + 1, FW[13]) - 1) * Math.exp((1 - r) * FW[14]));
function v1Review(s0, g, t) { const r = fR(t, s0.st), df = fNextD(s0.df, g); const st = g === 1 ? fForget(df, s0.st, r) : fRecall(df, s0.st, r, g); return { st: +(+st).toFixed(3), df: +(+df).toFixed(3) }; }

test('FSRS-4.5 : mêmes paramètres et mêmes résultats que la V1 sur une suite de révisions', () => {
  assert.deepEqual([...W], FW);
  // la V1 arrondit la stabilité et la difficulté à 3 décimales dès la première réponse (fin de fsrsNext)
  let mine = initial(3), ref = { st: +FW[2].toFixed(3), df: +fD0(3).toFixed(3) };
  assert.equal(mine.s, +FW[2].toFixed(3)); assert.equal(mine.d, ref.df);
  const seq = [[3, 4], [3, 9], [1, 20], [2, 3], [3, 6], [4, 15], [3, 40], [1, 2], [3, 1], [3, 12]];
  for (const [g, t] of seq) {
    mine = review(mine, g, t); ref = v1Review(ref, g, t);
    assert.equal(mine.s, ref.st, `stabilité après note ${g} à ${t} j`); assert.equal(mine.d, ref.df, 'difficulté');
  }
  // 400 révisions aléatoires à graine fixe : mêmes valeurs que la V1, arrondi compris
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 400; k++) { const g = 1 + Math.floor(rnd() * 4), t = Math.floor(rnd() * 60); mine = review(mine, g, t); ref = v1Review(ref, g, t); assert.equal(mine.s, ref.st); assert.equal(mine.d, ref.df); }
  assert.equal(interval(12.4), 12, 'à 0,9 l’intervalle vaut la stabilité');
  assert.ok(interval(10, 0.8) > interval(10, 0.9) && interval(10, 0.95) < interval(10, 0.9));
  assert.throws(() => interval(10, 0.79), /hors bornes/); assert.throws(() => interval(10, 0.96), /hors bornes/);
  assert.throws(() => review(mine, 5, 1), /note FSRS invalide/);
  assert.ok(Math.abs(retrievability(10, 10) - 0.9) < 1e-12);
});

test('schéma 2 : preuves d’une réponse validées ; présentation (expose) ; une opération de schéma 1 reste lisible', () => {
  const base = { dev: newId('dev', undefined, T0), hlc: [T0, 0], t: T0 };
  assert.equal(SCHEMA, 3); // schéma 3 (fiches) : champs et types ajoutés seulement, les preuves du schéma 2 inchangées
  const ok = makeOp({ ...base, type: 'answer', subject: SEN, payload: { ok: true, item: 'kc:ex.keiken-1', fmt: 'qcm', prv: 2, aid: 'aucune', fresh: true, mob: true, ms: 2400 } });
  assert.deepEqual(validate(ok), []);
  const bad = (payload) => validate({ ...ok, payload });
  assert.ok(bad({ ok: true, aid: 'beaucoup' }).length, 'aide inconnue');
  assert.ok(bad({ ok: true, prv: 9 }).length, 'niveau de preuve hors bornes');
  assert.ok(bad({ ok: true, fmt: 'Une phrase libre' }).length, 'aucun texte libre');
  assert.ok(bad({ ok: true, fresh: false }).length, 'marqueur présent ou absent, jamais faux');
  assert.deepEqual(validate({ ...ok, type: 'expose', payload: {} }), []);
  assert.ok(validate({ ...ok, type: 'expose', subject: MOT, payload: {} }).length, 'présentation d’une facette seulement');
  assert.deepEqual(validate({ ...ok, s: 1, payload: { ok: true, ms: 900 } }), [], 'schéma 1');
  assert.deepEqual(validate({ ...ok, s: 2 }), [], 'schéma 2');
  assert.ok(validate({ ...ok, s: SCHEMA + 1 }).some((e) => e.startsWith('schéma plus récent')));
  assert.deepEqual(parseFacet(FOR), { item: MOT, facet: 'V-FOR' });
  assert.equal(parseFacet('kf:w.keiken#X-ABC'), null);
});

test('entrée en consolidation (RM-K01) : M0 → M1 à la présentation ; un échec avant la première réussite ne programme rien', async () => {
  const L = await learner();
  L.on(0); await L.j.record('expose', SEN, {});
  assert.equal(L.at(SEN).state, 'M1');
  await L.ans(0, SEN, { ok: false, item: 'kc:ex.a', fmt: 'qcm' });
  assert.equal(L.at(SEN).state, 'M1'); assert.equal(L.at(SEN).fsrs, null, 'réenseigné, pas révisé');
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  const r = L.at(SEN);
  assert.equal(r.state, 'M2'); assert.equal(r.fsrs.s, initial(3).s); assert.equal(r.due, day0 + interval(initial(3).s));
});

test('M2 → M3 : deux occasions espacées, deux items ou formats, stabilité ≥ 7 j ; rappel exigé pour une facette productive', async () => {
  const L = await learner();
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.b', fmt: 'qcm' });
  assert.equal(L.at(SEN).state, 'M2', 'même jour : une seule occasion');
  await L.ans(4, SEN, { ok: true, item: 'kc:ex.b', fmt: 'qcm' });
  const r = L.at(SEN);
  assert.ok(r.fsrs.s >= THRESHOLDS.m3Stability, `stabilité ${r.fsrs.s}`);
  assert.equal(r.state, 'M3');
  // productive : sans rappel (PRV ≥ 4), pas de M3
  await L.ans(0, FOR, { ok: true, item: 'kc:ex.a', fmt: 'qcm', prv: 2 });
  await L.ans(4, FOR, { ok: true, item: 'kc:ex.b', fmt: 'qcm', prv: 2 });
  await L.ans(12, FOR, { ok: true, item: 'kc:ex.c', fmt: 'qcm', prv: 2 });
  assert.equal(L.at(FOR).state, 'M2', 'aucune combinaison de reconnaissances ne suffit');
  await L.ans(30, FOR, { ok: true, item: 'kc:ex.d', fmt: 'saisie', prv: 4 });
  assert.equal(L.at(FOR).state, 'M3');
});

test('M3 exige une stabilité d’au moins 7 jours : deux réussites sur deux jours consécutifs ne suffisent pas', async () => {
  const L = await learner();
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  await L.ans(1, SEN, { ok: true, item: 'kc:ex.b', fmt: 'saisie' });
  const r = L.at(SEN);
  assert.ok(r.fsrs.s < THRESHOLDS.m3Stability, `stabilité ${r.fsrs.s}`);
  assert.equal(r.state, 'M2');
});

test('RT-1 : une réussite avec aide décisive ne fait rien progresser ; PRV-1 n’a aucune valeur de preuve', async () => {
  const L = await learner();
  await L.ans(0, SEN, { ok: true, aid: 'decisive', item: 'kc:ex.a' });
  await L.ans(0, SEN, { ok: true, prv: 1 });
  assert.equal(L.at(SEN).state, 'M0'); assert.equal(L.at(SEN).aided, 1);
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  const before = L.at(SEN);
  await L.ans(5, SEN, { ok: true, aid: 'decisive', item: 'kc:ex.b', fmt: 'saisie' });
  const after = L.at(SEN);
  assert.equal(after.state, 'M2'); assert.deepEqual(after.fsrs, before.fsrs); assert.equal(after.last, before.last);
  await L.ans(5, SEN, { ok: true, aid: 'partielle', item: 'kc:ex.c', fmt: 'saisie' });
  assert.ok(L.at(SEN).fsrs.s < review(before.fsrs, 3, 5).s, 'aide partielle : note « difficile »');
});

test('RT-2 : échec en M3 → MF ; réussite espacée → état antérieur ; deux échecs consécutifs → M2', async () => {
  const L = await learner();
  for (const [d, i] of [[0, 'a'], [4, 'b']]) await L.ans(d, SEN, { ok: true, item: `kc:ex.${i}`, fmt: 'qcm' });
  assert.equal(L.at(SEN).state, 'M3');
  await L.ans(20, SEN, { ok: false, item: 'kc:ex.c' });
  assert.equal(L.at(SEN).state, 'MF'); assert.equal(L.at(SEN).prior, 'M3');
  await L.ans(20, SEN, { ok: true, item: 'kc:ex.d' });
  assert.equal(L.at(SEN).state, 'MF', 'le même jour : pas d’intervalle réel');
  await L.ans(22, SEN, { ok: true, item: 'kc:ex.a' });
  assert.equal(L.at(SEN).state, 'M3');
  await L.ans(40, SEN, { ok: false }); await L.ans(41, SEN, { ok: false });
  const r = L.at(SEN);
  assert.equal(r.state, 'M2'); assert.equal(r.lapses, 3); assert.deepEqual(r.days, [], 'les preuves repartent de M2');
  assert.notEqual(r.state, 'M0', 'ne revient jamais à M0');
});

test('RT-3 : en simulation, un échec isolé ne fait pas régresser ; l’élément est signalé', async () => {
  const L = await learner();
  for (const [d, i] of [[0, 'a'], [4, 'b']]) await L.ans(d, SEN, { ok: true, item: `kc:ex.${i}`, fmt: 'qcm' });
  const before = L.at(SEN);
  await L.ans(10, SEN, { ok: false, ctx: 'simulation' });
  const r = L.at(SEN);
  assert.equal(r.state, 'M3'); assert.equal(r.reactivate, true); assert.deepEqual(r.fsrs, before.fsrs);
});

test('RT-4 : présumé connu au diagnostic : M2, ou M3 avec deux items de deux formats', async () => {
  const L = await learner();
  await L.ans(0, SEN, { ok: true, ctx: 'evaluation', item: 'kc:ex.a', fmt: 'qcm' });
  assert.equal(L.at(SEN).state, 'M2');
  await L.ans(0, SEN, { ok: true, ctx: 'evaluation', item: 'kc:ex.b', fmt: 'qcm' });
  assert.equal(L.at(SEN).state, 'M2', 'un seul format');
  await L.ans(0, SEN, { ok: true, ctx: 'evaluation', item: 'kc:ex.c', fmt: 'saisie' });
  assert.equal(L.at(SEN).state, 'M3');
});

test('M4 : item inédit après ≥ 21 j et mobilisation en contexte ; M5 : réussite rapide après ≥ 60 j', async () => {
  const L = await learner();
  for (const [d, i] of [[0, 'a'], [4, 'b']]) await L.ans(d, SEN, { ok: true, item: `kc:ex.${i}`, fmt: 'qcm' });
  await L.ans(26, SEN, { ok: true, item: 'kc:ex.c', fresh: true });
  assert.equal(L.at(SEN).state, 'M3', 'pas de preuve de mobilisation');
  await L.ans(30, SEN, { ok: true, item: 'kc:tx.lecture-3', mob: true, prv: 7 });
  assert.equal(L.at(SEN).state, 'M3', 'intervalle de 4 jours : pas M4');
  await L.ans(55, SEN, { ok: true, item: 'kc:ex.e', fresh: true, prv: 2 });
  assert.equal(L.at(SEN).state, 'M3', 'une reconnaissance (PRV-2) ne suffit pas');
  await L.ans(80, SEN, { ok: true, item: 'kc:ex.f', fresh: true, prv: 3 });
  assert.equal(L.at(SEN).state, 'M4');
  await L.ans(100, SEN, { ok: true, item: 'kc:ex.g', ms: 1200 });
  assert.equal(L.at(SEN).state, 'M4', 'intervalle < 60 j');
  await L.ans(170, SEN, { ok: true, item: 'kc:ex.h', ms: 9000 });
  assert.equal(L.at(SEN).state, 'M4', 'réponse lente');
  await L.ans(240, SEN, { ok: true, item: 'kc:ex.i', ms: 1500 });
  assert.equal(L.at(SEN).state, 'M5');
  assert.equal(elementState(L.state().facets, MOT, ['V-SEN']), 'M5');
  assert.equal(elementState(L.state().facets, MOT, ['V-SEN', 'V-LEC']), 'M0', 'l’élément vaut sa facette requise la plus faible');
});

test('coupure « recommencer » : les réponses neutralisées ne comptent plus ; annulation de la coupure : tout revient', async () => {
  const L = await learner();
  for (const [d, i] of [[0, 'a'], [4, 'b']]) await L.ans(d, SEN, { ok: true, item: `kc:ex.${i}`, fmt: 'qcm' });
  const before = L.at(SEN);
  L.on(10); const c = await L.j.restart();
  assert.equal(L.at(SEN), undefined, 'aucune facette active');
  await L.j.uncut(c.cut);
  assert.deepEqual(L.at(SEN), before);
});

test('convergence : deux appareils qui reçoivent les mêmes opérations dans un ordre différent ont les mêmes états', async () => {
  const A = await learner();
  for (const [d, i, ok] of [[0, 'a', true], [3, 'b', true], [9, 'c', false], [11, 'd', true], [30, 'e', true]]) await A.ans(d, SEN, { ok, item: `kc:ex.${i}`, fmt: i < 'c' ? 'qcm' : 'saisie' });
  for (const d of [0, 2, 8]) await A.ans(d, FOR, { ok: true, prv: 4, item: `kc:ex.f${d}`, fmt: 'saisie' });
  const ops = A.j.ops;
  const B = await learner(); await B.j.receive([...ops].reverse(), []);
  const C = await learner(); await C.j.receive([...ops.slice(3), ...ops.slice(0, 3)], []);
  assert.deepEqual(B.state(), A.state()); assert.deepEqual(C.state(), A.state());
});

test('charge bornée (02 §11.7) : part du budget, ordre par probabilité de rappel, prérequis d’abord, aucun report n’est une dette', async () => {
  const L = await learner();
  const items = Array.from({ length: 30 }, (_, i) => facetSubject(`kc:w.m${String(i).padStart(2, '0')}`, 'V-SEN'));
  for (const [i, s] of items.entries()) await L.ans(i % 3, s, { ok: true, item: 'kc:ex.a', fmt: 'qcm' }); // entrées décalées
  const { facets } = L.state();
  const p = plan(facets, day0 + 40, { budgetSec: 600, share: 0.4, secPerReview: 20 }); // 12 révisions possibles
  assert.equal(p.due.length, 12); assert.equal(p.deferred.length, 18);
  for (let k = 1; k < p.due.length; k++) assert.ok(p.due[k - 1].r <= p.due[k].r, 'probabilité de rappel croissante');
  assert.equal(p.introduceNew, true, '30 révisions projetées pour 84 possibles sur 7 jours');
  assert.equal(plan(facets, day0 + 40, { budgetSec: 100 }).introduceNew, false, '30 projetées pour 14 possibles : on ralentit les nouveautés');
  const pri = plan(facets, day0 + 40, { budgetSec: 600, priority: new Set(['kc:w.m29']) });
  assert.equal(pri.due[0].subject, items[29]);
  // le lendemain, les reportées sont toujours proposées, sans surplus
  const next = plan(facets, day0 + 41, { budgetSec: 600 });
  assert.equal(next.due.length + next.deferred.length, 30); assert.equal(next.due.length, 12);
  assert.throws(() => plan(facets, day0, { budgetSec: 0 }), /budget invalide/);
  assert.equal(plan(facets, day0, { budgetSec: 14400 }).introduceNew, true);
});

test('variation des items (F-K01 CA5) : jamais le même deux fois de suite ; inédit d’abord ; puis le moins récemment employé', async () => {
  const L = await learner();
  const bank = ['kc:ex.a', 'kc:ex.b', 'kc:ex.c'];
  assert.equal(pickItem(undefined, bank), 'kc:ex.a');
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  assert.equal(pickItem(L.at(SEN), bank), 'kc:ex.b');
  await L.ans(3, SEN, { ok: true, item: 'kc:ex.b', fmt: 'qcm' }); await L.ans(9, SEN, { ok: true, item: 'kc:ex.c', fmt: 'qcm' });
  assert.equal(pickItem(L.at(SEN), bank), 'kc:ex.a', 'le moins récemment employé');
  await L.ans(20, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  assert.equal(pickItem(L.at(SEN), bank), 'kc:ex.b');
  assert.equal(pickItem(L.at(SEN), ['kc:ex.a']), 'kc:ex.a', 'banque d’un seul item');
  assert.equal(pickItem(L.at(SEN), []), null);
});

test('surveillance de calibrage (02 §11.4) et remédiation après 4 oublis', async () => {
  const L = await learner();
  await L.ans(0, SEN, { ok: true, item: 'kc:ex.a', fmt: 'qcm' });
  for (const d of [2, 3, 4, 5]) await L.ans(d, SEN, { ok: false });
  const s = L.state();
  assert.equal(s.calibration.mot.n, 4); assert.equal(s.calibration.mot.observed, 0);
  assert.ok(s.calibration.mot.predicted > 0);
  assert.equal(s.facets[SEN].remediate, true);
  assert.equal(s.facets[SEN].state, 'M2');
});

test('propriétés sur 40 suites aléatoires à graine fixe : bornes FSRS, échéance future, un seul pas de maîtrise par réponse', async () => {
  let seed = 20261115; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let run = 0; run < 40; run++) {
    const L = await learner(); let d = 0, prev = 'M0';
    const subject = facetSubject(`kc:w.p${run}`, ['V-SEN', 'V-FOR', 'K-LCT', 'G-PROD'][run % 4]);
    for (let k = 0; k < 25; k++) {
      d += Math.floor(rnd() * 30);
      const p = { ok: rnd() < 0.75, item: `kc:ex.${Math.floor(rnd() * 5)}`, fmt: rnd() < 0.5 ? 'qcm' : 'saisie', prv: 2 + Math.floor(rnd() * 6), ms: Math.floor(rnd() * 8000) };
      if (rnd() < 0.2) p.fresh = true; if (rnd() < 0.15) p.mob = true;
      await L.ans(d, subject, p);
      const r = L.at(subject);
      if (r.fsrs) { assert.ok(r.fsrs.d >= 1 && r.fsrs.d <= 10); assert.ok(r.fsrs.s > 0); assert.ok(r.due > r.last); }
      const up = ORDER.indexOf(r.state) - ORDER.indexOf(prev);
      const restored = prev === 'MF' && ['M3', 'M4', 'M5'].includes(r.state);
      assert.ok(up <= 1 || restored || (prev === 'M0' && r.state === 'M2') || (prev === 'M2' && r.state === 'M3' && up === 2), `${prev} → ${r.state}`);
      if (r.state === 'M4' && prev === 'M3') assert.ok(p.fresh && r.mob);
      prev = r.state;
    }
  }
});

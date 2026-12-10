// Séance quotidienne : réglages lus et bornés, jours de repos, blocs dont la durée totale ne dépasse jamais la durée
// visée, raison de chaque bloc, nouveautés suspendues en cas de charge élevée ; budget transmis au moteur de révision.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reglagesSeance, codeRepos, jourSemaine, estRepos, seanceDuJour, budgetRevision, DUREES, DUREE_DEFAUT } from '../../src/core/seance.js';
import { preparerRevision, jourLocal } from '../../src/core/revision.js';

const lireDe = (o) => (s, d) => (s in o ? o[s] : d);
const LUNDI = jourLocal(new Date(2026, 10, 30, 12).getTime()); // lundi 30 novembre 2026

test('réglages : défauts, valeurs invalides ramenées au défaut, semaine entière de repos refusée', () => {
  assert.deepEqual(reglagesSeance(lireDe({})), { duree: DUREE_DEFAUT, charge: 'normale', repos: [] });
  assert.deepEqual(reglagesSeance(lireDe({ 'seance.duree': 7, 'seance.charge': 'x', 'seance.repos': '9a0' })), { duree: DUREE_DEFAUT, charge: 'normale', repos: [0] });
  assert.deepEqual(reglagesSeance(lireDe({ 'seance.repos': '0123456' })).repos, []);
  assert.equal(codeRepos([6, 0, 6]), '06');
  assert.equal(budgetRevision({ duree: 20, charge: 'soutenue' }).budgetSec, 1200);
});

test('jours de repos : jour de la semaine local, aucune tâche ce jour-là', () => {
  assert.equal(jourSemaine(LUNDI), 1);
  assert.equal(estRepos(LUNDI + 6, [0]), true); // dimanche
  const s = seanceDuJour({ reglages: { duree: 15, charge: 'normale', repos: [1] }, jour: LUNDI, revision: { etat: 'a-reviser', minutes: 5, file: [1] }, lecon: { numero: 1 } });
  assert.equal(s.repos, true);
  assert.deepEqual(s.blocs, []);
});

test('blocs : révisions puis leçon, total ≤ durée visée pour toutes les durées, raison sur chaque bloc', () => {
  for (const duree of DUREES) for (const minutes of [1, 4, 9, 30, 90]) {
    const s = seanceDuJour({ reglages: { duree, charge: 'normale', repos: [] }, jour: LUNDI, revision: { etat: 'a-reviser', minutes, file: [1] }, lecon: { numero: 3 } });
    assert.ok(s.total <= duree, `${duree} min, ${minutes} min de révisions : ${s.total}`);
    assert.equal(s.blocs[0].type, 'revision');
    assert.ok(s.blocs.every((b) => b.raison && b.minutes > 0));
    if (!s.blocs.some((b) => b.type === 'lecon')) assert.ok(s.sansNouveaute);
  }
  const chargee = seanceDuJour({ reglages: { duree: 30, charge: 'normale', repos: [] }, jour: LUNDI, revision: { etat: 'a-reviser', minutes: 5, file: [1], chargeElevee: true }, lecon: { numero: 3 } });
  assert.deepEqual(chargee.blocs.map((b) => b.type), ['revision']);
  assert.match(chargee.sansNouveaute, /révisions/);
  assert.deepEqual(seanceDuJour({ reglages: { duree: 15, charge: 'normale', repos: [] }, jour: LUNDI, revision: { etat: 'vide', minutes: 1, file: [] }, lecon: { numero: 1 } }).blocs.map((b) => b.type), ['lecon']);
});

test('moteur de révision : la part et le budget réglés bornent la file, le reste est reporté', () => {
  const t0 = Date.UTC(2026, 0, 1), sorted = [], banque = [];
  for (let i = 0; i < 80; i++) { // 80 dues : au-delà des 9 × 7 = 63 révisions servies en une semaine à 10 min, charge légère
    const subject = `kf:e${i}#V-SEN`;
    sorted.push({ op: `o${i}`, type: 'answer', subject, t: t0, payload: { ok: true, ms: 4000, item: `kc:q${i}`, fmt: 'qcm', prv: 2 } });
    banque.push({ id: `q${i}`, element: `e${i}`, facette: 'V-SEN', statut: 'verifie', question: 'q', options: ['a', 'b'], reponse: 0 });
  }
  const derived = { sorted, neutralized: [] }, maintenant = t0 + 90 * 864e5;
  const n = (o) => preparerRevision({ derived, banque, maintenant, ...o }).file.length;
  assert.equal(n(budgetRevision({ duree: 15, charge: 'normale' })), 18); // 900 s × 40 % / 20 s
  assert.equal(n(budgetRevision({ duree: 15, charge: 'legere' })), 13);
  assert.equal(n(budgetRevision({ duree: 30, charge: 'soutenue' })), 54);
  assert.equal(preparerRevision({ derived, banque, maintenant, ...budgetRevision({ duree: 10, charge: 'legere' }) }).chargeElevee, true);
});

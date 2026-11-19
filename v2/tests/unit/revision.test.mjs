// PH-4 : séance de révision (PX-04). Éléments dus selon le moteur de consolidation ; Q-12 jamais contournée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { enregistrerReponse } from '../../src/app/reponses.js';
import { preparerRevision, jourLocal } from '../../src/core/revision.js';

const JOUR = 864e5, T0 = Date.UTC(2026, 10, 1, 10);
const item = (id, element, statut = 'verifie', facette = 'V-LEC') => ({ id, element, facette, statut, source: 'demo', question: 'Q ' + id, options: ['A', 'B', 'C'], reponse: 0, explication: 'E' });
async function journalAvecReponse(t, it, ok = true) {
  let maintenant = t;
  const j = await openJournal({ store: memoryStore(), now: () => maintenant });
  await enregistrerReponse(j, it, { ok });
  return { j, avance: (t2) => { maintenant = t2; } };
}

test('journal vide : rien à réviser, aucune échéance', async () => {
  const j = await openJournal({ store: memoryStore(), now: () => T0 });
  const r = preparerRevision({ derived: j.derived, banque: [], maintenant: T0 });
  assert.equal(r.etat, 'vide'); assert.deepEqual(r.file, []); assert.equal(r.prochaine, null); assert.equal(r.dues, 0);
});

test('un élément répondu aujourd’hui n’est pas dû : état vide avec sa prochaine échéance ; plus tard, il est dû', async () => {
  const banque = [item('d:1', 'e.un'), item('d:2', 'e.un')];
  const { j } = await journalAvecReponse(T0, banque[0]);
  const jourT0 = jourLocal(T0);
  const auj = preparerRevision({ derived: j.derived, banque, maintenant: T0 });
  assert.equal(auj.etat, 'vide');
  assert.ok(auj.prochaine > jourT0, 'échéance dans le futur');
  const tard = preparerRevision({ derived: j.derived, banque, maintenant: T0 + 60 * JOUR });
  assert.equal(tard.etat, 'a-reviser'); assert.equal(tard.file.length, 1);
  assert.equal(tard.file[0].facette, 'V-LEC');
  assert.equal(tard.file[0].item.id, 'd:2');            // jamais le même item deux fois de suite (banque de deux items)
  for (let g = 0; g < 30; g++) assert.equal(preparerRevision({ derived: j.derived, banque, maintenant: T0 + 60 * JOUR, graine: g }).file[0].item.id, 'd:2', `graine ${g}`);   // quel que soit l'ordre de la banque
  assert.equal(tard.minutes, 1);
});

test('Q-12 : un item au statut non admis n’est jamais servi en révision (plafond de 10 %, statuts estimés, non-disponible, inconnu)', async () => {
  const dues = async (banque) => { const { j } = await journalAvecReponse(T0, item('d:0', 'e.un')); return preparerRevision({ derived: j.derived, banque, maintenant: T0 + 60 * JOUR }); };
  for (const statut of ['estime-v1', 'estime-un-repere', 'estime-editorial-nouveau', 'non-disponible', 'inconnu', null]) {
    const r = await dues([item('d:9', 'e.un', statut)]);
    assert.equal(r.etat, 'indisponible', String(statut)); assert.equal(r.file.length, 0); assert.equal(r.sansContenu, 1);
  }
  // plafond de 10 % de la banque admise : 1 estimé pour 9 vérifiés est admis, 2 estimés pour 8 vérifiés ne le sont pas
  const neuf = [...Array.from({ length: 9 }, (_, k) => item('v:' + k, 'autre.' + k)), item('e:1', 'e.un', 'estime-v1')];
  const ok = await dues(neuf);
  assert.equal(ok.etat, 'a-reviser'); assert.equal(ok.file[0].item.id, 'e:1');
  assert.ok(ok.rapport.parStatut['estime-v1'] <= 1);
  const huit = [...Array.from({ length: 8 }, (_, k) => item('v:' + k, 'autre.' + k)), item('e:1', 'e.un', 'estime-v1'), item('e:2', 'e.un', 'estime-v1')];
  const non = await dues(huit);
  assert.equal(non.etat, 'indisponible'); assert.equal(non.file.length, 0);
});

test('un élément dû sans aucun item de banque : état « indisponible », jamais un item d’un autre élément', async () => {
  const { j } = await journalAvecReponse(T0, item('d:0', 'e.un'));
  const r = preparerRevision({ derived: j.derived, banque: [item('x:1', 'e.autre')], maintenant: T0 + 60 * JOUR });
  assert.equal(r.etat, 'indisponible'); assert.equal(r.file.length, 0);
});

test('une réponse neutralisée par une coupure ne rend plus l’élément dû', async () => {
  const { j } = await journalAvecReponse(T0, item('d:0', 'e.un'));
  await j.restart();
  const r = preparerRevision({ derived: j.derived, banque: [item('d:1', 'e.un')], maintenant: T0 + 60 * JOUR });
  assert.equal(r.etat, 'vide');
});

test('02 §11.6 : un élément manqué au premier essai n’est pas révisé (FSRS), il est repris le lendemain, puis entre en consolidation s’il est réussi', async () => {
  const banque = [item('r:1', 'e.manque', 'estime-v1')];
  const { j, avance } = await journalAvecReponse(T0, banque[0], false);
  const auj = preparerRevision({ derived: j.derived, banque, personnel: true, maintenant: T0 });
  assert.equal(auj.etat, 'vide'); assert.equal(auj.reprises, 0); // pas de reprise le jour même : la correction vient d'être lue
  const demain = preparerRevision({ derived: j.derived, banque, personnel: true, maintenant: T0 + JOUR });
  assert.equal(demain.etat, 'a-reviser'); assert.equal(demain.reprises, 1); assert.equal(demain.file[0].reprise, true); assert.equal(demain.file[0].item.id, 'r:1');
  assert.equal(demain.dues, 0); // aucune échéance FSRS créée par l'échec
  // hors étude personnelle, Q-12 s'applique aussi aux reprises : un item estimé n'est jamais servi
  assert.equal(preparerRevision({ derived: j.derived, banque, personnel: false, maintenant: T0 + JOUR }).file.length, 0);
  avance(T0 + JOUR); await enregistrerReponse(j, banque[0], { ok: true });
  const apres = preparerRevision({ derived: j.derived, banque, personnel: true, maintenant: T0 + JOUR });
  assert.equal(apres.reprises, 0); assert.equal(apres.etat, 'vide'); assert.ok(apres.prochaine > jourLocal(T0 + JOUR)); // réussi : entré en M2, échéance future
});

test('reprises : au plus MAX_REPRISES par séance, les plus anciennes d’abord', async () => {
  const { MAX_REPRISES } = await import('../../src/core/revision.js');
  let t = T0;
  const j = await openJournal({ store: memoryStore(), now: () => t });
  const banque = Array.from({ length: MAX_REPRISES + 3 }, (_, k) => item(`m:${String(k).padStart(2, '0')}`, `e.m${k}`, 'estime-v1'));
  for (const [k, it] of banque.entries()) { t = T0 + k * 1000; await enregistrerReponse(j, it, { ok: false }); }
  const r = preparerRevision({ derived: j.derived, banque, personnel: true, maintenant: T0 + 2 * JOUR });
  assert.equal(r.reprises, MAX_REPRISES); assert.equal(r.file.length, MAX_REPRISES);
});

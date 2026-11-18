// Statut `hors-niveau` (décision D2, 2026-11-18) : refusé en examen et en simulation JLPT, admis en entraînement SANS être compté
// comme estimé, jamais présenté comme certifié ni comme d'un niveau. Le comportement des cinq statuts existants reste inchangé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectionner, PLAFONNES, PLAFOND } from '../../src/core/selection-evaluation.js';
import { statusOf, label, FORBIDDEN, applyOverlay, STATUSES, ESTIMATED, HORS_NIVEAU } from '../../src/core/statut-niveau.js';

const mk = (prefix, statut, k) => Array.from({ length: k }, (_, i) => ({ id: `${prefix}${String(i).padStart(4, '0')}`, statut }));
const ids = (r) => r.items.map((it) => it.id);
const count = (r, s) => r.items.filter((it) => it.statut === s).length;
const MIX = [...mk('v', 'verifie', 30), ...mk('e1', 'estime-v1', 30), ...mk('r', 'estime-un-repere', 30), ...mk('d', 'estime-editorial-nouveau', 30), ...mk('x', 'non-disponible', 30)];

test('registre : hors-niveau est un statut connu, ni estimé ni plafonné ; les cinq autres sont inchangés', () => {
  assert.equal(HORS_NIVEAU, 'hors-niveau');
  assert.deepEqual([...STATUSES], ['verifie', 'estime-un-repere', 'estime-v1', 'estime-editorial-nouveau', 'non-disponible', 'hors-niveau']);
  assert.deepEqual([...ESTIMATED], ['estime-un-repere', 'estime-v1', 'estime-editorial-nouveau']);
  assert.deepEqual([...PLAFONNES], [...ESTIMATED]); assert.equal(PLAFOND, 0.10);
  assert.ok(!ESTIMATED.includes(HORS_NIVEAU) && !PLAFONNES.includes(HORS_NIVEAU));
});

test('(a) examen noté ou simulation JLPT : un item hors-niveau est TOUJOURS refusé, même sans autre item disponible', () => {
  const H = mk('h', 'hors-niveau', 30);
  const r = selectionner([...MIX.slice(0, 30), ...H], { mode: 'examen', n: 60, graine: 3 });
  assert.equal(r.items.length, 30); assert.equal(count(r, 'hors-niveau'), 0); assert.equal(r.rapport.parRaison['examen-hors-niveau'], 30);
  assert.equal(r.rapport.complet, false); assert.match(r.rapport.motif, /aucun item estimé n’est ajouté/);
  const seul = selectionner(H, { mode: 'examen', n: 10, graine: 1 });
  assert.equal(seul.items.length, 0); assert.equal(seul.rapport.parRaison['examen-hors-niveau'], 30);
  for (let g = 0; g < 20; g++) assert.equal(count(selectionner([...MIX, ...H], { mode: 'examen', n: 25, graine: g }), 'hors-niveau'), 0);
});

test('(b) entraînement : un item hors-niveau est admis et n’est PAS compté comme estimé', () => {
  const H = mk('h', 'hors-niveau', 100), E = mk('e', 'estime-v1', 20);
  const r = selectionner([...H, ...E], { mode: 'entrainement', n: 50, graine: 5 });
  assert.equal(r.items.length, 50); assert.equal(count(r, 'estime-v1'), 5); assert.equal(count(r, 'hors-niveau'), 45);   // 10 % de 50 = 5 estimés, hors-niveau hors plafond
  assert.equal(r.rapport.partEstimee, 0.1); assert.equal(r.rapport.plafondApplique, 5);
  assert.ok(r.rapport.itemsEstimes.every((x) => x.statut === 'estime-v1')); assert.equal(r.rapport.itemsEstimes.length, 5);
  assert.equal(r.rapport.parStatut['hors-niveau'], 45); assert.deepEqual(r.rapport.statutsPlafonnes, [...ESTIMATED]);
  // même plafond qu’avec des items vérifiés : le comptage des estimés ne voit pas la différence
  const V = H.map((it) => ({ ...it, statut: 'verifie' }));
  const rv = selectionner([...V, ...E], { mode: 'entrainement', n: 50, graine: 5 });
  assert.deepEqual(ids(r), ids(rv)); assert.equal(rv.rapport.plafondApplique, r.rapport.plafondApplique);
  // exactement 10 % : 18 hors-niveau et 2 estimés pour 20 demandés ; avec 17 et 3, la sélection est raccourcie à 18 (un seul estimé), comme pour les vérifiés
  assert.equal(count(selectionner([...mk('h', 'hors-niveau', 18), ...mk('e', 'estime-v1', 2)], { mode: 'entrainement', n: 20, graine: 1 }), 'estime-v1'), 2);
  const court = selectionner([...mk('h', 'hors-niveau', 17), ...mk('e', 'estime-v1', 3)], { mode: 'entrainement', n: 20, graine: 1 });
  assert.equal(count(court, 'estime-v1'), 1); assert.equal(court.items.length, 18);
  // corpus 100 % hors-niveau : tout est admis, aucun plafond consommé
  const tout = selectionner(H, { mode: 'entrainement', n: 100, graine: 2 });
  assert.equal(tout.items.length, 100); assert.equal(tout.rapport.partEstimee, 0); assert.deepEqual(tout.rapport.itemsEstimes, []);
});

test('(c) jamais certifié ni d’un niveau JLPT : un item hors-niveau porteur d’un niveau ou d’une certification est écarté dans tous les modes', () => {
  const faux = [{ id: 'a', statut: 'hors-niveau', niveau: 'N5' }, { id: 'b', statut: 'hors-niveau', niveauAffiche: 'N4' }, { id: 'c', statut: 'hors-niveau', certifie: true }];
  const bon = [{ id: 'd', statut: 'hors-niveau', niveau: null }, { id: 'e', statut: 'hors-niveau' }];
  for (const mode of ['examen', 'entrainement']) {
    const r = selectionner([...faux, ...bon], { mode, n: 10, graine: 1 });
    assert.deepEqual([...ids(r)].sort(), mode === 'examen' ? [] : ['d', 'e']);
    assert.equal(r.rapport.parRaison['hors-niveau-incoherent'], 3);
  }
  const s = statusOf({ horsNiveau: true, nouveau: true });
  assert.equal(s.statut, 'hors-niveau'); assert.equal(s.niveau, null);
  for (const el of [{ horsNiveau: true, v1: 'N5' }, { horsNiveau: true, propose: 'N4' }, { horsNiveau: true, reperes: [{ source: 'x', licence: 'verifiee', date: '2026-11-01', niveau: 'N5' }] }]) assert.throws(() => statusOf(el), /hors-niveau/);
  const l = label(s); assert.ok(!/N[1-5]/.test(l) && !FORBIDDEN.test(l), l); assert.match(l, /Hors échelle JLPT/);
  assert.throws(() => applyOverlay({ a: {} }, [{ id: 'a', date: '2026-12-01', statut: 'hors-niveau', niveau: 'N5' }]), /hors-niveau ne porte aucun niveau/);
  assert.equal(applyOverlay({ a: {} }, [{ id: 'a', date: '2026-12-01', statut: 'hors-niveau', niveau: null }]).a.niveauAffiche, null);
});

test('statuts existants inchangés : calcul des statuts et sélection identiques avec ou sans hors-niveau dans le corpus', () => {
  const R = (source, origine, niveau) => ({ source, origine, licence: 'verifiee', date: '2026-11-01', niveau });
  const attendu = [[{ v1: 'N4' }, 'estime-v1', 'N4'], [{ nouveau: true }, 'non-disponible', null], [{ nouveau: true, reperes: [R('A', 'oa', 'N4')] }, 'estime-un-repere', 'N4'],
    [{ nouveau: true, reperes: [R('A', 'oa', 'N4'), R('B', 'ob', 'N4')] }, 'verifie', 'N4']];
  for (const [el, statut, niveau] of attendu) { const s = statusOf(el); assert.equal(s.statut, statut); assert.equal(s.niveau, niveau); }
  const ed = statusOf({ nouveau: true, propose: 'N3', derniereRecherche: '2026-11-15', justification: { utilite: 'u', frequence: 'f', progression: 'p' } }, { d55a: true });
  assert.equal(ed.statut, 'estime-editorial-nouveau'); assert.equal(ed.niveau, 'N3');
  assert.equal(statusOf({ horsNiveau: false, nouveau: true }).statut, 'non-disponible');      // seul `horsNiveau: true` déclare le statut
  const H = mk('h', 'hors-niveau', 40);
  const ex = selectionner(MIX, { mode: 'examen', n: 20, graine: 7 }), exH = selectionner([...MIX, ...H], { mode: 'examen', n: 20, graine: 7 });
  assert.deepEqual(ids(ex), ids(exH)); assert.equal(ex.rapport.parRaison['examen-niveau-estime'], 90); assert.equal(exH.rapport.parRaison['examen-niveau-estime'], 90);
  const tr = selectionner(MIX, { mode: 'entrainement', n: 40, graine: 7 });
  assert.equal(count(tr, 'non-disponible'), 0); assert.ok(count(tr, 'estime-v1') + count(tr, 'estime-un-repere') + count(tr, 'estime-editorial-nouveau') <= 4);
  assert.throws(() => selectionner(MIX, { mode: 'entrainement', n: 5, plafond: 0.5 }), /option inconnue/);
});

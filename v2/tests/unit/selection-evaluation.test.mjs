import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectionner, PLAFONNES_DEFAUT, PLAFONNES_LITTERAL, maxPlafonnes } from '../../src/core/selection-evaluation.js';
import { statusOf } from '../../src/core/statut-niveau.js';

const mk = (prefix, statut, k) => Array.from({ length: k }, (_, i) => ({ id: `${prefix}${String(i).padStart(4, '0')}`, statut }));
const ids = (r) => r.items.map((it) => it.id);
const count = (r, s) => r.items.filter((it) => it.statut === s).length;
const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };
const MIX = [...mk('v', 'verifie', 30), ...mk('e1', 'estime-v1', 30), ...mk('r', 'estime-un-repere', 30),
  ...mk('d', 'estime-editorial-nouveau', 30), ...mk('x', 'non-disponible', 30)];

// ——— Règle 8 : examens notés ———
test('examen : seuls les items vérifiés sont retenus, dans les deux interprétations', () => {
  for (const statutsPlafonnes of [PLAFONNES_DEFAUT, PLAFONNES_LITTERAL]) {
    const r = selectionner(MIX, { mode: 'examen', n: 20, graine: 7, statutsPlafonnes });
    assert.equal(r.items.length, 20); assert.ok(r.items.every((it) => it.statut === 'verifie'));
    assert.equal(r.rapport.partEstimee, 0); assert.deepEqual(r.rapport.itemsEstimes, []); assert.equal(r.rapport.complet, true);
    assert.equal(r.rapport.parRaison['examen-niveau-estime'], 90); assert.equal(r.rapport.parRaison['non-disponible'], 30);
  }
});

test('examen : nombre insuffisant de vérifiés, jamais complété par des estimés, motif explicite', () => {
  const corpus = [...mk('v', 'verifie', 3), ...mk('e1', 'estime-v1', 50), ...mk('r', 'estime-un-repere', 50)];
  const r = selectionner(corpus, { mode: 'examen', n: 10, graine: 1 });
  assert.equal(r.items.length, 3); assert.equal(r.rapport.complet, false);
  assert.ok(r.items.every((it) => it.statut === 'verifie'));
  assert.match(r.rapport.motif, /3 item\(s\).*10 demandé\(s\).*aucun item estimé/);
});

test('examen : bornes 0, 9, 10, 11, 100 items vérifiés disponibles pour 10 demandés', () => {
  for (const [k, attendu] of [[0, 0], [9, 9], [10, 10], [11, 10], [100, 10]]) {
    const r = selectionner([...mk('v', 'verifie', k), ...mk('e', 'estime-v1', 100)], { mode: 'examen', n: 10, graine: 3 });
    assert.equal(r.items.length, attendu, `k=${k}`); assert.equal(r.rapport.complet, attendu === 10);
    assert.equal(count(r, 'estime-v1'), 0);
  }
});

// ——— Règle 9 : entraînement plafonné ———
test('entraînement : plafond de 10 % arrondi vers le bas, aux bornes 0, 9, 10, 11, 100', () => {
  const corpus = [...mk('v', 'verifie', 500), ...mk('r', 'estime-un-repere', 500), ...mk('d', 'estime-editorial-nouveau', 500)];
  for (const [n, cap] of [[0, 0], [9, 0], [10, 1], [11, 1], [19, 1], [20, 2], [100, 10]]) {
    for (const graine of [1, 2, 3]) {
      const r = selectionner(corpus, { mode: 'entrainement', n, graine });
      const plaf = count(r, 'estime-un-repere') + count(r, 'estime-editorial-nouveau');
      assert.equal(r.items.length, n, `n=${n}`); assert.equal(r.rapport.plafondApplique, cap, `n=${n}`);
      assert.equal(plaf, cap, `n=${n} graine=${graine} : plafond atteint, jamais dépassé`);
      assert.ok(r.rapport.partPlafonnee <= 0.10);
    }
  }
  assert.deepEqual([0, 9, 10, 11, 100].map((t) => maxPlafonnes(t, 0.10)), [0, 0, 1, 1, 10]);
});

test('entraînement : le plafond porte sur les items réellement retenus, même si le corpus est court', () => {
  const s = (nbL, nbP, n) => selectionner([...mk('v', 'verifie', nbL), ...mk('r', 'estime-un-repere', nbP)], { mode: 'entrainement', n, graine: 5 });
  const a = s(9, 100, 20);
  assert.equal(a.items.length, 10); assert.equal(count(a, 'estime-un-repere'), 1, '9 + 1 = 10 % exactement');
  assert.equal(a.rapport.complet, false); assert.match(a.rapport.motif, /10 item\(s\).*20 demandé/);
  const b = s(5, 100, 20);
  assert.equal(b.items.length, 5); assert.equal(count(b, 'estime-un-repere'), 0, '5 + 1 donnerait 16,7 %');
  const c = s(0, 100, 20);
  assert.equal(c.items.length, 0); assert.equal(c.rapport.parRaison['plafond-atteint'], 100);
});

// ——— Règle 10 : non-disponible jamais ———
test('non-disponible : jamais retenu, dans aucun mode ni aucune interprétation', () => {
  const corpus = [...mk('x', 'non-disponible', 50), ...mk('v', 'verifie', 2)];
  for (const mode of ['examen', 'entrainement']) for (const statutsPlafonnes of [PLAFONNES_DEFAUT, PLAFONNES_LITTERAL, []]) {
    const r = selectionner(corpus, { mode, n: 40, graine: 9, statutsPlafonnes, plafond: 1 });
    assert.equal(count(r, 'non-disponible'), 0); assert.equal(r.items.length, 2);
    assert.equal(r.rapport.parRaison['non-disponible'], 50);
  }
});

// ——— Point d'interprétation : corpus 100 % estime-v1 ———
test('corpus 100 % estime-v1 : interprétation par défaut, littérale, et examen', () => {
  const corpus = mk('e1', 'estime-v1', 200);
  const def = selectionner(corpus, { mode: 'entrainement', n: 20, graine: 4 });
  assert.equal(def.items.length, 20, 'défaut : estime-v1 est le niveau de référence, non plafonné');
  assert.equal(def.rapport.partEstimee, 1); assert.equal(def.rapport.partPlafonnee, 0);
  assert.equal(def.rapport.itemsEstimes.length, 20, 'chaque item estimé est identifié');
  assert.ok(def.rapport.itemsEstimes.every((e) => e.statut === 'estime-v1' && e.plafonne === false));
  const lit = selectionner(corpus, { mode: 'entrainement', n: 20, graine: 4, statutsPlafonnes: PLAFONNES_LITTERAL });
  assert.equal(lit.items.length, 0, 'littéral : aucun item, 1 seul ferait 100 % d’estimés');
  assert.equal(lit.rapport.parRaison['plafond-atteint'], 200); assert.match(lit.rapport.motif, /0 item\(s\).*20 demandé/);
  for (const statutsPlafonnes of [PLAFONNES_DEFAUT, PLAFONNES_LITTERAL]) {
    const ex = selectionner(corpus, { mode: 'examen', n: 20, graine: 4, statutsPlafonnes });
    assert.equal(ex.items.length, 0, 'examen : estime-v1 toujours exclu'); assert.equal(ex.rapport.complet, false);
  }
  // Littéral, corpus mixte : chaque item estime-v1 exige 9 items non plafonnés.
  const mixte = selectionner([...mk('v', 'verifie', 18), ...mk('e1', 'estime-v1', 200)], { mode: 'entrainement', n: 100, graine: 4, statutsPlafonnes: PLAFONNES_LITTERAL });
  assert.equal(mixte.items.length, 20); assert.equal(count(mixte, 'estime-v1'), 2);
});

test('défaut : estime-v1 non plafonné mais estime-un-repere et estime-editorial-nouveau plafonnés', () => {
  const corpus = [...mk('e1', 'estime-v1', 100), ...mk('r', 'estime-un-repere', 100), ...mk('d', 'estime-editorial-nouveau', 100)];
  const r = selectionner(corpus, { mode: 'entrainement', n: 50, graine: 11 });
  assert.equal(r.items.length, 50); assert.equal(count(r, 'estime-un-repere') + count(r, 'estime-editorial-nouveau'), 5);
  assert.equal(r.rapport.itemsEstimes.filter((e) => e.plafonne).length, 5);
});

// ——— Déterminisme, doublons, rapport ———
test('graine reproductible, indépendante de l’ordre d’entrée ; graines différentes, tirages différents', () => {
  const o = { mode: 'entrainement', n: 40, graine: 'session-42' };
  const a = selectionner(MIX, o), b = selectionner([...MIX].reverse(), o), c = selectionner(MIX, { ...o, graine: 'session-43' });
  assert.deepEqual(ids(a), ids(b)); assert.deepEqual(a.rapport, b.rapport);
  assert.notDeepEqual(ids(a), ids(c));
  assert.deepEqual(ids(selectionner(MIX, { mode: 'examen', n: 10, graine: 8 })), ids(selectionner(MIX, { mode: 'examen', n: 10, graine: 8 })));
});

test('aucun item dupliqué, même si l’entrée contient des doublons', () => {
  const corpus = [...mk('v', 'verifie', 10), ...mk('v', 'verifie', 10), ...mk('v', 'estime-un-repere', 5)];
  for (const mode of ['examen', 'entrainement']) {
    const r = selectionner(corpus, { mode, n: 25, graine: 2 });
    assert.equal(new Set(ids(r)).size, r.items.length); assert.equal(r.items.length, 10);
    assert.equal(r.rapport.parRaison.doublon, 15);
  }
});

test('rapport exact : comptes, parts, items estimés identifiés, une raison par item écarté', () => {
  const corpus = [...mk('v', 'verifie', 18), ...mk('e1', 'estime-v1', 10), ...mk('r', 'estime-un-repere', 10), ...mk('x', 'non-disponible', 4), { id: 'z1', statut: 'verifie-N3' }];
  const r = selectionner(corpus, { mode: 'entrainement', n: 30, graine: 6 }), p = r.rapport;
  assert.equal(p.retenus, 30); assert.equal(p.retenus + p.exclusions.length, corpus.length);
  assert.equal(Object.values(p.parStatut).reduce((a, b) => a + b, 0), 30);
  assert.deepEqual(p.parStatut, { 'verifie': count(r, 'verifie'), 'estime-un-repere': 3, 'estime-v1': count(r, 'estime-v1'), 'estime-editorial-nouveau': 0, 'non-disponible': 0 });
  assert.equal(p.parStatut.verifie + p.parStatut['estime-v1'], 27);
  assert.equal(p.partEstimee, (30 - p.parStatut.verifie) / 30); assert.equal(p.partPlafonnee, 0.1);
  assert.deepEqual(p.itemsEstimes.map((e) => e.id).sort(), r.items.filter((it) => it.statut !== 'verifie').map((it) => it.id).sort());
  assert.deepEqual(p.parRaison, { 'statut-inconnu': 1, 'non-disponible': 4, 'plafond-atteint': 7, 'non-tire': 1 });
  assert.equal(p.exclusions.find((e) => e.id === 'z1').raison, 'statut-inconnu', 'règle 6 : statut fusionné avec un niveau, écarté');
  const exclus = new Set(p.exclusions.map((e) => e.id));
  assert.ok(r.items.every((it) => !exclus.has(it.id)));
});

test('entrées invalides refusées ; items jamais modifiés', () => {
  assert.throws(() => selectionner(MIX, { mode: 'simulation', n: 5 }), /mode invalide/);
  assert.throws(() => selectionner(MIX, { mode: 'examen', n: -1 }), /nombre demandé/);
  assert.throws(() => selectionner(MIX, { mode: 'entrainement', n: 5, statutsPlafonnes: ['verifie'] }), /non plafonnable/);
  assert.throws(() => selectionner(MIX, { mode: 'entrainement', n: 5, statutsPlafonnes: ['non-disponible'] }), /non plafonnable/);
  assert.throws(() => selectionner([{ statut: 'verifie' }], { mode: 'examen', n: 1 }), /identifiant/);
  const gele = deepFreeze(structuredClone(MIX)), avant = JSON.stringify(gele);
  selectionner(gele, { mode: 'entrainement', n: 50, graine: 1 }); selectionner(gele, { mode: 'examen', n: 50, graine: 1 });
  assert.equal(JSON.stringify(gele), avant);
});

test('chaîne complète : statuts calculés puis sélection (origine inconnue jamais en examen)', () => {
  const R = (source, niveau, extra = {}) => ({ source, niveau, licence: 'verifiee', date: '2026-11-15', ...extra });
  const elements = {
    a: { nouveau: true, reperes: [R('w', 'N3', { derive: 'waller' }), R('k', 'N3', { origine: 'edrdg' })] },
    b: { nouveau: true, reperes: [R('w', 'N3', { derive: 'waller' }), R('anonyme', 'N3')] },
    c: { v1: 'N3' },
    d: { nouveau: true },
  };
  const items = Object.entries(elements).map(([id, el]) => ({ id, ...statusOf(el) }));
  assert.deepEqual(items.map((it) => it.statut), ['verifie', 'estime-un-repere', 'estime-v1', 'non-disponible']);
  assert.deepEqual(ids(selectionner(items, { mode: 'examen', n: 4, graine: 1 })), ['a']);
});

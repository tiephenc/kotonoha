// Défi du jour : tirage déterministe (jour + apprenant), quotas, variété des leçons, reprise depuis le journal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tirerDefi, graineDefi, accentDepuis, reponsesDuJour, categorieDe, QUOTAS } from '../../src/ui/app/espaces/defi/tirage.js';

const pool = [];
for (let l = 1; l <= 12; l++) for (const [src, k] of [['quiz', 4], ['vocabulaire', 3], ['kanji', 2], ['lecture', 2], ['ecoute', 2]]) for (let i = 0; i < k; i++) pool.push({ id: `l${l}:${src}:${i}`, source: src, lecon: l });

test('même jour, même apprenant : même série, quel que soit l’ordre des candidats', () => {
  const g = graineDefi({ jour: 20600, apprenant: 'a1' });
  const a = tirerDefi(pool, { graine: g }), b = tirerDefi([...pool].reverse(), { graine: g });
  assert.deepEqual(a.items.map((i) => i.id), b.items.map((i) => i.id));
  assert.equal(a.items.length, 8);
});
test('un autre jour ou un autre apprenant donne une autre série', () => {
  const ids = (g) => tirerDefi(pool, { graine: g }).items.map((i) => i.id).join();
  assert.notEqual(ids(graineDefi({ jour: 20600, apprenant: 'a1' })), ids(graineDefi({ jour: 20601, apprenant: 'a1' })));
  assert.notEqual(ids(graineDefi({ jour: 20600, apprenant: 'a1' })), ids(graineDefi({ jour: 20600, apprenant: 'a2' })));
});
test('quotas respectés, aucune écoute, aucun doublon', () => {
  const { items } = tirerDefi(pool, { graine: 'x' });
  const par = {}; for (const i of items) par[categorieDe(i)] = (par[categorieDe(i)] ?? 0) + 1;
  assert.deepEqual(par, QUOTAS);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.ok(items.every((i) => i.source !== 'ecoute'));
});
test('les leçons sont variées quand le contenu le permet', () => {
  const { items } = tirerDefi(pool, { graine: 'y' });
  const gram = items.filter((i) => categorieDe(i) === 'grammaire');
  assert.equal(new Set(gram.map((i) => i.lecon)).size, gram.length);
});
test('catégorie manquante : les autres complètent, taille bornée', () => {
  const sans = pool.filter((i) => i.source !== 'kanji');
  const r = tirerDefi(sans, { graine: 'z' });
  assert.deepEqual(r.manques, ['kanji']);
  assert.equal(r.items.length, 8);
  const peu = tirerDefi(pool.slice(0, 3), { graine: 'z' });
  assert.ok(peu.items.length <= 3);
  assert.equal(tirerDefi([], { graine: 'z' }).items.length, 0);
});
test('accent sur la compétence fragile : une question de plus, jamais plus de 10', () => {
  assert.equal(tirerDefi(pool, { graine: 'w', accent: 'kanji' }).items.length, 9);
  assert.equal(tirerDefi(pool, { graine: 'w', n: 6, accent: 'kanji' }).items.length, 7);
  const acc = accentDepuis({ Kanji: { travaillees: 5, reussies: 1 }, 'Compréhension écrite': { travaillees: 5, reussies: 5 }, 'Grammaire et vocabulaire': { travaillees: 2, reussies: 0 } });
  assert.equal(acc.cat, 'kanji');
  assert.equal(accentDepuis({ Kanji: { travaillees: 1, reussies: 0 } }), null);
});
test('résultat du jour relu depuis les opérations : dernière réponse du jour par question', () => {
  const jourDe = (t) => Math.floor(t / 1000);
  const ops = [
    { type: 'answer', t: 5000, payload: { item: 'kc:a', ok: false } }, { type: 'answer', t: 5100, payload: { item: 'kc:a', ok: true } },
    { type: 'answer', t: 4000, payload: { item: 'kc:b', ok: true } },
    { type: 'pref', t: 5000, subject: 'x', payload: { v: 1 } }, { type: 'answer', t: 5200, payload: { item: 'kc:z', ok: true } },
  ];
  const m = reponsesDuJour(ops, ['a', 'b'], 5, jourDe);
  assert.deepEqual([...m.keys()], ['a']);
  assert.equal(m.get('a').ok, true);
});

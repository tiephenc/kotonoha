// KOTONOHA 2.0 · examen d'entraînement (core/examen-entrainement.js) et supports des questions de compréhension.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { poolComplet } from '../../src/core/exercices.js';
import { composerExamen, resultatExamen, partieDe, PARTIES_EXAMEN } from '../../src/core/examen-entrainement.js';

const donnees = new URL('../../donnees/', import.meta.url), v1 = new URL('catalogue-v1/', donnees);
const lire = (d) => (n) => readFile(new URL(n, d), 'utf8');
const complet = () => chargerCatalogue(lire(v1), { lireSupplement: lire(donnees) });
const poolNiveau = (c, n) => c.lecons().filter((l) => l.niveau === n).flatMap((l) => poolComplet(l));

test('supports : toute question de lecture ou d’écoute porte son texte ou son dialogue', async () => {
  const c = await complet();
  let n = 0;
  for (const l of c.lecons()) for (const it of poolComplet(l)) {
    if (it.source !== 'lecture' && it.source !== 'ecoute') { assert.equal(it.support, undefined, it.id); continue; }
    n++;
    assert.ok(it.support?.cle, it.id); assert.equal(it.support.type, it.source, it.id);
    if (it.source === 'lecture') assert.ok(it.support.paras.length > 0 && it.support.paras.every((p) => typeof p === 'string' && p), it.id);
    else assert.ok(it.support.lines.length > 0 && it.support.lines.every((x) => x.length === 2), it.id);
  }
  assert.ok(n > 900, `${n} questions de compréhension`);
});

test('examen d’entraînement : quatre parties pour chaque niveau, textes et dialogues entiers, items du niveau, rattachés à l’étude personnelle', async () => {
  const c = await complet();
  for (const niv of ['N5', 'N4', 'N3', 'N2', 'N1']) {
    const pool = poolNiveau(c, niv), ex = composerExamen(pool, { graine: `t|${niv}` });
    assert.deepEqual(ex.parties.map((p) => p.cle), PARTIES_EXAMEN.map((p) => p.cle), niv);
    assert.equal(ex.complet, true, `${niv} : ${ex.manques.join(' ; ')}`);
    const ids = ex.parties.flatMap((p) => p.items.map((it) => it.id));
    assert.equal(new Set(ids).size, ids.length, 'aucune question en double');
    for (const p of ex.parties) {
      const vise = PARTIES_EXAMEN.find((x) => x.cle === p.cle).n;
      assert.ok(p.items.length >= vise, `${niv} ${p.cle}`);
      for (const it of p.items) { assert.equal(partieDe(it), p.cle); assert.equal(it.niveau, niv); assert.equal(it.perso, true); }
      if (p.cle === 'lecture' || p.cle === 'ecoute') {
        // chaque support retenu l'est avec toutes ses questions, et les questions d'un même support se suivent
        const cles = p.items.map((it) => it.support.cle);
        for (const k of new Set(cles)) {
          const dansPool = pool.filter((it) => it.support?.cle === k).length;
          assert.equal(cles.filter((x) => x === k).length, dansPool, k);
          assert.equal(cles.lastIndexOf(k) - cles.indexOf(k) + 1, dansPool, `${k} contigu`);
        }
        assert.ok(p.items.length < vise + Math.max(...[...new Set(cles)].map((k) => cles.filter((x) => x === k).length)), 'pas de support de trop');
      } else assert.equal(p.items.length, vise);
    }
  }
});

test('examen d’entraînement : chaque essai diffère, une même graine redonne le même examen ; graine obligatoire', async () => {
  const c = await complet(), pool = poolNiveau(c, 'N4');
  const ids = (g) => composerExamen(pool, { graine: g }).parties.flatMap((p) => p.items.map((it) => it.id));
  assert.deepEqual(ids('a'), ids('a'));
  assert.notDeepEqual(ids('a'), ids('b'));
  assert.throws(() => composerExamen(pool, {}), /graine/);
});

test('examen d’entraînement : pool trop petit, examen incomplet et signalé, sans invention', () => {
  const base = { statut: 'estime-v1', niveau: 'N4', lecon: 1 };
  const pool = [{ ...base, id: 'q1', source: 'quiz', question: 'x', options: ['a', 'b'], reponse: 0 }];
  const ex = composerExamen(pool, { graine: 1 });
  assert.equal(ex.total, 1); assert.equal(ex.complet, false); assert.equal(ex.parties.length, 1);
  assert.ok(ex.manques.some((m) => m.startsWith('Compréhension écrite : 0')));
});

test('résultat : par partie et global, questions manquées regroupées par leçon (les plus nombreuses d’abord)', () => {
  const it = (id, lecon) => ({ id, lecon });
  const ex = { parties: [{ cle: 'langue', titre: 'L', items: [it('a', 3), it('b', 3), it('c', 5)] }, { cle: 'lecture', titre: 'E', items: [it('d', 5), it('e', 3)] }] };
  const r = resultatExamen(ex, new Map([['a', false], ['b', false], ['c', true], ['d', true], ['e', false]]));
  assert.deepEqual(r.parties.map((p) => [p.cle, p.justes, p.total]), [['langue', 1, 3], ['lecture', 1, 2]]);
  assert.equal(r.justes, 2); assert.equal(r.total, 5); assert.equal(r.taux, 0.4);
  assert.deepEqual(r.manqueesParLecon, [[3, 3]]);
});

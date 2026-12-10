// FSRS paramétrable (src/core/planif/fsrs.js) : vecteurs de référence cités.
//  - fsrs-rs 6.6.2 (version verrouillée par Anki), src/model.rs (tests test_power_forgetting_curve, test_next_difficulty,
//    test_next_stability, test_convert_parameters) et src/inference.rs (exemple documenté de `next_states`) ;
//  - ts-fsrs 4.7.1 (FSRS-5) et 5.2.3 (FSRS-6), `FSRSAlgorithm.next_state`, vecteurs de reference/planif-ts-fsrs.json ;
//  - le module existant src/core/fsrs.js (FSRS-4.5 de la V1), qui reste la référence de FSRS-4.5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerFsrs, parametresAnki, PARAMETRES_FSRS6, PARAMETRES_FSRS45 } from '../../src/core/planif/fsrs.js';
import * as V1 from '../../src/core/fsrs.js';

const TS = JSON.parse(readFileSync(new URL('./reference/planif-ts-fsrs.json', import.meta.url), 'utf8'));
const proches = (a, b, tol, msg) => { assert.equal(a.length, b.length, msg); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= tol, `${msg} [${i}] ${x} ≠ ${b[i]}`)); };

test('fsrs-rs 6.6.2 : exemple documenté de next_states (paramètres par défaut, carte neuve)', () => {
  const f = creerFsrs([]);
  const e = f.etatsSuivants(null, 0.9, 0);
  proches([1, 2, 3, 4].map((g) => e[g].memoire.stabilite), [0.212, 1.2931, 2.3065, 8.2956], 1e-6, 'S');
  proches([1, 2, 3, 4].map((g) => e[g].memoire.difficulte), [6.4133, 5.1121707, 2.118104, 1.0], 1e-6, 'D');
  proches([1, 2, 3, 4].map((g) => e[g].intervalle), [0.212, 1.2931, 2.3065, 8.2956], 1e-5, 'intervalle = S à 90 %');
  assert.equal(f.version, '6');
});

test('fsrs-rs 6.6.2 : courbe d’oubli FSRS-6 (test_power_forgetting_curve)', () => {
  const f = creerFsrs([]);
  proches([[0, 1], [1, 2], [2, 3], [3, 4], [4, 4], [5, 2]].map(([t, s]) => f.retrievabilite(t, s)), [1.0, 0.9403443, 0.9253786, 0.9185229, 0.9, 0.8261359], 1e-6, 'R');
});

test('fsrs-rs 6.6.2 : difficulté suivante avec retour à la moyenne (test_next_difficulty)', () => {
  const f = creerFsrs([]);
  // La difficulté ne dépend ni de S ni de t : départ D = 5.
  proches([1, 2, 3, 4].map((g) => f.etape({ stabilite: 5, difficulte: 5 }, 3, g).difficulte), [8.341763, 6.6659956, 4.990228, 3.3144615], 2e-6, 'D');
});

test('fsrs-rs 6.6.2 : stabilité à court terme le même jour (test_next_stability)', () => {
  const f = creerFsrs([]);
  proches([1, 2, 3, 4].map((g) => f.etape({ stabilite: 5, difficulte: 5 }, 0, g).stabilite), [1.596818, 5.0, 5.0, 8.12961], 2e-6, 'S court terme');
});

test('fsrs-rs 6.6.2 : conversion de 17 paramètres FSRS-4.5 (test_convert_parameters) et complément de 19 paramètres', () => {
  const p45 = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61];
  proches(parametresAnki(p45), [0.4, 0.6, 2.4, 5.8, 6.81, 0.44675013, 1.36, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61, 0.0, 0.0, 0.0, 0.5], 2e-6, 'w');
  const p19 = parametresAnki(PARAMETRES_FSRS6.slice(0, 19));
  assert.equal(p19.length, 21); assert.equal(p19[19], 0); assert.equal(p19[20], 0.5);
  assert.throws(() => creerFsrs([1, 2, 3]), /17, 19 ou 21/);
  assert.throws(() => creerFsrs([...PARAMETRES_FSRS45.slice(0, 16), NaN]), /non finie/);
});

test('FSRS-6 : la décroissance w20 est réglable (facteur = 0,9^(−1/déclin) − 1, R(S, S) = 0,9 quel que soit le déclin)', () => {
  for (const dec of [0.1542, 0.3, 0.5, 0.8]) {
    const w = [...PARAMETRES_FSRS6]; w[20] = dec;
    const f = creerFsrs(w, { formules: 'version' });
    assert.ok(Math.abs(f.facteur - (Math.pow(0.9, -1 / dec) - 1)) < 1e-12);
    assert.ok(Math.abs(f.retrievabilite(7, 7) - 0.9) < 1e-12);
    assert.ok(Math.abs(f.intervalle(10, 0.9) - 10) < 1e-9);
  }
  // une décroissance plus faible allonge l'intervalle à 80 % de rétention visée
  const iv = (dec) => { const w = [...PARAMETRES_FSRS6]; w[20] = dec; return creerFsrs(w, { formules: 'version' }).intervalle(10, 0.8); };
  assert.ok(iv(0.1542) > iv(0.5));
});

test('FSRS-5 « version » : identique à ts-fsrs 4.7.1 (next_state, 360 transitions, deux jeux de 19 paramètres)', () => {
  for (const j of TS.fsrs5) {
    const f = creerFsrs(j.w, { formules: 'version' });
    assert.equal(f.version, '5');
    for (const seq of j.sequences) {
      let m = null;
      for (const [t, g, s, d] of seq) {
        const r = f.etape(m, t, g);
        assert.ok(Math.abs(r.stabilite - s) <= 1e-6 * Math.max(1, s) && Math.abs(r.difficulte - d) <= 1e-6, JSON.stringify({ t, g, m, r, s, d }));
        m = { stabilite: s, difficulte: d };
      }
    }
  }
});

test('FSRS-6 : identique à ts-fsrs 5.2.3, SAUF « Difficile » le même jour (écart de ts-fsrs, fsrs-rs et py-fsrs 6 gardent S)', () => {
  let sauf = 0;
  for (const j of TS.fsrs6) for (const formules of ['version', 'anki']) {
    const f = creerFsrs(j.w, { formules });
    for (const seq of j.sequences) {
      let m = null;
      for (const [t, g, s, d] of seq) {
        const r = f.etape(m, t, g);
        assert.ok(Math.abs(r.difficulte - d) <= 2e-6, 'D');
        if (m && t === 0 && g === 2) {
          // fsrs-rs 6.6.2 model.rs `stability_short_term` : SInc ≥ 1 dès Difficile (rating ≥ 2) ; ts-fsrs 5.2.3 seulement dès Correct.
          assert.ok(r.stabilite >= m.stabilite - 1e-5); sauf++;
        } else assert.ok(Math.abs(r.stabilite - s) <= 2e-6 * Math.max(1, s), JSON.stringify({ formules, t, g, m, r, s, d }));
        m = { stabilite: s, difficulte: d };
      }
    }
  }
  assert.ok(sauf > 0);
});

test('FSRS-4.5 « version » : mêmes résultats que src/core/fsrs.js (V1), à son arrondi au millième près', () => {
  const f = creerFsrs([...V1.W], { formules: 'version' });
  assert.equal(f.version, '4.5');
  for (const g of [1, 2, 3, 4]) { const a = V1.initial(g), b = f.etape(null, 0, g); assert.ok(Math.abs(a.s - b.stabilite) < 6e-4 && Math.abs(a.d - b.difficulte) < 6e-4); }
  let x = 7;
  const rnd = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
  for (let k = 0; k < 500; k++) {
    const st = { s: 0.1 + rnd() * 200, d: 1 + rnd() * 9 }, g = 1 + Math.floor(rnd() * 4), t = Math.floor(rnd() * 120);
    const a = V1.review(st, g, t), b = f.etape({ stabilite: st.s, difficulte: st.d }, t, g);
    assert.ok(Math.abs(a.s - b.stabilite) <= 6e-4 && Math.abs(a.d - b.difficulte) <= 6e-4, JSON.stringify({ st, g, t, a, b }));
    assert.ok(Math.abs(V1.retrievability(t, st.s) - f.retrievabilite(t, st.s)) < 1e-12);
  }
  for (const s of [0.5, 3, 40, 900]) for (const r of [0.8, 0.9, 0.95]) assert.equal(V1.interval(s, r), Math.min(36500, Math.max(1, Math.round(f.intervalle(s, r)))));
});

test('« anki » pour 17 paramètres = conversion fsrs-rs, distincte des formules d’origine de FSRS-4.5 (choix documenté)', () => {
  const a = creerFsrs([...PARAMETRES_FSRS45]), v = creerFsrs([...PARAMETRES_FSRS45], { formules: 'version' });
  assert.equal(a.formules, 'anki'); assert.equal(v.formules, 'version');
  const da = a.etape(null, 0, 3).difficulte, dv = v.etape(null, 0, 3).difficulte;
  assert.ok(Math.abs(dv - PARAMETRES_FSRS45[4]) < 1e-12, 'FSRS-4.5 : D0(Correct) = w4');
  assert.notEqual(Math.round(da * 1e4), Math.round(dv * 1e4));
});

test('état mémoire déduit de SM-2 (memory_state_from_sm2) : stabilité = intervalle à 90 % de rétention historique', () => {
  const f = creerFsrs([]);
  const m = f.memoireDepuisSm2(2.5, 30, 0.9);
  assert.ok(Math.abs(m.stabilite - 30) < 1e-4);
  assert.ok(m.difficulte >= 1 && m.difficulte <= 10);
  assert.ok(f.memoireDepuisSm2(1.3, 30, 0.9).difficulte > f.memoireDepuisSm2(3.0, 30, 0.9).difficulte, 'facilité basse → difficulté haute');
});

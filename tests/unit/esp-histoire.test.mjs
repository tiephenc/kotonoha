// Histoire du Japon : intégrité des chapitres (furigana valides, renvois ⟦n⟧ ↔ points discutés, symboles, sources, parties).
import test from 'node:test';
import assert from 'node:assert/strict';
import { segmenterFurigana } from '../../src/core/catalogue.js';
import { CHAPITRES, PARTIES, SYMBOLES, SOURCES, LIENS } from '../../src/ui/app/espaces/histoire/donnees.js';

const SEGMENT = /^[a-z0-9][a-z0-9_-]{0,47}$/;

test('histoire : identifiants uniques et valides comme segments d’adresse, parties dans l’ordre', () => {
  assert.ok(CHAPITRES.length >= 30);
  assert.equal(new Set(CHAPITRES.map((c) => c.id)).size, CHAPITRES.length);
  for (const c of CHAPITRES) assert.match(c.id, SEGMENT, c.id);
  const rangs = CHAPITRES.map((c) => PARTIES.findIndex((p) => p.id === c.partie));
  assert.ok(rangs.every((r) => r >= 0), 'partie inconnue');
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b), 'les chapitres d’une partie se suivent');
});

test('histoire : tout le japonais à furigana est bien formé', () => {
  for (const c of CHAPITRES) {
    for (const s of [c.ja, ...c.texte, ...c.discute.map((d) => d.t), ...c.vocab.map((v) => v[0])]) assert.doesNotThrow(() => segmenterFurigana(s), `${c.id} : ${s}`);
    for (const p of PARTIES) assert.doesNotThrow(() => segmenterFurigana(p.ja));
  }
});

test('histoire : chaque renvoi ⟦n⟧ a son point discuté, et chaque point est cité ou annoncé par un symbole des bornes', () => {
  for (const c of CHAPITRES) {
    const cites = new Set([...c.texte.join(' ').matchAll(/⟦(\d+)⟧/g)].map((m) => Number(m[1])));
    for (const n of cites) assert.ok(n >= 1 && n <= c.discute.length, `${c.id} : ⟦${n}⟧ sans point discuté`);
    c.discute.forEach((d, i) => {
      assert.ok(Object.hasOwn(SYMBOLES, d.s), `${c.id} : symbole ${d.s}`);
      assert.ok(cites.has(i + 1) || c.bornes.includes(d.s), `${c.id} : point ${i + 1} jamais signalé`);
    });
    if (/[◇※△]/.test(c.bornes)) assert.ok(c.discute.length > 0, `${c.id} : symbole dans les bornes sans explication`);
  }
});

test('histoire : vocabulaire et sources renseignés', () => {
  for (const c of CHAPITRES) {
    assert.ok(c.vocab.length >= 4, `${c.id} : vocabulaire trop court`);
    for (const [mot, sens] of c.vocab) { assert.ok(/[{぀-ヿ]/.test(mot), `${c.id} : ${mot} sans lecture`); assert.ok(sens.trim()); }
    assert.ok(c.sources.length >= 1);
    for (const k of c.sources) assert.ok(Object.hasOwn(SOURCES, k), `${c.id} : source ${k}`);
  }
  for (const k of Object.keys(LIENS)) { assert.ok(Object.hasOwn(SOURCES, k)); assert.match(LIENS[k], /^https:\/\//); }
});

// Les ambiances sonores de la maison : chaque lieu a un sol pour les pas, et son programme n'appelle que des sons qui existent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTERNE } from '../../src/ui/app/espaces/maison/ambiance.js';
import { PIECES } from '../../src/ui/app/espaces/maison/catalogue.js';

const { SOL, PAS, EVENEMENTS, programme } = INTERNE;

test('chaque lieu a un sol, et chaque sol a son bruit de pas', () => {
  for (const p of PIECES) {
    assert.ok(SOL[p.id], `sol manquant : ${p.id}`);
    assert.equal(typeof PAS[SOL[p.id]], 'function', `pas manquant : ${SOL[p.id]}`);
  }
});

test('les programmes de chaque lieu, à chaque moment et à chaque saison, ne citent que des événements connus', () => {
  for (const p of PIECES) for (const nuit of [false, true]) for (const saison of ['printemps', 'ete', 'automne', 'hiver']) {
    const pr = programme(p.id, nuit, saison);
    assert.ok(pr.nappes.length > 0, `${p.id} : aucun fond`);
    for (const [nom, periode] of pr.ev) {
      assert.equal(typeof EVENEMENTS[nom], 'function', `${p.id} : événement inconnu ${nom}`);
      assert.ok(periode >= 4, `${p.id} : ${nom} trop fréquent`);
    }
  }
});

test('les cigales du soir restent hors des ambiances générales', () => {
  for (const p of PIECES) for (const saison of ['ete', 'automne']) for (const nuit of [false, true]) {
    assert.ok(!programme(p.id, nuit, saison).ev.some(([n]) => n === 'cigales'));
    if (nuit) assert.ok(!programme(p.id, nuit, saison).ev.some(([n]) => n === 'semi'), `${p.id} : cigale la nuit`);
  }
});

test('ambiances : la mer ne s’entend qu’au cap (aucun gonflement lent et profond ailleurs, le vent souffle en rafales)', () => {

  for (const lieu of ['salon', 'chambre', 'jardin', 'toit', 'rue', 'cinema', 'bibliotheque', 'musee', 'gare', 'aeroport', 'club', 'escale', 'foret', 'onsen']) {
    for (const nuit of [false, true]) for (const saison of ['printemps', 'ete', 'automne', 'hiver']) {
      for (const n of programme(lieu, nuit, saison).nappes) {
        const ressac = !n.vent && (n.lfo ?? 0.07) < 0.15 && (n.prof ?? 0.5) >= 0.5;
        assert.ok(!ressac, `${lieu} (${nuit ? 'nuit' : 'jour'}, ${saison}) : une nappe qui sonne comme la mer`);
      }
    }
  }
  assert.ok(programme('port', false, 'ete').nappes.some((n) => (n.lfo ?? 0.07) < 0.15 && (n.prof ?? 0.5) >= 0.5));
});

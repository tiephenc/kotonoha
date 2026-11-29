// Table de correspondance V1 → V2 (catalogue réel) et migration À BLANC puis en magasin de TEST d'exports V1 FICTIFS :
// cartes de vocabulaire et de kanji rattachées aux éléments servis en révision, grammaire non rattachée, base réelle refusée,
// retour arrière exact. Aucune donnée d'utilisateur, aucun stockage de navigateur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { catalogueMigration } from '../../src/core/correspondance-v1.js';
import { poolLexique } from '../../src/core/lexique.js';
import { rattacherPerso } from '../../src/core/exercices.js';
import { sujetReponse } from '../../src/app/reponses.js';
import { migrerV1, retourArriere, etatDuMagasin } from '../../src/infra/migration-v1.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { genererExportV1, texteExport } from '../lib/v1-synthetique.mjs';

const DIR = new URL('../../donnees/catalogue-v1/', import.meta.url);
const cat = await chargerCatalogue(async (n) => readFileSync(new URL(n, DIR), 'utf8'));
const table = catalogueMigration(cat.lecons());

test('table réelle : 210 unités, 2 355 mots et 785 kanji, chaque cible est un élément servi en révision', () => {
  assert.equal(table.unites.length, 210);
  const cibles = Object.entries(table.cartes);
  assert.equal(cibles.filter(([k]) => k[0] === 'v').length, 2355);
  assert.equal(cibles.filter(([k]) => k[0] === 'k').length, 785);
  assert.equal(table.cartes['v1-0'], 'kc:v1:vocab:1~0');
  const servis = new Set(cat.lecons().flatMap((l) => poolLexique(l)).map((it) => sujetReponse(rattacherPerso(it))));
  for (const [k, c] of cibles) assert.ok(servis.has(`kf:${c.slice(3)}#${k[0] === 'v' ? 'V-SEN' : 'K-SEN'}`), k);
});

test('migration à blanc d’exports fictifs : mots et kanji rattachés, grammaire non rattachée, rien d’écrit', async () => {
  for (const graine of [1, 2, 3]) {
    const e = genererExportV1({ graine, cartes: 120, core: 0, anki: 0, kanjis: 0 });
    const r = await migrerV1({ entree: texteExport(e), catalogue: table });
    assert.ok(r.ok, r.message);
    const cartes = r.inventaire.filter((x) => x.type === 'carte');
    // rattachée si et seulement si la carte existe dans la table (le générateur produit aussi des rangs inexistants)
    for (const c of cartes.filter((x) => !x.id.startsWith('m:'))) { // mots personnels : cible déterministe ku: (R-MOT-PERSO), hors table
      if (table.cartes[c.id]) assert.equal(c.statut === 'converti' || c.statut === 'sans-etat', true, `${c.id} : ${c.statut} ${c.raison ?? ''}`);
      else assert.equal(c.statut, 'non-rattache', c.id);
      if (c.id[0] === 'g') assert.equal(c.statut, 'non-rattache', c.id);
    }
    assert.ok(cartes.some((c) => c.statut === 'converti'), 'au moins une carte convertie');
    const sujets = new Set(r.ops.filter((o) => o.type === 'answer').map((o) => o.subject));
    assert.ok([...sujets].some((s) => /^kf:v1:vocab:\d+~\d+#V-SEN$/.test(s)));
  }
});

// Le refus d'une base réelle (`base-reelle-refusee`) est éprouvé par les tests de la migration (migration-v1*.test.mjs).
test('écriture en magasin de test puis retour arrière exact', async () => {
  const store = memoryStore();
  const avant = await etatDuMagasin(store);
  const texte = texteExport(genererExportV1({ graine: 4, cartes: 60, core: 0, anki: 0, kanjis: 0 }));
  const r = await migrerV1({ entree: texte, catalogue: table, mode: 'ecriture', store, now: () => 1_794_000_000_000 });
  assert.ok(r.ok, r.message);
  assert.ok((await store.allOps()).length > 0);
  const retour = await retourArriere({ sauvegarde: r.sauvegarde, creerMagasin: async () => memoryStore() });
  assert.ok(retour.ok, retour.message);
  // retour arrière exact : opérations, objets, alias et vue dérivée identiques à l’état d’avant la migration
  const apres = await etatDuMagasin(retour.store);
  for (const k of ['ops', 'objs', 'alias', 'n', 'nObjs', 'nAlias', 'vue']) assert.deepEqual(apres[k], avant[k], k);
});

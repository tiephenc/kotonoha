// Relevé des indicateurs sur journaux V2 SYNTHÉTIQUES (PH-5) : le script reproductible tourne, ses vérifications passent,
// une importation V1 ne mesure rien, une sauvegarde altérée est refusée. Aucune donnée réelle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { produireReleves, enMarkdown } from '../../tools/indicateurs/releve-synthetique.mjs';

test('relevé synthétique : toutes les vérifications passent et chaque relevé est reproductible', async () => {
  const rap = await produireReleves();
  assert.deepEqual(Object.entries(rap.verifications).filter(([, v]) => !v), []);
  assert.ok(rap.ok);
  const par = Object.fromEntries(rap.profils.map((p) => [p.nom, p]));
  assert.equal(par['vide'].releve.journal.total, 0);
  assert.equal(par['apres-migration'].releve.journal.mesurantes, 0, 'une migration ne produit aucune mesure');
  assert.equal(par['migration-puis-usage'].releve.journal.mesurantes, 90, 'seul l’usage V2 mesure');
  assert.equal(par['usage-regulier'].releve.indicateurs['IND-09'].valeur.temps_actif_ms, 30 * 15 * 60000);
  assert.equal(par['usage-regulier'].releve.indicateurs['IND-03'].valeur.n, 40);
  assert.equal(par['sauvegarde-corrompue'].refus !== null, true);
  assert.match(enMarkdown(rap), /sauvegarde corrompue : refusée/i);
});

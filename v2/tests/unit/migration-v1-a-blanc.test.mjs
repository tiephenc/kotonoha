// Migration V1 → V2 à blanc (PH-5) : jeux SYNTHÉTIQUES du rapport v2/RAPPORT-MIGRATION-A-BLANC.md, exécutés ici avec
// tous leurs contrôles (comptes avant/après, identifiants préservés, aucun identifiant perdu, idempotence, retour arrière).
// La très grosse base (11,5 Mo, ~19 s par passe) n'est exécutée que par l'outil `tools/migration/rapport-a-blanc.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JEUX, executerJeu } from '../../tools/migration/rapport-a-blanc.mjs';

const normaux = JEUX.filter(([nom]) => nom !== 'tres-grosse-base');

for (const j of normaux) {
  test(`à blanc, jeu « ${j[0]} » : tous les contrôles d'intégrité passent`, async () => {
    const r = await executerJeu(j);
    const ko = Object.entries(r.controles).filter(([, c]) => !c.ok).map(([k, c]) => `${k} (${c.detail ?? ''})`);
    assert.deepEqual(ko, []);
    assert.ok(r.ok); assert.match(r.sha256, /^[0-9a-f]{64}$/);
  });
}

test('à blanc : base vide, grille SM-2 extrême et doublons massifs, chiffres attendus', async () => {
  const par = Object.fromEntries(JEUX.map((j) => [j[0], j]));
  const vide = await executerJeu(par['vide']);
  assert.equal(vide.identifiants.lus, 0); assert.equal(vide.volumes.operations, 2);
  assert.deepEqual(vide.retourArriere, { operations: 8, objets: 1, alias: 0, archivesConservees: 1, sauvegardeOctets: vide.retourArriere.sauvegardeOctets });
  const sm2 = await executerJeu(par['sm2-extremes']);
  assert.equal(sm2.v1.identifiants, 403); assert.equal(sm2.volumes.alias, 400); assert.equal(sm2.identifiants.perdus, 0);
  const dm = await executerJeu(par['doublons-massifs']);
  assert.equal(dm.volumes.avant.cartes, 300); assert.equal(dm.volumes.avant.cartesCore, 300); assert.equal(dm.volumes.alias, 300, 'une seule source convertie par carte');
  assert.equal(dm.volumes.avertissements, 300, 'chaque doublon est signalé');
});

test('les jeux sont reproductibles : même entrée, même empreinte SHA-256', async () => {
  const a = await executerJeu(JEUX[0]), b = await executerJeu(JEUX[0]);
  assert.equal(a.sha256, b.sha256); assert.equal(a.sha256, 'a988e7a5dc3c875b4a03ef268b529a65f4e4d098b040f26246ef36b720424726');
  assert.deepEqual(a.empreintes, b.empreintes);
});

// Design system, composants : les feuilles de composants n'emploient que des jetons sémantiques (06 §1), et la table
// des états C-SYNC (ET-20 à ET-27, 04 §12.2, 08 §7.7) est complète, à formes toutes distinctes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const lire = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const sansCommentaires = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

for (const f of ['composants.css', 'composants-2.css']) {
  test(`${f} : aucun primitif ni couleur littérale, seulement des --color-* sémantiques`, () => {
    const css = sansCommentaires(lire('../../src/ui/' + f));
    assert.deepEqual(css.match(/var\(--c-[a-z0-9-]+\)/g) || [], [], 'primitif employé');
    assert.deepEqual(css.match(/#[0-9a-f]{3,8}\b/gi) || [], [], 'couleur hexadécimale');
    assert.deepEqual(css.match(/\b(rgba?|hsla?|oklch|color-mix)\(/gi) || [], [], 'couleur fonctionnelle');
    const jetons = new Set(sansCommentaires(lire('../../src/ui/jetons.css')).match(/--color-[a-z0-9-]+(?=\s*:)/g));
    for (const k of new Set(css.match(/--color-[a-z0-9-]+/g) || [])) assert.ok(jetons.has(k), `jeton inconnu : ${k}`);
  });
}

const ctx = { window: {} };
vm.runInNewContext(lire('../../src/ui/composants-2.js'), ctx); // script du dépôt de travail, exécuté isolé, sans DOM
const { SYNC_ETATS, FORMES, TYPES } = ctx.window.KDS;
const P = { heure: '9:12', n: 3 };

// Neuf états depuis la fusion de PH-2 : ET-19 (suppression du compte arrivée à son terme, état `suppression-compte` du module).
test('C-SYNC : neuf états (ET-19, ET-20 à ET-27), libellés de 04 §12.2, formes toutes distinctes', () => {
  assert.deepEqual(Object.keys(SYNC_ETATS), ['ET-19', 'ET-20', 'ET-21', 'ET-22', 'ET-23', 'ET-24', 'ET-25', 'ET-26', 'ET-27']);
  assert.deepEqual(Object.values(SYNC_ETATS).map((d) => d.libelle(P)), ['Suppression du compte', 'Sur cet appareil', 'Mise à jour…', 'Synchronisé 9:12', 'Hors ligne', '3 en attente', 'Reconnexion requise', 'Mise à jour requise', 'Erreur d’envoi']);
  assert.equal(new Set(Object.values(SYNC_ETATS).map((d) => d.forme)).size, 9);
  assert.deepEqual(Array.from(SYNC_ETATS['ET-19'].actions, (a) => a[1]), ['Exporter maintenant']);
  assert.match(SYNC_ETATS['ET-19'].detail(P), /en cours : plus rien/); // espace insécable avant les deux-points
  for (const d of Object.values(SYNC_ETATS)) assert.ok(d.detail(P).length > 10, d.nom);
});
test('C-SYNC : règles de libellé (08 §7.7) et accords', () => {
  assert.equal(SYNC_ETATS['ET-22'].libelle({ verifie: false }), 'Envoyé · vérification en attente');
  assert.equal(SYNC_ETATS['ET-25'].detail({ n: 1 }), 'Reconnectez-vous pour envoyer votre action.');
  assert.equal(SYNC_ETATS['ET-25'].detail(P), 'Reconnectez-vous pour envoyer vos 3 actions.');
  assert.equal(SYNC_ETATS['ET-24'].detail({ n: 1 }), '1 action en attente d’envoi.');
  assert.deepEqual(Array.from(SYNC_ETATS['ET-27'].actions, (a) => a[1]), ['Exporter maintenant', 'Réessayer']);
  assert.match(SYNC_ETATS['ET-21'].detail(P), / ;/); // espace insécable avant le point-virgule
});
test('C-NOTE : quatre types nommés, quatre formes distinctes', () => {
  assert.deepEqual(Object.keys(TYPES), ['succes', 'avertissement', 'erreur', 'info']);
  assert.equal(new Set(Object.keys(TYPES).map((k) => FORMES[k])).size, 4);
});

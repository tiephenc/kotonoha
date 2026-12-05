// Ludification sans punition : XP d'effort (juste ou fausse, même gain), niveaux croissants, quêtes du jour à objectifs fixes,
// série qui saute les jours de repos et pardonne un jour manqué isolé, trophées de maîtrise qui restent acquis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activiteParJour, xpDuJour, niveauDe, seuilNiveau, quetesDuJour, serieDe, bilanJeu, etatTrophees, XP } from '../../src/core/jeu.js';

const rep = (jour, ok = true, revision = false) => ({ jour, ok, revision });

test('XP : une réponse fausse rapporte autant qu’une juste ; quêtes et bonus de journée', () => {
  const a = activiteParJour({ reponses: [rep(10, true), rep(10, false)], sessions: [] });
  assert.equal(xpDuJour(10, a.get(10)), 2 * XP.reponse);
  // 20 réponses, 15 minutes, et la quête tournante du jour 10 (10 % 3 = 1 : réussir 15 réponses)
  const m = { reponses: Array.from({ length: 20 }, () => rep(10)), sessions: [{ jour: 10, active: 15 * 60000 }] };
  const b = activiteParJour(m).get(10);
  const q = quetesDuJour(10, b);
  assert.deepEqual(q.map((x) => [x.cle, x.finie]), [['reponses', true], ['minutes', true], ['justes', true]]);
  assert.equal(xpDuJour(10, b), 20 * XP.reponse + 3 * XP.quete + XP.journee);
});

test('niveaux : seuils croissants, palier et reste', () => {
  assert.equal(seuilNiveau(1), 100);
  assert.equal(seuilNiveau(3), 200);
  assert.deepEqual([niveauDe(0).niveau, niveauDe(99).niveau, niveauDe(100).niveau, niveauDe(250).niveau], [1, 1, 2, 3]);
  const n = niveauDe(260);
  assert.deepEqual([n.dans, n.pour], [10, 200]);
  assert.equal(niveauDe(0).titre, 'Jeune pousse');
  let xp = 0; for (let i = 1; i < 10; i++) xp += seuilNiveau(i);
  assert.equal(niveauDe(xp).niveau, 10);
  assert.equal(niveauDe(xp).titre, 'Étudiant');
});

test('série : repos sautés, un jour manqué pardonné, deux jours manqués terminent, record et total gardés', () => {
  const repos = (j) => j % 7 === 6; // un jour de repos par semaine
  // 1, 2, 3 étudiés, 4 manqué (pardonné), 5 étudié, 6 repos, 7 étudié → série de 5
  assert.equal(serieDe(new Set([1, 2, 3, 5, 7]), 7, repos).actuelle, 5);
  // aujourd'hui (8) pas encore étudié : la série d'hier reste ouverte
  const s8 = serieDe(new Set([1, 2, 3, 5, 7]), 8, repos);
  assert.equal(s8.actuelle, 5); assert.equal(s8.aujourdhui, false); assert.equal(s8.pardonne, false);
  // 8 et 9 manqués : la série est finie, mais le record et le total restent
  const s10 = serieDe(new Set([1, 2, 3, 5, 7]), 10, repos);
  assert.deepEqual([s10.actuelle, s10.record, s10.total], [0, 5, 5]);
  // jour 9 seul manqué avant 10 : pardonné, signalé
  assert.equal(serieDe(new Set([7, 8]), 10).pardonne, true);
  assert.equal(serieDe(new Set(), 3).actuelle, 0);
});

test('bilan : XP cumulée, quêtes et série du jour', () => {
  // jour 3 : la quête tournante est « étudier une section » (3 % 3 = 0)
  const m = { reponses: [rep(1), rep(3), rep(3, false)], sessions: [] };
  const B = bilanJeu(activiteParJour(m, new Map([[3, 1]])), 3);
  assert.equal(B.niveau.xp, 3 * XP.reponse + XP.section + XP.quete);
  assert.equal(B.xpAujourdhui, 2 * XP.reponse + XP.section + XP.quete);
  assert.deepEqual(B.quetes.map((q) => [q.cle, q.fait]), [['reponses', 2], ['minutes', 0], ['section', 1]]);
  assert.equal(B.serie.actuelle, 2); // jour 2 manqué, pardonné
});

test('trophées : atteints, déjà obtenus conservés, mesures inconnues sans verdict', () => {
  const T = etatTrophees({ lecons: 12, leconsVerifiees: 0, niveaux: 0, mots: null, kanji: 3, fichesMures: 0 }, new Set(['mots-50', 'kanji-25']));
  const par = Object.fromEntries(T.map((t) => [t.id, t]));
  assert.equal(par['lecon-10'].obtenu, true); assert.equal(par['lecon-10'].nouveau, true);
  assert.equal(par['lecon-50'].obtenu, false);
  assert.equal(par['mots-50'].obtenu, true); assert.equal(par['mots-50'].valeur, null);
  assert.equal(par['kanji-25'].obtenu, true); assert.equal(par['kanji-25'].nouveau, false); // obtenu puis oublié : reste acquis
});

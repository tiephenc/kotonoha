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

test('niveaux et cursus : il faut l’XP ET sa part des 225 leçons ; le niveau 50 arrive exactement avec la fin du cursus', async () => {
  const J = await import('../../src/core/jeu.js');
  assert.equal(J.LECONS_CURSUS, 225);
  assert.equal(J.leconsPourNiveau(1), 0);
  assert.equal(J.leconsPourNiveau(J.NIVEAU_MAX), 225);
  for (let n = 2; n <= J.NIVEAU_MAX; n++) assert.ok(J.leconsPourNiveau(n) >= J.leconsPourNiveau(n - 1), 'exigence croissante');
  assert.ok(J.leconsPourNiveau(J.NIVEAU_MAX - 1) < 225, 'avant-dernier niveau atteignable avant la fin');
  // Beaucoup d'XP sans leçon : bloqué tôt ; ce qu'il manque est dit
  const bloque = J.niveauDe(1e6, 0);
  assert.equal(J.leconsPourNiveau(2), 0, 'le niveau 2 vient de l’effort seul');
  assert.equal(bloque.niveau, 2); assert.equal(bloque.leconsManquantes, J.leconsPourNiveau(3)); assert.equal(bloque.dans, bloque.pour);
  // Toutes les leçons, sans autre effort : le bonus des leçons suffit au dernier niveau
  const B = J.bilanJeu(new Map(), 10, () => false, 225);
  assert.equal(B.niveau.niveau, 50); assert.ok(B.niveau.max); assert.equal(B.niveau.titre, 'Virtuose');
  // 224 leçons et une XP énorme : pas encore le dernier niveau
  assert.equal(J.niveauDe(1e7, 224).niveau, 49);
  assert.equal(J.niveauDe(1e7).niveau, 50, 'plafond : jamais au-delà de 50');
  // Leçons du cursus : N5 (211-222, 235-237), N4 à N2 (1-210) ; le N1 n'en fait pas partie
  assert.deepEqual([1, 210, 211, 222, 223, 234, 235, 237, 238, 240].map(J.estLeconCursus), [true, true, true, true, false, false, true, true, false, false]);
  assert.equal(J.leconsCursusTerminees({ 'etude.l1': { v: true }, 'etude.l223': { v: true }, 'etude.l1.vocab': { v: true }, 'etude.l2': { v: false } }), 1);
});

test('destinations : la dernière demande les 225 leçons du cursus', async () => {
  const { etapes } = await import('../../src/ui/app/espaces/voyage/voyage-progression.js');
  const lieux = Array.from({ length: 14 }, (_, i) => ({ id: `l${i}`, pts: i * 100 }));
  const tout = etapes(lieux, 1e9, 224);
  assert.equal(tout.filter((e) => e.atteinte).length, 13);
  assert.equal(tout[13].leconsManquantes, 1); assert.equal(tout[13].reste, 0); assert.ok(tout[13].suivante);
  assert.equal(etapes(lieux, 1e9, 225).every((e) => e.atteinte), true);
  assert.equal(etapes(lieux, 0, 0)[0].atteinte, true, 'la première étape est ouverte d’emblée');
});

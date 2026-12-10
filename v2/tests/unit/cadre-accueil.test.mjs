// Lot A « accueil et cadre » (reprise V1) : logique pure de l'en-tête (Focus, lanterne), du bandeau de l'affiche (J-n), du journal
// de la semaine, de l'écran de bienvenue et de la recherche étendue (mots, lectures, grammaire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../../src/core/focus.js';
import {
  focusAffiche, poseFocus, prochainTheme, libelleLanterne, CYCLE_THEME, compteARebours, heuresMinutes, semaineJournal, sectionsParJour,
  bienvenueAttendue, RYTHMES, sessionParDefaut, MARQUES_JOUR,
} from '../../src/ui/app/cadre-logique.js';
import { themeEffectif, nuitALHeure, THEMES } from '../../src/ui/app/theme.js';
import { indexContenu, filtrerContenu, chercherTout } from '../../src/ui/app/recherche.js';
import { CLE_STOCKAGE } from '../../src/ui/focus.js';
import { numeroDe } from '../../src/ui/app/espaces/profil/calculs.js';

const T0 = Date.UTC(2026, 11, 4, 10, 0, 0);
const NB = ' ';

test('focusAffiche : repos, bloc en cours (compte à rebours), suspendu, pause, bloc fini ; rien d’écrit, rien d’inventé', () => {
  assert.equal(CLE_STOCKAGE, 'kotonoha2.focus.v1');
  const repos = focusAffiche(null, T0);
  assert.deepEqual([repos.phase, repos.actif, repos.texte], ['idle', false, 'Focus']);
  assert.equal(focusAffiche('{illisible', T0).phase, 'idle');
  const bloc = F.demarrer(F.creer({ travailMin: 25, pauseMin: 5 }), T0);
  const a = focusAffiche(F.serialiser(bloc), T0 + 60_000);
  assert.deepEqual([a.phase, a.actif, a.suspendu, a.texte], ['work', true, false, '24:00']);
  assert.match(a.libelle, /concentration en cours, 24 minutes restantes/);
  const s = focusAffiche(F.serialiser(F.pause(bloc, T0 + 120_000)), T0 + 600_000);
  assert.deepEqual([s.suspendu, s.texte], [true, '23:00']);
  assert.match(s.libelle, /en pause/);
  const fini = focusAffiche(F.serialiser(bloc), T0 + 26 * 60_000);
  assert.deepEqual([fini.phase, fini.texte], ['wdone', 'Pause !']);
  const brk = F.lancerPause(F.synchroniser(bloc, T0 + 26 * 60_000).etat, T0 + 26 * 60_000);
  const b = focusAffiche(F.serialiser(brk), T0 + 27 * 60_000);
  assert.deepEqual([b.phase, b.texte, b.court], ['brk', '04:00', '休憩']);
  assert.deepEqual(['idle', 'work', 'brk', 'wdone', 'bdone'].map(poseFocus), ['accueil', 'focus', 'repos', 'celebration', 'celebration']);
});

test('thème : « selon l’heure » comme la V1 (nuit de 19 h à 7 h) ; la lanterne fait jour → nuit → heure → jour', () => {
  assert.ok(THEMES.includes('heure') && THEMES.includes('auto'));
  assert.deepEqual([6, 7, 18, 19, 23, 0].map(nuitALHeure), [true, false, false, true, true, true]);
  assert.equal(themeEffectif('heure', false, 20), 'nuit');
  assert.equal(themeEffectif('heure', true, 12), 'jour');
  assert.equal(themeEffectif('auto', true, 12), 'nuit');
  assert.equal(themeEffectif('jour', true, 23), 'jour');
  assert.deepEqual(CYCLE_THEME.map(prochainTheme), ['nuit', 'heure', 'jour']);
  assert.equal(prochainTheme('auto'), 'jour');
  assert.equal(libelleLanterne('nuit'), `Ambiance${NB}: nuit. Passer à${NB}: selon l’heure`);
});

test('compteARebours : J-n vers la date visée, « à mon rythme » sans date, rien à décompter une fois passée', () => {
  const j = numeroDe('2026-12-04');
  assert.deepEqual(compteARebours('2027-07-04', j), { jours: 212, valeur: 'J-212', detail: 'session de juillet 2027' });
  assert.deepEqual(compteARebours(null, j), { jours: null, valeur: '—', detail: 'à mon rythme' });
  assert.equal(compteARebours('2026-12-04', j).valeur, 'Jour J');
  assert.equal(compteARebours('2026-07-05', j).jours, null);
  assert.equal(compteARebours('2026-02-30', j).valeur, '—');
  assert.deepEqual([0, 45, 60, 65, 240].map(heuresMinutes), [`0${NB}min`, `45${NB}min`, `1${NB}h${NB}00`, `1${NB}h${NB}05`, `4${NB}h${NB}00`]);
});

test('semaineJournal : états du calendrier, « en cours » aujourd’hui, aucun jour futur « non fait », sommes réelles', () => {
  const lundi = numeroDe('2026-11-30'), jours = Array.from({ length: 7 }, (_, i) => lundi + i), auj = lundi + 4;
  const act = { [lundi]: { minutes: 25, reponses: 12 }, [auj]: { minutes: 3, reponses: 0 } };
  const S = semaineJournal({ jours, aujourdhui: auj, activite: (j) => act[j] ?? { minutes: 0, reponses: 0 }, sections: (j) => (j === lundi + 1 ? 2 : 0),
    etatDe: (j) => (j === lundi ? 'faite' : j === lundi + 2 ? 'repos' : j > auj ? 'nonfaite' : j < auj ? 'nonfaite' : 'prevue') });
  assert.deepEqual(S.jours.map((d) => d.etat), ['faite', 'nonfaite', 'repos', 'nonfaite', 'encours', 'prevue', 'prevue']);
  assert.deepEqual(S.jours[1].faits, [`2${NB}sections étudiées`]);
  assert.deepEqual(S.jours[0].faits, [`12${NB}réponses`]);
  assert.deepEqual([S.minutes, S.etudies, S.reponses], [28, 2, 12]);
  assert.equal(S.jours[4].marque, MARQUES_JOUR.encours[1]);
  for (const [lib] of Object.values(MARQUES_JOUR)) assert.doesNotMatch(lib, /échec|raté|manqué/i);
});

test('sectionsParJour : seules les sections cochées sur la V2 (horloge sûre) comptent, pas les imports', () => {
  const t = Date.UTC(2026, 11, 1, 9), jour = (x) => Math.floor(x / 864e5);
  const ops = [
    { type: 'pref', subject: 'etude.l12.gram', payload: { v: true }, t },
    { type: 'pref', subject: 'etude.l12.voc', payload: { v: false }, t },
    { type: 'pref', subject: 'etude.l13.voc', payload: { v: true }, t, origin: 'v1' },
    { type: 'pref', subject: 'affichage.theme', payload: { v: 'nuit' }, t },
  ];
  assert.deepEqual([...sectionsParJour(ops, jour)], [[jour(t), 1]]);
});

test('bienvenueAttendue : premier lancement seulement ; jamais avec des données, un compte, un choix déjà fait', () => {
  assert.equal(bienvenueAttendue({ ops: [], prefs: {}, compte: false }), true);
  assert.equal(bienvenueAttendue({ ops: [{ type: 'pref', subject: 'affichage.theme' }], prefs: {}, compte: false }), true);
  assert.equal(bienvenueAttendue({ ops: [], prefs: {}, compte: true }), false);
  assert.equal(bienvenueAttendue({ ops: [{ type: 'answer', subject: 'x' }], prefs: {}, compte: false }), false);
  assert.equal(bienvenueAttendue({ ops: [{ type: 'pref', subject: 'etude.l1' }], prefs: {}, compte: false }), false);
  assert.equal(bienvenueAttendue({ ops: [{ type: 'pref', subject: 'migration.v1' }], prefs: {}, compte: false }), false);
  for (const k of ['profil.bienvenue', 'profil.depart', 'profil.examen', 'profil.niveau']) assert.equal(bienvenueAttendue({ ops: [], prefs: { [k]: { v: 'n5' } }, compte: false }), false, k);
  assert.deepEqual(RYTHMES.map((r) => r.minutes), [15, 30, 60]);
  const sessions = [{ jour: 100 }, { jour: 300 }];
  assert.equal(sessionParDefaut(sessions, 50).jour, 300);
  assert.equal(sessionParDefaut([{ jour: 100 }], 50).jour, 100);
  assert.equal(sessionParDefaut([], 50), null);
});

test('recherche étendue : mots (écriture, lecture, sens) et points de grammaire du catalogue fourni, exacts d’abord', () => {
  const lecons = [
    { numero: 1, niveau: 'N4', titre: 'Le quotidien', grammaire: [{ motif: 'La forme ます', sens: 'forme polie' }], vocabulaire: [{ mot: '起きる', lecture: 'おきる', sens: 'se lever' }, { mot: '起こす', lecture: 'おこす', sens: 'réveiller' }] },
    { numero: 2, niveau: 'N4', titre: 'Suite', grammaire: [{ motif: '〜て{}も', sens: 'même si' }], vocabulaire: [{ mot: '起きる', lecture: 'おきる', sens: 'se lever' }] },
    { numero: 999, niveau: 'X', titre: 'Hors parcours', grammaire: [], vocabulaire: [{ mot: '秘密', lecture: 'ひみつ', sens: 'secret' }] },
  ];
  const cat = { lecons: () => lecons };
  const ix = indexContenu(cat);
  assert.equal(ix.mots.length, 2, 'un mot de deux leçons n’apparaît qu’une fois ; les leçons hors parcours sont ignorées');
  assert.equal(indexContenu(cat), ix, 'index construit une seule fois');
  assert.deepEqual(filtrerContenu(ix.mots, 'おきる', 8).map((e) => e.titre), ['起きる']);
  assert.deepEqual(filtrerContenu(ix.mots, 'お', 8).map((e) => e.titre), ['起きる', '起こす']);
  assert.deepEqual(filtrerContenu(ix.mots, 'reveiller', 8).map((e) => e.titre), ['起こす']);
  const g = filtrerContenu(ix.grammaire, 'forme polie', 5);
  assert.deepEqual(g.map((e) => [e.titre, e.hash, e.detail]), [['La forme ます', '#/lecon/1', 'Grammaire · Leçon 1']]);
  const tout = chercherTout(cat, 'se lever');
  assert.ok(tout.some((e) => e.groupe === 'mot' && e.requete === '起きる' && e.hash === '#/vocab'));
  assert.equal(chercherTout(cat, '').some((e) => e.groupe), false, 'sans requête : navigation seulement');
  assert.deepEqual(chercherTout(null, 'kanji').filter((e) => e.groupe), [], 'sans catalogue : navigation seulement');
});

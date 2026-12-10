// KOTONOHA 2 · lot C « Pratiquer » : formats d'examen et repère informatif, entraînement par compétence (sprint, séance ciblée,
// analyse des réponses), compétence la plus fragile du défi, fiches difficiles, signalements locaux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { poolComplet } from '../../src/core/exercices.js';
import { composerExamen, FORMATS_EXAMEN, repereInformatif } from '../../src/core/examen-entrainement.js';
import { competenceItem, poolEntrainement, tirer, dureeSprint, analyserReponses, seanceCiblee, taux, SECONDES, MIN_TAUX } from '../../src/ui/app/espaces/examens/entrainement.js';
import { competenceFragile, MIN_FRAGILE } from '../../src/ui/app/espaces/defi/tirage.js';
import { fichesDifficiles } from '../../src/ui/app/espaces/fiches/difficiles.js';
import { entreeSignalement, ajouterSignalement, exportSignalements, lireSignalements, ecrireSignalements, MAX_SIGNALEMENTS } from '../../src/ui/app/signalements.js';

const donnees = new URL('../../donnees/', import.meta.url), v1 = new URL('catalogue-v1/', donnees);
const lire = (d) => (n) => readFile(new URL(n, d), 'utf8');
const catalogue = () => chargerCatalogue(lire(v1), { lireSupplement: lire(donnees) });

test('examen : le format court est celui d’avant, le complet a plus de questions et de temps, un format inconnu est refusé', async () => {
  const c = await catalogue();
  const pool = c.lecons().filter((l) => l.niveau === 'N3').flatMap((l) => poolComplet(l));
  const avant = composerExamen(pool, { graine: 'g' }), court = composerExamen(pool, { graine: 'g', format: 'court' }), long = composerExamen(pool, { graine: 'g', format: 'complet' });
  assert.deepEqual(court.parties.map((p) => p.items.map((i) => i.id)), avant.parties.map((p) => p.items.map((i) => i.id)));
  assert.equal(long.format, 'complet');
  assert.ok(long.total > court.total, `${long.total} > ${court.total}`);
  const m = (e) => e.parties.reduce((t, p) => t + p.minutes, 0);
  assert.ok(m(long) > m(court));
  for (const p of long.parties) assert.ok(p.items.length <= FORMATS_EXAMEN.complet.n[p.cle]);
  assert.throws(() => composerExamen(pool, { graine: 'g', format: 'jlpt' }), RangeError);
});

test('repère informatif : appréciation seulement, jamais un score JLPT, ni /180, ni réussite ou échec', () => {
  const textes = [[0, 0], [1, 3], [0.9, 30], [0.7, 30], [0.3, 30]].map(([t, n]) => repereInformatif(t, n));
  assert.deepEqual(textes.map((r) => r.cle), ['aucun', 'peu', 'solide', 'en-cours', 'a-renforcer']);
  for (const r of textes) assert.doesNotMatch(r.texte, /JLPT|180|réussi|échou|admis|certif/i);
});

const q = (id, source, lecon, niveau = 'N4', extra = {}) => ({ id, source, lecon, niveau, question: `Q ${id}`, ...extra });

test('entraînement : compétence d’une question, filtres, tirage reproductible, temps du test chronométré', () => {
  assert.equal(competenceItem({ type: 'ordonner', source: 'quiz' }), 'ordre');
  assert.equal(competenceItem({ source: 'quiz' }), 'grammaire');
  assert.equal(competenceItem({ source: 'ecoute' }), 'ecoute');
  const b = [q('a', 'kanji', 1), q('b', 'kanji', 5), q('c', 'kanji', 5, 'N3'), q('d', 'quiz', 5), q('e', 'kanji', 9), { ...q('t', 'kanji', 5), type: 'trace' }];
  assert.deepEqual(poolEntrainement(b, { competence: 'kanji', niveau: 'N4', leconMin: 2, leconMax: 9 }).map((x) => x.id), ['b', 'e']);
  assert.deepEqual(poolEntrainement(b, {}).map((x) => x.id), ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(tirer(b, 3, 's').map((x) => x.id), tirer([...b].reverse(), 3, 's').map((x) => x.id));
  assert.equal(dureeSprint([q('x', 'kanji', 1), q('y', 'vocabulaire', 1)]), SECONDES.kanji + SECONDES.vocabulaire);
});

test('analyse : réponses réelles seulement, taux à partir de MIN_TAUX réponses, points fragiles avec au moins 4 réponses', () => {
  const b = [q('a', 'kanji', 3), q('b', 'kanji', 3), q('c', 'quiz', 7)];
  const parRef = new Map(b.map((x) => [`kc:${x.id}`, x]));
  const now = 100 * 86_400_000;
  const ans = (item, ok, jours) => ({ type: 'answer', t: now - jours * 86_400_000, payload: { item: `kc:${item}`, ok } });
  const ops = [ans('a', false, 1), ans('b', false, 2), ans('a', true, 3), ans('b', false, 20), ans('c', true, 1), ans('c', true, 2), ans('inconnu', false, 1), { type: 'pref', t: now, payload: { v: 1 } }];
  const an = analyserReponses(ops, parRef, { maintenant: now });
  assert.equal(an.total, 6);
  assert.deepEqual(an.parComp.kanji.tout, { n: 4, justes: 1 });
  assert.deepEqual(an.parComp.kanji.recent, { n: 3, justes: 1 });
  assert.equal(taux(an.parComp.kanji.tout), null, `moins de ${MIN_TAUX} réponses : pas de taux`);
  assert.deepEqual(an.faibles.map((f) => [f.lecon, f.competence]), [[3, 'kanji']]);
  assert.deepEqual(an.leconsFragiles.map((f) => f.lecon), [3]);
});

test('séance ciblée : rien sans données ; sinon erreurs du carnet d’abord, puis leçons fragiles, sans doublon', () => {
  const b = [q('a', 'kanji', 3), q('b', 'kanji', 3), q('c', 'kanji', 3), q('d', 'quiz', 3), q('e', 'quiz', 8)];
  assert.deepEqual(seanceCiblee(b, { faibles: [] }, [], { n: 10, graine: 'g' }), []);
  const s = seanceCiblee(b, { faibles: [{ lecon: 3, competence: 'kanji' }] }, [b[4]], { n: 10, graine: 'g' });
  assert.equal(s[0].id, 'e');
  assert.deepEqual(new Set(s.slice(1).map((x) => x.id)), new Set(['a', 'b', 'c']));
  assert.equal(new Set(s.map((x) => x.id)).size, s.length);
  assert.deepEqual(seanceCiblee(b, { faibles: [{ lecon: 3, competence: 'kanji' }] }, [b[4]], { n: 10, graine: 'g', competence: 'kanji' }).map((x) => x.id).sort(), ['a', 'b', 'c']);
});

test('défi : compétence la plus fragile seulement avec assez de données (deux compétences, MIN_FRAGILE questions chacune)', () => {
  assert.deepEqual(competenceFragile({}), { statut: 'insuffisant', comparables: 0, min: MIN_FRAGILE });
  assert.equal(competenceFragile({ Kanji: { travaillees: 30, reussies: 3 }, 'Compréhension écrite': { travaillees: 4, reussies: 4 } }).statut, 'insuffisant');
  // une compétence sans facette répondue ne compte pas : seules les questions travaillées entrent
  assert.equal(competenceFragile({ Kanji: { travaillees: 12, reussies: 11 }, 'Grammaire et vocabulaire': { travaillees: 10, reussies: 9 } }).statut, 'aucune');
  const r = competenceFragile({ Kanji: { travaillees: 12, reussies: 6 }, 'Grammaire et vocabulaire': { travaillees: 10, reussies: 7 }, 'Compréhension orale': { travaillees: 50, reussies: 0 } });
  assert.equal(r.statut, 'ok'); assert.equal(r.cat, 'kanji'); assert.equal(r.travaillees, 12);
});

test('fiches difficiles : oubliées 4 fois, facilité basse ou FSRS difficile après un oubli ; jamais suspendues ; les plus oubliées d’abord', () => {
  const carte = (sujet, etat, extra = {}) => ({ sujet, texte: sujet, suspendue: false, historique: [], etat: { oublis: 0, facilite: 0, memoire: null, ...etat }, ...extra });
  const cartes = [carte('a', { oublis: 5 }), carte('b', { oublis: 1, facilite: 1.3 }), carte('c', { oublis: 3, facilite: 2.5 }),
    carte('d', { oublis: 1, memoire: { difficulte: 9.5, stabilite: 1 } }), carte('e', { oublis: 0, memoire: { difficulte: 9.5, stabilite: 1 } }),
    carte('f', { oublis: 9 }, { suspendue: true })];
  assert.deepEqual(fichesDifficiles(cartes, { maintenant: 0 }).map((c) => c.sujet), ['a', 'b', 'd']);
});

test('signalements : entrée courte sans furigana, un seul par question et motif, plafond, export, stockage', () => {
  const e = entreeSignalement({ id: 'v1-12-q3', lecon: 12, niveau: 'N4', question: '漢字{かんじ}を  読む' }, 'texte', 5);
  assert.deepEqual(e, { item: 'v1-12-q3', lecon: 12, niveau: 'N4', question: '漢字を 読む', motif: 'texte', t: 5 });
  assert.equal(entreeSignalement({ id: 'x' }, 'n’importe', 1).motif, 'autre');
  assert.throws(() => entreeSignalement({}, 'texte', 1), TypeError);
  let l = ajouterSignalement([], e);
  l = ajouterSignalement(l, { ...e, t: 9 });
  assert.equal(l.length, 1); assert.equal(l[0].t, 9);
  for (let i = 0; i < MAX_SIGNALEMENTS + 5; i++) l = ajouterSignalement(l, { ...e, item: `i${i}` });
  assert.equal(l.length, MAX_SIGNALEMENTS);
  const x = JSON.parse(exportSignalements([e], 0));
  assert.equal(x.format, 'kotonoha2-signalements'); assert.deepEqual(x.signalements, [e]);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  assert.equal(ecrireSignalements([e], st), true); assert.deepEqual(lireSignalements(st), [e]);
  ecrireSignalements([], st); assert.deepEqual(lireSignalements(st), []);
  m.set('kotonoha2.signalements', '{pas du json'); assert.deepEqual(lireSignalements(st), []);
});

// PH-4, écrans : logique non visuelle (routage, état du parcours, exercices, C-SYNC, commandes d'étude).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyser, hashPour, entreeCourante, etiquetteLecon } from '../../src/ui/app/routeur.js';
import { etatLecon, sectionsDeLecon, groupesParModule, prochaineLecon, sujetSection, sujetLecon } from '../../src/core/parcours.js';
import { poolDeLecon, preparer, creerSession, MESSAGE_INDISPONIBLE } from '../../src/core/exercices.js';
import { codeSync, parametres, CODE_PAR_ETAT } from '../../src/ui/app/synchro.js';
import { STATES } from '../../src/infra/sync.js';
import { chargerCatalogue } from '../../src/core/catalogue.js';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { marquerEtude, reglerPref, lirePref } from '../../src/app/etude.js';

const DIR = new URL('../../donnees/catalogue-v1/', import.meta.url);
const cat = await chargerCatalogue(async (n) => readFileSync(new URL(n, DIR), 'utf8'));
const tables = JSON.parse(readFileSync(new URL('v1-tables.json', DIR), 'utf8'));

test('routage : vues connues, bornes et adresses inconnues', () => {
  assert.deepEqual(analyser(''), { vue: 'accueil' });
  assert.deepEqual(analyser('#/'), { vue: 'accueil' });
  assert.deepEqual(analyser('#/parcours'), { vue: 'parcours' });
  assert.deepEqual(analyser('#/parcours/'), { vue: 'parcours' });
  assert.deepEqual(analyser('#/reglages'), { vue: 'reglages' });
  assert.deepEqual(analyser('#/lecon/1'), { vue: 'lecon', numero: 1 });
  assert.deepEqual(analyser('#/lecon/55'), { vue: 'lecon', numero: 55 });
  assert.deepEqual(analyser('#/lecon/56'), { vue: 'lecon', numero: 56 });   // N3 ouvert (cycle 22)
  assert.deepEqual(analyser('#/lecon/210'), { vue: 'lecon', numero: 210 }); // dernière unité N2
  assert.deepEqual(analyser('#/parcours/N3'), { vue: 'parcours', niveau: 'N3' });
  assert.deepEqual(analyser('#/parcours/N2/'), { vue: 'parcours', niveau: 'N2' });
  assert.equal(hashPour('parcours'), '#/parcours'); assert.equal(hashPour('parcours', 'N4'), '#/parcours/N4'); assert.equal(hashPour('parcours', 'N3'), '#/parcours/N3');
  // Parcours N5 et N1 (KOTONOHA 2.0) : unités 211-222 (N5-1 à N5-12) et 223-234 (N1-1 à N1-12) ; la V1 garde sa numérotation.
  assert.deepEqual(analyser('#/lecon/211'), { vue: 'lecon', numero: 211 }); assert.deepEqual(analyser('#/lecon/222'), { vue: 'lecon', numero: 222 });
  assert.deepEqual(analyser('#/parcours/N5'), { vue: 'parcours', niveau: 'N5' }); assert.equal(hashPour('parcours', 'N5'), '#/parcours/N5');
  assert.deepEqual(analyser('#/lecon/234'), { vue: 'lecon', numero: 234 }); assert.deepEqual(analyser('#/parcours/N1'), { vue: 'parcours', niveau: 'N1' });
  assert.deepEqual([1, 210, 211, 222, 223, 234].map(etiquetteLecon), ['1', '210', 'N5-1', 'N5-12', 'N1-1', 'N1-12']);
  // examen d'entraînement par niveau ouvert
  assert.deepEqual(analyser('#/examen/N3'), { vue: 'examen', niveau: 'N3' }); assert.equal(hashPour('examen', 'N5'), '#/examen/N5'); assert.equal(entreeCourante({ vue: 'examen' }), 'parcours');
  for (const x of ['#/examen', '#/examen/N6', '#/examen/n4']) assert.equal(analyser(x).vue, 'introuvable', x);
  assert.throws(() => hashPour('examen', 'N6'), RangeError);
  // bilans de module N5 (235-237) et N1 (238-240)
  assert.deepEqual(analyser('#/lecon/240'), { vue: 'lecon', numero: 240 }); assert.deepEqual([235, 237, 238, 240].map(etiquetteLecon), ['N5-B1', 'N5-B3', 'N1-B1', 'N1-B3']);
  for (const h of ['#/lecon/241', '#/lecon/999', '#/parcours/N6', '#/parcours/n5', '#/parcours/n3', '#/parcours/N3/x', '#/lecon/0', '#/lecon/01', '#/lecon/x', '#/lecon', '#/lecon/1/2', '#/inconnu', '#/progres/A', '#/vocab/a/b/c/d', '#//parcours'])
    assert.equal(analyser(h).vue, 'introuvable', h);
  for (const [v, n] of [['accueil'], ['parcours'], ['reglages'], ['lecon', 7]]) assert.equal(analyser(hashPour(v, n)).vue, v);
  assert.throws(() => hashPour('exercices'), RangeError);
  assert.equal(entreeCourante({ vue: 'lecon' }), 'parcours'); assert.equal(entreeCourante({ vue: 'introuvable' }), null);
});

test('parcours : 55 leçons N4 en neuf modules, sections suivies dans l’ordre V1', () => {
  const g = groupesParModule(cat, tables.MODULES, 'N4');
  assert.equal(g.length, 9); assert.equal(g.flatMap((m) => m.lecons).length, 55);
  assert.equal(g[0].nom, 'Fondations'); assert.deepEqual(g[0].lecons.map((l) => l.numero), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(sectionsDeLecon(cat.lecon(1)).map((s) => s.cle), ['intro', 'grammar', 'vocab', 'kanji', 'reading', 'listen']);
  assert.deepEqual(sectionsDeLecon(cat.lecon(6)).map((s) => s.cle), ['intro']); // bilan : introduction seulement
});

test('parcours : l’état se déduit des préférences du journal', () => {
  const l = cat.lecon(1), n = sectionsDeLecon(l).length;
  assert.deepEqual(etatLecon(l, {}), { etat: 'non-commencee', faites: 0, total: n });
  assert.equal(etatLecon(l, { [sujetSection(1, 'intro')]: { v: true } }).etat, 'en-cours');
  assert.equal(etatLecon(l, { [sujetSection(1, 'intro')]: { v: false } }).etat, 'non-commencee'); // décoché
  assert.equal(etatLecon(l, { [sujetLecon(1)]: { v: true } }).etat, 'terminee');
  const toutes = Object.fromEntries(sectionsDeLecon(l).map((s) => [sujetSection(1, s.cle), { v: true }]));
  assert.equal(etatLecon(l, toutes).etat, 'terminee');
  assert.equal(etatLecon(cat.lecon(2), toutes).etat, 'non-commencee'); // autre leçon : sujets distincts
  assert.equal(prochaineLecon(cat.lecons().filter((x) => x.niveau === 'N4'), { [sujetLecon(1)]: { v: true } }).numero, 2);
});

test('exercices : tout le corpus V1 est estimé, donc aucun item n’est servi (plafond de 10 %)', () => {
  for (const n of [1, 2, 20, 40]) {
    const pool = poolDeLecon(cat.lecon(n)), r = preparer(pool);
    assert.ok(pool.length > 0); assert.ok(pool.every((i) => i.statut === 'estime-v1'));
    assert.equal(r.items.length, 0); assert.equal(r.disponible, false); assert.match(r.motif, /plafond de 10 %/);
  }
  assert.match(MESSAGE_INDISPONIBLE, /^Exercices indisponibles pour l’instant : aucun contenu de ce niveau n’a de niveau vérifié par deux repères indépendants\.$/);
});

test('exercices : un jeu de démonstration vérifié est servi, avec au plus 10 % d’estimés', () => {
  const demo = Array.from({ length: 12 }, (_, i) => ({ id: `demo:${i}`, statut: i < 9 ? 'verifie' : 'estime-v1', question: `Q${i}`, options: ['a', 'b'], reponse: i % 2, explication: 'e' }));
  const r = preparer(demo, { n: 5, graine: 1 });
  assert.equal(r.items.length, 5); assert.ok(r.rapport.itemsEstimes.length <= Math.floor(5 * 0.1)); assert.equal(r.disponible, true);
});

test('session d’exercices : question, réponse, retour, résumé', () => {
  const items = [{ id: 'a', question: 'q', options: ['x', 'y', 'z'], reponse: 2, explication: 'parce que' }, { id: 'b', question: 'q', options: ['x', 'y'], reponse: 0, explication: '' }];
  const s = creerSession(items);
  assert.equal(s.fini, false); assert.throws(() => s.suivante(), /répondez/);
  assert.throws(() => s.repondre(3), RangeError);
  assert.deepEqual(s.repondre(2), { juste: true, bonne: 2, explication: 'parce que' });
  assert.throws(() => s.repondre(1), /aucune question en attente/);
  s.suivante(); assert.equal(s.repondre(1).juste, false); s.suivante();
  assert.equal(s.fini, true); assert.deepEqual(s.resume(), { total: 2, justes: 1, detail: [{ id: 'a', juste: true, choix: 2 }, { id: 'b', juste: false, choix: 1 }] });
  assert.equal(creerSession([]).fini, true);
});

test('C-SYNC : chaque état du module a un code ET, et les paramètres suivent le libellé du module', () => {
  assert.deepEqual(Object.keys(CODE_PAR_ETAT).sort(), [...STATES].sort());
  assert.equal(new Set(Object.values(CODE_PAR_ETAT)).size, STATES.length);
  assert.equal(codeSync('local'), 'ET-20'); assert.equal(codeSync('inconnu'), 'ET-27');
  assert.equal(parametres('en-attente', { pending: 3, reconcilieA: 0, libelle: '' }).n, 3);
  assert.equal(parametres('a-jour', { pending: 0, reconcilieA: 0, libelle: 'Synchronisé' }).verifie, true);
  assert.equal(parametres('a-jour', { pending: 0, reconcilieA: 0, libelle: 'Envoyé · vérification en attente' }).verifie, false);
  assert.match(parametres('erreur', { pending: 1, reconcilieA: 0, libelle: '', erreur: { message: 'boum' } }).message, /boum/);
});

test('commandes d’étude : une action = une opération pref, confirmée ; l’état en découle', async () => {
  const j = await openJournal({ store: memoryStore() });
  const avant = j.ops.length;
  const r = await marquerEtude(j, 1, 'intro', true);
  assert.equal(r.saved, true); assert.equal(j.ops.length, avant + 1);
  assert.equal(r.op.type, 'pref'); assert.equal(r.op.subject, 'etude.l1.intro'); assert.deepEqual(r.op.payload, { v: true });
  assert.equal(etatLecon(cat.lecon(1), j.view.prefs).etat, 'en-cours');
  await marquerEtude(j, 1, null, true);
  assert.equal(etatLecon(cat.lecon(1), j.view.prefs).etat, 'terminee');
  await marquerEtude(j, 1, null, false); await marquerEtude(j, 1, 'intro', false);
  assert.equal(etatLecon(cat.lecon(1), j.view.prefs).etat, 'non-commencee');
  await reglerPref(j, 'affichage.furigana', false);
  assert.equal(lirePref(j, 'affichage.furigana', true), false); assert.equal(lirePref(j, 'voix.active', true), true);
  // lecture seule : refusée, rien n'est écrit
  j.setReadOnly('version');
  const n = j.ops.length;
  await assert.rejects(marquerEtude(j, 2, 'intro', true), (e) => e.code === 'read-only');
  assert.equal(j.ops.length, n);
});

test('validation affichée : lots N4-L1 et N3-L1 prioritaires (recontrôlés après correction), AC-0 seul ailleurs, valeurs distinctes, sources absentes sans contrôle', async () => {
  const { chargerValidation, LOTS_CONTROLES } = await import('../../src/ui/app/validation.js');
  const { tableValidation, SANS_CONTROLE } = await import('../../src/core/catalogue.js');
  const base = new URL('../../donnees/', import.meta.url);
  const servir = (manquants = []) => async (url) => {
    const nom = String(url).slice(base.href.length);
    if (manquants.some((m) => nom.endsWith(m))) return { ok: false, status: 404 };
    return { ok: true, json: async () => JSON.parse(readFileSync(new URL(nom, base), 'utf8')) };
  };
  assert.deepEqual(LOTS_CONTROLES, ['N4-L1', 'N3-L1', 'N3-L2', 'N3-L3', 'N2-L1']);
  const t = await chargerValidation(base.href, servir());
  const g = t.de('v1:exemple:g3-3#2');
  assert.equal(g.valeur, 'autocontrole-ia'); assert.equal(g.resultat, 'conforme'); assert.ok(g.passes.includes('AC-3')); assert.deepEqual([...g.apresCorrection], ['C-0001']);
  const g56 = t.de('v1:grammaire:g56-4');
  assert.equal(g56.lot, 'N3-L1'); assert.equal(g56.resultat, 'conforme'); assert.deepEqual([...g56.apresCorrection], ['C-0008', 'C-0059']);
  assert.equal(t.de('v1:kanji:57#4').resultat, 'incertain'); // niveau, dépend de D-55
  assert.equal(t.de('v1:exemple:g2-1#2').resultat, 'incertain'); // C-0002 annulée par C-0058, désaccord entre passes
  const hors = t.de('v1:grammaire:g7-1');
  assert.equal(hors.valeur, 'controle-automatique'); assert.deepEqual([...hors.passes], ['AC-0']);
  // Sans la surcouche du lot, la leçon 1 retombe sur AC-0 ; sans aucune source, tout est « sans contrôle ».
  assert.equal((await chargerValidation(base.href, servir(['AC-N4-L1.json']))).de('v1:exemple:g3-3#2').valeur, 'controle-automatique');
  assert.equal((await chargerValidation(base.href, servir(['AC-N4-L1.json', 'AC0-N4.json']))).de('v1:grammaire:g7-1'), SANS_CONTROLE);
  assert.throws(() => tableValidation([{ lot: 'L', date: 'd', elements: { a: { resultat: 'conforme', passes: [] } } }]), /passes invalides/);
  assert.throws(() => tableValidation([{ lot: 'L', date: 'd', elements: { a: { resultat: 'conforme', passes: ['AC-9'] } } }]), /passes invalides/);
});

test('parcours N3 et N2 : 74 et 81 leçons du corpus V1, modules propres, ordre des unités', () => {
  const n3 = groupesParModule(cat, tables.MODULES, 'N3'), n2 = groupesParModule(cat, tables.MODULES, 'N2');
  assert.equal(n3.flatMap((m) => m.lecons).length, 74); assert.equal(n2.flatMap((m) => m.lecons).length, 81);
  assert.equal(n3[0].lecons[0].numero, 56); assert.equal(n2.at(-1).lecons.at(-1).numero, 210);
  for (const g of [...n3, ...n2]) { assert.ok(g.nom && !/^Module \d+$/.test(g.nom), `nom du module ${g.module}`); assert.ok(g.lecons.every((l) => l.statutNiveau === 'estime-v1')); }
  assert.equal(new Set([...n3, ...n2].map((g) => g.module)).size, n3.length + n2.length); // aucun module partagé entre niveaux
});

test('N3, N2 : sections « Nuances » et « Production » du corpus V1 suivies dans l’ordre V1 (114 unités), absentes du N4', () => {
  assert.deepEqual(sectionsDeLecon(cat.lecon(57)).map((s) => s.cle), ['intro', 'grammar', 'nuance', 'prod', 'vocab', 'kanji', 'reading', 'listen']);
  const avec = cat.lecons().filter((l) => sectionsDeLecon(l).some((s) => s.cle === 'prod'));
  assert.equal(avec.length, 114);
  assert.ok(avec.every((l) => l.niveau === 'N3' || l.niveau === 'N2'));
});

test('anciennes adresses de la V1 : ramenées à l’espace équivalent de la V2', async () => {
  const { analyser: a } = await import('../../src/ui/app/routeur.js');
  assert.deepEqual(a('#labo'), { vue: 'ecoute', args: [] });
  assert.deepEqual(a('#redaction'), { vue: 'atelier', args: [] });
  assert.deepEqual(a('#aujourdhui'), { vue: 'accueil' });
  assert.deepEqual(a('#paquets'), { vue: 'anki' });
  assert.deepEqual(a('#mentions'), { vue: 'apropos', args: ['mentions'] });
  // les espaces existants gardent leur adresse V1 telle quelle
  for (const v of ['vocab', 'lire', 'atelier', 'voyage', 'detente', 'progres', 'maitrise', 'calendrier', 'carnet']) assert.equal(a(`#${v}`).vue, v);
  assert.equal(a('#constructor').vue, 'introuvable');
});

// Relevé local des indicateurs (00 §8) : journaux SYNTHÉTIQUES seulement. Cas vide, une journée, période coupée,
// fuseau horaire, origines, données corrompues refusées, outil en ligne de commande, absence de tout accès réseau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { calculerIndicateurs, jourDe, LISTE } from '../../src/core/indicateurs.js';
import { buildBackup, serialize } from '../../src/infra/backup.js';
import { releverDepuisTexte, enMarkdown } from '../../tools/indicateurs/releve.mjs';

const DAY = 864e5, D = (s) => Date.parse(`${s}Z`);
const DEV = newId('dev', undefined, D('2026-01-01T00:00:00'));
let n = 0;
const op = (type, subject, payload, t, extra = {}) => makeOp({ type, subject, payload, dev: DEV, hlc: [t, n++ % 1000], t, ...extra });
const rep = (facette, ok, t, p = {}, extra = {}) => op('answer', `kf:mot:${facette}#V-SEN`, { ok, ...p }, t, extra);
const ses = (t, active) => op('session', newId('ku', 'ses', t), { start: t, end: t + active, active }, t);
const P = { debut: '2026-11-01', fin: '2026-11-30' };

test('journal vide : 13 indicateurs listés, aucun calcul inventé, aucune valeur trompeuse', () => {
  const r = calculerIndicateurs([], P);
  assert.equal(Object.keys(r.indicateurs).length, 13);
  assert.deepEqual(Object.keys(r.indicateurs), LISTE.map((i) => i.id));
  assert.equal(r.local, true); assert.equal(r.envoi_reseau, false);
  assert.equal(r.journal.total, 0);
  assert.equal(r.indicateurs['IND-03'].valeur.n, 0); assert.equal(r.indicateurs['IND-03'].valeur.taux, null);
  assert.equal(r.indicateurs['IND-01'].valeur.facettes_m4_ou_plus, 0);
  assert.equal(r.indicateurs['IND-09'].valeur.temps_actif_ms, 0);
  for (const x of Object.values(r.indicateurs)) { assert.ok(['calculable', 'partiel', 'non-calculable'].includes(x.statut)); assert.ok(x.raison.length > 20); }
  assert.equal(r.synthese.calculable.length + r.synthese.partiel.length + r.synthese['non-calculable'].length, 13);
  assert.deepEqual(r.synthese['non-calculable'], ['IND-04', 'IND-08', 'IND-10', 'IND-11', 'IND-12', 'IND-13']);
});

test('une journée : séance et réponses comptées, temps actif exact, un seul jour actif', () => {
  const t = D('2026-11-10T09:00:00');
  const ops = [ses(t, 600000), rep('a', true, t + 1000), rep('b', false, t + 2000), rep('a', true, t + 3000, { ctx: 'evaluation', fresh: true })];
  const r = calculerIndicateurs(ops, { debut: '2026-11-10', fin: '2026-11-10' });
  assert.equal(r.periode.jours, 1);
  assert.equal(r.journal.dans_la_periode, 4);
  const v = r.indicateurs['IND-09'].valeur;
  assert.equal(v.jours_actifs, 1); assert.equal(v.seances, 1); assert.equal(v.temps_actif_ms, 600000); assert.equal(v.temps_actif_hebdomadaire_ms, 4200000);
  assert.equal(v.retour_7_jours.jours_evaluables, 0, 'aucun jour évaluable : la fenêtre dépasse la période');
  assert.equal(r.indicateurs['IND-02'].valeur.n, 1);
  assert.equal(r.indicateurs['IND-02'].valeur.taux, 1);
});

test('période coupée : seules les opérations dans les bornes (incluses) comptent, le reste est compté à part', () => {
  const ops = [rep('a', true, D('2026-10-31T23:59:59')), rep('a', true, D('2026-11-01T00:00:00')), rep('a', true, D('2026-11-30T23:59:59')), rep('a', true, D('2026-12-01T00:00:00'))];
  const r = calculerIndicateurs(ops, P);
  assert.equal(r.journal.mesurantes, 4); assert.equal(r.journal.dans_la_periode, 2); assert.equal(r.journal.hors_periode, 2);
  assert.equal(r.indicateurs['IND-09'].valeur.jours_actifs, 2);
});

test('IND-03 : la réponse précédente peut précéder la période ; 29 jours ne comptent pas, 30 jours comptent', () => {
  const ops = [rep('a', true, D('2026-10-01T10:00:00')), rep('a', true, D('2026-11-02T10:00:00')),     // 32 j : compte
    rep('b', true, D('2026-10-04T10:00:00')), rep('b', false, D('2026-11-02T10:00:00')),                // 29 j : ne compte pas
    rep('c', true, D('2026-10-03T10:00:00')), rep('c', false, D('2026-11-02T10:00:00'))];               // 30 j pile : compte, échec
  assert.deepEqual(calculerIndicateurs(ops, P).indicateurs['IND-03'].valeur, { n: 2, reussies: 1, taux: 0.5 });
});

test('origines : un import V1 ou Anki et une horloge incertaine ne mesurent rien, mais sont comptés', () => {
  const t = D('2026-11-05T10:00:00');
  const ops = [rep('a', true, t, {}, { origin: 'v1-import' }), rep('b', true, t, {}, { origin: 'anki-import' }), rep('c', true, t, {}, { tu: true }), rep('d', true, t)];
  const r = calculerIndicateurs(ops, P);
  assert.equal(r.journal.importees, 2); assert.equal(r.journal.horloge_incertaine, 1); assert.equal(r.journal.mesurantes, 1);
  assert.equal(r.indicateurs['IND-09'].valeur.jours_actifs, 1);
});

test('fuseau horaire : 23 h 30 UTC est le lendemain à Paris ; le jour civil suit le fuseau déclaré', () => {
  assert.equal(jourDe(D('2026-11-10T23:30:00'), 'UTC'), '2026-11-10');
  assert.equal(jourDe(D('2026-11-10T23:30:00'), 'Europe/Paris'), '2026-11-11');
  assert.equal(jourDe(D('2026-11-10T23:30:00'), 'Asia/Tokyo'), '2026-11-11');
  assert.equal(jourDe(D('2026-11-10T23:30:00'), 'America/Los_Angeles'), '2026-11-10');
  assert.equal(jourDe(D('2026-03-29T00:30:00'), 'Europe/Paris'), '2026-03-29', 'changement d’heure : jour civil inchangé');
  const ops = [rep('a', true, D('2026-11-10T23:30:00'))];
  assert.equal(calculerIndicateurs(ops, { debut: '2026-11-11', fin: '2026-11-11', fuseau: 'Europe/Paris' }).journal.dans_la_periode, 1);
  assert.equal(calculerIndicateurs(ops, { debut: '2026-11-11', fin: '2026-11-11', fuseau: 'UTC' }).journal.dans_la_periode, 0);
  assert.equal(calculerIndicateurs(ops, { debut: '2026-11-10', fin: '2026-11-10', fuseau: 'America/Los_Angeles' }).journal.dans_la_periode, 1);
  assert.throws(() => calculerIndicateurs(ops, { ...P, fuseau: 'Mars/Olympus' }), { code: 'fuseau-invalide' });
});

test('IND-09 : retour à 7 jours = part des jours actifs suivis d’un jour actif dans les 7 jours, fenêtre dans la période', () => {
  const j = (s) => D(`${s}T10:00:00`);
  const ops = [rep('a', true, j('2026-11-01')), rep('a', true, j('2026-11-04')), rep('a', true, j('2026-11-20')), ses(j('2026-11-04'), 300000)];
  const v = calculerIndicateurs(ops, P).indicateurs['IND-09'].valeur;
  assert.equal(v.jours_actifs, 3);
  assert.deepEqual(v.retour_7_jours, { jours_evaluables: 3, suivis_d_un_jour_actif: 1, taux: 0.3333 });   // 11-01 → 11-04 ; 11-04 et 11-20 sans suite
});

test('IND-01 et IND-05 : une facette suivie est comptée à la date de fin, jamais avant ses réponses', () => {
  const j = (k) => D('2026-09-01T10:00:00') + k * DAY, p = { prv: 4, ctx: 'pratique', mob: true };
  const ops = [0, 1, 3, 8, 20, 45, 70, 100].map((t, i) => rep('x', true, j(t), { ...p, fmt: i % 2 ? 'a' : 'b', item: `ku:obj:00000000-0000-7000-8000-00000000000${1 + (i % 2)}` }));
  const avant = calculerIndicateurs(ops, { debut: '2026-09-01', fin: '2026-09-02' }).indicateurs['IND-01'].valeur;
  const apres = calculerIndicateurs(ops, { debut: '2026-09-01', fin: '2026-12-31' }).indicateurs['IND-01'].valeur;
  assert.equal(avant.facettes_m4_ou_plus, 0); assert.equal(avant.facettes_suivies, 1);
  assert.equal(apres.facettes_suivies, 1); assert.ok(apres.facettes_m4_ou_plus <= 1);
});

test('données corrompues : opération invalide, doublon, entrée non liste, période absurde → refusés, rien de calculé', () => {
  const ok = rep('a', true, D('2026-11-05T10:00:00'));
  assert.throws(() => calculerIndicateurs([ok, { ...ok, op: 'x', type: 'inconnu' }], P), (e) => e.code === 'journal-invalide' && e.detail.length === 1);
  assert.throws(() => calculerIndicateurs([ok, ok], P), (e) => e.code === 'journal-invalide' && /doublon/.test(e.detail[0].defauts[0]));
  assert.throws(() => calculerIndicateurs([{ ...ok, payload: { ok: 'oui' } }], P), { code: 'journal-invalide' });
  assert.throws(() => calculerIndicateurs([{ ...ok, t: -5 }], P), { code: 'journal-invalide' });
  assert.throws(() => calculerIndicateurs('pas une liste', P), { code: 'journal-invalide' });
  assert.throws(() => calculerIndicateurs([null], P), { code: 'journal-invalide' });
  for (const p of [{}, { debut: '2026-11-31', fin: '2026-12-01' }, { debut: '2026-12-01', fin: '2026-11-01' }, { debut: '1/11/2026', fin: '2026-11-30' }]) assert.throws(() => calculerIndicateurs([ok], p), { code: 'periode-invalide' });
});

test('sauvegarde altérée ou d’un autre format : relevé refusé avec la cause, sans exception', async () => {
  const ops = [rep('a', true, D('2026-11-05T10:00:00'))];
  const b = await buildBackup({ account: null, dev: DEV, ops, objs: [], t: D('2026-11-06T00:00:00') });
  const bon = await releverDepuisTexte(serialize(b), P);
  assert.ok(bon.ok); assert.equal(bon.releve.journal.total, 1);
  const alteree = JSON.parse(serialize(b)); alteree.ops[0].payload.ok = false;
  const r = await releverDepuisTexte(JSON.stringify(alteree), P);
  assert.equal(r.ok, false); assert.match(r.message, /refusée/);
  assert.equal((await releverDepuisTexte('{pas du json', P)).ok, false);
  assert.equal((await releverDepuisTexte('{"app":"kotonoha"}', P)).ok, false);
});

test('outil releve.mjs : JSON et Markdown écrits ; fichier refusé = code 2 et rien d’écrit', async () => {
  const dossier = mkdtempSync(join(tmpdir(), 'indic-'));
  try {
    const t = D('2026-11-05T10:00:00');
    const b = await buildBackup({ account: null, dev: DEV, ops: [ses(t, 120000), rep('a', true, t + 5), rep('a', true, t + 40 * DAY)], objs: [], t: t + 50 * DAY });
    const f = join(dossier, 'sauvegarde.json'); writeFileSync(f, serialize(b));
    const outil = fileURLToPath(new URL('../../tools/indicateurs/releve.mjs', import.meta.url));
    const ok = spawnSync(process.execPath, [outil, '--sauvegarde', f, '--debut', '2026-11-01', '--fin', '2026-12-31', '--fuseau', 'Europe/Paris', '--sortie', join(dossier, 'sortie')], { encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stderr);
    const fichiers = readdirSync(join(dossier, 'sortie')).sort();
    assert.deepEqual(fichiers, ['releve-2026-11-01-2026-12-31.json', 'releve-2026-11-01-2026-12-31.md']);
    const json = JSON.parse(readFileSync(join(dossier, 'sortie', fichiers[0]), 'utf8'));
    assert.equal(json.indicateurs['IND-03'].valeur.n, 1);
    const md = readFileSync(join(dossier, 'sortie', fichiers[1]), 'utf8');
    assert.match(md, /\| IND-03 \| Rétention observée à 30 jours \| calculable/);
    assert.equal(enMarkdown(json), md);
    const mauvais = JSON.parse(serialize(b)); mauvais.header.createdAt += 1; writeFileSync(join(dossier, 'mauvais.json'), JSON.stringify(mauvais));
    const ko = spawnSync(process.execPath, [outil, '--sauvegarde', join(dossier, 'mauvais.json'), '--debut', '2026-11-01', '--fin', '2026-12-31', '--sortie', join(dossier, 'sortie2')], { encoding: 'utf8' });
    assert.equal(ko.status, 2); assert.match(ko.stderr, /refusée/);
    assert.throws(() => readdirSync(join(dossier, 'sortie2')));
    assert.equal(spawnSync(process.execPath, [outil], { encoding: 'utf8' }).status, 1);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('aucune télémétrie : ni réseau, ni stockage, ni heure, ni aléa dans le calcul ni dans l’outil', () => {
  for (const chemin of ['../../src/core/indicateurs.js', '../../tools/indicateurs/releve.mjs']) {
    const code = readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    for (const x of [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /localStorage/, /indexedDB/, /node:https?/, /node:net/, /Date\.now/, /new Date\(\)/, /Math\.random/]) assert.ok(!x.test(code), `${chemin} : ${x}`);
  }
});

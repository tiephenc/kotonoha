// Lot C : options de planification (deck_config, decks.kind, dconf, rollover, FSRS) et état mémoire de `cards.data`, lus à l'import.
// Définitions protobuf : ankitects/anki 25.09.2, proto/anki/deck_config.proto (DeckConfig.Config) et proto/anki/decks.proto (Deck.Normal).
// Bases construites ici par un encodeur protobuf indépendant du décodeur ; paquets d'essai SYNTHÉTIQUES produits par d'anciens tests e2e dans ../../../paquets-anki-e2e/ (hors dépôt ; test sauté s'ils sont absents).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, openAsBlob } from 'node:fs';
import { createHash } from 'node:crypto';
import { chargerScripts, chargerSqlJs, collectionAnki, jeuEtude } from '../lib/anki-synthetique.mjs';
import * as A from '../../src/core/anki.js';
import { P1, P2 } from '../../src/infra/import/import.js';

const { KAnki, KZip } = chargerScripts();
const SQL = await chargerSqlJs();
const MAINTENANT = Date.UTC(2026, 10, 20, 12);
const sha = (b) => createHash('sha256').update(b).digest('hex');

// ——— encodeur protobuf de test ———
const vi = (n) => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 0x80; o.push(b); } while (n); return o; };
const tag = (num, wt) => vi(num * 8 + wt);
const eVarint = (num, n) => [...tag(num, 0), ...vi(n)];
const f4 = (x) => { const b = Buffer.alloc(4); b.writeFloatLE(x); return [...b]; };
const eFloat = (num, x) => [...tag(num, 5), ...f4(x)];
const ePacked = (num, xs) => { const body = xs.flatMap(f4); return [...tag(num, 2), ...vi(body.length), ...body]; };
const eMsg = (num, octets) => [...tag(num, 2), ...vi(octets.length), ...octets];
const eTexte = (num, s) => eMsg(num, [...Buffer.from(s)]);

const FSRS6 = [0.2172, 1.1771, 3.2602, 16.1507, 7.0114, 0.57, 2.0966, 0.0069, 1.5261, 0.112, 1.0178, 1.849, 0.1133, 0.3127, 2.2934, 0.2191, 3.0004, 0.7536, 0.3332, 0.1437, 0.2];
const FSRS5 = FSRS6.slice(0, 19), FSRS4 = FSRS6.slice(0, 17);

/** DeckConfig.Config (champs : learn_steps 1, relearn_steps 2, fsrs_params_4 3, _5 5, _6 6, new_per_day 9, reviews_per_day 10, initial_ease 11, easy 12, hard 13, lapse 14, interval 15, max_ivl 16, min_lapse 17, grad_good 18, grad_easy 19, desired_retention 37, historical_retention 40). */
const config = (o) => Uint8Array.from([
  ...(o.apprent ? ePacked(1, o.apprent) : []), ...(o.reappr ? ePacked(2, o.reappr) : []),
  ...(o.p4 ? ePacked(3, o.p4) : []), ...(o.p5 ? ePacked(5, o.p5) : []), ...(o.p6 ? ePacked(6, o.p6) : []),
  ...(o.nouv ? eVarint(9, o.nouv) : []), ...(o.rev ? eVarint(10, o.rev) : []),
  ...(o.facInit ? eFloat(11, o.facInit) : []), ...(o.facile ? eFloat(12, o.facile) : []), ...(o.dur ? eFloat(13, o.dur) : []),
  ...(o.oubli ? eFloat(14, o.oubli) : []), ...(o.interv ? eFloat(15, o.interv) : []),
  ...(o.max ? eVarint(16, o.max) : []), ...(o.min ? eVarint(17, o.min) : []), ...(o.grad ? eVarint(18, o.grad) : []), ...(o.gradF ? eVarint(19, o.gradF) : []),
  ...(o.dr ? eFloat(37, o.dr) : []), ...(o.hr ? eFloat(40, o.hr) : []),
]);
/** Deck.KindContainer { normal = 1 : Normal { config_id 1, review_limit 6, new_limit 7, desired_retention 10 } } ou { filtered = 2 }. */
const kindNormal = ({ configId, revLimit, newLimit, dr }) => Uint8Array.from(eMsg(1, [...eVarint(1, configId), ...(revLimit !== undefined ? eVarint(6, revLimit) : []), ...(newLimit !== undefined ? eVarint(7, newLimit) : []), ...(dr ? eFloat(10, dr) : [])]));
const kindFiltre = Uint8Array.from(eMsg(2, [...eVarint(1, 1)]));

const PRESET = { apprent: [1, 10], reappr: [10], p6: FSRS6, nouv: 15, rev: 300, facInit: 2.5, facile: 1.3, dur: 1.2, oubli: 0.5, interv: 1.1, max: 36500, min: 2, grad: 1, gradF: 4, dr: 0.9, hr: 0.88 };

/** Base de schéma 18 : collection de l'aide, puis tables `deck_config`, `config`, `decks.kind` et `cards.data` renseignés. */
function base18({ cfg = PRESET, p4p5 = null, avecFsrs = true } = {}) {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const brut = collectionAnki(SQL, j);
  const db = new SQL.Database(brut);
  db.run('CREATE TABLE deck_config (id integer primary key not null, name text not null, mtime_secs integer not null, usn integer not null, config blob not null)');
  db.run('INSERT INTO deck_config VALUES (1, ?, 0, 0, ?)', ['Par défaut', config({ nouv: 20, rev: 200, apprent: [1, 10], reappr: [10], facInit: 2.5, facile: 1.3, dur: 1.2, oubli: 0, interv: 1, max: 36500, min: 1, grad: 1, gradF: 4 })]);
  db.run('INSERT INTO deck_config VALUES (2, ?, 0, 0, ?)', ['Mots FSRS', config({ ...cfg, ...(p4p5 || {}) })]);
  db.run('CREATE TABLE config (KEY text not null primary key, usn integer not null, mtime_secs integer not null, val blob not null) without rowid');
  db.run('INSERT INTO config VALUES (?, 0, 0, ?)', ['rollover', Buffer.from('3')]);
  if (avecFsrs) db.run('INSERT INTO config VALUES (?, 0, 0, ?)', ['fsrs', Buffer.from('true')]);
  db.run('UPDATE decks SET kind = ? WHERE id = 1', [kindNormal({ configId: 1 })]);
  db.run('UPDATE decks SET kind = ? WHERE id = 1780928975152', [kindNormal({ configId: 2, newLimit: 5, revLimit: 99, dr: 0.85 })]);
  db.run("INSERT INTO decks VALUES (3333, 'Filtré', 0, 0, x'', ?)", [kindFiltre]);
  db.run('UPDATE cards SET data = ? WHERE id = ?', [JSON.stringify({ pos: 7, s: 12.5, d: 6.25, dr: 0.9, lrt: 1790000000, decay: 0.1542 }), j.cartes[0].id]);
  db.run('UPDATE cards SET data = ? WHERE id = ?', [JSON.stringify({ s: 3, d: 4.5 }), j.cartes[1].id]);
  db.run('UPDATE cards SET data = ? WHERE id = ?', ['pas du json', j.cartes[2].id]);
  const out = db.export(); db.close();
  return { j, octets: out };
}

test('schéma 18 : préréglage deck_config décodé (protobuf), FSRS-6 de 21 valeurs, rétention, rattachement paquet → préréglage', () => {
  const { octets } = base18();
  const o = KAnki.extraire(SQL, octets).options;
  assert.equal(o.source, 'deck_config');
  assert.equal(o.jourDebutHeure, 3); assert.equal(o.fsrsActif, true);
  assert.deepEqual(o.presets.map((p) => [p.id, p.nom]), [[1, 'Par défaut'], [2, 'Mots FSRS']]);
  const p = o.presets[1];
  assert.deepEqual([p.nouvellesParJour, p.revisionsParJour, p.intervalleGraduation, p.intervalleFacile, p.intervalleMax, p.intervalleMinimal], [15, 300, 1, 4, 36500, 2]);
  assert.deepEqual(p.etapesApprentissage, [1, 10]); assert.deepEqual(p.etapesReapprentissage, [10]);
  assert.deepEqual([p.faciliteInitiale, p.bonusFacile, p.intervalleDifficile, p.nouvelIntervalleApresOubli, p.modificateurIntervalle], [2.5, 1.3, 1.2, 0.5, 1.1]);
  assert.equal(p.retentionVisee, 0.9); assert.equal(p.retentionHistorique, 0.88);
  assert.equal(p.fsrs.version, 6); assert.deepEqual(p.fsrs.valeurs, FSRS6); assert.equal(p.fsrs.valeurs.length, 21);
  assert.deepEqual(p.fsrsParams[4], []); assert.match(p.brut, /^[0-9a-f]+$/);
  assert.deepEqual(o.presets[0].fsrs, null); assert.equal(o.presets[0].nouvellesParJour, 20); assert.equal(o.presets[0].retentionVisee, null);
  const [d1, d3, d2] = o.paquets;
  assert.deepEqual(d1, { id: 1, presetId: 1, filtre: false, limiteNouvelles: null, limiteRevisions: null, retentionPaquet: null });
  assert.deepEqual(d2, { id: 1780928975152, presetId: 2, filtre: false, limiteNouvelles: 5, limiteRevisions: 99, retentionPaquet: 0.85 });
  assert.deepEqual(d3, { id: 3333, presetId: null, filtre: true, limiteNouvelles: null, limiteRevisions: null, retentionPaquet: null });
  assert.equal(A.presetDuPaquet(o, 1780928975152).nom, 'Mots FSRS'); assert.equal(A.presetDuPaquet(o, 3333), null); assert.equal(A.presetDuPaquet(o, 42), null);
});

test('schéma 18 : paramètres FSRS-4 (17) et FSRS-5 (19) lus ; la version la plus récente non vide est retenue', () => {
  const a = KAnki.extraire(SQL, base18({ cfg: { ...PRESET, p6: null }, p4p5: { p4: FSRS4, p5: FSRS5 } }).octets).options.presets[1];
  assert.equal(a.fsrs.version, 5); assert.deepEqual(a.fsrs.valeurs, FSRS5); assert.deepEqual(a.fsrsParams[4], FSRS4); assert.deepEqual(a.fsrsParams[6], []);
  const b = KAnki.extraire(SQL, base18({ cfg: { ...PRESET, p6: null }, p4p5: { p4: FSRS4 } }).octets).options.presets[1];
  assert.equal(b.fsrs.version, 4); assert.equal(b.fsrs.valeurs.length, 17);
});

test('schéma 18 sans clé fsrs : FSRS inconnu (null), pas faux ; rollover absent : null', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const o = KAnki.extraire(SQL, base18({ avecFsrs: false }).octets).options;
  assert.equal(o.fsrsActif, null);
  assert.equal(KAnki.extraire(SQL, collectionAnki(SQL, j)).options.jourDebutHeure, null);
});

test('état mémoire de cards.data : brut conservé, décodé exposé ; données illisibles ou vides : pas de mémoire, pas d\'erreur', () => {
  const { j, octets } = base18();
  const d = KAnki.extraire(SQL, octets);
  const c = (i) => d.cartes.find((x) => x.id === j.cartes[i].id);
  assert.equal(c(0).data, JSON.stringify({ pos: 7, s: 12.5, d: 6.25, dr: 0.9, lrt: 1790000000, decay: 0.1542 }));
  assert.deepEqual(c(0).memoire, { stabilite: 12.5, difficulte: 6.25, retentionVisee: 0.9, derniereRevision: 1790000000, declin: 0.1542, position: 7 });
  assert.deepEqual(c(1).memoire, { stabilite: 3, difficulte: 4.5 });
  assert.equal(c(2).data, 'pas du json'); assert.equal(c(2).memoire, undefined);
  assert.equal(c(3).data, '{}'); assert.equal(c(3).memoire, undefined);
  for (const k of [0, 1, 2, 3]) assert.deepEqual(A.memoireAnkiCarte(c(k)) ?? null, A.memoireAnkiCarte({ data: c(k).data }) ?? null, 'décodage du coeur = décodage de l\'import');
  assert.equal(KAnki.decoderDonneesCarte('{"s":"x","d":null}'), null);
  assert.deepEqual(KAnki.decoderDonneesCarte('{"cd":"{\\"a\\":1}"}'), { donneesPersonnalisees: '{"a":1}' });
});

test('identités et volumes intacts : mêmes notes, GUID, cartes (hors champ ajouté), révisions qu\'une base sans options', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const sans = KAnki.extraire(SQL, collectionAnki(SQL, j));
  const { octets } = base18();
  const avec = KAnki.extraire(SQL, octets);
  const nu = (cs) => cs.map(({ memoire, data, ...r }) => r);
  assert.deepEqual(avec.notes, sans.notes); assert.deepEqual(avec.revisions, sans.revisions); assert.deepEqual(nu(avec.cartes), nu(sans.cartes));
  assert.deepEqual(avec.cartes.map((c) => [c.id, c.nid]), sans.cartes.map((c) => [c.id, c.nid]));
  assert.equal(avec.cartes.length, 12); assert.equal(avec.notes.length, 12);
  assert.equal(A.controlerDonnees(avec).ok, true);
});

test('la lecture ne modifie pas la base : empreinte SHA-256 identique avant et après', () => {
  const { octets } = base18(); const avant = sha(octets);
  KAnki.extraire(SQL, octets); KAnki.resumer(SQL, octets);
  assert.equal(sha(octets), avant);
});

test('schéma 11 : dconf JSON (étapes, intervalles, facilité /1000, FSRS éventuel), decks.conf, rollover de col.conf', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const brut = collectionAnki(SQL, { ...j, ver: 11 });
  const db = new SQL.Database(brut);
  const dconf = { 1: { id: 1, name: 'Par défaut', new: { delays: [1, 10], ints: [1, 4, 0], initialFactor: 2500, perDay: 20 }, rev: { perDay: 200, ease4: 1.3, ivlFct: 1, maxIvl: 36500, hardFactor: 1.2 }, lapse: { delays: [10], mult: 0, minInt: 1 } },
    2: { id: 2, name: 'Mots', new: { delays: [2, 15, 60], ints: [2, 5, 0], initialFactor: 2300, perDay: 8 }, rev: { perDay: 120, ease4: 1.4, ivlFct: 0.9, maxIvl: 3650, hardFactor: 1.15 }, lapse: { delays: [20], mult: 0.3, minInt: 3 }, fsrsParams5: FSRS5, desiredRetention: 0.92 } };
  const decks = { 1: { id: 1, name: 'Default', conf: 1 }, 1780928975152: { id: 1780928975152, name: 'Essai::Vocabulaire', conf: 2, newLimit: 4 }, 77: { id: 77, name: 'Filtré', dyn: 1 } };
  db.run('UPDATE col SET dconf = ?, decks = ?, conf = ?', [JSON.stringify(dconf), JSON.stringify(decks), JSON.stringify({ rollover: 5, fsrs: true })]);
  const out = db.export(); db.close();
  const d = KAnki.extraire(SQL, out), o = d.options;
  assert.equal(d.schema, 11); assert.equal(o.source, 'dconf'); assert.equal(o.jourDebutHeure, 5); assert.equal(o.fsrsActif, true);
  const p = o.presets[1];
  assert.deepEqual([p.id, p.nom, p.nouvellesParJour, p.revisionsParJour, p.intervalleGraduation, p.intervalleFacile, p.faciliteInitiale, p.bonusFacile, p.intervalleDifficile, p.nouvelIntervalleApresOubli, p.modificateurIntervalle, p.intervalleMax, p.intervalleMinimal],
    [2, 'Mots', 8, 120, 2, 5, 2.3, 1.4, 1.15, 0.3, 0.9, 3650, 3]);
  assert.deepEqual(p.etapesApprentissage, [2, 15, 60]); assert.deepEqual(p.etapesReapprentissage, [20]);
  assert.equal(p.fsrs.version, 5); assert.equal(p.fsrs.valeurs.length, 19); assert.equal(p.retentionVisee, 0.92);
  assert.equal(o.presets[0].fsrs, null); assert.equal(o.presets[0].retentionVisee, null);
  assert.deepEqual(o.paquets.map((x) => [x.id, x.presetId, x.filtre, x.limiteNouvelles]), [[1, 1, false, null], [77, null, true, null], [1780928975152, 2, false, 4]]);
});

test('schéma 11 minimal (dconf vide, conf vide) : options vides, aucune erreur', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const o = KAnki.extraire(SQL, collectionAnki(SQL, { ...j, ver: 11 })).options;
  assert.deepEqual([o.presets, o.jourDebutHeure, o.fsrsActif], [[], null, null]);
});

test('protobuf tronqué ou corrompu : ne lève pas, rend ce qui a été lu', () => {
  const c = config(PRESET);
  assert.doesNotThrow(() => KAnki.protoChamps(c.subarray(0, 7)));
  assert.doesNotThrow(() => KAnki.protoChamps(Uint8Array.from([0xff, 0xff, 0xff])));
  assert.equal(KAnki.protoChamps(c).get(9)[0].v, 15);
  assert.equal(KAnki.protoChamps(null).size, 0);
});

test('version déjà importée sans options (avant le lot C) : fonctionne, options inconnues', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const d = KAnki.extraire(SQL, collectionAnki(SQL, j));
  const ancien = { ...d }; delete ancien.options;
  const a = A.analyserImport({ donnees: ancien, meta: { empreinteBase: 'c'.repeat(64) }, existant: { versions: [], lignees: [] }, maintenant: MAINTENANT });
  assert.equal(a.ok, true); assert.equal(a.optionsAnki, null);
  assert.equal(A.presetDuPaquet(undefined, 1), null); assert.equal(A.presetDuPaquet({ presets: [], paquets: [] }, 1), null);
  assert.equal(A.memoireAnkiCarte({ data: '{"s":9,"d":3}' }).stabilite, 9);
  assert.equal(A.memoireAnkiCarte({}), null);
  const c = d.cartes[0]; const avant = JSON.stringify(c); A.memoireAnkiCarte(c); assert.equal(JSON.stringify(c), avant, 'la carte n\'est jamais modifiée');
});

test('analyse avant import : résumé des options lues (nombre de préréglages, FSRS, cartes avec état mémoire)', () => {
  const d = KAnki.extraire(SQL, base18().octets);
  const a = A.analyserImport({ donnees: d, meta: { empreinteBase: 'd'.repeat(64) }, existant: { versions: [], lignees: [] }, maintenant: MAINTENANT });
  assert.deepEqual(a.optionsAnki, { source: 'deck_config', presets: 2, paquets: 3, fsrsActif: true, jourDebutHeure: 3, cartesAvecEtatMemoire: 2 });
});

// ——— Paquets d'essai synthétiques (hors dépôt : paquets-anki-e2e/, sauté s'ils sont absents) ———
const DOSSIER = new URL('../../../paquets-anki-e2e/', import.meta.url);
const existe = existsSync(new URL('Essai.apkg', DOSSIER));
for (const nom of ['Essai.apkg', 'Essai-novembre.apkg', 'sans-planification.apkg', 'collection-2026-11-20.colpkg']) {
  test(`paquet d'essai ${nom} : options lues, aucune planification d'options ni FSRS enregistrée, état mémoire vide, volumes inchangés`, { skip: existe ? false : 'paquets-anki-e2e absents' }, async () => {
    const x = await KZip.extract(await openAsBlob(new URL(nom, DOSSIER)), { p1: P1, p2: P2 });
    const avant = sha(x.octets);
    const d = KAnki.extraire(SQL, x.octets);
    assert.equal(sha(x.octets), avant, 'base intacte : l\'empreinte de version ne change pas');
    const r = KAnki.resumer; assert.ok(r);
    // Ces paquets d'essai (construits pour les tests e2e) n'enregistrent ni deck_config, ni rollover, ni FSRS, ni état mémoire.
    assert.equal(d.options.source, null); assert.deepEqual(d.options.presets, []);
    assert.equal(d.options.fsrsActif, null); assert.equal(d.options.jourDebutHeure, null);
    assert.deepEqual(d.options.paquets.map((p) => [p.id, p.presetId, p.filtre]), d.paquets.map((p) => [p.id, null, false]));
    assert.ok(d.cartes.every((c) => c.memoire === undefined && c.data === '{}'));
    assert.equal(A.controlerDonnees(d).ok, true);
    const n = nom === 'Essai-novembre.apkg' ? 13 : 12; assert.equal(d.notes.length, n); assert.equal(d.cartes.length, n);
  });
}

// Import Anki avec progression (DC-7 ; 08 §6.3, §19.4, §19.5) : lecture complète, identité des cartes, état, rapprochement, analyse,
// assemblage, séance, faces, sauvegarde. Collections SYNTHÉTIQUES (aucune donnée réelle) ; copies réelles : anki-import-reel.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chargerScripts, chargerSqlJs, collectionAnki, jeuEtude, protoGabarit } from '../lib/anki-synthetique.mjs';
import * as A from '../../src/core/anki.js';
import { buildBackup, verifyBackup, serialize } from '../../src/infra/backup.js';

const { KAnki } = chargerScripts();
const SQL = await chargerSqlJs();
const MAINTENANT = Date.UTC(2026, 10, 20, 12);
const sha = (b) => createHash('sha256').update(b).digest('hex');
const lire = (o) => KAnki.extraire(SQL, collectionAnki(SQL, o));

test('sql.js de vendor : copie identique, octet pour octet, de celle de l’ancien site (D-102), empreintes figées', () => {
  const attendu = { 'sql-wasm.js': '558a72c3ab3415d0e6d243cfd23f9d61543600d59054b4b7b8da3cd65f6b9fd4', 'sql-wasm.wasm': 'd7e61b828523001f26ce0b3f88dabcf6c12e5e6edf80eb4f08b26ac7b946ff88' };
  for (const [f, e] of Object.entries(attendu)) assert.equal(sha(readFileSync(new URL(`../../vendor/${f}`, import.meta.url))), e, f);
});

test('lecture complète, schéma 18 : modèles et gabarits (protobuf), paquets, notes, cartes, historique, valeurs brutes', () => {
  const j = jeuEtude({ maintenant: MAINTENANT });
  const d = lire(j);
  assert.equal(d.schema, 18); assert.equal(d.crt, j.crt);
  assert.deepEqual(d.modeles.map((m) => [m.id, m.nom, m.champs]), [[1663748808451, 'Basique', ['Recto', 'Verso', 'Champ 3']]]);
  assert.equal(d.modeles[0].gabarits[0].recto, '{{Recto}}'); assert.match(d.modeles[0].gabarits[0].verso, /\{\{Champ 3\}\}/);
  assert.deepEqual(d.paquets.map((p) => p.nom), ['Default', 'Essai::Vocabulaire']);
  assert.equal(d.notes.length, 12); assert.equal(d.cartes.length, 12); assert.equal(d.revisions.length, 9);
  // identifiants et champs bruts, sans transformation
  assert.deepEqual(d.notes.map((n) => n.guid), j.notes.map((n) => n.guid));
  assert.deepEqual(d.notes.map((n) => n.id), j.notes.map((n) => n.id));
  assert.deepEqual(d.notes[0].champs, ['se lever', '起きる', 'おきる']);
  const c = d.cartes.find((x) => x.id === j.cartes[0].id);
  assert.deepEqual([c.nid, c.did, c.type, c.queue, c.ivl, c.factor, c.reps], [j.cartes[0].nid, j.cartes[0].did, 2, 2, 30, 2500, 3]);
  assert.equal(d.cartes.find((x) => x.queue === -1).id, j.cartes[4].id);
});

test('lecture complète, schéma 11 (modèles et paquets en JSON dans col)', () => {
  const d = lire({ ...jeuEtude({ maintenant: MAINTENANT }), ver: 11 });
  assert.equal(d.schema, 11);
  assert.deepEqual(d.modeles[0].champs, ['Recto', 'Verso', 'Champ 3']); assert.equal(d.modeles[0].gabarits[0].recto, '{{Recto}}');
  assert.ok(d.paquets.some((p) => p.nom === 'Essai::Vocabulaire'));
});

test('protobuf minimal : chaînes lues par numéro de champ ; message tronqué ou vide sans exception', () => {
  assert.deepEqual(KAnki.protoChaines(protoGabarit('{{A}}', '{{B}}')), { 1: '{{A}}', 2: '{{B}}' });
  assert.deepEqual(KAnki.protoChaines(new Uint8Array([0x0a, 0x50, 0x41])), {});
  assert.deepEqual(KAnki.protoChaines(null), {});
});

test('contrôle des données : collection vide, identifiants en double refusés ; anomalies rapportées sans correction', () => {
  assert.equal(A.controlerDonnees({ notes: [], cartes: [], revisions: [] }).ok, false);
  const d = lire(jeuEtude({ maintenant: MAINTENANT }));
  assert.equal(A.controlerDonnees(d).ok, true);
  const dbl = { ...d, notes: [...d.notes, { ...d.notes[0] }] };
  assert.match(A.controlerDonnees(dbl).erreurs.join(), /note en double/);
  const guid = { ...d, notes: [...d.notes, { ...d.notes[0], id: 99 }] };
  const r = A.controlerDonnees(guid);
  assert.equal(r.ok, true); assert.equal(r.signalements.guidEnDouble, 1); assert.equal(r.signalements.notesSansCarte, 1);
});

test('état d’une carte : historique rejoué (FSRS), échéance Anki gardée, maîtrise à 21 jours, suspension respectée', () => {
  const crt = 1669777200;
  const nouvelle = A.etatCarte({ carte: { type: 0, queue: 0, due: 5, ivl: 0 }, crt });
  assert.equal(nouvelle.statut, 'nouvelle'); assert.equal(nouvelle.due, null);
  const revs = [0, 1, 2].map((k) => ({ id: MAINTENANT - (40 - k * 10) * 864e5, ease: 3, type: k ? 1 : 0 }));
  const due = 1450;
  const rev = A.etatCarte({ carte: { type: 2, queue: 2, due, ivl: 30, factor: 2500, mod: MAINTENANT / 1000 - 864e2 * 20 }, revisions: revs, crt });
  assert.equal(rev.statut, 'revision'); assert.equal(rev.due, A.jourLocal((crt + due * 86400) * 1000));
  assert.equal(rev.maitrisee, true); assert.equal(rev.revisionsAnki, 3); assert.ok(rev.s > 0 && rev.d >= 1 && rev.d <= 10); assert.equal(rev.approx, false);
  // report manuel (type 4) et note 0 : jamais comptés
  assert.equal(A.etatCarte({ carte: { type: 2, queue: 2, due, ivl: 30 }, revisions: [...revs, { id: MAINTENANT, ease: 0, type: 4 }], crt }).revisionsAnki, 3);
  // sans historique : état approché depuis l'intervalle et le facteur, signalé
  const approx = A.etatCarte({ carte: { type: 2, queue: 2, due, ivl: 12, factor: 2300 }, crt });
  assert.equal(approx.approx, true); assert.equal(approx.s, 12);
  const susp = A.etatCarte({ carte: { type: 2, queue: -1, due, ivl: 40 }, crt });
  assert.equal(susp.statut, 'suspendue'); assert.equal(susp.maitrisee, false);
  const appr = A.etatCarte({ carte: { type: 1, queue: 1, due: Math.floor(MAINTENANT / 1000) }, crt });
  assert.equal(appr.statut, 'apprentissage'); assert.equal(appr.due, A.jourLocal(MAINTENANT));
});

test('réponses KOTONOHA : seules celles postérieures à la dernière révision Anki comptent ; réussite = intervalle du moteur, échec = réapprentissage (étape de 10 min d’Anki)', () => {
  const carte = { type: 2, queue: 2, due: 1400, ivl: 10, factor: 2500, mod: (MAINTENANT - 5 * 864e5) / 1000 };
  const revs = [{ id: MAINTENANT - 15 * 864e5, ease: 3, type: 0 }, { id: MAINTENANT - 5 * 864e5, ease: 3, type: 1 }];
  const avant = A.etatCarte({ carte, revisions: revs, reponses: [{ t: MAINTENANT - 6 * 864e5, ok: false }], crt: 1669777200 });
  assert.equal(avant.reponsesApresAnki, 0); assert.equal(avant.source, 'anki');
  const ok = A.etatCarte({ carte, revisions: revs, reponses: [{ t: MAINTENANT, ok: true }], crt: 1669777200 });
  assert.equal(ok.source, 'anki+kotonoha'); assert.ok(ok.due > A.jourLocal(MAINTENANT)); assert.equal(ok.statut, 'revision');
  const ko = A.etatCarte({ carte, revisions: revs, reponses: [{ t: MAINTENANT, ok: false }], crt: 1669777200 });
  // Lot B+D1 : l'ancienne règle binaire (« échec = demain ») est remplacée par le moteur conforme à Anki : un oubli d'une carte en
  // révision la met en réapprentissage, à revoir après la première étape (10 min par défaut, fuzz d'étape d'au plus 25 %).
  assert.equal(ko.due, A.jourLocal(MAINTENANT)); assert.equal(ko.statut, 'apprentissage'); assert.equal(ko.maitrisee, false);
  assert.equal(ko.planif.type, 'reapprentissage'); assert.equal(ko.planif.oublis, 1);
  assert.ok(ko.echeance >= MAINTENANT + 600_000 && ko.echeance <= MAINTENANT + 750_000, `échéance ${ko.echeance - MAINTENANT} ms`);
});

test('identité des cartes : (1) même cards.id + GUID + rang, toutes lignées ; (2) GUID + rang + modèle dans la lignée ; (3) nouvelle ou « à rapprocher »', () => {
  const d = lire(jeuEtude({ n: 4, maintenant: MAINTENANT }));
  const connues = [
    { cle: String(d.cartes[0].id), lignee: 'ku:lin:A', id: d.cartes[0].id, guid: d.notes[0].guid, ord: 0, mid: d.notes[0].mid }, // règle 1 (autre lignée)
    { cle: 'ancienne', lignee: 'ku:lin:B', id: 1, guid: d.notes[1].guid, ord: 0, mid: d.notes[1].mid }, // règle 2 dans B
    { cle: String(d.cartes[2].id), lignee: 'ku:lin:B', id: 2, guid: 'autre', ord: 0, mid: 0 }, // collision d'identifiant dans B
  ];
  const r = A.identifierCartes(d, connues, 'f'.repeat(64), 'ku:lin:B');
  assert.deepEqual(r.carte.get(d.cartes[0].id), { cle: String(d.cartes[0].id), lignee: 'ku:lin:A' });
  assert.deepEqual(r.carte.get(d.cartes[1].id), { cle: 'ancienne', lignee: 'ku:lin:B' });
  assert.equal(r.carte.get(d.cartes[2].id).cle, `${d.cartes[2].id}~ffffffffffff`); assert.equal(r.aRapprocher.length, 1);
  assert.deepEqual(r.carte.get(d.cartes[3].id), { cle: String(d.cartes[3].id), lignee: 'ku:lin:B' });
  assert.deepEqual([r.parIdentifiant, r.parGuidRang, r.nouvelles], [1, 1, 1]);
  // un GUID identique sous un AUTRE identifiant de carte, hors de la lignée choisie : jamais rattaché (autre source)
  const autre = A.identifierCartes(d, [{ cle: 'x', lignee: 'ku:lin:C', id: 7, guid: d.notes[0].guid, ord: 0, mid: d.notes[0].mid }], 'e'.repeat(64), 'ku:lin:D');
  assert.deepEqual(autre.carte.get(d.cartes[0].id), { cle: String(d.cartes[0].id), lignee: 'ku:lin:D' });
});

test('lignée proposée au-delà de 50 % de GUID communs, signalée en dessous, absente sans recouvrement', () => {
  const L = [{ id: 'ku:lin:A', nom: 'A', guids: new Set(['a', 'b', 'c']) }];
  assert.deepEqual(A.proposerLignee(['a', 'b', 'x'], L), { id: 'ku:lin:A', nom: 'A', communs: 2, ratio: 2 / 3 });
  assert.equal(A.proposerLignee(['a', 'x', 'y'], L).sousLeSeuil, true);
  assert.equal(A.proposerLignee(['x'], L), null);
});

test('rapprochement avec les leçons : écriture ET lecture (fiable), écriture seule (ambiguë, non rattachée), kanji, rien sur le sens', () => {
  const idx = A.indexLecons([{ numero: 1, vocabulaire: [{ loc: 'v1:vocab:1#0', mot: '起きる', lecture: 'おきる' }, { loc: 'v1:vocab:1#5', mot: 'それ', lecture: 'それ' }], kanji: [{ loc: 'v1:kanji:1#0', caractere: '起' }] }]);
  assert.deepEqual(A.rapprocher({ champs: ['se lever', '<b>起きる</b>', 'おきる'] }, idx).liens, [{ type: 'vocabulaire', loc: 'v1:vocab:1#0', unite: 1 }]);
  assert.deepEqual(A.rapprocher({ champs: ['se lever', '起きる', 'おこる'] }, idx), { liens: [], ambigu: true });
  assert.deepEqual(A.rapprocher({ champs: ['Se lever', '起 (おきる)'] }, idx).liens, [{ type: 'kanji', loc: 'v1:kanji:1#0', unite: 1 }]);
  assert.deepEqual(A.rapprocher({ champs: ['それ', 'that'] }, idx).liens.map((l) => l.loc), ['v1:vocab:1#5']);
  assert.deepEqual(A.rapprocher({ champs: ['se lever', 'to get up'] }, idx), { liens: [], ambigu: false });
});

test('analyse avant import : nombres, états, progression récupérable, correspondances ; même version : « déjà importée »', () => {
  const d = lire(jeuEtude({ maintenant: MAINTENANT }));
  const idx = A.indexLecons([{ numero: 1, vocabulaire: [{ loc: 'v1:vocab:1#0', mot: '起きる', lecture: 'おきる' }, { loc: 'v1:vocab:1#1', mot: '寝る', lecture: 'ねる' }], kanji: [{ loc: 'v1:kanji:1#0', caractere: '起' }] }]);
  const vide = { versions: [], lignees: [], connues: [], reponses: new Map() };
  const a = A.analyserImport({ donnees: d, meta: { empreinteBase: 'a'.repeat(64), entreesMedias: 3 }, existant: vide, index: idx, maintenant: MAINTENANT });
  assert.equal(a.ok, true); assert.equal(a.dejaImporte, false);
  assert.deepEqual([a.notes, a.cartes, a.revisions, a.medias], [12, 12, 9, 3]);
  assert.deepEqual([a.etats.revision, a.etats.apprentissage, a.etats.suspendues, a.etats.nouvelles, a.etats.maitrisees], [3, 1, 1, 7, 1]);
  assert.ok(a.etats.duesAujourdhui >= 2); assert.equal(a.planificationPresente, true);
  assert.deepEqual(a.correspondances, { liees: 3, ambigues: 0, sans: 9, parType: { vocabulaire: 2, kanji: 1 } });
  const deja = A.analyserImport({ donnees: d, meta: { empreinteBase: 'a'.repeat(64) }, existant: { ...vide, versions: [{ id: 'a'.repeat(64), importeLe: 1 }] }, maintenant: MAINTENANT });
  assert.equal(deja.dejaImporte, true);
  // export sans planification : rien de récupérable, et c'est dit
  const sans = lire({ ...jeuEtude({ maintenant: MAINTENANT }), revlog: [], cartes: jeuEtude({ maintenant: MAINTENANT }).cartes.map((c) => ({ ...c, type: 0, queue: 0, ivl: 0, reps: 0 })) });
  assert.equal(A.analyserImport({ donnees: sans, meta: { empreinteBase: 'b'.repeat(64) }, existant: vide, maintenant: MAINTENANT }).planificationPresente, false);
});

/** Corpus stocké, tel que l'écrit l'écran d'import. */
function stocker(store, d, version, lignee, t, connues = []) {
  const ident = A.identifierCartes(d, connues, version, lignee);
  store.versions.push({ id: version, lignee, importeLe: t, crt: d.crt, modeles: d.modeles, paquets: d.paquets, compte: { notes: d.notes.length, cartes: d.cartes.length, revisions: d.revisions.length } });
  if (!store.lignees.some((l) => l.id === lignee)) store.lignees.push({ id: lignee, nom: 'Essai', creeLe: t });
  for (const n of d.notes) store.notes.push({ k: `${version}|${n.id}`, version, ...n });
  for (const c of d.cartes) store.cartes.push({ k: `${version}|${c.id}`, version, ...c, ...ident.carte.get(c.id) });
  for (const r of d.revisions) store.revisions.push({ k: `${version}|${r.id}`, version, ...r });
  return ident;
}
const connuesDe = (s) => s.cartes.map((c) => { const n = s.notes.find((m) => m.version === c.version && m.id === c.nid); return { cle: c.cle, lignee: c.lignee, id: c.id, guid: n.guid, ord: c.ord, mid: n.mid }; });

test('assemblage : deux versions d’un paquet, état le plus récent retenu quel que soit l’ordre d’import, historique sans doublon, masquage réversible', () => {
  const recent = jeuEtude({ maintenant: MAINTENANT });
  const ancien = { ...recent, revlog: [], cartes: recent.cartes.map((c) => ({ ...c, type: 0, queue: 0, ivl: 0, reps: 0, mod: 1700000000 })) };
  const s = { versions: [], lignees: [], notes: [], cartes: [], revisions: [] };
  stocker(s, lire(recent), 'r'.repeat(64), 'ku:lin:A', 1);
  stocker(s, lire(ancien), 'o'.repeat(64), 'ku:lin:A', 2, connuesDe(s)); // export ANCIEN importé APRÈS
  stocker(s, lire(recent), 'q'.repeat(64), 'ku:lin:A', 3, connuesDe(s)); // même contenu, autre version : historique dédoublonné
  const c = A.assemblerCorpus({ ...s, masques: new Set() }, null);
  assert.equal(c.items.length, 12); // une carte = une clé d'état, jamais deux
  const it = c.items.find((i) => i.carte.id === recent.cartes[0].id);
  assert.equal(it.etat.statut, 'revision'); assert.equal(it.etat.revisionsAnki, 3);
  // masquer les versions récentes : l'état retombe sur la seule version restante (aucune donnée effacée)
  const m = A.assemblerCorpus({ ...s, masques: new Set(['r'.repeat(64), 'q'.repeat(64)]) }, null);
  assert.equal(m.items.find((i) => i.carte.id === recent.cartes[0].id).etat.statut, 'nouvelle');
  assert.equal(m.versions.filter((v) => v.masque).length, 2);
  // tout masqué : aucune carte servie
  assert.equal(A.assemblerCorpus({ ...s, masques: new Set(s.versions.map((v) => v.id)) }, null).items.length, 0);
});

test('assemblage et séance : réponses KOTONOHA lues dans le journal (sujet anki:), suspendue jamais servie, nouvelles limitées', () => {
  const s = { versions: [], lignees: [], notes: [], cartes: [], revisions: [] };
  const j = jeuEtude({ n: 30, maintenant: MAINTENANT });
  stocker(s, lire(j), 'r'.repeat(64), 'ku:lin:0190aaaa-0000-7000-8000-000000000000', 1);
  const c0 = A.assemblerCorpus({ ...s, masques: new Set() }, null);
  const seance = A.preparerSeanceAnki(c0.items, MAINTENANT);
  assert.ok(seance.dues.every((i) => i.etat.statut !== 'suspendue' && i.etat.statut !== 'nouvelle'));
  assert.equal(seance.nouvelles.length, A.NOUVELLES_PAR_JOUR);
  assert.ok(!seance.dues.concat(seance.nouvelles).some((i) => i.carte.queue === -1));
  const cible = seance.dues[0];
  assert.match(cible.sujet, /^anki:0190aaaa-0000-7000-8000-000000000000:\d+$/);
  const derived = { sorted: [{ op: 'op:1', type: 'answer', subject: cible.sujet, t: MAINTENANT + 1000, payload: { ok: true } }], neutralized: [] };
  const c1 = A.assemblerCorpus({ ...s, masques: new Set() }, derived);
  const apres = c1.items.find((i) => i.sujet === cible.sujet);
  assert.equal(apres.etat.reponsesKotonoha, 1); assert.ok(apres.etat.due > A.jourLocal(MAINTENANT));
  assert.ok(!A.preparerSeanceAnki(c1.items, MAINTENANT).dues.some((i) => i.sujet === cible.sujet));
  // une réponse neutralisée (coupure) ne compte pas
  assert.equal(A.assemblerCorpus({ ...s, masques: new Set() }, { ...derived, neutralized: ['op:1'] }).items.find((i) => i.sujet === cible.sujet).etat.reponsesKotonoha, 0);
  const st = A.statistiques(c1.items, MAINTENANT);
  assert.equal(st.cartes, 30); assert.equal(st.suspendues, 1); assert.equal(st.reponsesKotonoha, 1);
});

test('faces : champs du gabarit (FrontSide, filtres), repli sans gabarit, texte à trous', () => {
  const m = { champs: ['Mot', 'Lecture', 'Sens', 'Son'], gabarits: [{ ord: 0, nom: 'C1', recto: '{{Mot}}{{#Son}}{{Son}}{{/Son}}', verso: '{{FrontSide}}<hr id=answer>{{furigana:Lecture}} {{Sens}} {{type:Sens}}' }] };
  const f = A.facesCarte({ champs: ['猫', '猫[ねこ]', 'chat', '[sound:a.mp3]'] }, m, 0);
  assert.deepEqual(f.recto.map((x) => x.nom), ['Mot']); // le son seul est vide une fois le média retiré
  assert.deepEqual(f.verso.map((x) => [x.nom, x.filtre]), [['Lecture', 'furigana'], ['Sens', null]]);
  const r = A.facesCarte({ champs: ['a', '', 'c'] }, null, 0);
  assert.deepEqual([r.recto.map((x) => x.valeur), r.verso.map((x) => x.valeur)], [['a'], ['c']]);
  const cz = A.facesCarte({ champs: ['{{c1::猫}} は {{c2::動物}}'] }, { champs: ['Text'], gabarits: [{ ord: 0, nom: 'Cloze', recto: '{{cloze:Text}}', verso: '{{cloze:Text}}' }] }, 1);
  assert.equal(cz.cloze, 2); assert.equal(cz.recto[0].filtre, 'cloze');
  assert.deepEqual(A.referencesGabarit('{{#A}}{{A}}{{/A}}{{^B}}x{{/B}}{{kana:C}}'), [{ champ: 'A', filtre: null }, { champ: 'C', filtre: 'kana' }]);
});

test('sauvegarde : partie « fiches Anki » comptée et scellée ; altération détectée ; sans fiches, format 1 inchangé', async () => {
  const base = { account: null, dev: 'dev:0190aaaa-0000-7000-8000-000000000000', ops: [], objs: [], t: MAINTENANT };
  const sans = await buildBackup(base);
  assert.equal(sans.header.version, 1); assert.equal(sans.parts.corpus, null); assert.equal('corpus' in sans, false);
  const corpus = { versions: [{ id: 'v'.repeat(64), lignee: 'ku:lin:x', compte: { cartes: 1 } }], lignees: [{ id: 'ku:lin:x', nom: 'x' }], notes: [{ k: 'v|1', version: 'v'.repeat(64), id: 1, guid: 'g', champs: ['a'] }], cartes: [{ k: 'v|2', version: 'v'.repeat(64), id: 2, nid: 1, cle: '2', lignee: 'ku:lin:x' }], revisions: [], journal: [], meta: [] };
  const b = await buildBackup({ ...base, corpus });
  assert.equal(b.header.version, 2); assert.equal(b.parts.corpus.cartes, 1); assert.equal(b.parts.corpus.notes, 1);
  assert.equal((await verifyBackup(serialize(b))).ok, true);
  const t = JSON.parse(serialize(b)); t.corpus.notes[0].champs = ['modifié'];
  assert.deepEqual((await verifyBackup(JSON.stringify(t))).errors, ['partie « fiches Anki » altérée']);
  const sansPartie = JSON.parse(serialize(b)); delete sansPartie.corpus;
  assert.equal((await verifyBackup(JSON.stringify(sansPartie))).ok, false);
});

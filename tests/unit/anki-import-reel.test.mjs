// Import complet des paquets Anki RÉELS de l'utilisateur, sur les COPIES vérifiées (jamais les originaux), hors dépôt.
// Lancement : KOTONOHA_APKG_COPIES=<dossier contenant 01/paquet.apkg … 12/paquet.apkg> node --test tests/unit/anki-import-reel.test.mjs
// Groupe A (01 à 06, octobre) : exporté sans planification. Groupe B (07 à 12, novembre) : planification et historique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, openAsBlob, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chargerScripts, chargerSqlJs } from '../lib/anki-synthetique.mjs';
import { P1, P2 } from '../../src/infra/import/import.js';
import * as A from '../../src/core/anki.js';

const REF = JSON.parse(readFileSync(new URL('./reference/import-anki-copies.json', import.meta.url), 'utf8'));
const DOSSIER = process.env.KOTONOHA_APKG_COPIES;
const skip = !DOSSIER ? 'KOTONOHA_APKG_COPIES non défini (copies hors dépôt)' : !existsSync(join(DOSSIER, '01', 'paquet.apkg')) ? 'copies introuvables' : false;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const triBinaire = (a) => [...a].sort((x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y)));

test('import complet des 12 copies réelles : identifiants intacts, progression reprise, aucun doublon entre exports', { skip, timeout: 900_000 }, async () => {
  const { KZip, KAnki } = chargerScripts();
  const SQL = await chargerSqlJs();
  const s = { versions: [], lignees: [], notes: [], cartes: [], revisions: [] };
  const maintenant = Date.UTC(2026, 10, 20, 12);
  let t = 1;
  for (const c of REF.copies) {
    const x = await KZip.extract(await openAsBlob(join(DOSSIER, c.copie, 'paquet.apkg')), { p1: P1, p2: P2 });
    const d = KAnki.extraire(SQL, x.octets), v = sha(x.octets);
    assert.equal(v, c.sha256Base, `${c.copie} : base lue = base de référence`);
    assert.deepEqual([d.notes.length, d.cartes.length], [c.notes, c.cartes], c.copie);
    assert.equal(sha(triBinaire(d.notes.map((n) => n.guid)).join('\n')), c.sha256Guids, `${c.copie} : GUID identiques à la référence`);
    assert.equal(A.controlerDonnees(d).ok, true, c.copie);
    const connues = s.cartes.map((k) => { const n = s.notes.find((m) => m.version === k.version && m.id === k.nid); return { cle: k.cle, lignee: k.lignee, id: k.id, guid: n.guid, ord: k.ord, mid: n.mid }; });
    const lignees = s.lignees.map((l) => ({ ...l, guids: new Set(s.notes.filter((n) => s.versions.find((w) => w.id === n.version).lignee === l.id).map((n) => n.guid)) }));
    const a = A.analyserImport({ donnees: d, meta: { empreinteBase: v }, existant: { versions: s.versions, lignees, connues }, maintenant });
    if (c.groupe === 'B') { assert.equal(a.lignee?.ratio, 1, `${c.copie} : nouvelle version proposée (100 % de GUID communs)`); assert.equal(a.dejaConnues, c.cartes, `${c.copie} : toutes les cartes reconnues, aucune en double`); }
    const lignee = a.lignee && !a.lignee.sousLeSeuil ? a.lignee.id : `ku:lin:${c.paquet}`;
    const ident = A.identifierCartes(d, connues, v, lignee);
    assert.equal(ident.aRapprocher.length, 0, c.copie);
    s.versions.push({ id: v, lignee, importeLe: t++, crt: d.crt, modeles: d.modeles, paquets: d.paquets });
    if (!s.lignees.some((l) => l.id === lignee)) s.lignees.push({ id: lignee, nom: c.paquet });
    for (const n of d.notes) s.notes.push({ version: v, ...n });
    for (const k of d.cartes) s.cartes.push({ version: v, ...k, ...ident.carte.get(k.id) });
    for (const r of d.revisions) s.revisions.push({ version: v, ...r });
  }
  const corpus = A.assemblerCorpus({ ...s, masques: new Set() }, null);
  assert.equal(corpus.items.length, 11_041, 'une carte par note réelle, sans doublon entre les deux exports');
  assert.equal(new Set(corpus.items.map((i) => i.note.guid)).size, 11_041);
  // aucun identifiant créé : chaque clé de carte est l'identifiant Anki d'origine
  assert.ok(corpus.items.every((i) => i.carte.cle === String(i.carte.id)));
  // progression : état du groupe B (planifié), même si A est sans planification
  const st = A.statistiques(corpus.items, maintenant);
  assert.equal(st.nouvelles + st.apprentissage + st.revision + st.suspendues, 11_041);
  assert.ok(st.revision > 0 && st.maitrisees > 0 && st.revisionsAnki > 0, JSON.stringify(st));
  const n5 = corpus.items.filter((i) => /N5$/.test(i.paquet));
  assert.equal(n5.length, 172); assert.equal(n5.filter((i) => i.etat.statut === 'nouvelle').length, 0, 'N5 : progression du groupe B reprise');
});

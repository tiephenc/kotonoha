// Import réel des paquets Anki de l'utilisateur, sur des COPIES vérifiées (jamais les originaux), hors dépôt.
// Lancement : KOTONOHA_APKG_COPIES=<dossier contenant 01/paquet.apkg … 12/paquet.apkg> node --test …
// Sans cette variable, les tests sont ignorés (les paquets ne sont pas dans le dépôt).
// Références (reference/import-anki-copies.json) : SHA-256 des copies, de la base décompressée par un décodeur
// indépendant (zlib de Node 24) et de la liste triée des GUID ; 11 041 GUID distincts au total.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, openAsBlob, createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chargerScripts, chargerSqlJs } from '../lib/anki-synthetique.mjs';
import { P1, P2 } from '../../src/infra/import/import.js';

const REF = JSON.parse(readFileSync(new URL('./reference/import-anki-copies.json', import.meta.url), 'utf8'));
const DOSSIER = process.env.KOTONOHA_APKG_COPIES;
const skip = !DOSSIER ? 'KOTONOHA_APKG_COPIES non défini (copies hors dépôt)' : !existsSync(join(DOSSIER, '01', 'paquet.apkg')) ? 'copies introuvables' : false;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const shaFichier = (p) => new Promise((ok, ko) => { const h = createHash('sha256'); createReadStream(p).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', ko); });

test('import réel des 12 copies (Core 2k/6k et Kanjis N1 à N5, deux exports) : base anki21b fidèle, factice ignorée, 11 041 GUID', { skip, timeout: 600_000 }, async () => {
  const { KZip, KAnki } = chargerScripts();
  const SQL = await chargerSqlJs();
  const tous = new Set();
  for (const c of REF.copies) {
    const p = join(DOSSIER, c.copie, 'paquet.apkg');
    assert.equal(await shaFichier(p), c.sha256Apkg, `copie ${c.copie} conforme avant`);
    const blob = await openAsBlob(p);
    assert.equal(blob.size, c.octets); assert.ok(blob.size <= P1, `${c.copie} sous P1`);
    const x = await KZip.extract(blob, { p1: P1, p2: P2 });
    assert.equal(x.nom, 'collection.anki21b'); assert.equal(x.factice, true); assert.deepEqual(x.ignorees, ['collection.anki2']);
    assert.equal(x.brut, c.baseCompressee); assert.equal(x.lus, c.baseDecompressee);
    assert.equal(sha(x.octets), c.sha256Base, `${c.copie} : base identique octet pour octet au décodeur de référence`);
    assert.ok(x.capacite <= P2 && x.capacite < 2 * x.lus + 65536, `${c.copie} : tampon unique (${x.capacite} o pour ${x.lus} o)`);
    const r = await KAnki.resumer(SQL, x.octets);
    assert.deepEqual({ ver: r.ver, notes: r.notes, cartes: r.cartes, guids: r.guidsDistincts, empreinte: r.empreinteGuids },
      { ver: c.ver, notes: c.notes, cartes: c.cartes, guids: c.guidsDistincts, empreinte: c.sha256Guids }, c.copie);
    const db = new SQL.Database(x.octets);
    for (const [g] of db.exec('SELECT guid FROM notes')[0].values) tous.add(g);
    db.close();
    assert.equal(await shaFichier(p), c.sha256Apkg, `copie ${c.copie} intacte après`);
  }
  assert.equal(tous.size, 11_041); assert.equal(REF.guidsDistinctsTotal, 11_041);
  assert.deepEqual(REF.copies.filter((c) => c.groupe === 'A').map((c) => c.notes), [6000, 1265, 1976, 1159, 469, 172]);
});

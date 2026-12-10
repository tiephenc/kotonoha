// Extraction en flux de la base d'un paquet Anki (infra/import/zip-flux.js) : choix de la base (anki21b avant la
// base factice), zstd en flux (fzstd) et deflate, plafonds P1 et P2, archives invalides, bombes de décompression.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { chargerScripts, FICHIERS, zip, zipBlob, sqlite, aleatoire, zstd, ZSTD, trameRle, trameIgnorable, blobVirtuel } from '../lib/anki-synthetique.mjs';
import { P1, P2, MO as MO_IMPORT } from '../../src/infra/import/import.js';

const { KZip } = chargerScripts();
const { extract, ImportError, MO } = KZip;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const P = { p1: P1, p2: P2 };
const sansZstd = { skip: ZSTD ? false : 'zlib.zstdCompressSync absent (Node < 23.8)' };
const refus = (code) => (e) => e instanceof ImportError && (Array.isArray(code) ? code.includes(e.code) : e.code === code);

test('plafonds provisoires en Mo DÉCIMAUX : P1 = 256 000 000 octets, P2 = 150 000 000 octets (jamais des Mio)', () => {
  assert.equal(MO, 1_000_000); assert.equal(MO_IMPORT, 1_000_000);
  assert.equal(P1, 256_000_000); assert.equal(P2, 150_000_000);
  assert.notEqual(P1, 256 * 1024 * 1024); assert.notEqual(P2, 150 * 1024 * 1024);
});
test('fzstd : copie exacte du bloc de la V1 (fzstd 0.1.1, MIT, mention conservée), empreinte figée', () => {
  const t = readFileSync(FICHIERS.fzstd, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(sha(t), '58b92a984fef0edd72333cdf18d194f2bed001de2c4a33bd908c79139c8cab7d');
  assert.match(t, /^\/\* fzstd 0\.1\.1 .*© 2020 Arjun Barrett, licence MIT/);
  assert.equal(typeof globalThis.fzstd.Decompress, 'function');
  assert.equal(sha(readFileSync(FICHIERS.sqlWasm)), 'd7e61b828523001f26ce0b3f88dabcf6c12e5e6edf80eb4f08b26ac7b946ff88', 'sql.js du site inchangé (D-102)');
});

// ——— Tests du prototype, conservés ———
test('extraction : octets identiques à la base d’origine ; anki21 choisi avant anki2', async () => {
  const db = sqlite(3_000_000), leurre = sqlite(1000);
  const r = await extract(zipBlob([{ nom: 'collection.anki2', data: leurre }, { nom: 'collection.anki21', data: db }, { nom: 'media', data: Buffer.from('{}') }]), P);
  assert.equal(r.nom, 'collection.anki21'); assert.equal(sha(r.octets), sha(db)); assert.equal(r.lus, db.length);
  assert.equal(r.factice, true); assert.deepEqual(r.ignorees, ['collection.anki2']);
});
test('entrée stockée sans compression (méthode 0)', async () => {
  const db = sqlite(70_000);
  assert.equal(sha((await extract(zipBlob([{ nom: 'collection.anki2', data: db, methode: 0 }]), P)).octets), sha(db));
});
test('P1 : refus sur blob.size, avant toute lecture', async () => {
  const blob = zipBlob([{ nom: 'collection.anki2', data: sqlite(1000) }]); let lu = false;
  const espion = new Proxy(blob, { get: (t, k) => (k === 'slice' || k === 'stream' || k === 'arrayBuffer' ? () => { lu = true; throw new Error('lu'); } : k === 'size' ? P1 + 1 : Reflect.get(t, k).bind?.(t) ?? Reflect.get(t, k)) });
  await assert.rejects(extract(espion, P), refus('P1'));
  assert.equal(lu, false, 'aucune lecture');
});
test('P2 : bombe de décompression deflate avec taille annoncée mensongère, arrêt au franchissement', async () => {
  const blob = zipBlob([{ nom: 'collection.anki21', data: Buffer.alloc(40 * MO), annonce: 1000 }]);
  assert.ok(blob.size < 100_000);
  let max = 0;
  await assert.rejects(extract(blob, { p1: P1, p2: 10 * MO, onProgress: (n) => (max = n) }), refus('P2'));
  assert.ok(max <= 10 * MO, `jamais plus de P2 octets retenus : ${max}`);
});
test('taille annoncée énorme mais base réelle petite : acceptée, tampon borné par P2', async () => {
  const db = sqlite(50_000);
  const r = await extract(zipBlob([{ nom: 'collection.anki2', data: db, annonce: 4_000_000_000 }]), { p1: P1, p2: 2 * MO });
  assert.equal(sha(r.octets), sha(db)); assert.ok(r.octets.buffer.byteLength <= 2 * MO);
});
test('base exactement à P2 : acceptée ; un octet de plus : refusée', async () => {
  const p2 = 1_000_000, ok = sqlite(p2), ko = sqlite(p2 + 1);
  assert.equal((await extract(zipBlob([{ nom: 'collection.anki2', data: ok }]), { p1: P1, p2 })).lus, p2);
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: ko }]), { p1: P1, p2 }), refus('P2'));
});
test('formats refusés clairement : anki21b illisible, sans collection, ZIP invalide, données corrompues', async () => {
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: sqlite(100) }]), P), refus('decompression'));
  await assert.rejects(extract(zipBlob([{ nom: 'media', data: Buffer.from('{}') }]), P), refus('sans-collection'));
  await assert.rejects(extract(new Blob([Buffer.from('pas un zip du tout')]), P), refus('zip-invalide'));
  const z = zip([{ nom: 'collection.anki2', data: sqlite(200_000) }]);
  for (let i = 60; i < 400; i++) z[i] ^= 0xa5;
  await assert.rejects(extract(new Blob([z]), P), refus(['decompression', 'P2', 'zip-invalide']));
});
test('aucune donnée modifiée : le fichier source reste identique après extraction', async () => {
  const blob = zipBlob([{ nom: 'collection.anki2', data: sqlite(10_000) }]), avant = sha(Buffer.from(await blob.arrayBuffer()));
  await extract(blob, P);
  assert.equal(sha(Buffer.from(await blob.arrayBuffer())), avant);
});
test('agrandissement du tampon : jamais au-delà de P2, même quand la taille annoncée est trop petite', async () => {
  const p2 = 1_600_000, db = sqlite(1_500_000);
  const r = await extract(zipBlob([{ nom: 'collection.anki2', data: db, annonce: 1000 }]), { p1: P1, p2 });
  assert.equal(sha(r.octets), sha(db)); assert.ok(r.octets.buffer.byteLength <= p2, `tampon de ${r.octets.buffer.byteLength} octets`);
});

// ——— Choix de la base et base factice ———
test('anki21b présent : choisi avant anki21 et avant la base factice anki2, qui est signalée', sansZstd, async () => {
  const db = sqlite(400_000), factice = sqlite(51_200), vieux = sqlite(9_000);
  for (const ordre of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) {
    const f = [{ nom: 'collection.anki2', data: factice, methode: 0 }, { nom: 'collection.anki21', data: vieux }, { nom: 'collection.anki21b', data: zstd(db), methode: 0 }];
    const r = await extract(zipBlob(ordre.map((i) => f[i])), P);
    assert.equal(r.nom, 'collection.anki21b'); assert.equal(r.compression, 'zstd'); assert.equal(sha(r.octets), sha(db));
    assert.equal(r.factice, true); assert.deepEqual(r.ignorees, ['collection.anki21', 'collection.anki2']);
  }
});
test('anki21b illisible à côté d’une base anki2 valide : échec, jamais de repli sur la base factice', sansZstd, async () => {
  const bon = zstd(sqlite(100_000)), abime = Buffer.from(bon); abime[0] = 0x00;
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: sqlite(51_200) }, { nom: 'collection.anki21b', data: abime, methode: 0 }]), P), refus('decompression'));
  const tronque = bon.subarray(0, bon.length - 20);
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: sqlite(51_200) }, { nom: 'collection.anki21b', data: tronque, methode: 0 }]), P), refus('decompression'));
});
test('collection.anki2 seule, même très petite (51 200 octets) : paquet ancien accepté, non signalé comme factice', async () => {
  const db = sqlite(51_200), r = await extract(zipBlob([{ nom: 'collection.anki2', data: db }]), P);
  assert.equal(r.nom, 'collection.anki2'); assert.equal(r.factice, false); assert.deepEqual(r.ignorees, []); assert.equal(sha(r.octets), sha(db));
});
test('base en double (deux collection.anki21b) : refusée, ambiguïté', sansZstd, async () => {
  const z = zstd(sqlite(1000));
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: z, methode: 0 }, { nom: 'collection.anki21b', data: z, methode: 0 }]), P), refus('zip-invalide'));
});

// ——— zstd en flux ———
test('zstd en flux : stocké ou deflate, avec ou sans somme de contrôle, trames multiples et trame ignorable', sansZstd, async () => {
  const a = Buffer.from(aleatoire(300_000)), b = sqlite(700_000);
  const cas = [
    { data: zstd(b), methode: 0, attendu: b },
    { data: zstd(b, { somme: true }), methode: 8, attendu: b },
    { data: Buffer.concat([zstd(a), trameIgnorable(5000), zstd(b, { somme: true })]), methode: 0, attendu: Buffer.concat([a, b]) },
  ];
  for (const c of cas) {
    const r = await extract(zipBlob([{ nom: 'collection.anki21b', data: c.data, methode: c.methode }]), P);
    assert.equal(sha(r.octets), sha(c.attendu)); assert.equal(r.lus, c.attendu.length); assert.equal(r.brut, c.data.length);
  }
});
test('zstd en flux : progression par morceaux (jamais tout d’un coup), tampon unique borné par P2', sansZstd, async () => {
  const db = Buffer.from(aleatoire(3 * MO)); let appels = 0;
  const r = await extract(zipBlob([{ nom: 'collection.anki21b', data: zstd(db), methode: 0 }]), { p1: P1, p2: 4 * MO, onProgress: () => appels++ });
  assert.ok(appels >= 20, `${appels} morceaux`); assert.equal(sha(r.octets), sha(db)); assert.ok(r.capacite <= 4 * MO);
});
test('P2 en zstd : base exactement à P2 acceptée, un octet de plus refusé', sansZstd, async () => {
  const p2 = 1_000_000;
  assert.equal((await extract(zipBlob([{ nom: 'collection.anki21b', data: zstd(sqlite(p2)), methode: 0 }]), { p1: P1, p2 })).lus, p2);
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: zstd(sqlite(p2 + 1)), methode: 0 }]), { p1: P1, p2 }), refus('P2'));
});
test('bombe zstd (blocs RLE, aucune taille annoncée) : arrêt au franchissement de P2, jamais plus de P2 retenus', async () => {
  const bombe = trameRle({ blocs: 1300 }); // 1 300 × 128 Kio ≈ 170 Mo à partir de 5 ko
  assert.ok(bombe.length < 6000);
  let max = 0;
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: bombe }]), { p1: P1, p2: P2, onProgress: (n) => (max = n) }), refus('P2'));
  assert.ok(max <= P2 && max > P2 - 200_000, `arrêt à ${max}`);
});
test('bombe zstd à taille annoncée mensongère (1 000 octets annoncés, 170 Mo réels) : refusée, jamais plus de P2', async () => {
  let max = 0;
  const b = trameRle({ blocs: 1300, unique: true, fcs: 1000 });
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: b }]), { p1: P1, p2: 10 * MO, onProgress: (n) => (max = n) }), refus(['P2', 'decompression']));
  assert.ok(max <= 10 * MO);
  const z = zip([{ nom: 'collection.anki21b', data: trameRle({ blocs: 1300 }), annonce: 10 }]);
  await assert.rejects(extract(new Blob([z]), { p1: P1, p2: 10 * MO }), refus('P2'));
});
test('fenêtre zstd annoncée de 2,0 Go ou taille annoncée au-delà de P2 : refus avant toute allocation par fzstd', async () => {
  global.gc?.();
  const avant = process.memoryUsage().arrayBuffers;
  const fen = trameRle({ blocs: 2, fenetre: (20 << 3) | 7 }); // 2^30 + 7 × 2^27 = 2 013 265 920 octets : fzstd seul l'allouerait (sa limite est 2 145 386 496)
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: fen }]), P), (e) => refus('P2')(e) && /fenêtre/.test(e.message));
  const fcs = trameRle({ blocs: 2, unique: true, fcs: P2 + 1 });
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: fcs }]), P), (e) => refus('P2')(e) && /annoncée/.test(e.message));
  const fcs8 = trameRle({ blocs: 2, fcs: 2 ** 40 });
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: fcs8 }]), P), refus('P2'));
  assert.ok(process.memoryUsage().arrayBuffers - avant < 64 * MO, 'aucune grande allocation');
});
test('bombe deflate autour d’une base anki21b (trame ignorable de 200 Mo) : octets sortis du ZIP bornés par P2', async () => {
  const data = Buffer.concat([trameRle({ blocs: 1, taille: 1000 }), trameIgnorable(0)]);
  const h = Buffer.alloc(8); h.writeUInt32LE(0x184d2a50, 0); h.writeUInt32LE(200 * MO, 4);
  const comp = deflateRawSync(Buffer.concat([data, h, Buffer.alloc(20 * MO)])); // le reste (zéros) est produit par deflate
  assert.ok(comp.length < 100_000);
  const z = zip([{ nom: 'collection.anki21b', data: Buffer.concat([data, h, Buffer.alloc(20 * MO)]), annonce: 100 }]);
  await assert.rejects(extract(new Blob([z]), { p1: P1, p2: 10 * MO }), refus('P2'));
});
test('zstd invalide : bit réservé, type de bloc réservé, bloc trop grand, dictionnaire, données tronquées', async () => {
  const essais = [];
  const r1 = trameRle({ blocs: 1 }); r1[4] |= 8; essais.push(['decompression', r1]);
  const r2 = trameRle({ blocs: 1 }); r2[6] |= 6; essais.push(['decompression', r2]);
  const r3 = trameRle({ blocs: 1, taille: 200_000 }); essais.push(['decompression', r3]);
  const r4 = Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0x01, 0x38, 0x07, 0x01, 0x00, 0x00, 0x00]); essais.push(['zstd', r4]);
  essais.push(['decompression', trameRle({ blocs: 3 }).subarray(0, 12)]);
  essais.push(['decompression', Buffer.alloc(0)]);
  for (const [code, d] of essais) await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: d, methode: 0 }]), P), refus(code), code);
});
test('fzstd indisponible : anki21b refusé explicitement (code zstd), sans repli sur la base factice', async () => {
  const f = globalThis.fzstd; delete globalThis.fzstd;
  try { await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: sqlite(100) }, { nom: 'collection.anki21b', data: trameRle({ blocs: 1 }) }]), P), refus('zstd')); }
  finally { globalThis.fzstd = f; }
});

// ——— Archive invalide ou tronquée ———
test('archive tronquée à n’importe quel endroit : jamais de réussite', sansZstd, async () => {
  const z = zip([{ nom: 'collection.anki2', data: sqlite(51_200), methode: 0 }, { nom: 'collection.anki21b', data: zstd(sqlite(300_000)), methode: 0 }, { nom: 'media', data: Buffer.from([0x28, 0xb5, 0x2f, 0xfd]), methode: 0 }]);
  for (const n of [0, 1, 21, 22, 100, 5000, Math.floor(z.length / 2), z.length - 200, z.length - 23, z.length - 1]) {
    await assert.rejects(extract(new Blob([z.subarray(0, n)]), P), refus(['zip-invalide', 'decompression', 'sans-collection']), `coupé à ${n}`);
  }
});
test('CRC-32 faux, nom local différent, entrée chiffrée, méthode inconnue, ZIP64 : refusés', async () => {
  const db = sqlite(10_000);
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: db, crc: 12345 }]), P), (e) => refus('zip-invalide')(e) && /CRC/.test(e.message));
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: db, nomLocal: 'collection.anki3' }]), P), refus('zip-invalide'));
  const chiffre = zip([{ nom: 'collection.anki2', data: db }]); chiffre.writeUInt16LE(1, chiffre.length - 22 - 46 - 16 + 8);
  await assert.rejects(extract(new Blob([chiffre]), P), refus('chiffre'));
  const meth = zip([{ nom: 'collection.anki2', data: db }]); meth.writeUInt16LE(12, meth.length - 22 - 46 - 16 + 10);
  await assert.rejects(extract(new Blob([meth]), P), refus('methode'));
  const z64 = zip([{ nom: 'collection.anki2', data: db }]); z64.writeUInt32LE(0xffffffff, z64.length - 22 + 16);
  await assert.rejects(extract(new Blob([z64]), P), refus('zip64'));
});

// ——— P1 sur la vraie taille, annulation ———
test('P1 = 256 000 000 octets : fichier d’exactement P1 accepté, P1 + 1 refusé sans lecture (fichiers virtuels)', async () => {
  const base = zip([{ nom: 'collection.anki21', data: sqlite(20_000) }]);
  // Archive valide : la base d'abord, puis un remplissage virtuel avant le répertoire central déplacé d'autant.
  const cdOff = base.readUInt32LE(base.length - 22 + 16), corps = base.subarray(0, cdOff), queue = Buffer.from(base.subarray(cdOff));
  const fabriquer = (total) => { const L = total - base.length, q = Buffer.from(queue); q.writeUInt32LE(cdOff + L, q.length - 22 + 16); return blobVirtuel([corps, L, q]); };
  const juste = fabriquer(P1);
  assert.equal(juste.size, 256_000_000);
  assert.equal((await extract(juste, P)).nom, 'collection.anki21');
  const trop = fabriquer(P1 + 1); let lu = false; const s = trop.slice; trop.slice = (...a) => { lu = true; return s(...a); };
  await assert.rejects(extract(trop, P), refus('P1')); assert.equal(lu, false);
});
test('annulation (AbortSignal) pendant la décompression : arrêt, code annule, flux annulé', sansZstd, async () => {
  const ctl = new AbortController(); let n = 0;
  const db = Buffer.from(aleatoire(4 * MO));
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki21b', data: zstd(db), methode: 0 }]), { ...P, signal: ctl.signal, onProgress: () => { if (++n === 3) ctl.abort(); } }), refus('annule'));
  assert.ok(n >= 3 && n < 40, `${n} morceaux avant l'arrêt`);
  const avant = new AbortController(); avant.abort();
  await assert.rejects(extract(zipBlob([{ nom: 'collection.anki2', data: sqlite(100) }]), { ...P, signal: avant.signal }), refus('annule'));
});
test('tampon : capacité initiale d’après une taille annoncée bornée par le contenu réel et par P2', async () => {
  const db = Buffer.from(aleatoire(60_000)); // incompressible : 1 032 × taille compressée dépasserait P2
  const r = await extract(zipBlob([{ nom: 'collection.anki2', data: db, annonce: 4_000_000_000 }]), { p1: P1, p2: 2 * MO });
  assert.equal(sha(r.octets), sha(db)); assert.ok(r.capacite <= 2 * MO, `capacité ${r.capacite}`);
  const r2 = await extract(zipBlob([{ nom: 'collection.anki2', data: db, methode: 0 }]), P);
  assert.equal(r2.capacite, Math.max(65536, db.length)); assert.equal(r2.copies, 0);
});

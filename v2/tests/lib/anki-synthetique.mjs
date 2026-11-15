// Paquets Anki SYNTHÉTIQUES pour les tests d'import (aucune donnée réelle) et chargement des scripts classiques
// (fzstd, zip-flux, lecture-anki) et de sql.js (vendor/ du site, inchangé) sous Node.
import { readFileSync, openSync, writeSync, closeSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import * as zlib from 'node:zlib';
import vm from 'node:vm';

const chemin = (rel) => fileURLToPath(new URL(rel, import.meta.url));
export const FICHIERS = {
  fzstd: chemin('../../vendor/fzstd.js'),
  zipFlux: chemin('../../src/infra/import/zip-flux.js'),
  lecture: chemin('../../src/infra/import/lecture-anki.js'),
  sqlJs: chemin('../../../vendor/sql-wasm.js'),
  sqlWasm: chemin('../../../vendor/sql-wasm.wasm'),
};

/** Charge les scripts classiques dans le contexte global, comme importScripts() dans le Worker. */
export function chargerScripts({ fzstd = true } = {}) {
  if (fzstd && !globalThis.fzstd) vm.runInThisContext(readFileSync(FICHIERS.fzstd, 'utf8'), { filename: FICHIERS.fzstd });
  if (!globalThis.KZip) vm.runInThisContext(readFileSync(FICHIERS.zipFlux, 'utf8'), { filename: FICHIERS.zipFlux });
  if (!globalThis.KAnki) vm.runInThisContext(readFileSync(FICHIERS.lecture, 'utf8'), { filename: FICHIERS.lecture });
  return { KZip: globalThis.KZip, KAnki: globalThis.KAnki, fzstd: globalThis.fzstd };
}

let sqlPromesse = null;
/** sql.js du site (UMD, CommonJS) chargé sans copie ni installation. */
export function chargerSqlJs() {
  if (!sqlPromesse) {
    const m = { exports: {} };
    // Fichier local du dépôt (vendor/), aucune chaîne extérieure n'est interpolée.
    new Function('module', 'exports', 'require', '__dirname', '__filename', readFileSync(FICHIERS.sqlJs, 'utf8'))(m, m.exports, createRequire(FICHIERS.sqlJs), dirname(FICHIERS.sqlJs), FICHIERS.sqlJs);
    sqlPromesse = m.exports({ locateFile: (f) => chemin('../../../vendor/' + f) });
  }
  return sqlPromesse;
}

/** Base Anki minimale (tables col, notes, cards) : n notes d'une carte chacune, GUID `prefixe-i`. */
export function baseAnki(SQL, { notes = 10, ver = 18, prefixe = 'g', remplissage = 0 } = {}) {
  const db = new SQL.Database();
  db.run('CREATE TABLE col (id integer primary key, ver integer not null); INSERT INTO col VALUES (1, ' + Number(ver) + ');');
  db.run('CREATE TABLE notes (id integer primary key, guid text not null, flds text not null); CREATE TABLE cards (id integer primary key, nid integer not null, ord integer not null);');
  const pn = db.prepare('INSERT INTO notes VALUES (?, ?, ?)'), pc = db.prepare('INSERT INTO cards VALUES (?, ?, 0)');
  db.run('BEGIN');
  for (let i = 0; i < notes; i++) { pn.run([i + 1, `${prefixe}-${i}`, `語彙${i}\u001f${'x'.repeat(remplissage)}`]); pc.run([i + 1, i + 1]); }
  db.run('COMMIT'); pn.free(); pc.free();
  const out = db.export(); db.close(); return out;
}

/** Données pseudo-aléatoires (incompressibles), déterministes. */
export function aleatoire(n, graine = 7) {
  const b = new Uint8Array(n); let s = graine >>> 0 || 1;
  for (let i = 0; i < n; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; b[i] = s & 0xff; }
  return b;
}
export const sqlite = (n) => { const b = Buffer.alloc(n); b.write('SQLite format 3\0'); for (let i = 16; i < n; i++) b[i] = (i * 7) & 0xff; return b; };

export const ZSTD = typeof zlib.zstdCompressSync === 'function';
export const zstd = (d, { somme = false } = {}) => zlib.zstdCompressSync(d, somme ? { params: { [zlib.constants.ZSTD_c_checksumFlag]: 1 } } : {});

/**
 * Trame zstd fabriquée à la main : blocs RLE (1 octet compressé → `taille` octets) ; en-tête au choix.
 * @param {{blocs: number, taille?: number, octet?: number, fenetre?: number, fcs?: number|null, unique?: boolean}} o
 *   fenetre : descripteur de fenêtre (octet brut) ; unique : « single segment » (fenêtre = fcs) ; fcs sur 4 ou 8 octets.
 */
export function trameRle({ blocs, taille = 128 * 1024, octet = 0, fenetre = 0x38, fcs = null, unique = false }) {
  const h = [0x28, 0xb5, 0x2f, 0xfd];
  const fl = fcs === null ? 0 : fcs > 0xffffffff ? 8 : 4, fcsf = fl === 0 ? 0 : fl === 4 ? 2 : 3;
  if (unique && fl === 0) throw new Error('unique impose fcs');
  h.push((fcsf << 6) | (unique ? 0x20 : 0));
  if (!unique) h.push(fenetre);
  for (let k = 0; k < fl; k++) h.push(Math.floor(fcs / 2 ** (8 * k)) & 0xff);
  for (let i = 0; i < blocs; i++) { const b = (taille << 3) | (1 << 1) | (i === blocs - 1 ? 1 : 0); h.push(b & 0xff, (b >> 8) & 0xff, (b >> 16) & 0xff, octet); }
  return Buffer.from(h);
}
/** Trame zstd ignorable (« skippable ») de n octets nuls. */
export const trameIgnorable = (n) => { const h = Buffer.alloc(8); h.writeUInt32LE(0x184d2a50, 0); h.writeUInt32LE(n, 4); return Buffer.concat([h, Buffer.alloc(n)]); };

const crc32 = (d, v = 0) => zlib.crc32(d, v);
/**
 * ZIP minimal. files : [{nom, data, methode=8, annonce?, crc?, nomLocal?}] ; `annonce` remplace la taille décompressée
 * déclarée (mensonge), `crc` le CRC-32 déclaré, `nomLocal` le nom de l'en-tête local.
 */
export function zip(files) {
  const locals = [], cds = []; let off = 0;
  for (const f of files) {
    const name = Buffer.from(f.nom), lname = Buffer.from(f.nomLocal ?? f.nom), m = f.methode ?? 8, comp = m === 8 ? zlib.deflateRawSync(f.data) : Buffer.from(f.data);
    const crc = f.crc ?? crc32(f.data), usize = f.annonce ?? f.data.length;
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(m, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(usize, 22); lh.writeUInt16LE(lname.length, 26);
    const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(m, 10);
    cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(usize, 24); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(off, 42);
    locals.push(lh, lname, comp); cds.push(cd, name); off += 30 + lname.length + comp.length;
  }
  const cdb = Buffer.concat(cds), eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0);
  eo.writeUInt16LE(files.length, 8); eo.writeUInt16LE(files.length, 10); eo.writeUInt32LE(cdb.length, 12); eo.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cdb, eo]);
}
export const zipBlob = (files) => new Blob([zip(files)]);

/**
 * Écrit sur disque, par morceaux (jamais en mémoire), un .apkg d'EXACTEMENT `total` octets : la base donnée, puis un
 * média « 0 » stocké, fait de zéros, qui complète la taille. Renvoie le chemin.
 */
export function ecrireApkgDeTaille(chemin, total, base) {
  const nb = Buffer.from('collection.anki21'), nm = Buffer.from('0'), comp = zlib.deflateRawSync(base);
  const fixe = 30 + nb.length + comp.length + 30 + nm.length + 46 + nb.length + 46 + nm.length + 22, L = total - fixe;
  if (L < 0) throw new Error('taille trop petite');
  let crc = 0; const Z = Buffer.alloc(1 << 22); for (let r = L; r > 0; r -= Z.length) crc = crc32(Z.subarray(0, Math.min(Z.length, r)), crc);
  const loc = (nom, m, c, cs, us) => { const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(m, 8); h.writeUInt32LE(c, 14); h.writeUInt32LE(cs, 18); h.writeUInt32LE(us, 22); h.writeUInt16LE(nom.length, 26); return h; };
  const cen = (nom, m, c, cs, us, o) => { const h = Buffer.alloc(46); h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6); h.writeUInt16LE(m, 10); h.writeUInt32LE(c, 16); h.writeUInt32LE(cs, 20); h.writeUInt32LE(us, 24); h.writeUInt16LE(nom.length, 28); h.writeUInt32LE(o, 42); return h; };
  const fd = openSync(chemin, 'w');
  try {
    const cb = crc32(base);
    writeSync(fd, loc(nb, 8, cb, comp.length, base.length)); writeSync(fd, nb); writeSync(fd, comp);
    const o2 = 30 + nb.length + comp.length;
    writeSync(fd, loc(nm, 0, crc, L, L)); writeSync(fd, nm);
    for (let r = L; r > 0; r -= Z.length) writeSync(fd, Z, 0, Math.min(Z.length, r));
    const cd = Buffer.concat([cen(nb, 8, cb, comp.length, base.length, 0), nb, cen(nm, 0, crc, L, L, o2), nm]);
    writeSync(fd, cd);
    const eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(2, 8); eo.writeUInt16LE(2, 10); eo.writeUInt32LE(cd.length, 12); eo.writeUInt32LE(o2 + 30 + nm.length + L, 16);
    writeSync(fd, eo);
  } finally { closeSync(fd); }
  return chemin;
}

/**
 * Blob « virtuel » de grande taille sans l'allouer : parties réelles et plages de zéros. Seules les tranches lues sont
 * matérialisées (l'extracteur ne lit que la fin du fichier et l'entrée de la base).
 */
export function blobVirtuel(parties) {
  const segs = []; let size = 0;
  for (const p of parties) { const n = typeof p === 'number' ? p : p.length; segs.push({ a: size, n, d: typeof p === 'number' ? null : p }); size += n; }
  const lire = (a, b) => {
    const out = new Uint8Array(Math.max(0, b - a));
    for (const s of segs) { const x = Math.max(a, s.a), y = Math.min(b, s.a + s.n); if (x < y && s.d) out.set(s.d.subarray(x - s.a, y - s.a), x - a); }
    return out;
  };
  const vue = (a, b) => ({ size: b - a, slice: (x = 0, y = b - a) => vue(a + x, a + Math.min(y, b - a)), arrayBuffer: async () => lire(a, b).buffer, stream: () => new Blob([lire(a, b)]).stream() });
  return vue(0, size);
}

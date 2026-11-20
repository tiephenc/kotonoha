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

// ——— Collection Anki COMPLÈTE synthétique (import réel) : modèles, gabarits, paquets, cartes planifiées, historique ———

const varint = (n) => { const o = []; do { let b = n & 0x7f; n = Math.floor(n / 128); if (n) b |= 0x80; o.push(b); } while (n); return o; };
/** Configuration protobuf d'un gabarit (schéma 18) : champ 1 = recto, champ 2 = verso. */
export function protoGabarit(recto, verso) {
  const r = Buffer.from(recto), v = Buffer.from(verso);
  return Buffer.from([0x0a, ...varint(r.length), ...r, 0x12, ...varint(v.length), ...v]);
}

/**
 * Collection Anki synthétique. `notes` : `{id, guid, mid, champs[], tags?}` ; `cartes` : `{id, nid, did, ord, type, queue, due, ivl, factor, reps, lapses, mod?, data?}` ;
 * `revlog` : `{id, cid, ease, ivl, lastIvl, factor, time, type}` ; `modeles` : `{id, nom, champs[], gabarits: [{nom, recto, verso}]}` ; `paquets` : `{id, nom}`.
 * Schéma 18 (tables notetypes, fields, templates, decks) ou 11 (JSON dans `col.models` et `col.decks`).
 */
export function collectionAnki(SQL, { ver = 18, crt = 1669777200, notes, cartes, revlog = [], modeles, paquets }) {
  const db = new SQL.Database();
  db.run(`CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer, ver integer not null, dty integer, usn integer, ls integer, conf text, models text, decks text, dconf text, tags text);
    CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer, csum integer, flags integer, data text);
    CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null);
    CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null);`);
  const models = ver >= 15 ? '' : JSON.stringify(Object.fromEntries(modeles.map((m) => [m.id, { id: m.id, name: m.nom, flds: m.champs.map((n, i) => ({ name: n, ord: i })), tmpls: m.gabarits.map((g, i) => ({ name: g.nom, ord: i, qfmt: g.recto, afmt: g.verso })) }])));
  const decks = ver >= 15 ? '' : JSON.stringify(Object.fromEntries(paquets.map((p) => [p.id, { id: p.id, name: p.nom }])));
  db.run('INSERT INTO col VALUES (1, ?, ?, 0, ?, 0, 0, 0, \'{}\', ?, ?, \'{}\', \'{}\')', [crt, 1794743142779, ver, models, decks]);
  if (ver >= 15) {
    db.run('CREATE TABLE notetypes (id integer primary key, name text not null, mtime_secs integer, usn integer, config blob); CREATE TABLE fields (ntid integer, ord integer, name text, config blob); CREATE TABLE templates (ntid integer, ord integer, name text, mtime_secs integer, usn integer, config blob); CREATE TABLE decks (id integer primary key, name text not null, mtime_secs integer, usn integer, common blob, kind blob);');
    for (const m of modeles) {
      db.run('INSERT INTO notetypes VALUES (?, ?, 0, 0, x\'\')', [m.id, m.nom]);
      m.champs.forEach((n, i) => db.run('INSERT INTO fields VALUES (?, ?, ?, x\'\')', [m.id, i, n]));
      m.gabarits.forEach((g, i) => db.run('INSERT INTO templates VALUES (?, ?, ?, 0, 0, ?)', [m.id, i, g.nom, protoGabarit(g.recto, g.verso)]));
    }
    for (const p of paquets) db.run('INSERT INTO decks VALUES (?, ?, 0, 0, x\'\', x\'\')', [p.id, p.nom.split('::').join('\x1f')]);
  }
  for (const n of notes) db.run('INSERT INTO notes VALUES (?, ?, ?, ?, 0, ?, ?, 0, 0, 0, \'\')', [n.id, n.guid, n.mid, n.mod ?? 1790000000, n.tags ?? '', n.champs.join('\x1f')]);
  for (const c of cartes) db.run('INSERT INTO cards VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?)', [c.id, c.nid, c.did, c.ord ?? 0, c.mod ?? 1790000000, c.type ?? 0, c.queue ?? 0, c.due ?? 0, c.ivl ?? 0, c.factor ?? 0, c.reps ?? 0, c.lapses ?? 0, c.data ?? '{}']);
  for (const r of revlog) db.run('INSERT INTO revlog VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?)', [r.id, r.cid, r.ease, r.ivl ?? 0, r.lastIvl ?? 0, r.factor ?? 0, r.time ?? 5000, r.type ?? 1]);
  const out = db.export(); db.close(); return out;
}

/**
 * Jeu « vocabulaire et kanji » prêt à importer : un modèle Recto/Verso, un paquet, `n` notes d'une carte. Les cartes 0 à 2 sont en
 * révision (dont une due aujourd'hui), la 3 en apprentissage, la 4 suspendue, les autres nouvelles. Les deux premières notes reprennent
 * des mots du vocabulaire de la leçon 1 (起きる おきる, 寝る ねる) et la troisième un kanji (起) : correspondances fiables.
 * @param {{n?: number, base?: number, maintenant?: number, crt?: number, prefixe?: string, nomPaquet?: string}} [o]
 */
export function jeuEtude({ n = 12, base = 1780000000000, maintenant = Date.now(), crt = 1669777200, prefixe = 'kx', nomPaquet = 'Essai::Vocabulaire' } = {}) {
  const mid = 1663748808451, did = 1780928975152;
  const jour = Math.floor((maintenant / 1000 - crt) / 86400); // jour Anki courant (relatif à crt)
  const champs = (i) => i === 0 ? ['se lever', '起きる', 'おきる'] : i === 1 ? ['dormir', '寝る', 'ねる'] : i === 2 ? ['se lever (kanji)', '起 (おきる)', ''] : [`sens ${i}`, `語${i}`, `ご${i}`];
  const notes = [], cartes = [], revlog = [];
  for (let i = 0; i < n; i++) {
    const nid = base + i * 10, cid = nid + 1;
    notes.push({ id: nid, guid: `${prefixe}-${i}`, mid, champs: champs(i) });
    const c = { id: cid, nid, did, ord: 0 };
    if (i <= 2) Object.assign(c, { type: 2, queue: 2, ivl: i === 0 ? 30 : 4, factor: 2500, reps: 3, due: i === 1 ? jour : jour + 10 });
    else if (i === 3) Object.assign(c, { type: 1, queue: 1, due: Math.floor(maintenant / 1000) - 60, reps: 1 });
    else if (i === 4) Object.assign(c, { type: 2, queue: -1, ivl: 8, factor: 2300, reps: 2, due: jour + 3 });
    else Object.assign(c, { type: 0, queue: 0, due: i });
    cartes.push(c);
    if (i <= 2) for (let k = 0; k < 3; k++) revlog.push({ id: maintenant - (40 - k * 10) * 864e5 + i * 1000, cid, ease: 3, ivl: 1 + k, type: k ? 1 : 0 });
  }
  const modeles = [{ id: mid, nom: 'Basique', champs: ['Recto', 'Verso', 'Champ 3'], gabarits: [{ nom: 'Carte 1', recto: '{{Recto}}', verso: '{{FrontSide}}<hr id=answer>{{Verso}}<br>{{Champ 3}}' }] }];
  return { notes, cartes, revlog, modeles, paquets: [{ id: 1, nom: 'Default' }, { id: did, nom: nomPaquet }], crt };
}

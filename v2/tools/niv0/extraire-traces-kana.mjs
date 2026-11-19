// KOTONOHA 2.0 · extraction des tracés des kana depuis KanjiVG (écriture interactive des kana).
// Le catalogue KanjiVG de la V2 (v1-kvg.json) ne contient aucun kana : cet outil télécharge, pour chaque signe d'UN seul caractère de
// `donnees/niv0/kana.json` (gojūon, dakuten, handakuten, petits caractères, ー ; les yōon, deux caractères, sont écrits signe par signe),
// le SVG officiel de KanjiVG, en extrait les chemins `d` des traits dans l'ordre (`kvg:0XXXX-sN`), et écrit `donnees/niv0/kana-traces.json`.
//   node v2/tools/niv0/extraire-traces-kana.mjs [dossier-svg] [sortie.json]
// Les SVG téléchargés vont dans `dossier-svg` (défaut : dossier temporaire du système, HORS du dépôt), jamais dans le projet.
// Licence : CC BY-SA 3.0, KanjiVG, Ulrich Apel. La mention est reprise dans le JSON et affichée dans l'interface.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LICENCE = 'CC BY-SA 3.0 — KanjiVG, Ulrich Apel';
export const DEPOT = 'https://github.com/KanjiVG/kanjivg';
export const BASE_SVG = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/';
export const CADRE = 109;

/** Code Unicode en hexadécimal sur 5 chiffres, nom de fichier KanjiVG (あ : 03042). @param {string} c un caractère */
export const codeKvg = (c) => c.codePointAt(0).toString(16).padStart(5, '0');

/**
 * Chemins `d` des traits, dans l'ordre (`kvg:<code>-s<N>`). Lève une erreur si la numérotation n'est pas 1..N continue.
 * @param {string} svg @param {string} code
 * @returns {string[]}
 */
export function extraireTraits(svg, code) {
  const traits = [];
  const re = /<path\b[^>]*>/g;
  let m;
  while ((m = re.exec(svg))) {
    const id = /\bid="kvg:([0-9a-f]+)-s(\d+)"/.exec(m[0]);
    const d = /\bd="([^"]+)"/.exec(m[0]);
    if (!id || !d) continue;
    if (id[1] !== code) throw new Error(`trait d'un autre signe : ${id[1]} dans ${code}`);
    traits.push({ n: Number(id[2]), d: d[1] });
  }
  traits.sort((a, b) => a.n - b.n);
  if (!traits.length) throw new Error(`aucun trait dans ${code}`);
  traits.forEach((t, i) => { if (t.n !== i + 1) throw new Error(`numérotation des traits non continue dans ${code}`); });
  return traits.map((t) => t.d);
}

/** Signes d'un seul caractère de kana.json : [{id, caractere}]. @param {{entrees: {id: string, caractere: string}[]}} doc */
export const signesUnitaires = (doc) => doc.entrees.filter((e) => [...e.caractere].length === 1).map((e) => ({ id: e.id, caractere: e.caractere }));

async function existe(p) { try { await access(p); return true; } catch { return false; } }

/** Télécharge (ou relit en cache) le SVG d'un signe. */
async function svgDe(dossier, code, f = globalThis.fetch) {
  const fichier = join(dossier, `${code}.svg`);
  if (await existe(fichier)) return readFile(fichier);
  const r = await f(`${BASE_SVG}${code}.svg`);
  if (!r.ok) throw new Error(`${code}.svg : HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  await writeFile(fichier, buf);
  return buf;
}

export async function extraire({ dossier, sortie, kana, date = new Date().toISOString().slice(0, 10) }) {
  const doc = JSON.parse(await readFile(kana, 'utf8'));
  await mkdir(dossier, { recursive: true });
  const signes = signesUnitaires(doc);
  const resultats = {};
  const lot = 8;
  for (let i = 0; i < signes.length; i += lot) {
    await Promise.all(signes.slice(i, i + lot).map(async (s) => {
      const code = codeKvg(s.caractere);
      const buf = await svgDe(dossier, code);
      resultats[s.id] = { caractere: s.caractere, code, url: `${BASE_SVG}${code}.svg`, sha256: createHash('sha256').update(buf).digest('hex'), traits: extraireTraits(buf.toString('utf8'), code) };
    }));
  }
  const ordonne = {};
  for (const s of signes) ordonne[s.id] = resultats[s.id];
  const out = {
    version: 1,
    licence: LICENCE,
    source: { depot: DEPOT, base: BASE_SVG, date, note: 'Tracés des kana du projet KanjiVG ; un SVG par signe, empreinte SHA-256 de chaque SVG source ci-dessous. Cadre 109 × 109.' },
    cadre: CADRE,
    nbSignes: signes.length,
    kana: ordonne,
  };
  await writeFile(sortie, `${JSON.stringify(out, null, 1)}\n`, 'utf8');
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const racine = fileURLToPath(new URL('../../', import.meta.url));
  const dossier = process.argv[2] ?? join(tmpdir(), 'kx-kana-svg');
  const sortie = process.argv[3] ?? join(racine, 'donnees', 'niv0', 'kana-traces.json');
  const out = await extraire({ dossier, sortie, kana: join(racine, 'donnees', 'niv0', 'kana.json') });
  console.log(`${out.nbSignes} signes, ${Object.values(out.kana).reduce((n, k) => n + k.traits.length, 0)} traits -> ${sortie}`);
}

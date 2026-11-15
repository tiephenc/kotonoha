// Contrôle reproductible des 1 890 identifiants d'exercices bloqués (distinct des 11 041 notes Anki).
// Lecture seule. Usage :
//   node verifier-1890.mjs <V200_1888_REGISTRE_INCHANGE.csv> <V230_REGISTRE_ETENDU_1890_BASE.csv> <sortie-dossier> [manifeste-reference.tsv]
// Sans manifeste de référence : le construit (sortie/MANIFESTE-1890.tsv). Avec : compare et échoue au moindre écart.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [fV200, fV230, out, ref] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sha = (b) => createHash('sha256').update(b).digest('hex');
const ATTENDU = { v200: 'ddf0338d3097528da90fcbe2ebf4bbf0261e89bb7e8d5ebe327b7faa0fb32ab4', v230: '622b13c538f9b67d940deb9990835ed4e5160926a90cdfac121102fdb12679cb' };

/** Analyse CSV (RFC 4180 : guillemets, séparateur donné), BOM retiré. */
function csv(text, sep) {
  text = text.replace(/^﻿/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f.replace(/\r$/, '')); rows.push(row); }
  const [h, ...data] = rows.filter((r) => r.length > 1 || r[0] !== '');
  return { h, data: data.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))), largeurs: [...new Set(data.map((r) => r.length))] };
}
const bV200 = readFileSync(fV200), bV230 = readFileSync(fV230);
const r = { date: new Date().toISOString(), empreintes: { v200: sha(bV200), v230: sha(bV230) }, ecarts: [] };
const ecart = (m) => r.ecarts.push(m);
if (r.empreintes.v200 !== ATTENDU.v200) ecart('empreinte V200 différente de MANIFEST_SHA256_V200.csv');
if (r.empreintes.v230 !== ATTENDU.v230) ecart('empreinte V230 différente de MANIFEST_SHA256_V231.csv');

const A = csv(bV200.toString('utf8'), ';'), B = csv(bV230.toString('utf8'), ',');
r.v200 = { lignes: A.data.length, colonnes: A.h.length, largeurs: A.largeurs };
r.v230 = { lignes: B.data.length, colonnes: B.h.length, largeurs: B.largeurs };
if (A.h.length !== 9 || A.largeurs.join() !== '9') ecart(`V200 : 9 colonnes attendues, ${A.h.length} (${A.largeurs})`);
const dupl = (rows) => { const v = new Map(); for (const x of rows) v.set(x.id_c3, (v.get(x.id_c3) || 0) + 1); return [...v].filter(([, n]) => n > 1).map(([k, n]) => `${k}×${n}`); };
r.v200.doublons = dupl(A.data); r.v230.doublons = dupl(B.data);
if (r.v200.doublons.length) ecart('doublons V200 : ' + r.v200.doublons.join(', '));
if (r.v230.doublons.length) ecart('doublons V230 : ' + r.v230.doublons.join(', '));
const idsA = new Set(A.data.map((x) => x.id_c3)), idsB = new Set(B.data.map((x) => x.id_c3));
if (idsA.size !== 1888) ecart(`V200 : ${idsA.size} identifiants distincts, 1 888 attendus`);
if (idsB.size !== 1890) ecart(`V230 : ${idsB.size} identifiants distincts, 1 890 attendus`);
const absents = [...idsA].filter((id) => !idsB.has(id));
const ajouts = [...idsB].filter((id) => !idsA.has(id));
r.absentsDeV230 = absents; r.ajoutsV230 = ajouts;
if (absents.length) ecart(`${absents.length} identifiant(s) V200 absent(s) du registre étendu`);
const AJOUTS = ['TRY-N3-YATTE-G050-A-Q04', 'TRY-N3-YATTE-G059-A-Q04']; // « G050-Q04 » et « G059-Q04 » (forme abrégée)
if (ajouts.sort().join() !== AJOUTS.join()) ecart('ajouts V230 différents de ' + AJOUTS.join(' et ') + ' : ' + ajouts.join(', '));
// Réattribution : un identifiant conservé doit garder sa source et sa clé historique.
const parA = new Map(A.data.map((x) => [x.id_c3, x]));
r.reattributions = B.data.filter((x) => parA.has(x.id_c3) && (parA.get(x.id_c3).source !== x.source || parA.get(x.id_c3).reponse !== x.cle_historique))
  .map((x) => ({ id: x.id_c3, v200: [parA.get(x.id_c3).source, parA.get(x.id_c3).reponse], v230: [x.source, x.cle_historique] }));
if (r.reattributions.length) ecart(`${r.reattributions.length} identifiant(s) dont la source ou la clé historique a changé`);
// Verrous de publication.
const nonBloqA = A.data.filter((x) => x.publication !== 'BLOQUEE').map((x) => x.id_c3);
const nonBloqB = B.data.filter((x) => x.publication !== 'BLOQUEE' || x.etat_publication_V228 !== 'BLOQUEE').map((x) => x.id_c3);
r.nonBloques = { v200: nonBloqA, v230: nonBloqB };
if (nonBloqA.length || nonBloqB.length) ecart(`verrou absent : ${nonBloqA.length} (V200), ${nonBloqB.length} (V230)`);
const origines = {}; for (const x of B.data) origines[x.origine_identifiant] = (origines[x.origine_identifiant] || 0) + 1; r.origines = origines;
if (origines.CANON_V200_INCHANGE !== 1888 || origines.AJOUT_TRY_QUESTION_IMPRIMEE !== 2) ecart('origines inattendues : ' + JSON.stringify(origines));
r.ajoutsDetail = B.data.filter((x) => ajouts.includes(x.id_c3)).map((x) => ({ id: x.id_c3, source: x.source, cle: x.cle_historique, origine: x.origine_identifiant, publication: x.publication }));
r.parSource = {}; for (const x of B.data) r.parSource[x.source] = (r.parSource[x.source] || 0) + 1;

// Manifeste de référence : un identifiant par ligne, avec l'empreinte de sa ligne V200 (ou V230 pour les deux ajouts).
const ligne = (x) => sha(JSON.stringify(x));
const man = [...idsB].sort().map((id) => [id, parA.has(id) ? 'V200' : 'V230', parA.has(id) ? ligne(parA.get(id)) : ligne(B.data.find((x) => x.id_c3 === id))].join('\t'));
const texte = 'id\torigine\tsha256_ligne\n' + man.join('\n') + '\n';
r.manifeste = { lignes: man.length, sha256: sha(texte) };
if (ref) {
  const attendu = readFileSync(ref, 'utf8');
  if (attendu !== texte) {
    const a = new Set(attendu.split('\n')), b = new Set(texte.split('\n'));
    ecart(`manifeste différent de la référence : ${[...a].filter((l) => !b.has(l)).length} ligne(s) disparue(s), ${[...b].filter((l) => !a.has(l)).length} nouvelle(s)`);
  }
} else writeFileSync(`${out}/MANIFESTE-1890.tsv`, texte);
writeFileSync(`${out}/controle-1890.json`, JSON.stringify(r, null, 1));
console.log(`V200 ${idsA.size} id, V230 ${idsB.size} id ; ajouts : ${ajouts.join(', ')} ; réattributions ${r.reattributions.length} ; non bloqués ${nonBloqA.length}/${nonBloqB.length} ; manifeste ${r.manifeste.lignes} lignes ${r.manifeste.sha256.slice(0, 12)}… ; écarts : ${r.ecarts.length ? r.ecarts.join(' | ') : 'aucun'}`);
process.exit(r.ecarts.length ? 1 : 0);

// KOTONOHA 2.0 · PH-3 — extraction en lecture seule du corpus pédagogique V1 (M2-02 ; décision 6 du 15/11/2026).
//   node extraire.mjs <index.html> <tools/data-baseline.json> <dossier de sortie>
// Aucune valeur n'est transformée : chaque élément est recopié tel quel, avec son localisateur V1.
// Les seuls identifiants existants sont repris (unités 1-210, grammaire g<u>-<n>, JMV j…, KVG par caractère).
// Les autres éléments n'ont pas d'identifiant en V1 : ils reçoivent un LOCALISATEUR de position
// (v1:<famille>:<unité>#<rang>), qui n'est pas un identifiant nouveau et ne remplace rien.
// Contrôle : les structures d'origine sont reconstruites à partir des fichiers écrits, puis leurs
// empreintes et volumes sont comparés à la référence. Tout écart fait échouer le script (code 1).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { charger } from './charger.mjs';

const [src, baselinePath, out] = process.argv.slice(2);
if (!src || !baselinePath || !out) throw new Error('usage : node extraire.mjs <index.html> <data-baseline.json> <sortie>');
if (existsSync(out) && readdirSync(out).length) throw new Error(`dossier de sortie non vide : ${out}`);
mkdirSync(out, { recursive: true });
const sha = (s) => createHash('sha256').update(s).digest('hex');
const d = charger(src);
const base = JSON.parse(readFileSync(baselinePath, 'utf8'));

// Rattachement d'une unité à son niveau et à son module (tables V1 SYL et MODULES, lues telles quelles).
const moduleOf = (n) => d.MODULES.findIndex(([a, b]) => n >= a && n <= b);
const fam = { unites: [], grammaire: [], exemples: [], vocabulaire: [], kanji: [], quiz: [], lectures: [], ecoutes: [], ordonner: [] };
const SPLIT = ['grammar', 'vocab', 'kanji', 'quiz', 'reading', 'listen'];
for (const k of Object.keys(d.UNITS)) {
  const u = d.UNITS[k], n = Number(k), loc = `v1:unite:${k}`;
  const rest = {}; for (const f of Object.keys(u)) if (!SPLIT.includes(f)) rest[f] = u[f];
  fam.unites.push({ loc, unite: k, niveau: d.SYL[k]?.lv ?? null, module: moduleOf(n), syl: d.SYL[k] ?? null, ordreChamps: Object.keys(u), champs: rest });
  (u.grammar || []).forEach((g, i) => {
    const { ex, ...head } = g;
    fam.grammaire.push({ loc: `v1:grammaire:${g.id}`, unite: k, rang: i, ...head, nbExemples: ex.length });
    ex.forEach((e, j) => fam.exemples.push({ loc: `v1:exemple:${g.id}#${j}`, unite: k, grammaire: g.id, rang: j, valeur: e }));
  });
  (u.vocab || []).forEach((v, i) => fam.vocabulaire.push({ loc: `v1:vocab:${k}#${i}`, unite: k, rang: i, valeur: v }));
  (u.kanji || []).forEach((v, i) => fam.kanji.push({ loc: `v1:kanji:${k}#${i}`, unite: k, rang: i, valeur: v }));
  (u.quiz || []).forEach((v, i) => fam.quiz.push({ loc: `v1:quiz:${k}#${i}`, unite: k, rang: i, valeur: v }));
  if ('reading' in u) fam.lectures.push({ loc: `v1:lecture:${k}`, unite: k, valeur: u.reading });
  if ('listen' in u) fam.ecoutes.push({ loc: `v1:ecoute:${k}`, unite: k, valeur: u.listen });
}
// SORT : un exercice par exemple de grammaire, dans le même ordre ; `null` = pas d'exercice (valeur V1 conservée).
const exemplesParUnite = {}; for (const e of fam.exemples) (exemplesParUnite[e.unite] ||= []).push(e.loc);
const anomalies = [];
for (const k of Object.keys(d.SORT)) {
  const ex = exemplesParUnite[k] || [];
  if (ex.length !== d.SORT[k].length) anomalies.push(`SORT ${k} : ${d.SORT[k].length} entrées pour ${ex.length} exemples`);
  d.SORT[k].forEach((v, i) => fam.ordonner.push({ loc: `v1:ordonner:${k}#${i}`, unite: k, rang: i, exemple: ex[i] ?? null, valeur: v }));
}

const write = (name, data) => { const s = JSON.stringify(data, null, 1) + '\n'; writeFileSync(join(out, name), s); return { fichier: name, octets: Buffer.byteLength(s), sha256: sha(s) }; };
const files = [];
for (const [k, v] of Object.entries(fam)) files.push(write(`v1-${k}.json`, v));
files.push(write('v1-tables.json', { LEVELS: d.LEVELS, PHASES: d.PHASES, MODULES: d.MODULES, N4: d.N4, N3: d.N3, N2: d.N2, SYL: d.SYL, ANKI: d.ANKI, KDECK: d.KDECK, GLOSES: d.GLOSES }));
files.push(write('v1-jmv.json', { licence: 'CC BY-SA 4.0 — JMdict, Electronic Dictionary Research and Development Group (EDRDG). Données reprises sans modification.', valeur: d.JMV }));
files.push(write('v1-kvg.json', { licence: 'CC BY-SA 3.0 — KanjiVG, Ulrich Apel. Tracés repris sans modification.', valeur: d.KVG }));
files.push(write('v1-ankid.json', d.ANKID));

// ---- Contrôle aller-retour : reconstruction depuis les fichiers écrits, jamais depuis la mémoire ----
const R = (name) => JSON.parse(readFileSync(join(out, name), 'utf8'));
const U = {}, by = (rows) => { const m = {}; for (const r of rows) (m[r.unite] ||= []).push(r); for (const k in m) m[k].sort((a, b) => a.rang - b.rang); return m; };
const g = by(R('v1-grammaire.json')), ex = {}, voc = by(R('v1-vocabulaire.json')), kan = by(R('v1-kanji.json')), qz = by(R('v1-quiz.json'));
for (const e of R('v1-exemples.json')) (ex[e.grammaire] ||= [])[e.rang] = e.valeur;
const lec = Object.fromEntries(R('v1-lectures.json').map((r) => [r.unite, r.valeur])), eco = Object.fromEntries(R('v1-ecoutes.json').map((r) => [r.unite, r.valeur]));
for (const r of R('v1-unites.json')) {
  const u = {};
  for (const f of r.ordreChamps) {
    if (f === 'grammar') u.grammar = (g[r.unite] || []).map(({ loc, unite, rang, nbExemples, ...h }) => ({ ...h, ex: ex[h.id] || [] }));
    else if (f === 'vocab') u.vocab = (voc[r.unite] || []).map((x) => x.valeur);
    else if (f === 'kanji') u.kanji = (kan[r.unite] || []).map((x) => x.valeur);
    else if (f === 'quiz') u.quiz = (qz[r.unite] || []).map((x) => x.valeur);
    else if (f === 'reading') u.reading = lec[r.unite];
    else if (f === 'listen') u.listen = eco[r.unite];
    else u[f] = r.champs[f];
  }
  U[r.unite] = u;
}
const SORT = {}; for (const r of R('v1-ordonner.json')) (SORT[r.unite] ||= [])[r.rang] = r.valeur;
const T = R('v1-tables.json'), JMV = R('v1-jmv.json').valeur, KVG = R('v1-kvg.json').valeur, ANKID = R('v1-ankid.json');
const rebuilt = { ...T, UNITS: U, SORT, JMV, KVG, ANKID };
const empreintes = {};
for (const k of Object.keys(base.empreintes)) if (k !== 'jmvIdentifiants') empreintes[k] = sha(JSON.stringify(rebuilt[k]));
empreintes.jmvIdentifiants = sha(JSON.stringify(JMV.notes.map((n) => n[0]).sort()));
const units = Object.values(U), arr = (x) => (Array.isArray(x) ? x.length : 0), count = (f) => units.reduce((n, u) => n + f(u), 0);
const volumes = {
  unites: units.length, pointsDeGrammaire: count((u) => arr(u.grammar)),
  exemplesDeGrammaire: count((u) => (u.grammar || []).reduce((n, x) => n + arr(x.ex), 0)),
  vocabulaireDesUnites: count((u) => arr(u.vocab)), kanjiDesUnites: count((u) => arr(u.kanji)),
  exercicesSort: Object.values(SORT).reduce((n, v) => n + arr(v), 0), modules: T.MODULES.length,
  jmvNotes: arr(JMV.notes), jmvListes: arr(JMV.lists), kanjiVG: Object.keys(KVG).length,
  ankiPaquets: arr(ANKID.decks), ankiNotes: (ANKID.decks || []).reduce((n, x) => n + arr(x.notes), 0),
  jmvIdentifiantsUniques: new Set(JMV.notes.map((n) => n[0])).size,
};
const ecarts = [];
for (const k of Object.keys(base.volumes)) if (base.volumes[k] !== volumes[k]) ecarts.push(`volume ${k} : ${base.volumes[k]} → ${volumes[k]}`);
for (const k of Object.keys(base.empreintes)) if (base.empreintes[k] !== empreintes[k]) ecarts.push(`empreinte ${k} : ${base.empreintes[k]} → ${empreintes[k]}`);

// ---- Observations (constats, aucune correction) ----
const locs = Object.values(fam).flatMap((rows) => rows.map((r) => r.loc));
const dupLoc = locs.length - new Set(locs).size;
const repeated = (rows, key) => { const m = new Map(); for (const r of rows) { const v = key(r); m.set(v, (m.get(v) || 0) + 1); } return [...m.values()].filter((n) => n > 1).length; };
const observations = {
  unitesAvecGrammaire: fam.unites.filter((u) => u.ordreChamps.includes('grammar')).length,
  unitesSansGrammaire: fam.unites.filter((u) => !u.ordreChamps.includes('grammar')).map((u) => u.unite),
  unitesParNiveau: fam.unites.reduce((m, u) => ((m[u.niveau] = (m[u.niveau] || 0) + 1), m), {}),
  exercicesOrdonnerNuls: fam.ordonner.filter((r) => r.valeur === null).length,
  motsPresentsDansPlusieursUnites: repeated(fam.vocabulaire, (r) => `${r.valeur[0]}|${r.valeur[1]}`),
  kanjiPresentsDansPlusieursUnites: repeated(fam.kanji, (r) => r.valeur[0]),
  localisateursEnDouble: dupLoc,
  identifiantsGrammaireUniques: new Set(fam.grammaire.map((r) => r.loc)).size === fam.grammaire.length,
  anomalies,
};
const rapport = { source: src, sourceSha256: sha(readFileSync(src)), reference: { fichier: baselinePath, date: base.date }, fichiers: files, volumes, ecarts, observations, statut: ecarts.length || anomalies.length || dupLoc ? 'ÉCART' : 'conforme' };
writeFileSync(join(out, 'RAPPORT-EXTRACTION.json'), JSON.stringify(rapport, null, 1) + '\n');
console.log(JSON.stringify({ statut: rapport.statut, ecarts, volumes, observations: { ...observations, unitesSansGrammaire: observations.unitesSansGrammaire.length } }, null, 1));
process.exit(rapport.statut === 'conforme' ? 0 : 1);

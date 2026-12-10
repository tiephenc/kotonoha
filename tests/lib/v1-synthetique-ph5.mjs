// Jeux SYNTHÉTIQUES supplémentaires de PH-5 (migration V1 → V2 à blanc) : sauvegarde partielle, corrompue, marque d'ordre
// des octets, clés spéciales, identifiants bloqués présents, 11 041 identifiants Anki. Aucune donnée réelle : tout vient de
// graines fixes et du manifeste des identifiants bloqués (lu en lecture seule). Complète `v1-synthetique.mjs`, sans le modifier.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { genererExportV1, texteExport, BASE, DAY } from './v1-synthetique.mjs';
import { chargerBloques } from '../../src/core/bloques.js';

const TSV = fileURLToPath(new URL('../../donnees/identifiants-bloques-1890.tsv', import.meta.url));
/** Manifeste des 1 890 identifiants bloqués (vérifié par son empreinte : tout écart est fatal). @returns {Promise<ReadonlySet<string>>} */
export async function bloquesDeTest() { return chargerBloques(readFileSync(TSV, 'utf8')); }

const kjId = (g) => `g${[...String(g)].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')}`;
const sm2 = (i) => ({ e: 2.5, i: 6, r: 2, d: BASE + (i % 7) * DAY, seen: 1 });

export const NB_GUID_ANKI = 11041;

/** Texte d'un export à partir de l'objet ; les cas « corrompus » renvoient directement un texte. */
export const CAS_PH5 = {
  /** Sauvegarde PARTIELLE : seulement `v`, `units` et `srs` (pas de Core, de mots, d'erreurs, de journal, d'objectifs). */
  partielle: () => { const e = genererExportV1({ graine: 31, unites: 8, cartes: 20, core: 0, anki: 3, kanjis: 2, mots: 0, journal: 0, erreurs: 0 }); const S = e.state; e.state = { v: S.v, units: S.units, srs: S.srs }; delete e.plus; return texteExport(e); },
  /** Même export précédé d'une marque d'ordre des octets (U+FEFF), comme après un enregistrement par un éditeur Windows. */
  bom: () => `﻿${texteExport(genererExportV1({ graine: 32, unites: 6, cartes: 12, core: 4, anki: 2, kanjis: 1, mots: 1, journal: 5, erreurs: 2 }))}`,
  /** Clés qui piègent les tables ordinaires : `__proto__`, `toString`, `constructor`, clé vide. */
  clesSpeciales: () => {
    const e = genererExportV1({ graine: 33, unites: 4, cartes: 6, core: 2, anki: 1, kanjis: 1, mots: 1, journal: 2, erreurs: 1 });
    const S = e.state;
    for (const k of ['toString', 'constructor', 'hasOwnProperty', '']) { S.srs[k] = sm2(1); S.units[k] = { done: { grammaire: true } }; S.core.c[k] = { s: 2, due: BASE + DAY, st: 5, iv: 5, r: 2, lr: BASE - DAY }; }
    // `__proto__` doit être une clé propre : JSON.parse la crée telle quelle, JSON.stringify l'écrit telle quelle.
    return texteExport(e).replace('"srs": {', '"srs": {\n  "__proto__": {"e": 2.5, "i": 6, "r": 2, "d": 1790000000000},').replace('"units": {', '"units": {\n  "__proto__": {"done": {"test": true}},');
  },
  /** Identifiants bloqués présents à cinq endroits (clés d'unités, clés de cartes, énoncés d'erreurs, signalements, carnet). @param {ReadonlySet<string>} bloques */
  identifiantsBloques: (bloques) => {
    const ids = [...bloques].sort(), pris = (n, d) => ids.slice(d, d + n * 70).filter((_, i) => i % 70 === 0);
    const e = genererExportV1({ graine: 34, unites: 6, cartes: 10, core: 3, anki: 2, kanjis: 1, mots: 1, journal: 4, erreurs: 2 }), S = e.state;
    const [u, c, q, r, n] = [pris(5, 0), pris(5, 1), pris(5, 2), pris(5, 3), pris(5, 4)];
    for (const id of u) S.units[id] = { done: { grammaire: true } };
    for (const id of c) S.srs[id] = sm2(2);
    q.forEach((id, i) => { S.err[`bloque${i}|u1`] = { q: id, o: ['a', 'b'], a: 0, w: 1, u: 1, sk: 'grammaire', lead: 'x', n: 1, t: BASE - DAY }; });
    S.reports = r.map((id) => ({ id, t: 'signalement', d: BASE }));
    e.plus.carnet = n.map((id, i) => ({ id: `n${i}`, t: id, d: BASE }));
    return { texte: texteExport(e), poses: [...u, ...c, ...q, ...r, ...n] };
  },
  /** 11 041 identifiants Anki distincts : 7 041 nid et 2 000 GUID de kanji dans `srs`, 2 000 nid dans `core.c`. */
  guidAnki: () => {
    const e = genererExportV1({ graine: 35, unites: 10, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 }), S = e.state;
    for (let i = 1; i <= 7041; i++) S.srs[`@${1342000000 + i * 7919}`] = sm2(i);
    for (let i = 1; i <= 2000; i++) S.srs[kjId(`guid-ph5-${i}`)] = sm2(i);
    for (let i = 1; i <= 2000; i++) S.core.c[String(1600000000 + i * 104729)] = { s: 2, due: BASE + (i % 30) * DAY, st: 4 + (i % 9), iv: 4 + (i % 9), r: 2, lr: BASE - DAY };
    return texteExport(e);
  },
  /** Fichier tronqué en plein milieu (copie interrompue). */
  tronquee: () => texteExport(genererExportV1({ graine: 36 })).slice(0, 5000),
  /** JSON valide, bonnes clés de premier niveau, mais `srs` est un tableau. */
  srsTableau: () => { const e = genererExportV1({ graine: 37, unites: 3, cartes: 3, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 }); e.state.srs = [1, 2, 3]; return texteExport(e); },
  /** Structure imbriquée sur 5 000 niveaux (corruption ou fichier hostile). */
  tropProfond: () => `{"app":"kotonoha","format":2,"state":{"v":6,"units":{},"srs":{},"x":${'['.repeat(5000)}${']'.repeat(5000)}}}`,
  /** Éléments de formes diverses (null, texte, tableau) à la place des objets attendus. */
  elementsMalFormes: () => { const e = genererExportV1({ graine: 38, unites: 4, cartes: 4, core: 2, anki: 2, kanjis: 1, mots: 0, journal: 2, erreurs: 1 }), S = e.state; for (const k of Object.keys(S.srs).slice(0, 3)) S.srs[k] = [null, 'x', 5][Object.keys(S.srs).indexOf(k) % 3]; for (const k of Object.keys(S.units).slice(0, 2)) S.units[k] = null; for (const k of Object.keys(S.core.c)) S.core.c[k] = 'x'; S.log = 'pas un tableau'; return texteExport(e); },
};

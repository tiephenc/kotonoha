// Générateur d'exports V1 SYNTHÉTIQUES, fidèles au format établi par lecture de index.html (voir v2/MIGRATION-V1.md §1) :
//   export = { app: 'kotonoha', format: 2, exported: <ISO>, state: S, plus: <textes> }   (l. 10552)
//   S = { v: 6, units, srs, furi, err, reports, rate, updated, g, rh, decks, core, prof, log, exh, mots, x, … }
// Aucune donnée réelle : tout vient d'une graine. Même graine, même export, octet pour octet.

export const BASE = Date.UTC(2026, 10, 1);         // 2026-11-01 00:00 UTC (« aujourd'hui » synthétique)
export const DAY = 864e5;
/** Sections standard d'une unité (STD_SECS, l. 9250). */
export const SECTIONS = ['grammaire', 'entrainement', 'vocabulaire', 'kanji', 'lecture', 'ecoute', 'test'];

/** PRNG mulberry32, déterministe. @param {number} a */
export function prng(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const kjId = (g) => `g${[...String(g)].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')}`;  // l. 11471

/**
 * État V1 `S` synthétique, version 6.
 * @param {{graine?: number, unites?: number, cartes?: number, core?: number, mots?: number, journal?: number, erreurs?: number, kanjis?: number, anki?: number}} [o]
 */
export function genererEtatV1({ graine = 1, unites = 12, cartes = 40, core = 20, mots = 4, journal = 30, erreurs = 5, kanjis = 3, anki = 4 } = {}) {
  const r = prng(graine), pick = (a) => a[Math.floor(r() * a.length)], int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const S = { v: 6, units: {}, srs: {}, furi: pick(['auto', 'tout', 'aucun']), err: {}, reports: [], rate: 0.92, updated: BASE - int(0, 5) * DAY, theme: pick(['auto', 'nuit', 'jour']), hes: true };
  for (let n = 1; n <= unites; n++) {
    const done = {}; for (const s of SECTIONS) if (r() < 0.6) done[s] = true;
    const u = { done, best: done.test ? int(40, 100) : null, sc: Object.fromEntries(Object.keys(done).map((k) => [k, int(50, 100)])) };
    if (done.test) u.at = BASE - int(1, 60) * DAY + int(0, 80000) * 1000;
    S.units[String(n)] = u;
  }
  // cartes SM-2 : `grade` (l. 9924) → { e, i, r, d, l, seen, hz, t } ; d = minuit local de l'échéance
  const sm2 = (vue) => {
    if (!vue) return { e: 2.5, i: 0, r: 0, d: BASE };
    const rr = int(0, 8), ii = rr === 0 ? 1 : rr === 1 ? 1 : rr === 2 ? 6 : int(7, 120);
    return { e: Math.round((1.3 + r() * 1.7) * 100) / 100, i: ii, r: rr, d: BASE + (rr === 0 ? 0 : ii - int(0, ii)) * DAY, l: int(0, 3), seen: 1, hz: int(0, 4), t: Math.round(r() * 80) / 10 };
  };
  for (let i = 1; i <= cartes; i++) { const u = 1 + (i % unites), p = pick(['v', 'g', 'k']); S.srs[`${p}${u}-${i}`] = sm2(r() < 0.7); }
  for (let i = 1; i <= anki; i++) S.srs[`@${1342697000 + i * 7919}`] = sm2(r() < 0.8);
  for (let i = 1; i <= kanjis; i++) S.srs[kjId(`guid-${graine}-${i}`)] = sm2(r() < 0.8);
  S.mots = {};
  for (let i = 1; i <= mots; i++) { const w = pick(['食べる', '飲む', '見る', '行く', '来る', '書く', '読む', '話す']) + (i > 8 ? i : ''); S.mots[`m:${w}`] = { w, r: 'よみ', g: 'sens', src: 'Paquet synthétique' }; S.srs[`m:${w}`] = sm2(true); }
  // vocabulaire FSRS du Core : clé = nid Anki en chaîne (coreIdx, l. 10614) ; état tel que `coreAnswer` le laisse (l. 10688)
  S.core = { c: {}, sess: [], days: {}, set: { nd: 10, ord: 'core', auto: 1, furi: 1, romaji: 1, n: 20, dir: 'fj', write: 1 }, nd: { d: '', n: 0 }, cur: null };
  for (let i = 1; i <= core; i++) {
    const st = pick([0, 1, 2, 2, 2, 3]), iv = st === 2 ? int(1, 200) : 0, lr = BASE - int(0, 90) * DAY;
    S.core.c[String(1500000000 + i * 104729)] = st === 0 ? { s: 0, ok: 0, ko: 0, h: '' } : { s: st, due: lr + iv * DAY, st: Math.round((0.5 + r() * 30) * 1000) / 1000, df: Math.round((1 + r() * 9) * 1000) / 1000, iv, r: int(1, 12), l: int(0, 3), lr, ok: int(0, 20), ko: int(0, 6), h: '1101', la: lr, fl: lr - 30 * DAY, lg: st === 3 ? 1 : 3 };
  }
  S.g = { xp: int(0, 5000), days: { '2026-10-31': { x: 40, r: 10, s: 1, c: 5, f: 0 } }, goal: 40, jok: 1, frz: [], badges: { exam: 1 }, rv: int(0, 900), jk7: 0 };
  S.rh = { '2026-10-31': 12 }; S.decks = { N4: 1 }; S.prof = { sess: '2027-07', start: 'N4', ok: 1 };
  S.log = Array.from({ length: journal }, (_, i) => [Math.floor((BASE - (journal - i) * 3600e3) / 1000), 1 + (i % unites), pick(['g', 'v', 'k', 'l', 'e']), r() < 0.7 ? 1 : 0, 'début énoncé']);
  for (let i = 1; i <= erreurs; i++) S.err[`e${i}|u${1 + (i % unites)}`] = { q: `question ${i}`, o: ['a', 'b'], a: 0, w: 1, u: 1 + (i % unites), sk: 'grammaire', lead: 'x', n: int(1, 5), t: BASE - i * DAY };
  S.exh = [{ lv: 'N4', total: 120, secs: [40, 40, 40], at: BASE - 20 * DAY, long: false, strict: false }];
  S.x = { plan: { min: 45, days: [1, 2, 3, 4, 5] }, t: { '2026-10-31': [12, 3] }, pauses: [], cal: {} };
  return S;
}

/** Export V1 complet (enveloppe de « Exporter ma progression »). @param {Parameters<typeof genererEtatV1>[0]} [o] */
export function genererExportV1(o = {}) {
  return {
    app: 'kotonoha', format: 2, exported: new Date(BASE + 3600e3).toISOString(), state: genererEtatV1(o),
    plus: { carnet: [{ id: 'abc123', t: 'texte du carnet', d: BASE }, { id: 'def456', t: 'autre entrée', d: BASE }], redaction: 'Une rédaction synthétique.' },
  };
}
/** Texte exact du fichier, comme la V1 l'écrit (`JSON.stringify(…, null, 1)`, l. 10552). */
export const texteExport = (o) => JSON.stringify(o, null, 1);

/**
 * Catalogue de correspondance synthétique : unités 1..N, et une cible `kc:` pour chaque carte d'unité, chaque nid
 * et chaque kanji importé SAUF ceux dont l'identifiant figure dans `sans`. Le catalogue réel n'existe pas encore.
 * @param {any} etat état V1 @param {{sans?: string[], unites?: number}} [o]
 */
export function catalogueDe(etat, { sans = [], unites = 210 } = {}) {
  const cat = { unites: Array.from({ length: unites }, (_, i) => String(i + 1)), cartes: {}, ankid: {}, kanjiImportes: {}, jmdict: {} };
  const ids = [...Object.keys(etat.srs || {}), ...Object.keys(etat.core?.c || {}).map((n) => `@${n}`)];
  for (const id of ids) {
    if (sans.includes(id)) continue;
    if (/^[vgk]\d+-\d+$/.test(id)) cat.cartes[id] = `kc:${id[0] === 'v' ? 'mot' : id[0] === 'k' ? 'kanji' : 'gram'}:${id}`;
    else if (/^@\d+$/.test(id)) cat.ankid[id] = `anki:l1-n${id.slice(1)}`;
    else if (/^g(?:[0-9a-f]{2})+$/.test(id)) cat.kanjiImportes[id] = `kc:kanji:${id}`;
  }
  return cat;
}

/** Cas limites. Chaque fonction renvoie un EXPORT (objet) ; `texte` éventuel pour les fichiers qui ne sont pas du JSON valide. */
export const CAS = {
  /** Export vide : un état V1 neuf. */
  vide: () => ({ app: 'kotonoha', format: 2, exported: new Date(BASE).toISOString(), state: { v: 6, units: {}, srs: {}, furi: 'auto', err: {}, reports: [], rate: 0.92, updated: 0, g: { xp: 0, days: {}, goal: 40, jok: 0, frz: [], badges: {}, rv: 0, jk7: 0 }, rh: {}, decks: {}, core: { c: {}, sess: [], days: {}, set: {}, nd: { d: '', n: 0 }, cur: null } } }),
  /** Champs inconnus (V1 plus riche, ou ajoutés à la main) à tous les niveaux. */
  champsInconnus: () => { const e = genererExportV1({ graine: 2 }); e.state.futur = { a: 1 }; e.state.units['1'].inconnu = 'x'; e.state.srs[Object.keys(e.state.srs)[0]].zzz = 5; e.etiquette = 'x'; return e; },
  /** Version ancienne : 1, 2 ou 3, avec les identifiants d'avant les renommages de `migrate`, `mig3`, `mig4` (l. 9153-9171). */
  versionAncienne: (v = 1) => {
    const e = genererExportV1({ graine: 3, unites: 14, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0 });
    const S = e.state; S.v = v; S.units = { '1': { done: { test: true }, best: 80, at: BASE - DAY }, '2': { done: { grammaire: true } } };
    if (v === 1) { S.units['11'] = { done: { test: true }, best: 60, at: BASE - 2 * DAY }; S.units['23'] = { done: { test: true } }; S.srs = { 'v1-1': { e: 2.5, i: 6, r: 2, d: BASE + 6 * DAY, seen: 1 }, 'g11-2': { e: 2.3, i: 1, r: 1, d: BASE + DAY, seen: 1 }, 'v23-5': { e: 2.5, i: 10, r: 3, d: BASE + 10 * DAY, seen: 1 } }; }
    if (v === 2) { S.units['n3-cause'] = { done: { test: true }, best: 70, at: BASE - 3 * DAY }; S.units['n2-concession'] = { done: { grammaire: true } }; S.srs = { 'vn3-cause-4': { e: 2.5, i: 8, r: 3, d: BASE + 8 * DAY, seen: 1 } }; }
    if (v === 3) { S.units['n2-concession'] = { done: { grammaire: true } }; S.srs = { 'gn2-concession-1': { e: 2.5, i: 4, r: 2, d: BASE + 4 * DAY, seen: 1 } }; }
    return e;
  },
  /** Valeurs hors bornes et mal typées (chaînes, négatifs, immenses, vides). */
  horsBornes: () => {
    const e = genererExportV1({ graine: 4, unites: 6, cartes: 4, core: 3, anki: 0, kanjis: 0, mots: 0, journal: 0 });
    const k = Object.keys(e.state.srs);
    e.state.srs[k[0]] = { e: '2.5', i: '6', r: '3', d: String(BASE), seen: '1' };               // chaînes (normNum les convertit)
    e.state.srs[k[1]] = { e: -4, i: -1, r: 1e9, d: 9e15, seen: 1, l: 7e7 };                         // hors bornes
    e.state.srs[k[2]] = { e: 'abc', i: null, r: 2, d: BASE + DAY, seen: 1 };                        // non numérique
    e.state.srs[k[3]] = 'pas un objet';
    e.state.units['1'].at = 'hier'; e.state.units['2'].at = 9e15; e.state.units['3'] = 5;
    const c = Object.keys(e.state.core.c); e.state.core.c[c[0]] = { s: 9, due: 1 }; e.state.core.c[c[1]] = { s: 2, due: BASE, st: -3, df: 99, iv: 1e7, r: 4, lr: -5, ok: 1, ko: 0 };
    e.state.rate = 7; e.state.furi = 'Auto Ménage !'; e.state.log = [[0, 1, 'g', 1, 'x'], [BASE / 1000, 1, 'g', 3, 'x'], 'ligne', [BASE / 1000, 1, 'GRAMMAIRE', 1, 'x']];
    return e;
  },
  /** Doublons : lignes de journal identiques, deux clés qui se rencontrent après renommage (v1), et deux mots proches. */
  doublons: () => {
    const e = CAS.versionAncienne(1);
    e.state.units['n3-cause'] = { done: { test: true }, best: 10 };               // « 11 » devient n3-cause puis 63 ; n3-cause devient 63 : collision
    e.state.log = [[1793000000, 2, 'g', 1, 'a'], [1793000000, 2, 'g', 1, 'b'], [1793000000, 2, 'g', 1, 'c'], [1793000100, 2, 'v', 0, 'd']];
    e.state.mots = { 'm:見る': { w: '見る', r: 'みる', g: 'voir', src: 'x' }, 'm:見る ': { w: '見る ', r: 'みる', g: 'voir', src: 'x' } };
    e.state.srs['m:見る'] = { e: 2.5, i: 3, r: 2, d: BASE + 3 * DAY, seen: 1 }; e.state.srs['m:見る '] = { e: 2.5, i: 3, r: 2, d: BASE + 3 * DAY, seen: 1 };
    return e;
  },
  /** Unités et cartes sans équivalent dans le catalogue (« unité inexistante ») : 999, 0, et une famille inconnue. */
  uniteInexistante: () => {
    const e = genererExportV1({ graine: 5, unites: 4, cartes: 6, core: 0, anki: 1, kanjis: 1, mots: 1, journal: 5 });
    e.state.units['999'] = { done: { test: true }, best: 90, at: BASE - DAY }; e.state.units['0'] = { done: {} };
    e.state.srs['v999-1'] = { e: 2.5, i: 5, r: 2, d: BASE + 5 * DAY, seen: 1 }; e.state.srs['zz9'] = { e: 2.5, i: 5, r: 2, d: BASE + 5 * DAY, seen: 1 };
    e.state.log.push([1793000000, 999, 'g', 1, 'x']);
    return e;
  },
  /** « Cartes suspendues » : la V1 n'a PAS de suspension (aucune occurrence dans index.html) ; on simule ce qu'un export modifié contiendrait : champ inconnu `susp`, cartes non commencées à échéance lointaine. */
  cartesSuspendues: () => {
    const e = genererExportV1({ graine: 6, unites: 4, cartes: 8, core: 4, anki: 0, kanjis: 0, mots: 0, journal: 0 });
    for (const k of Object.keys(e.state.srs).slice(0, 3)) e.state.srs[k] = { e: 2.5, i: 0, r: 0, d: BASE + 3650 * DAY, susp: 1 };
    for (const k of Object.keys(e.state.srs).slice(3, 5)) e.state.srs[k] = { ...e.state.srs[k], susp: 1 };
    return e;
  },
  /** Version future : refusée sans rien perdre. */
  versionFuture: () => { const e = genererExportV1({ graine: 7 }); e.state.v = 7; return e; },
  /** Fichier qui n'est pas une sauvegarde Kotonoha. */
  nonKotonoha: () => ({ app: 'autre', state: { x: 1 } }),
  /** Même carte Anki dans `srs` (SM-2, « @nid ») ET dans `core.c` (FSRS V1, « nid ») : une seule source doit être convertie. Trois paires : FSRS plus récent, SM-2 plus récent, sans dates (prudence). */
  doublonCoreSrs: () => {
    const e = genererExportV1({ graine: 9, unites: 3, cartes: 3, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 });
    const A = '1342700001', B = '1342700002', C = '1342700003';
    e.state.srs['@' + A] = { e: 2.5, i: 30, r: 5, d: BASE - 10 * DAY + 30 * DAY, seen: 1 };                 // dernière révision estimée : BASE - 10 j
    e.state.core.c[A] = { s: 2, due: BASE + 5 * DAY, st: 12, df: 5, iv: 12, r: 4, l: 0, lr: BASE - 2 * DAY, ok: 4, ko: 0, h: '1111', la: BASE - 2 * DAY };   // plus récent : BASE - 2 j
    e.state.srs['@' + B] = { e: 2.5, i: 8, r: 3, d: BASE - 1 * DAY + 8 * DAY, seen: 1 };                    // BASE - 1 j
    e.state.core.c[B] = { s: 2, due: BASE, st: 40, df: 3, iv: 40, r: 9, l: 0, lr: BASE - 20 * DAY, ok: 9, ko: 0, h: '1', la: BASE - 20 * DAY };
    e.state.srs['@' + C] = { e: 2.5, i: 20, r: 4, d: 0, seen: 1 };                                           // sans date
    e.state.core.c[C] = { s: 2, st: 9, df: 4, iv: 9, r: 3, l: 0, ok: 3, ko: 0, h: '1' };                    // sans date
    // D : dates à moins d'une heure d'écart, états différents : le plus prudent (stabilité produite la plus basse) doit être retenu (ici `core.c`)
    const D = '1342700004';
    e.state.srs['@' + D] = { e: 2.5, i: 20, r: 4, d: BASE + 20 * DAY, seen: 1 };
    e.state.core.c[D] = { s: 2, due: BASE + 7 * DAY, st: 7, df: 4, iv: 7, r: 2, l: 0, lr: BASE + 1800e3, ok: 2, ko: 0, h: '1', la: BASE + 1800e3 };
    return e;
  },
  /** Dates futures ou nulles, intervalles négatifs ou infinis, répétitions démesurées, cartes jamais vues, champs inconnus sur carte. Les sentinelles `"__INF__"` sont à remplacer par `1e999` dans le texte (JSON.parse → Infinity). */
  etatsLimites: () => {
    const e = genererExportV1({ graine: 10, unites: 3, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 });
    const S = e.state; S.srs = {}; S.core.c = {};
    S.srs['v1-1'] = { e: 2.5, i: 20, r: 4, d: BASE + 3000 * DAY, seen: 1 };                // échéance dans 3 000 jours : dernière révision estimée dans le futur
    S.srs['v1-2'] = { e: 2.5, i: 20, r: 4, d: 0, seen: 1 };                                 // échéance nulle
    S.srs['v1-3'] = { e: 2.5, i: -5, r: 4, d: BASE + DAY, seen: 1 };                        // intervalle négatif
    S.srs['v1-4'] = { e: 2.5, i: '__INF__', r: 4, d: BASE + DAY, seen: 1 };                 // intervalle infini
    S.srs['v1-5'] = { e: 2.5, i: 20, r: 1e9, d: BASE + 20 * DAY, seen: 1 };                 // répétitions démesurées
    S.srs['v1-6'] = { e: 2.5, i: 0, r: 0, d: BASE };                                        // jamais vue
    S.srs['v1-7'] = { e: 2.5, i: 20, r: 4, d: 'NaN', seen: 1, zzz: 'inconnu', hz: 2 };      // échéance illisible, champ inconnu
    S.srs['v1-8'] = { e: 2.5, i: 1, r: 0, d: BASE + 900 * DAY, seen: 1 };                   // échec, échéance future
    S.core.c['1500000001'] = { s: 2, due: BASE + 9e3 * DAY, st: 30, df: 4, iv: 30, r: 6, l: 0, lr: BASE + 4000 * DAY, ok: 6, ko: 0, h: '1' };     // lr futur
    S.core.c['1500000002'] = { s: 2, st: '__INF__', df: 4, iv: 30, r: 6, lr: BASE - DAY };  // stabilité infinie
    S.core.c['1500000003'] = { s: 2, st: -7, df: 4, iv: -1, r: 6, lr: BASE - DAY };         // stabilité et intervalle négatifs
    S.core.c['1500000004'] = { s: 1, st: 2, df: 4, iv: 1, r: 1, lr: 0, la: 0 };             // apprentissage sans date
    S.core.c['1500000005'] = { s: 0 };                                                      // jamais vue
    S.core.c['1500000006'] = { s: 2, st: 25, df: 4, iv: 25, r: 8, lr: BASE - 3 * DAY, extra: { a: 1 }, nouveau: 'x' };   // champs inconnus
    return e;
  },
  /**
   * Très grosse base synthétique (PH-5, rapport à blanc) : 210 unités, 30 000 cartes SM-2, 10 000 cartes Core,
   * 8 000 cartes Anki, 2 000 kanji importés, 500 mots, 50 000 lignes de journal. Une graine, un export, octet pour octet.
   */
  grosseBase: () => genererExportV1({ graine: 20, unites: 210, cartes: 30000, core: 10000, anki: 8000, kanjis: 2000, mots: 500, journal: 50000, erreurs: 500 }),
  /**
   * Grille SM-2 extrême : facilité, intervalle, répétitions et échéance pris à leurs valeurs limites (nulle, minimale,
   * usuelle, démesurée, hors plage), 4 × 5 × 5 × 4 = 400 cartes. Rien ne doit produire d'opération invalide.
   */
  sm2Extremes: () => {
    const e = genererExportV1({ graine: 21, unites: 3, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 });
    e.state.srs = {}; let n = 0;
    for (const ease of [0, 1.3, 2.5, 1000]) for (const iv of [0, 1, 6, 365, 1e5]) for (const rep of [0, 1, 2, 3, 50]) for (const d of [0, BASE - 400 * DAY, BASE, BASE + 10000 * DAY]) {
      n++; e.state.srs[`v${1 + (n % 3)}-${n}`] = { e: ease, i: iv, r: rep, d, seen: 1, l: n % 7 };
    }
    return e;
  },
  /** Doublons massifs : 300 cartes Anki présentes à la fois dans `srs` (SM-2, « @nid ») et dans `core.c` (FSRS V1, « nid »). */
  doublonsMassifs: () => {
    const e = genererExportV1({ graine: 22, unites: 3, cartes: 0, core: 0, anki: 0, kanjis: 0, mots: 0, journal: 0, erreurs: 0 });
    for (let i = 1; i <= 300; i++) {
      const nid = String(1342800000 + i * 17);
      e.state.srs['@' + nid] = { e: 2.5, i: 5 + (i % 40), r: 2 + (i % 6), d: BASE + (i % 30) * DAY, seen: 1 };
      e.state.core.c[nid] = { s: 2, due: BASE + (i % 20) * DAY, st: 3 + (i % 50), df: 4, iv: 3 + (i % 50), r: 2 + (i % 5), l: 0, lr: BASE - (i % 60) * DAY, ok: 3, ko: 0, h: '1', la: BASE - (i % 60) * DAY };
    }
    return e;
  },
  /** Export sans enveloppe : l'état nu, que l'import V1 accepte aussi (l. 10553). */
  etatNu: () => genererExportV1({ graine: 8, unites: 5, cartes: 6, core: 3, anki: 1, kanjis: 1, mots: 1, journal: 4 }).state,
};

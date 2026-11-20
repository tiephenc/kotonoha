// Rapport de migration V1 → V2 À BLANC sur jeux SYNTHÉTIQUES (PH-5, MOD-20). Ne vaut pas migration réelle.
// Aucune donnée d'utilisateur : tous les exports viennent de `tests/lib/v1-synthetique.mjs` (graines fixes).
// Aucune base réelle : les écritures vont dans un magasin EN MÉMOIRE ; le réseau et le stockage d'un navigateur ne sont pas utilisés.
//
// Usage : node v2/tools/migration/rapport-a-blanc.mjs [--json fichier.json] [--md fichier.md]
// Sans option, le Markdown est écrit sur la sortie standard. Code de sortie 1 si un contrôle échoue.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { memoryStore } from '../../src/infra/store-memory.js';
import { openJournal } from '../../src/app/journal.js';
import { migrerV1, retourArriere, etatDuMagasin, ARCHIVE_PREFIX } from '../../src/infra/migration-v1.js';
import { verifierPlafondM3, lireExportV1 } from '../../src/core/migration-v1.js';
import { validate } from '../../src/core/ops.js';
import { genererExportV1, texteExport, catalogueDe, CAS } from '../../tests/lib/v1-synthetique.mjs';
import { CAS_PH5, bloquesDeTest, NB_GUID_ANKI } from '../../tests/lib/v1-synthetique-ph5.mjs';

/** Les 1 890 identifiants bloqués (manifeste vérifié par son empreinte, lu en lecture seule). */
export const BLOQUES = await bloquesDeTest();
const IB = CAS_PH5.identifiantsBloques(BLOQUES);

const T0 = 1_794_000_000_000;
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const ms = (x) => Math.round(x * 10) / 10;
const nf = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Jeux d'essai : [nom, description, fonction → { texte, etat? }]. Les refus attendus portent `refus`. */
export const JEUX = [
  ...[1, 2, 3, 4, 5].map((g) => [`graine-${g}`, `export courant, graine ${g} (12 unités, ~50 cartes)`, () => genererExportV1({ graine: g })]),
  ['vide', 'base vide : état V1 neuf', () => CAS.vide()],
  ['etat-nu', 'état nu sans enveloppe', () => CAS.etatNu()],
  ['champs-inconnus', 'champs inconnus à tous les niveaux', () => CAS.champsInconnus()],
  ['version-1', 'version V1 ancienne (1), renommages de `migrate`', () => CAS.versionAncienne(1)],
  ['version-2', 'version V1 ancienne (2)', () => CAS.versionAncienne(2)],
  ['version-3', 'version V1 ancienne (3)', () => CAS.versionAncienne(3)],
  ['hors-bornes', 'valeurs hors bornes et mal typées', () => CAS.horsBornes()],
  ['doublons', 'doublons : collision de renommage, lignes de journal, mots proches', () => CAS.doublons()],
  ['doublon-core-srs', 'même carte Anki dans srs et core.c (4 paires)', () => CAS.doublonCoreSrs()],
  ['doublons-massifs', '300 cartes Anki présentes dans srs ET core.c', () => CAS.doublonsMassifs()],
  ['unite-inexistante', 'unités et cartes absentes du catalogue', () => CAS.uniteInexistante()],
  ['cartes-suspendues', 'cartes « suspendues » (champ inconnu, absentes de la V1)', () => CAS.cartesSuspendues()],
  ['etats-limites', 'états limites : infini, négatif, NaN, dates futures ou nulles', () => CAS.etatsLimites(), { texte: (e) => texteExport(e).replaceAll('"__INF__"', '1e999') }],
  ['sm2-extremes', 'grille SM-2 extrême : 400 combinaisons facilité × intervalle × répétitions × échéance', () => CAS.sm2Extremes()],
  ['tres-grosse-base', 'très grosse base : 30 000 cartes SM-2, 10 000 Core, 8 000 Anki, 2 000 kanji, 50 000 lignes de journal', () => CAS.grosseBase()],
  ['sauvegarde-partielle', 'sauvegarde partielle : seulement v, units et srs', () => null, { texte: () => CAS_PH5.partielle(), niveau: 'compatible' }],
  ['marque-octets-bom', 'export précédé d’une marque d’ordre des octets (U+FEFF)', () => null, { texte: () => CAS_PH5.bom(), niveau: 'reserves' }],
  ['cles-speciales', 'clés __proto__, toString, constructor, hasOwnProperty et clé vide', () => null, { texte: () => CAS_PH5.clesSpeciales(), niveau: 'reserves' }],
  ['elements-mal-formes', 'éléments null, texte ou tableau à la place d’objets', () => null, { texte: () => CAS_PH5.elementsMalFormes(), niveau: 'reserves' }],
  ['identifiants-bloques', '25 identifiants bloqués (1 890) présents dans cinq sections de l’export', () => null, { texte: () => IB.texte, niveau: 'compatible', bloquesPoses: IB.poses }],
  ['guid-anki-11041', '11 041 identifiants Anki distincts (7 041 nid + 2 000 GUID de kanji dans srs, 2 000 nid dans core.c)', () => null, { texte: () => CAS_PH5.guidAnki(), niveau: 'compatible', identifiantsAnki: NB_GUID_ANKI }],
  ['refus-tronquee', 'fichier tronqué : refus attendu', () => null, { refus: 'illisible', texte: () => CAS_PH5.tronquee() }],
  ['refus-srs-tableau', 'srs est un tableau : refus attendu', () => null, { refus: 'non-reconnu', texte: () => CAS_PH5.srsTableau() }],
  ['refus-trop-profond', 'imbrication sur 5 000 niveaux : refus attendu', () => null, { refus: 'trop-profond', texte: () => CAS_PH5.tropProfond() }],
  ['refus-version-future', 'version V1 plus récente : refus attendu', () => CAS.versionFuture(), { refus: 'version-future' }],
  ['refus-non-kotonoha', 'fichier qui n’est pas une sauvegarde Kotonoha : refus attendu', () => CAS.nonKotonoha(), { refus: 'non-reconnu' }],
  ['refus-illisible', 'fichier qui n’est pas du JSON : refus attendu', () => null, { refus: 'illisible', texte: () => '{ ceci n’est pas du JSON' }],
];

/** Identifiants V1 présents dans l'export, tels que lus (clés d'unités, de cartes, de Core, de mots, d'erreurs) + GUID des kanji importés. */
function identifiantsV1(texte) {
  let o; try { o = JSON.parse(texte); } catch { return { ids: [], guids: [] }; }
  const S = o?.app === 'kotonoha' ? o.state : o;
  const ids = [];
  for (const k of Object.keys(S?.units ?? {})) ids.push(`unite:${k}`);
  for (const k of Object.keys(S?.srs ?? {})) ids.push(`srs:${k}`);
  for (const k of Object.keys(S?.core?.c ?? {})) ids.push(`core:@${k}`);
  for (const k of Object.keys(S?.mots ?? {})) ids.push(`mot:${k}`);
  const guids = Object.keys(S?.srs ?? {}).filter((k) => /^g(?:[0-9a-f]{2})+$/.test(k) && k.length > 3);
  return { ids, guids };
}

/** Base V2 « préexistante » (ce que l'apprenant aurait déjà fait en V2) : doit survivre intacte à la migration. */
async function baseV2() {
  let t = T0; const store = memoryStore(), j = await openJournal({ store, now: () => (t += 1000) });
  for (let i = 0; i < 6; i++) await j.record('answer', `kc:item:${i % 3}`, { ok: i % 2 === 0, ms: 900 + i });
  await j.record('pref', 'theme', { v: 'nuit' });
  await j.revise(j.newDocId(), 'Mon texte japonais : 今日は。');
  return store;
}

export async function executerJeu([nom, description, fabrique, opt = {}]) {
  const e = fabrique(), texte = opt.texte ? opt.texte(e) : texteExport(e);
  const r = { nom, description, octets: Buffer.byteLength(texte, 'utf8'), sha256: sha(texte), controles: {}, ok: true };
  const verif = (cle, vrai, detail) => { r.controles[cle] = { ok: !!vrai, ...(detail !== undefined ? { detail } : {}) }; if (!vrai) r.ok = false; };

  if (opt.refus) {
    const store = memoryStore(), avant = await etatDuMagasin(store);
    const b = await migrerV1({ entree: texte });
    const w = await migrerV1({ entree: texte, mode: 'ecriture', store, now: () => T0 });
    r.refus = { code: b.code, attendu: opt.refus };
    verif('refus-a-blanc', !b.ok && b.code === opt.refus, b.code);
    verif('refus-en-ecriture-sans-effet', !w.ok && w.code === opt.refus && JSON.stringify(await etatDuMagasin(store)) === JSON.stringify(avant), w.code);
    return r;
  }
  const json = JSON.parse(texte.replace(/^﻿/, '')), cat = catalogueDe(json.state ?? json);
  const { ids, guids } = identifiantsV1(texte.replace(/^﻿/, ''));
  r.v1 = { identifiants: ids.length, kanjiGuid: guids.length };

  const t1 = performance.now();
  const b = await migrerV1({ entree: texte, catalogue: cat, bloques: BLOQUES });
  r.dureeBlancMs = ms(performance.now() - t1);
  verif('a-blanc-reussi', b.ok, b.message);
  if (!b.ok) return r;
  const R = b.rapport, v = R.volumes;
  r.volumes = { avant: v.avant, operations: v.apres.operations, operationsParType: v.apres.operationsParType, alias: v.apres.alias, aliasRattaches: v.apres.aliasRattaches, aliasNonRattaches: v.apres.aliasNonRattaches, inventaire: v.apres.inventaire, parStatut: v.apres.parStatut, nonRattaches: R.nonRattaches.length, avertissements: R.avertissements.length };
  r.empreintes = R.empreintes;
  // Contrôle de compatibilité préalable et bilan d'intégrité (core/migration-v1-controle).
  r.compat = { niveau: b.controle.niveau, constats: [...new Set(b.controle.constats.map((c) => c.code))].sort(), stats: b.controle.stats };
  if (opt.niveau) verif('compatibilite-niveau-attendu', b.controle.niveau === opt.niveau, `${b.controle.niveau} (attendu ${opt.niveau})`);
  verif('bilan-integrite-a-blanc', b.integrite.ok, Object.entries(b.integrite.controles).filter(([, c]) => !c.ok).map(([k]) => k).join(', '));
  if (opt.bloquesPoses) {
    const trouves = new Set(b.controle.stats.bloquesPresents);
    verif('bloques-presents-detectes', opt.bloquesPoses.every((x) => trouves.has(x)) && trouves.size === opt.bloquesPoses.length, `${trouves.size}/${opt.bloquesPoses.length}`);
    const archive = (await lireExportV1(texte)).brut;
    verif('bloques-presents-dans-archive-brute', opt.bloquesPoses.every((x) => archive.includes(JSON.stringify(x).slice(1, -1)) || archive.includes(x)));
  }
  if (opt.identifiantsAnki) verif('identifiants-anki-comptes', b.controle.stats.nidAnki + b.controle.stats.guidKanji === opt.identifiantsAnki, `${b.controle.stats.nidAnki} nid + ${b.controle.stats.guidKanji} GUID`);
  verif('a-blanc-aucune-ecriture', JSON.stringify(R.ecritures) === JSON.stringify({ operations: 0, alias: 0, archive: 0, inventaire: 0 }));
  verif('inventaire-complet', v.controle.elementsAttendus === v.controle.elementsInventories, `${v.controle.elementsInventories}/${v.controle.elementsAttendus}`);
  verif('operations-valides', b.ops.every((o) => validate(o).length === 0));
  verif('plafond-M3-import', verifierPlafondM3(b.ops).ok);
  verif('rapport-reproductible', JSON.stringify((await migrerV1({ entree: texte, catalogue: cat })).rapport) === JSON.stringify(R));

  // Identifiants V1 : chacun doit se retrouver dans l'inventaire ou parmi les alias (lu ou d'origine).
  const connus = new Set();
  for (const a of b.alias) { connus.add(a.idLu); if (a.idOrigine) connus.add(a.idOrigine); }
  for (const x of b.inventaire) { connus.add(x.id); if (x.idOrigine) connus.add(x.idOrigine); }
  const perdus = ids.filter((x) => { const id = x.slice(x.indexOf(':') + 1); return !connus.has(id); });
  r.identifiants = { lus: ids.length, retrouves: ids.length - perdus.length, perdus: perdus.length, exemplesPerdus: perdus.slice(0, 5) };
  verif('aucun-identifiant-perdu', perdus.length === 0, perdus.length ? perdus.slice(0, 5).join(', ') : undefined);
  const gu = guids.filter((k) => !connus.has(k)); verif('aucun-guid-kanji-perdu', gu.length === 0, gu.length ? gu.slice(0, 5).join(', ') : undefined);
  const dup = new Set(b.alias.map((a) => a.k)); verif('alias-sans-doublon', dup.size === b.alias.length);

  // Écriture dans un magasin de test déjà garni de données V2, puis retour arrière.
  const store = await baseV2(), avant = await etatDuMagasin(store);
  const t2 = performance.now();
  const w = await migrerV1({ entree: texte, catalogue: cat, mode: 'ecriture', store, now: () => T0 + 1e6, bloques: BLOQUES });
  r.dureeEcritureMs = ms(performance.now() - t2);
  verif('ecriture-reussie', w.ok, w.message);
  if (!w.ok) return r;
  verif('bilan-integrite-apres-ecriture', w.integrite.ok, Object.entries(w.integrite.controles).filter(([, c]) => !c.ok).map(([k]) => k).join(', '));
  const apres = await etatDuMagasin(store);
  r.base = { avant: { operations: avant.n, objets: avant.nObjs, alias: avant.nAlias }, apres: { operations: apres.n, objets: apres.nObjs, alias: apres.nAlias }, ecritures: w.rapport.ecritures };
  verif('comptes-apres', apres.n === avant.n + b.ops.length && apres.nObjs === avant.nObjs && apres.nAlias === avant.nAlias + b.alias.length, `${apres.n} = ${avant.n} + ${b.ops.length}`);
  const opsApres = new Map((await store.allOps()).map((o) => [o.op, JSON.stringify(o)]));
  verif('operations-v2-preexistantes-intactes', (await store.allOps()).filter((o) => o.origin !== 'v1-import').length === avant.n);
  verif('operations-importees-presentes', b.ops.every((o) => opsApres.get(o.op) === JSON.stringify(o)));
  verif('archive-brute-identique', (await store.getMeta(`${ARCHIVE_PREFIX}${R.archive.sha256}`))?.brut === (await lireExportV1(texte)).brut);
  const w2 = await migrerV1({ entree: texte, catalogue: cat, mode: 'ecriture', store, now: () => T0 + 2e6 });
  verif('idempotence', w2.ok && JSON.stringify(w2.rapport.ecritures) === JSON.stringify({ operations: 0, alias: 0, archive: 0, inventaire: 0 }), JSON.stringify(w2.rapport?.ecritures));

  const t3 = performance.now();
  const rb = await retourArriere({ sauvegarde: w.sauvegarde, creerMagasin: async () => memoryStore(), magasinMigre: store });
  r.dureeRetourArriereMs = ms(performance.now() - t3);
  verif('retour-arriere-reussi', rb.ok, rb.message);
  if (rb.ok) {
    const apresRb = await etatDuMagasin(rb.store);
    verif('retour-arriere-etat-identique', JSON.stringify(apresRb) === JSON.stringify(avant), JSON.stringify({ n: apresRb.n, nObjs: apresRb.nObjs, nAlias: apresRb.nAlias }));
    verif('retour-arriere-sans-operation-importee', !(await rb.store.allOps()).some((o) => o.origin === 'v1-import'));
    r.retourArriere = { operations: apresRb.n, objets: apresRb.nObjs, alias: apresRb.nAlias, archivesConservees: rb.archivesConservees, sauvegardeOctets: Buffer.byteLength(w.sauvegarde.text, 'utf8') };
  }
  return r;
}

export async function produireRapport() {
  const resultats = [];
  for (const j of JEUX) resultats.push(await executerJeu(j));
  return { genere: 'à blanc, données synthétiques, non valant migration réelle', node: process.version, plateforme: `${process.platform} ${process.arch}`, jeux: resultats, ok: resultats.every((x) => x.ok) };
}

const col = (r, f) => (r.volumes ? f(r) : '—');
/** Tableaux du rapport (le reste du rapport est du texte rédigé, dans le même fichier de sortie). @param {any} rap */
export function tableaux(rap) {
  const L = [];
  const reels = rap.jeux.filter((r) => !r.refus);
  L.push('| Jeu | Octets | SHA-256 de l’entrée |', '|---|---:|---|');
  for (const r of rap.jeux) L.push(`| \`${r.nom}\` | ${nf(r.octets)} | \`${r.sha256}\` |`);
  L.push('', '### Résultats chiffrés (conversion)', '', '| Jeu | Cartes lues (srs + Core) | Opérations | Alias | Inventaire | Non rattachés | Avertissements | À blanc (ms) | Écriture (ms) | Retour arrière (ms) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const r of reels) L.push(`| \`${r.nom}\` | ${nf(col(r, (x) => x.volumes.avant.cartes + x.volumes.avant.cartesCore))} | ${nf(col(r, (x) => x.volumes.operations))} | ${nf(col(r, (x) => x.volumes.alias))} | ${nf(col(r, (x) => x.volumes.inventaire))} | ${col(r, (x) => x.volumes.nonRattaches)} | ${col(r, (x) => x.volumes.avertissements)} | ${r.dureeBlancMs ?? '—'} | ${r.dureeEcritureMs ?? '—'} | ${r.dureeRetourArriereMs ?? '—'} |`);
  L.push('', '### Contrôles d’intégrité avant et après', '', '| Jeu | Base V2 avant (ops / objets / alias) | Après écriture | Après retour arrière | Identifiants V1 lus / retrouvés / perdus | Contrôles |', '|---|---|---|---|---|---|');
  for (const r of reels) {
    const c = Object.values(r.controles), okN = c.filter((x) => x.ok).length;
    const b = r.base, rb = r.retourArriere, id = r.identifiants;
    L.push(`| \`${r.nom}\` | ${b ? `${b.avant.operations} / ${b.avant.objets} / ${b.avant.alias}` : '—'} | ${b ? `${b.apres.operations} / ${b.apres.objets} / ${b.apres.alias}` : '—'} | ${rb ? `${rb.operations} / ${rb.objets} / ${rb.alias}` : '—'} | ${id ? `${nf(id.lus)} / ${nf(id.retrouves)} / ${id.perdus}` : '—'} | ${okN}/${c.length} ${r.ok ? 'OK' : 'ÉCHEC'} |`);
  }
  L.push('', '### Refus attendus', '', '| Jeu | Code obtenu | Attendu | Écriture sans effet |', '|---|---|---|---|');
  for (const r of rap.jeux.filter((x) => x.refus)) L.push(`| \`${r.nom}\` | ${r.refus.code} | ${r.refus.attendu} | ${r.controles['refus-en-ecriture-sans-effet']?.ok ? 'oui' : 'NON'} |`);
  return L.join('\n');
}

const direct = !!process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (direct) {
  const a = process.argv.slice(2), arg = (n) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const rap = await produireRapport();
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(rap, null, 1) + '\n');
  const md = tableaux(rap);
  if (arg('md')) writeFileSync(arg('md'), md + '\n'); else console.log(md);
  const ko = rap.jeux.filter((x) => !x.ok);
  console.error(`${rap.jeux.length} jeux, ${ko.length} en échec${ko.length ? ` : ${ko.map((x) => x.nom).join(', ')}` : ''}`);
  process.exit(rap.ok ? 0 : 1);
}

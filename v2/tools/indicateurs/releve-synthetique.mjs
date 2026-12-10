// Relevé des indicateurs (00 §8) calculé sur des journaux V2 SYNTHÉTIQUES (PH-5, livrable « relevé des indicateurs »).
// Aucune donnée réelle, aucun réseau, aucune télémétrie, aucun accès au stockage d'un navigateur. Chaque profil est produit
// par une graine fixe ; le relevé est déterministe (empreinte SHA-256 de son JSON, vérifiée par une seconde exécution).
// Ce relevé ne prouve rien sur l'usage réel : il montre ce que l'outil CALCULE, et ce qu'il refuse de calculer.
//
// Usage : node v2/tools/indicateurs/releve-synthetique.mjs [--json fichier.json] [--md fichier.md]
// Code de sortie 1 si une vérification échoue (reproductibilité, refus attendu, importation non mesurante).
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeOp } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';
import { buildBackup, serialize } from '../../src/infra/backup.js';
import { releverDepuisTexte } from './releve.mjs';
import { LISTE } from '../../src/core/indicateurs.js';
import { migrerV1 } from '../../src/infra/migration-v1.js';
import { genererExportV1, texteExport, catalogueDe } from '../../tests/lib/v1-synthetique.mjs';

const DAY = 864e5, D = (s) => Date.parse(`${s}Z`);
const P = { debut: '2026-11-01', fin: '2026-11-30', fuseau: 'Europe/Paris' };
const DEV = 'dev:00000000-0000-7000-8000-0000000000a1';
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const prng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Générateur d'opérations V2 : horloge logique strictement croissante, instant `t` libre. */
function generateur() {
  let c = 0;
  const op = (type, subject, payload, t, extra = {}) => makeOp({ type, subject, payload, dev: DEV, hlc: [t, c++ % 1000], t, ...extra });
  const rep = (i, ok, t, p = {}, extra = {}) => op('answer', `kf:mot:m${i}#V-SEN`, { ok, ...p }, t, extra);
  const ses = (t, active) => op('session', newId('ku', 'ses', t), { start: t, end: t + active, active }, t);
  return { op, rep, ses };
}

/** Profils : [nom, description, fonction → { ops, importees? }]. */
const PROFILS = [
  ['vide', 'journal vide', async () => ({ ops: [] })],
  ['usage-regulier', 'une séance de 15 min chaque jour de novembre, 40 facettes revues, historique dès le 15/09 (rétention à 30 jours calculable)', async () => {
    const g = generateur(), r = prng(11), ops = [];
    for (let i = 0; i < 40; i++) for (const j of [0, 1, 3]) ops.push(g.rep(i, r() < 0.9, D('2026-09-15T08:00:00') + j * DAY + i * 60000, { ctx: 'pratique' }));
    for (let d = 0; d < 30; d++) {
      const t0 = D('2026-11-01T08:00:00') + d * DAY;
      ops.push(g.ses(t0, 15 * 60000));
      for (let k = 0; k < 12; k++) ops.push(g.rep((d * 3 + k) % 40, r() < 0.85, t0 + k * 40000, { ctx: 'pratique' }));
    }
    for (let i = 0; i < 10; i++) ops.push(g.rep(100 + i, true, D('2026-11-17T10:00:00') + i * 30000, { ctx: 'pratique' }));   // première rencontre, 3 jours avant l'évaluation
    for (let i = 0; i < 10; i++) ops.push(g.rep(100 + i, r() < 0.7, D('2026-11-20T10:00:00') + i * 30000, { ctx: 'evaluation', fresh: true }));
    return { ops };
  }],
  ['usage-irregulier', 'dix jours actifs sur trente, séances courtes, aucune évaluation', async () => {
    const g = generateur(), r = prng(12), ops = [];
    for (const d of [0, 1, 4, 5, 9, 10, 15, 16, 22, 28]) { const t0 = D('2026-11-01T18:00:00') + d * DAY; ops.push(g.ses(t0, 6 * 60000)); for (let k = 0; k < 6; k++) ops.push(g.rep(d * 5 + k, r() < 0.7, t0 + k * 30000)); }
    return { ops };
  }],
  ['horloge-incertaine', 'les mêmes réponses que « usage-irregulier » avec horloge incertaine (tu) : aucune ne doit mesurer', async () => {
    const g = generateur(), ops = [];
    for (const d of [0, 1, 2, 3]) { const t0 = D('2026-11-01T18:00:00') + d * DAY; for (let k = 0; k < 6; k++) ops.push(g.rep(d * 5 + k, true, t0 + k * 30000, {}, { tu: true })); }
    return { ops };
  }],
  ['apres-migration', 'une migration V1 SYNTHÉTIQUE (graine 1) à blanc dans un magasin de test : 100 % d’opérations importées, aucune mesurante', async () => {
    const e = genererExportV1({ graine: 1 }), texte = texteExport(e);
    const m = await migrerV1({ entree: texte, catalogue: catalogueDe(e.state) });
    return { ops: m.ops, importees: m.ops.length };
  }],
  ['migration-puis-usage', 'migration synthétique puis dix jours d’usage V2 : seul l’usage V2 mesure', async () => {
    const e = genererExportV1({ graine: 2 }), texte = texteExport(e), g = generateur(), r = prng(13);
    const m = await migrerV1({ entree: texte, catalogue: catalogueDe(e.state) });
    const ops = [...m.ops];
    for (let d = 0; d < 10; d++) { const t0 = D('2026-11-05T09:00:00') + d * DAY; ops.push(g.ses(t0, 10 * 60000)); for (let k = 0; k < 8; k++) ops.push(g.rep(k + d, r() < 0.8, t0 + k * 30000)); }
    return { ops, importees: m.ops.length };
  }],
];

/** Une sauvegarde V2 valide à partir d'opérations, puis le relevé. */
async function produire([nom, description, fabrique]) {
  const { ops, importees = 0 } = await fabrique();
  const texte = serialize(await buildBackup({ account: null, dev: DEV, ops, objs: [], aliases: [], t: D('2026-12-01T00:00:00') }));
  const rel = await releverDepuisTexte(texte, P);
  if (!rel.ok) return { nom, description, ok: false, code: rel.code, message: rel.message };
  const json = JSON.stringify(rel.releve);
  return { nom, description, ok: true, operations: ops.length, importees, releve: rel.releve, sha256: sha(json) };
}

/** Sauvegarde dont une opération est altérée après coup : le relevé doit la refuser. */
async function corrompu() {
  const g = generateur(), ops = [g.rep(1, true, D('2026-11-02T10:00:00')), g.rep(2, true, D('2026-11-02T10:01:00'))];
  const b = JSON.parse(serialize(await buildBackup({ account: null, dev: DEV, ops, objs: [], aliases: [], t: D('2026-12-01T00:00:00') })));
  b.ops[0].payload.ok = false;                       // altération après l'empreinte
  const rel = await releverDepuisTexte(JSON.stringify(b), P);
  return { nom: 'sauvegarde-corrompue', description: 'sauvegarde dont une opération est altérée après coup : refus attendu', ok: !rel.ok, refus: rel.ok ? null : rel.code, message: rel.ok ? 'le relevé a accepté une sauvegarde altérée' : rel.message };
}

export async function produireReleves() {
  const resultats = [];
  for (const p of PROFILS) {
    const a = await produire(p), b = await produire(p);
    a.reproductible = a.ok && b.ok && a.sha256 === b.sha256;
    resultats.push(a);
  }
  resultats.push(await corrompu());
  const verifs = {};
  const par = Object.fromEntries(resultats.map((x) => [x.nom, x]));
  verifs['tous-reproductibles'] = resultats.filter((x) => x.releve).every((x) => x.reproductible);
  verifs['importation-non-mesurante'] = ['apres-migration', 'migration-puis-usage'].every((n) => par[n].releve.journal.importees === par[n].importees && par[n].releve.journal.importees > 0);
  verifs['apres-migration-aucune-mesure'] = par['apres-migration'].releve.journal.mesurantes === 0 && par['apres-migration'].releve.indicateurs['IND-09'].valeur.temps_actif_ms === 0;
  verifs['horloge-incertaine-exclue'] = par['horloge-incertaine'].releve.journal.mesurantes === 0 && par['horloge-incertaine'].releve.journal.horloge_incertaine > 0;
  verifs['sauvegarde-corrompue-refusee'] = par['sauvegarde-corrompue'].ok === true;
  verifs['treize-indicateurs-partout'] = resultats.filter((x) => x.releve).every((x) => Object.keys(x.releve.indicateurs).length === 13);
  verifs['non-calculables-stables'] = resultats.filter((x) => x.releve).every((x) => JSON.stringify(x.releve.synthese['non-calculable']) === JSON.stringify(['IND-04', 'IND-08', 'IND-10', 'IND-11', 'IND-12', 'IND-13']));
  return { genere: 'journaux V2 synthétiques, non valant relevé réel', periode: P, node: process.version, profils: resultats, verifications: verifs, ok: Object.values(verifs).every(Boolean) };
}

const pct = (x) => (x === null || x === undefined ? 'n/a' : `${(x * 100).toFixed(1).replace('.', ',')} %`);
const val = (r, id) => {
  const v = r.indicateurs[id].valeur;
  if (!v) return '—';
  if (id === 'IND-01') return `${v.facettes_m4_ou_plus} facettes M4+`;
  if (id === 'IND-02' || id === 'IND-03' || id === 'IND-06') return `${v.n ?? 0} rép. (${pct(v.taux)})`;
  if (id === 'IND-05') return `${pct(v.part)} (${v.facettes_m4_ou_plus ?? 0} fac.)`;
  if (id === 'IND-07') return `${v.jours_actifs ?? '?'} jours actifs / ${v.jours_planifies ?? '?'} planifiés`;
  if (id === 'IND-09') return `${Math.round((v.temps_actif_ms ?? 0) / 60000)} min, ${v.jours_actifs ?? '?'} j actifs`;
  return '`' + JSON.stringify(v).slice(0, 60) + '`';
};
export function enMarkdown(rap) {
  const L = [`Période déclarée : du ${rap.periode.debut} au ${rap.periode.fin} (fuseau ${rap.periode.fuseau}). Journaux **synthétiques** ; aucun envoi, aucune télémétrie.`, ''];
  L.push('| Profil | Opérations | dont importées | Mesurantes | Dans la période | Calculables | Partiels | Non calculables | Reproductible | SHA-256 du relevé |', '|---|---:|---:|---:|---:|---|---|---|---|---|');
  for (const p of rap.profils.filter((x) => x.releve)) L.push(`| \`${p.nom}\` | ${p.operations} | ${p.releve.journal.importees} | ${p.releve.journal.mesurantes} | ${p.releve.journal.dans_la_periode} | ${p.releve.synthese.calculable.join(', ') || '—'} | ${p.releve.synthese.partiel.join(', ')} | ${p.releve.synthese['non-calculable'].join(', ')} | ${p.reproductible ? 'oui' : 'NON'} | \`${p.sha256.slice(0, 16)}…\` |`);
  const c = rap.profils.find((x) => x.nom === 'sauvegarde-corrompue');
  L.push('', `Sauvegarde corrompue : ${c.ok ? `refusée (${c.refus}) comme attendu` : 'ACCEPTÉE à tort'}.`, '');
  const ids = ['IND-01', 'IND-02', 'IND-03', 'IND-05', 'IND-06', 'IND-07', 'IND-09'];
  L.push('Valeurs des indicateurs calculés ou partiels :', '', `| Profil | ${ids.join(' | ')} |`, `|---|${ids.map(() => '---').join('|')}|`);
  for (const p of rap.profils.filter((x) => x.releve)) L.push(`| \`${p.nom}\` | ${ids.map((i) => val(p.releve, i)).join(' | ')} |`);
  L.push('', 'Libellés : ' + LISTE.map((i) => `${i.id} ${i.libelle}`).join(' ; ') + '.', '', 'Vérifications : ' + Object.entries(rap.verifications).map(([k, v]) => `${k} ${v ? 'OK' : 'ÉCHEC'}`).join(' ; ') + '.');
  return L.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const a = process.argv.slice(2), arg = (n) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const rap = await produireReleves();
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(rap, null, 1) + '\n');
  const md = enMarkdown(rap);
  if (arg('md')) writeFileSync(arg('md'), md + '\n'); else console.log(md);
  console.error(rap.ok ? 'toutes les vérifications passent' : `échec : ${Object.entries(rap.verifications).filter(([, v]) => !v).map(([k]) => k).join(', ')}`);
  process.exit(rap.ok ? 0 : 1);
}

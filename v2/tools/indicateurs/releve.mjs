// Relevé local des indicateurs de 00 §8 à partir d'une SAUVEGARDE V2 exportée (v2/FORMAT-SAUVEGARDE.md).
// Aucun accès réseau, aucune télémétrie, aucune lecture du stockage d'un navigateur : un fichier en entrée,
// deux fichiers (JSON et Markdown) en sortie, dans le dossier demandé.
//
// Usage : node v2/tools/indicateurs/releve.mjs --sauvegarde fichier.json --debut AAAA-MM-JJ --fin AAAA-MM-JJ
//                [--fuseau Europe/Paris] [--sortie dossier]
// Sans --sortie, le relevé Markdown est écrit sur la sortie standard. Code de sortie 2 si le fichier est refusé.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyBackup } from '../../src/infra/backup.js';
import { calculerIndicateurs, LISTE } from '../../src/core/indicateurs.js';

const NOM = Object.fromEntries(LISTE.map((i) => [i.id, i.libelle]));
const pct = (x) => (x === null || x === undefined ? 'n/a' : `${(x * 100).toFixed(1).replace('.', ',')} %`);

/** Relevé en Markdown. @param {any} r */
export function enMarkdown(r) {
  const L = [];
  L.push('# Relevé des indicateurs KOTONOHA 2 (calcul local)', '');
  L.push(`Période : du ${r.periode.debut} au ${r.periode.fin} inclus (${r.periode.jours} jours, fuseau ${r.periode.fuseau}). Calcul local : aucun envoi, aucune télémétrie.`, '');
  const j = r.journal;
  L.push(`Journal : ${j.total} opération(s), dont ${j.mesurantes} mesurante(s) (origine v2, horloge fiable), ${j.dans_la_periode} dans la période, ${j.importees} importée(s) (non mesurantes), ${j.horloge_incertaine} à horloge incertaine, ${j.neutralisees} neutralisée(s).`, '');
  L.push('| ID | Indicateur | Statut | Valeur | Raison |', '|---|---|---|---|---|');
  for (const [id, x] of Object.entries(r.indicateurs)) {
    const v = x.valeur === undefined ? '—' : '`' + JSON.stringify(x.valeur, (k, val) => (k === 'taux' || k === 'part' ? pct(val) : val)) + '`';
    L.push(`| ${id} | ${NOM[id]} | ${x.statut} | ${v.replace(/\|/g, '\\|')} | ${x.raison.replace(/\|/g, '\\|')} |`);
  }
  L.push('', `Calculables : ${r.synthese.calculable.join(', ') || 'aucun'}. Partiels : ${r.synthese.partiel.join(', ') || 'aucun'}. Non calculables : ${r.synthese['non-calculable'].join(', ') || 'aucun'}.`, '');
  return L.join('\n');
}

/** @param {string} texte contenu du fichier @param {{debut: string, fin: string, fuseau?: string}} periode */
export async function releverDepuisTexte(texte, periode) {
  const v = await verifyBackup(texte);
  if (!v.ok) return { ok: false, code: v.code, message: `Sauvegarde refusée : ${v.errors.join(' ; ')}` };
  return { ok: true, releve: calculerIndicateurs(v.backup.ops, periode) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const a = process.argv.slice(2), arg = (n) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const f = arg('sauvegarde');
  if (!f || !arg('debut') || !arg('fin')) { console.error('Usage : releve.mjs --sauvegarde fichier.json --debut AAAA-MM-JJ --fin AAAA-MM-JJ [--fuseau Europe/Paris] [--sortie dossier]'); process.exit(1); }
  try {
    const r = await releverDepuisTexte(readFileSync(f, 'utf8'), { debut: arg('debut'), fin: arg('fin'), fuseau: arg('fuseau') });
    if (!r.ok) { console.error(r.message); process.exit(2); }
    const md = enMarkdown(r.releve), sortie = arg('sortie');
    if (sortie) {
      mkdirSync(resolve(sortie), { recursive: true });
      const base = `releve-${r.releve.periode.debut}-${r.releve.periode.fin}`;
      writeFileSync(resolve(sortie, `${base}.json`), JSON.stringify(r.releve, null, 1) + '\n');
      writeFileSync(resolve(sortie, `${base}.md`), md);
      console.log(`Relevé écrit : ${resolve(sortie, base)}.json et .md`);
    } else console.log(md);
  } catch (e) { console.error(`Relevé impossible : ${e.message}`); process.exit(2); }
}

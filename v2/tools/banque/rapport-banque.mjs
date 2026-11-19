// Rapport d'une banque d'items (PH-6). Lecture seule : ne modifie ni la banque ni aucune autre donnée.
// Usage : node v2/tools/banque/rapport-banque.mjs <banque.json> [--json]
// Code de sortie : 0 banque valide et non bloquée ; 1 banque invalide ou bloquée (> 2 % d'incertains) ; 2 usage ou lecture impossible.
import { readFileSync } from 'node:fs';
import { chargerBloques } from '../../src/core/bloques.js';
import { rapportBanque } from '../../src/core/banque-items.js';

const args = process.argv.slice(2), json = args.includes('--json'), fichier = args.find((a) => !a.startsWith('--'));
if (!fichier) { console.error('usage : node rapport-banque.mjs <banque.json> [--json]'); process.exit(2); }
let banque, bloques;
try {
  banque = JSON.parse(readFileSync(fichier, 'utf8'));
  // Le manifeste est en LF dans git ; un checkout Windows en CRLF en change l'empreinte (vérifiée par chargerBloques).
  bloques = await chargerBloques(readFileSync(new URL('../../donnees/identifiants-bloques-1890.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
} catch (e) { console.error(`lecture impossible : ${e.message}`); process.exit(2); }

const r = rapportBanque(banque, { bloques });
if (json) console.log(JSON.stringify(r, null, 2));
else {
  const l = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(' · ') || '—';
  console.log(`Banque d'items${r.synthetique ? ' [SYNTHÉTIQUE : données d’essai, pas du contenu]' : ''} : ${r.total} item(s)`);
  console.log(`  niveaux      : ${l(r.parNiveau)}`);
  console.log(`  sections     : ${l(r.parSection)}`);
  console.log(`  statut niveau: ${l(r.parStatut)}`);
  console.log(`  relecture    : ${l(r.parRelecture)}`);
  console.log(`  inédits ${r.inedits} · exposés ${r.exposes} · non relus ${r.nonRelus.length}`);
  console.log(`  incertains   : ${r.incertains} (${(100 * r.tauxIncertains).toFixed(2)} %, seuil de blocage > ${100 * r.seuilIncertains} %)`);
  for (const e of r.erreurs.slice(0, 20)) console.log(`  erreur ${e.id} [${e.code}] ${e.message}`);
  if (r.erreurs.length > 20) console.log(`  … ${r.erreurs.length - 20} autre(s) erreur(s)`);
  console.log(r.bloquee ? `BLOQUÉE : ${r.raisons.join(' ; ')}` : 'Non bloquée.');
}
process.exit(r.bloquee ? 1 : 0);

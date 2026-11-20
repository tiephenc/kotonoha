// KOTONOHA 2.0 · construit le dossier de publication (fichiers d'exécution seulement) : node v2/tools/publication.mjs <dossier>
// Copie à l'octet près (les empreintes du catalogue sont vérifiées au chargement), sans tests, outils, configurations ni documents internes.
// Ajoute VERSION.json (commit source), .nojekyll et .gitattributes (aucune conversion de fin de ligne).
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const V2 = join(dirname(fileURLToPath(import.meta.url)), '..');
const sortie = process.argv[2];
if (!sortie) throw new Error('usage : node v2/tools/publication.mjs <dossier>');
const FICHIERS = ['index.html', 'focus.html', 'diagnostic.html', 'ETUDIER.md'];
const DOSSIERS = ['src', 'donnees', 'vendor', 'sons', 'demo'];

mkdirSync(sortie, { recursive: true });
for (const n of readdirSync(sortie)) if (n !== '.git') rmSync(join(sortie, n), { recursive: true, force: true });
for (const f of FICHIERS) cpSync(join(V2, f), join(sortie, f));
for (const d of DOSSIERS) cpSync(join(V2, d), join(sortie, d), { recursive: true });

const commit = execSync('git rev-parse HEAD', { cwd: V2 }).toString().trim();
writeFileSync(join(sortie, 'VERSION.json'), JSON.stringify({ application: 'KOTONOHA 2.0', commit, construit: new Date().toISOString() }, null, 1) + '\n');
writeFileSync(join(sortie, '.nojekyll'), '');
writeFileSync(join(sortie, '.gitattributes'), '* -text\n');
writeFileSync(join(sortie, 'LICENCES.md'), [
  '# Licences et sources', '',
  '- Tracés des kana : projet KanjiVG (Ulrich Apel), licence CC BY-SA 3.0, https://kanjivg.tagaini.net',
  '- Contenus des leçons : corpus KOTONOHA V1, usage personnel ; licence de diffusion à fixer (Q-16).',
  '- Données issues de JMdict, le cas échéant : EDRDG, licence CC BY-SA 4.0.',
  '- Ambiances sonores : reprises de KOTONOHA V1 (dossier sons).', '',
].join('\n'));
writeFileSync(join(sortie, 'README.md'), '# KOTONOHA 2.0\n\nVersion d\'étude publiée de KOTONOHA 2.0 : https://tiephenc.github.io/kotonoha-v2/\n\nCe dépôt ne contient que les fichiers d\'exécution, construits par `v2/tools/publication.mjs` depuis le dépôt de développement (voir `VERSION.json`). La progression est enregistrée dans le navigateur (IndexedDB), sur chaque appareil ; aucune donnée n\'est envoyée.\n');

let n = 0, octets = 0;
const compter = (p) => { for (const e of readdirSync(p)) { if (e === '.git') continue; const q = join(p, e); const s = statSync(q); if (s.isDirectory()) compter(q); else { n++; octets += s.size; } } };
compter(sortie);
console.log(`${n} fichiers, ${(octets / 1e6).toFixed(1)} Mo, commit ${commit}`);
if (!existsSync(join(sortie, 'donnees/catalogue-v1/v1-unites.json'))) throw new Error('catalogue absent');

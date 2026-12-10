// KOTONOHA · construit le dossier de publication (fichiers d'exécution seulement) : node tools/publication.mjs <dossier>
// Copie à l'octet près (les empreintes du catalogue sont vérifiées au chargement), sans tests, outils, configurations ni documents internes.
// Ajoute VERSION.json (commit source), .nojekyll et .gitattributes (aucune conversion de fin de ligne).
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync, existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const V2 = join(dirname(fileURLToPath(import.meta.url)), '..');
const sortie = process.argv[2];
if (!sortie) throw new Error('usage : node tools/publication.mjs <dossier>');
const FICHIERS = ['index.html', 'focus.html', 'diagnostic.html', 'ETUDIER.md', 'manifest.webmanifest'];
const DOSSIERS = ['src', 'donnees', 'vendor', 'sons', 'demo', 'polices', 'icones'];

// Garde : le contenu du dossier de sortie est remplacé. On refuse tout dossier qui contient ou est contenu dans les sources
// (dépôt), et tout dossier non vide qui n'est pas déjà une publication KOTONOHA (VERSION.json).
const cible = resolve(sortie);
const dedans = (a, b) => a === b || a.startsWith(b + sep);
if (dedans(V2, cible) || dedans(cible, V2)) throw new Error(`dossier de sortie refusé (sources) : ${cible}`);
if (existsSync(cible) && readdirSync(cible).some((n) => n !== '.git')) {
  let marque = null; try { marque = JSON.parse(readFileSync(join(cible, 'VERSION.json'), 'utf8')).application; } catch { /* absent */ }
  if (marque !== 'KOTONOHA' && marque !== 'KOTONOHA 2.0') throw new Error(`dossier de sortie refusé : non vide et sans VERSION.json de KOTONOHA (${cible})`);
}
mkdirSync(sortie, { recursive: true });
for (const n of readdirSync(sortie)) if (n !== '.git') rmSync(join(sortie, n), { recursive: true, force: true });
for (const f of FICHIERS) cpSync(join(V2, f), join(sortie, f));
for (const d of DOSSIERS) cpSync(join(V2, d), join(sortie, d), { recursive: true });

const commit = execSync('git rev-parse HEAD', { cwd: V2 }).toString().trim();
writeFileSync(join(sortie, 'VERSION.json'), JSON.stringify({ application: 'KOTONOHA', commit, construit: new Date().toISOString() }, null, 1) + '\n');
writeFileSync(join(sortie, '.nojekyll'), '');
writeFileSync(join(sortie, '.gitattributes'), '* -text\n');
writeFileSync(join(sortie, 'LICENCES.md'), [
  '# Licences et sources', '',
  '- Tracés des kana et des kanji : projet KanjiVG (Ulrich Apel), licence CC BY-SA 3.0, https://kanjivg.tagaini.net',
  '- Dessins des kamon : fichiers de Wikimedia Commons (série « Japanese Crest »), licences CC BY-SA 3.0 et 4.0 ou domaine public, auteurs crédités sur chaque fiche ; cinq emblèmes redessinés pour KOTONOHA. Détail : src/ui/app/espaces/voyage/LICENCES-KAMON.md.',
  '- Images de la section Histoire du Japon : œuvres anciennes du domaine public et photographies de Wikimedia Commons sous licences CC0, CC BY, CC BY-SA 2.5 ou 4.0, auteur et licence indiqués sous chaque image. Détail : src/ui/app/espaces/histoire/LICENCES-IMAGES.md.',
  '- Contenus des leçons : corpus de la première version de KOTONOHA, usage personnel ; licence de diffusion à fixer (Q-16).',
  '- Dictionnaire de lecture (sens anglais) : JMdict, Electronic Dictionary Research and Development Group (EDRDG), licence CC BY-SA 4.0, https://www.edrdg.org/edrdg/licence.html ; entrées courantes via jmdict-simplified (donnees/dictionnaire) et extrait de la première version de KOTONOHA (donnees/catalogue-v1/v1-jmv.json), sens non modifiés.',
  '- Ambiances sonores : reprises de la première version de KOTONOHA (dossier sons) ; Freesound et SoundBible, licences CC BY, CC0 ou domaine public, auteur et licence de chaque son indiqués dans le minuteur Focus (src/ui/focus.js).', '- Polices Shippori Mincho B1, Zen Kaku Gothic New, Dela Gothic One et Anton : SIL Open Font License 1.1 (dossier polices, fichiers OFL-*.txt).', '',
].join('\n'));
writeFileSync(join(sortie, 'README.md'), '# KOTONOHA · 言の葉\n\nSite publié de KOTONOHA : https://tiephenc.github.io/kotonoha/\n\nCette branche ne contient que les fichiers d\'exécution, construits par `tools/publication.mjs` depuis la branche main (voir `VERSION.json`). La progression est enregistrée dans le navigateur (IndexedDB), sur chaque appareil. Sans compte, aucune donnée n\'est envoyée. Avec un compte KOTONOHA (facultatif), le travail est synchronisé entre vos appareils et des sauvegardes en ligne peuvent être faites sur le service Firebase du projet ; chaque compte n\'accède qu\'à ses propres données.\n');

// Hors ligne : activé dans le dossier publié seulement ; service worker généré avec la liste exacte des fichiers à garder en cache
// (tout sauf les ambiances sonores, mises en cache à la demande, la démonstration et les documents).
writeFileSync(join(sortie, 'src/app/hors-ligne-config.js'), '// Généré par tools/publication.mjs : hors ligne activé dans le dossier publié.\nexport const HORS_LIGNE_ACTIF = true;\n');
const HORS_CACHE = new Set(['sons', 'demo', 'README.md', 'LICENCES.md', 'ETUDIER.md', 'VERSION.json', '.nojekyll', '.gitattributes', '.git', 'sw.js']);
const aCacher = [];
// Tranches de polices (.woff2, 15 Mo en tout) : hors préchargement, mises en cache à la première utilisation (k2v2-polices).
const lister = (p, rel) => { for (const e of readdirSync(p).sort()) { if ((!rel && HORS_CACHE.has(e)) || e.endsWith('.woff2')) continue; const q = join(p, e), r = rel ? `${rel}/${e}` : e; if (statSync(q).isDirectory()) lister(q, r); else aCacher.push(r); } };
lister(sortie, '');
if (!aCacher.includes('index.html') || !aCacher.includes('src/ui/app/amorce.js')) throw new Error('liste hors ligne incomplète');
const modele = readFileSync(join(V2, 'tools/sw-modele.js'), 'utf8');
// Polices : la police du texte (Zen Kaku, 3,3 Mo) est mise en cache à l'installation, pour que le japonais s'affiche hors
// connexion ; la police des titres (Shippori) l'est à la première utilisation. Hors connexion, une tranche de titre absente est
// remplacée par la tranche de même plage Unicode de Zen Kaku 700 (même découpage chez Google Fonts), sans erreur.
const cssPolices = readFileSync(join(V2, 'polices/polices.css'), 'utf8');
const tranches = [...cssPolices.matchAll(/src:url\(([^)]+)\)[^;]*;unicode-range:([^;]+);/g)].map((m) => ({ fichier: m[1], plage: m[2].replace(/\s/g, '') }));
const policesTexte = tranches.filter((t) => t.fichier.startsWith('zenkaku-')).map((t) => `polices/${t.fichier}`);
const parPlage = new Map(tranches.filter((t) => t.fichier.startsWith('zenkaku-700-')).map((t) => [t.plage, t.fichier]));
const repli = Object.fromEntries(tranches.filter((t) => t.fichier.startsWith('shippori-') && parPlage.has(t.plage)).map((t) => [`polices/${t.fichier}`, `polices/${parPlage.get(t.plage)}`]));
if (policesTexte.length < 200) throw new Error('polices du texte incomplètes');
writeFileSync(join(sortie, 'sw.js'), modele.replace('__VERSION__', commit.slice(0, 12)).replace('__FICHIERS__', JSON.stringify(aCacher)).replace('__POLICES_TEXTE__', JSON.stringify(policesTexte)).replace('__REPLI__', JSON.stringify(repli)));

let n = 0, octets = 0;
const compter = (p) => { for (const e of readdirSync(p)) { if (e === '.git') continue; const q = join(p, e); const s = statSync(q); if (s.isDirectory()) compter(q); else { n++; octets += s.size; } } };
compter(sortie);
console.log(`${n} fichiers, ${(octets / 1e6).toFixed(1)} Mo, commit ${commit}`);
if (!existsSync(join(sortie, 'donnees/catalogue-v1/v1-unites.json'))) throw new Error('catalogue absent');

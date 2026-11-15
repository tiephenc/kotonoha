// Mutants du lot 2 : chaque altération est appliquée seule, les tests e2e (lot 1 et lot 2) tournent sur chromium et
// mobile, puis le fichier est restauré et sa restauration vérifiée par empreinte. Un mutant doit être DÉTECTÉ ;
// le témoin (remplacement identique) doit SURVIVRE. Usage : node tools/mutants-lot2.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(racine, 'node_modules', '@playwright', 'test', 'cli.js');
const CSS2 = 'src/ui/composants-2.css', JS2 = 'src/ui/composants-2.js', HTML2 = 'demo/composants-2.html', CSS1 = 'src/ui/composants.css';
const MUTANTS = [
  ['témoin (remplacement identique)', CSS2, ':root {', ':root {'],
  ['C-CHK : nom de l’interrupteur retiré', HTML2, '<span class="sw-texte">Sons d’ambiance</span>', '<span class="sw-texte"></span>'],
  ['C-CHK : contrôle du nom obligatoire supprimé', JS2, 'if (!nomAccessible(btn)) throw', 'if (false) throw'],
  ['C-CHK : signe « Activé » jamais mis à jour (état par la position seule)', JS2, "if (signe) signe.textContent = on ? 'Activé' : 'Désactivé';", "if (signe) signe.textContent = 'Désactivé';"],
  ['C-CHK : anneau de focus de la case perdu', CSS2, '.chk-input:focus-visible + .chk-boite { outline', '.chk-input:focus-visible + .chk-inexistant { outline'],
  ['C-SYNC : forme de ET-24 identique à celle de ET-22', JS2, 'M10 2.5a7.5 7.5 0 1 1 0 15a7.5 7.5 0 1 1 0-15zM10 5.8v4.4l2.9 1.9', 'M10 2.5a7.5 7.5 0 1 1 0 15a7.5 7.5 0 1 1 0-15zM6.6 10.2l2.3 2.3 4.5-4.7'],
  ['C-SYNC : aria-live retiré de la région d’annonce', HTML2, '<div id="sync-annonce" class="kds-masque" aria-live="polite" aria-atomic="true">', '<div id="sync-annonce" class="kds-masque" aria-atomic="true">'],
  ['C-SYNC : transitions de moins de 2 s annoncées', JS2, 'delaiAnnonce = 2000', 'delaiAnnonce = 0'],
  ['C-SYNC : libellé retiré (display:none) sous 400 px', CSS2, '.sync-libelle { position: absolute; width: 1px;', '.sync-libelle { display: none; width: 1px;'],
  ['C-SYNC : panneau clair sans anneau réadapté (hérite de la teinture)', CSS2, 'box-shadow: var(--shadow-lift); --focus-color: var(--color-focus); }', 'box-shadow: var(--shadow-lift); }'],
  ['C-BTN : zone de l’outil rond ramenée à 38 px', CSS1, '--btn-outil-zone: 44px;', '--btn-outil-zone: 38px;'],
  ['C-NOTE : couleur seule (icône non insérée)', JS2, 'el.append(ico, txt);', 'el.append(txt);'],
  ['C-NOTE : toast sans pause au focus', JS2, "suspendre('focus'); });", '});'],
  ['C-NOTE : bannière jamais rendue statique (role="alert" permanent)', JS2, "setTimeout(() => el.removeAttribute('role'), delaiStatique);", ''],
  ['C-NOTE : texte écrasé par les actions à 320 px', CSS2, '.note-texte { flex: 1 1 10em;', '.note-texte { flex: 1 1 0;'],
  ['C-NOTE : actions ramenées à 24 px au toucher', CSS2, '.note-actions { order: 3;', '.note-actions .btn { min-height: 24px; }\n.note-actions { order: 3;'],
  ['C-LNK : soulignement retiré au survol', CSS2, '.lnk:hover { text-decoration-thickness: 2px; }', '.lnk:hover { text-decoration-line: none; }'],
  ['C-PROG : aria-valuenow non mis à jour', JS2, "barre.setAttribute('aria-valuenow', String(v));", ''],
];
const sha = (s) => createHash('sha256').update(s).digest('hex');
const originaux = new Map([...new Set(MUTANTS.map((m) => m[1]))].map((f) => [f, readFileSync(join(racine, f))]));
let ok = true;
const filtre = process.argv[2]; // optionnel : ne rejouer que les mutants dont le nom contient ce texte (le témoin reste joué)
for (const [nom, f, avant, apres] of MUTANTS) {
  if (filtre && !nom.includes(filtre) && !nom.startsWith('témoin')) continue;
  const p = join(racine, f), src = originaux.get(f).toString('utf8');
  const n = src.split(avant).length - 1;
  if (n !== 1) { console.log(`INVALIDE ${nom} — motif trouvé ${n} fois dans ${f}`); ok = false; continue; }
  writeFileSync(p, src.replace(avant, apres));
  let tue = false, premier = '';
  try {
    execFileSync(process.execPath, [cli, 'test', '--project=chromium', '--project=mobile', '--max-failures=1', '--reporter=line'], { cwd: racine, stdio: 'pipe', timeout: 600000 });
  } catch (e) {
    tue = true;
    premier = String(e.stdout).split('\n').map((l) => l.trim()).find((l) => /^\d+\) \[/.test(l)) || '';
  } finally { writeFileSync(p, originaux.get(f)); }
  const attendu = nom.startsWith('témoin') ? !tue : tue;
  if (!attendu) ok = false;
  console.log(`${tue ? 'DÉTECTÉ' : 'SURVIT '}  ${nom}${premier ? ' — ' + premier.replace(/\s+/g, ' ').slice(0, 150) : ''}${attendu ? '' : '   <<< INATTENDU'}`);
}
const restaures = [...originaux].every(([f, b]) => sha(readFileSync(join(racine, f))) === sha(b));
console.log(`restauration vérifiée par sha256 (${originaux.size} fichiers) : ${restaures}`);
console.log(ok && restaures ? 'BILAN : tous les mutants détectés, témoin survivant' : 'BILAN : ÉCHEC');
process.exit(ok && restaures ? 0 : 1);

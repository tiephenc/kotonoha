// KOTONOHA 2 · lance l'ÉMULATEUR Firestore (local, hors ligne), exécute v2/tests/firebase/ contre lui, puis l'arrête.
// Outils attendus HORS du dépôt, dans <KOTONOHA>/outils/ : jre/<jdk>/ (Temurin 21) et firebase/ (firebase-tools figé).
// Aucun projet réel, aucune connexion, aucun déploiement : projet de démonstration `demo-kotonoha-v2`.
// Usage, depuis la racine du dépôt :  node v2/tools/emulateur-firebase.mjs [--preuves=<dossier>]
// Variable facultative : KX_OUTILS (défaut : ../outils au-dessus de la racine du dépôt ; sinon deux niveaux au-dessus, cas d'un worktree).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, mkdirSync, writeFileSync, createWriteStream } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const racine = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const candidats = [process.env.KX_OUTILS, resolve(racine, '..', 'outils')].filter(Boolean);
const outils = candidats.find((d) => existsSync(join(d, 'firebase', 'node_modules', '.bin'))) || (console.error('outils introuvables (KX_OUTILS ou ../outils) : voir v2/tests/firebase/LISEZMOI.md'), process.exit(2));
const jdk = readdirSync(join(outils, 'jre')).map((n) => join(outils, 'jre', n)).find((d) => existsSync(join(d, 'bin', 'java.exe')) || existsSync(join(d, 'bin', 'java')));
if (!jdk) { console.error('JRE introuvable dans ' + join(outils, 'jre')); process.exit(2); }
const sep = process.platform === 'win32' ? ';' : ':';
const env = { ...process.env, JAVA_HOME: jdk, PATH: [join(jdk, 'bin'), join(outils, 'firebase', 'node_modules', '.bin'), process.env.PATH].join(sep), FIREBASE_TOOLS_DISABLE_UPDATE_CHECK: 'true', CI: 'true' };
const preuves = (process.argv.find((a) => a.startsWith('--preuves=')) || '').slice(10);
if (preuves) mkdirSync(preuves, { recursive: true });
const PROJET = 'demo-kotonoha-v2', PORT = 8080;
const fb = process.platform === 'win32' ? join(outils, 'firebase', 'node_modules', '.bin', 'firebase.cmd') : join(outils, 'firebase', 'node_modules', '.bin', 'firebase');

const portOuvert = () => new Promise((ok) => { const s = net.connect(PORT, '127.0.0.1'); s.on('connect', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });
if (await portOuvert()) { console.error(`le port ${PORT} est déjà occupé : arrêter l'autre émulateur d'abord`); process.exit(2); }

const log = preuves ? createWriteStream(join(preuves, 'emulateur.log')) : null;
const emu = spawn(`"${fb}"`, ['emulators:start', '--only', 'firestore', '--project', PROJET, '--config', `"${join(outils, 'firebase.json')}"`], { env, cwd: outils, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
emu.stdout.on('data', (d) => log?.write(d)); emu.stderr.on('data', (d) => log?.write(d));
const arreter = () => { if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(emu.pid), '/T', '/F'], { stdio: 'ignore' }); else emu.kill('SIGTERM'); };
process.on('SIGINT', () => { arreter(); process.exit(130); });

let pret = false;
for (let i = 0; i < 120 && !pret; i++) { await new Promise((r) => setTimeout(r, 1000)); pret = await portOuvert(); }
if (!pret) { arreter(); console.error('l’émulateur ne répond pas'); process.exit(3); }

const versions = [`node ${process.version}`, spawnSync(join(jdk, 'bin', 'java'), ['-version'], { encoding: 'utf8' }).stderr.trim(), `firebase-tools ${spawnSync(`"${fb}"`, ['--version'], { env, shell: true, encoding: 'utf8' }).stdout.trim()}`].join('\n');
const t = spawnSync(process.execPath, ['--test', 'v2/tests/firebase/*.test.mjs'], { cwd: racine, env: { ...process.env, KX_FIREBASE_TEST: 'emulateur', FIRESTORE_EMULATOR_HOST: `127.0.0.1:${PORT}`, KX_FIREBASE_PROJET: PROJET }, encoding: 'utf8' });
const sortie = (t.stdout || '') + (t.stderr || '');
process.stdout.write(sortie);
arreter();
if (preuves) { writeFileSync(join(preuves, 'sortie-brute.txt'), sortie); writeFileSync(join(preuves, 'versions.txt'), versions + '\n'); }
process.exit(t.status ?? 1);

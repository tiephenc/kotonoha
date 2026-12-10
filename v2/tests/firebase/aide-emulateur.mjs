// KOTONOHA 2 · aide commune aux tests des règles Firestore sur l'ÉMULATEUR LOCAL (jamais un projet réel).
// Chaque fichier de test utilise SON PROPRE identifiant de projet de démonstration (`demo-…`) : l'émulateur isole les données
// et les règles par projet, donc les fichiers de test peuvent tourner en parallèle sans se marcher dessus.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { firestoreRemote } from '../../src/infra/remote-firestore.js';
import { makeObject } from '../../src/core/objects.js';

export const MODE = process.env.KX_FIREBASE_TEST || '';
export const EMU = MODE === 'emulateur';
export const SKIP = EMU ? false : (MODE === 'projet'
  ? 'mode projet : ces cas relèvent de l’émulateur (délais raccourcis, comptes fabriqués) ; aucun projet réel n’est contacté'
  : 'KX_FIREBASE_TEST non définie (valeur : emulateur) : aucun fournisseur n’est contacté');
export const HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const API = 'https://firestore.googleapis.com/v1';
const realFetch = globalThis.fetch.bind(globalThis);
export const REGLES_URL = new URL('../../firebase/firestore.rules', import.meta.url);
export const lireRegles = () => readFileSync(REGLES_URL, 'utf8');

/** Jeton d'identité NON signé accepté par l'émulateur (même principe que @firebase/rules-unit-testing). */
const fauxJeton = (project, uid) => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b({ alg: 'none', typ: 'JWT' })}.${b({ user_id: uid, sub: uid, aud: project, iss: `https://securetoken.google.com/${project}`, iat: 1, exp: 4_000_000_000, firebase: { sign_in_provider: 'password' } })}.`; };

export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export const str = (v) => ({ stringValue: v });
export const entier = (v) => ({ integerValue: String(v) });
export const liste = (ids) => ({ arrayValue: { values: ids.map(str) } });
export const hexa = (n) => randomBytes(n / 2).toString('hex');
export const horodatageClient = () => ({ timestampValue: new Date().toISOString() });

/**
 * @param {string} project identifiant de projet de démonstration
 * @param {string} regles texte des règles à charger dans l'émulateur pour ce projet
 */
export function contexte(project, regles) {
  const DB = `projects/${project}/databases/(default)/documents`;
  const f = (url, init) => realFetch(String(url).replace(API, `http://${HOST}/v1`), init);
  const ctx = {
    project, DB, f, API,
    /** Charge les règles, vide les données du projet. À appeler dans `before`. */
    async preparer() {
      const put = await realFetch(`http://${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: regles }] } }) });
      if (put.status !== 200) throw new Error(`l’émulateur n’a pas accepté les règles (HTTP ${put.status}) : ${await put.text()}`);
      await realFetch(`http://${HOST}/emulator/v1/projects/${project}/databases/(default)/documents`, { method: 'DELETE' });
    },
    /** Un compte fabriqué : `{uid, token, remote}`. */
    compte(nom = 'A') {
      const uid = `kx${nom}${randomBytes(6).toString('hex')}`;
      const a = { uid, token: fauxJeton(project, uid) };
      a.remote = firestoreRemote({ projectId: project, uid, getToken: async () => a.token, fetch: f, apiKey: 'CLE-PUBLIQUE-API-FICTIVE-12345' });
      return a;
    },
    /** Requête brute, pour les écritures que l'adaptateur ne produit jamais. `a` null : sans jeton. */
    async raw(a, method, path, body) {
      const r = await f(`${API}/${path}`, { method, headers: { ...(a ? { Authorization: `Bearer ${a.token}` } : {}), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const j = await r.json().catch(() => ({}));
      return { status: r.status, code: j.error?.status || null, body: j };
    },
    commit: (a, writes) => ctx.raw(a, 'POST', `${DB}:commit`, { writes }),
    /** Noms de ressource : brut dans le corps d'un commit, encodé dans l'URL. */
    docOf: (uid, coll, id) => `${DB}/users/${uid}/${coll}/${id}`,
    docUrl: (uid, coll, id) => `${DB}/users/${uid}/${coll}/${encodeURIComponent(id)}`,
    ts: (champ) => [{ fieldPath: champ, setToServerValue: 'REQUEST_TIME' }],
    /** Création d'un document par commit, comme l'adaptateur, horodatage serveur facultatif (`stamp`). */
    creer: (a, coll, id, fields, stamp) => ctx.commit(a, [{ update: { name: ctx.docOf(a.uid, coll, id), fields }, ...(stamp ? { updateTransforms: ctx.ts(stamp) } : {}), currentDocument: { exists: false } }]),
    creerRacine: (a, coll, id, fields, stamp) => ctx.commit(a, [{ update: { name: `${DB}/${coll}/${id}`, fields }, ...(stamp ? { updateTransforms: ctx.ts(stamp) } : {}), currentDocument: { exists: false } }]),
    lire: (a, uid, coll, id) => ctx.raw(a, 'GET', ctx.docUrl(uid, coll, id)),
    lister: (a, uid, coll) => ctx.raw(a, 'GET', `${DB}/users/${uid}/${coll}?pageSize=5`),
    supprimer: (a, uid, coll, id) => ctx.raw(a, 'DELETE', ctx.docUrl(uid, coll, id)),
    ok: (r) => r.status === 200,
    refuse: (r) => r.status === 403 || r.code === 'PERMISSION_DENIED',
    /** Objet valide (identifiant, sel, contenu, empreinte) fabriqué comme le fait l'application. */
    nouvelObjet: async () => (await makeObject(`texte de vérification ${randomBytes(4).toString('hex')}`, Date.now())).obj,
    /** Champs d'un lot valide, sauf `receivedAt` (posé par le serveur). */
    champsLot: (o = {}) => ({ dev: str('dev:verif'), schema: entier(1), n: entier(1), sha256: str(hexa(64)), body: str('corps'), ...o }),
    idLot: () => `lot:${randomBytes(4).toString('hex')}-0000-7000-8000-${randomBytes(6).toString('hex')}`,
    /** Champs d'un objet valide, sauf `receivedAt`. */
    champsObj: (o = {}) => ({ salt: str(hexa(32)), content: str('contenu'), h: str(hexa(64)), ...o }),
    idObj: () => `ku:obj:${randomBytes(4).toString('hex')}-0000-7000-8000-${randomBytes(6).toString('hex')}`,
    idEra: () => `ku:era:${randomBytes(4).toString('hex')}-0000-7000-8000-${randomBytes(6).toString('hex')}`,
    /** Heure du serveur (readTime) par l'adaptateur. */
    heure: (a) => a.remote.serverTime(),
    /** Attend que l'heure du serveur atteigne `ms` (millisecondes d'époque). */
    async attendre(a, ms) { for (let i = 0; i < 400; i++) { if ((await a.remote.serverTime()) >= ms) return; await dormir(100); } throw new Error('l’heure du serveur n’atteint pas le terme attendu'); },
  };
  return ctx;
}

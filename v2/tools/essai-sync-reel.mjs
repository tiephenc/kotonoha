// KOTONOHA 2 · ESSAI RÉEL de la synchronisation et des sauvegardes en ligne contre le projet Firebase de la V2 (`kotonoha-v2-sync`).
// Deux (puis trois, quatre) contextes de navigateur = deux appareils, MÊME compte, connectés par l'écran Compte réel ; l'application
// est celle de production (amorce.js, coquille.js, port Firestore REST, politique Spark). Seule instrumentation : la page expose
// `globalThis.__kxEssai = app` (ajouté à la volée à amorce.js servi par la route, le fichier sur disque n'est pas modifié) pour
// enregistrer des actions et lire l'état sans dépendre de l'interface des espaces.
//
// Onze scénarios : A→B ; B→A ; hors ligne ; reconnexion ; interruption (réponse perdue) ; modifications simultanées ; conflit de
// texte ; changement de navigateur (Firefox) ; changement d'appareil (profil vierge) ; restauration d'une ancienne sauvegarde en ligne
// (par l'interface des réglages) ; récupération après suppression accidentelle (corbeille synchronisée, base locale effacée,
// sauvegardes en ligne non supprimables). Plus l'isolation des comptes (un second compte ne lit ni n'écrit rien du premier).
//
// Usage, depuis la racine du dépôt :
//   node v2/tools/essai-sync-reel.mjs --sortie=<dossier HORS du dépôt> [--port=8817] [--sans-firefox]
// Variables d'environnement (jamais écrites, jamais affichées) : KOTONOHA_V2_A_COURRIEL, KOTONOHA_V2_A_MDP (compte d'essai),
//   KOTONOHA_V2_B_COURRIEL, KOTONOHA_V2_B_MDP (second compte d'essai, pour l'isolation). Adresses fictives `@example.com`.
// Effets : opérations, objets et sauvegardes d'essai écrits dans le compte d'essai (création seule : non supprimables par
// construction, sauf procédure de suppression du compte). Aucun autre projet n'est touché.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from '@playwright/test';
import { CONFIG_COMPTE } from '../src/infra/config-compte.js';

const RACINE = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const AMORCE = join(RACINE, 'v2/src/ui/app/amorce.js');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const env = (k) => { const v = process.env[k]; if (!v) { console.error(`variable manquante : ${k}`); process.exit(2); } return v; };
const sortie = arg('sortie');
if (!sortie) { console.error('--sortie=<dossier hors du dépôt> est obligatoire'); process.exit(2); }
const DIR = resolve(sortie);
if (DIR.toLowerCase().startsWith(RACINE.toLowerCase())) { console.error('refus : la sortie doit être hors du dépôt'); process.exit(2); }
mkdirSync(DIR, { recursive: true });
const PORT = Number(arg('port', '8817')), ORIGINE = `http://127.0.0.1:${PORT}`;
const PROJET = CONFIG_COMPTE.projectId, CLE = CONFIG_COMPTE.apiKey;
if (PROJET !== 'kotonoha-v2-sync') { console.error(`refus : projet inattendu ${PROJET}`); process.exit(2); }
const A = { email: env('KOTONOHA_V2_A_COURRIEL'), password: env('KOTONOHA_V2_A_MDP') };
const B = { email: env('KOTONOHA_V2_B_COURRIEL'), password: env('KOTONOHA_V2_B_MDP') };
const avecFirefox = !process.argv.includes('--sans-firefox');

const resultats = [];
const t0 = Date.now();
const noter = (id, nom, ok, detail = '') => { resultats.push({ id, nom, statut: ok ? 'réussi' : 'échoué', detail, a: new Date().toISOString() }); console.log(`${ok ? 'réussi ' : 'ÉCHOUÉ '} ${id} ${nom}${detail ? ` — ${detail}` : ''}`); };
async function scenario(id, nom, f) {
  try { const r = await f(); noter(id, nom, r.ok, r.detail); } catch (e) { noter(id, nom, false, `exception : ${e.message.split('\n')[0]}`); }
}
const attendre = async (f, ms = 90_000, pas = 1000) => { const fin = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > fin) return v; await new Promise((r) => setTimeout(r, pas)); } };

// ——— Serveur local (127.0.0.1, lecture seule) ———
const serveur = spawn(process.execPath, [join(RACINE, 'tools/serve.mjs'), String(PORT)], { cwd: RACINE, stdio: 'ignore' });
await attendre(async () => { try { return (await fetch(`${ORIGINE}/v2/index.html`)).ok; } catch { return false; } }, 20_000, 300);

// ——— Appareils ———
const source = readFileSync(AMORCE, 'utf8');
const instrumente = source.replace(/\n {2}return app;\r?\n\}/, '\n  globalThis.__kxEssai = app;\n  return app;\n}');
if (instrumente === source) { console.error('amorce.js : point d’instrumentation introuvable'); process.exit(2); }
const compteurs = new Map(); // appareil → {get, post, patch, delete}

async function appareil(nom, moteur = chromium) {
  const navigateur = await moteur.launch();
  const contexte = await navigateur.newContext({ baseURL: ORIGINE, serviceWorkers: 'block' });
  await contexte.route(`${ORIGINE}/v2/src/ui/app/amorce.js`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: instrumente }));
  const c = { GET: 0, POST: 0, PATCH: 0, DELETE: 0 };
  compteurs.set(nom, c);
  const d = { nom, navigateur, contexte, page: null };
  /** (Nouvelle) page de l'appareil : requêtes Firestore comptées, erreurs de page affichées. */
  d.nouvellePage = async () => {
    const page = await contexte.newPage();
    page.on('request', (q) => { if (q.url().startsWith('https://firestore.googleapis.com/')) c[q.method()] = (c[q.method()] || 0) + 1; });
    page.on('pageerror', (e) => console.log(`  [${nom}] erreur de page : ${e.message.split('\n')[0]}`));
    d.page = page;
  };
  await d.nouvellePage();
  d.pret = async () => { await d.page.waitForFunction(() => document.documentElement.dataset.pret === '1' && globalThis.__kxEssai, null, { timeout: 60_000 }); };
  /** Connexion par l'écran Compte réel. */
  d.connecter = async (cpt) => {
    const page = d.page;
    await page.goto('/v2/index.html#/compte'); await d.pret();
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.getByLabel('Adresse électronique').fill(cpt.email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(cpt.password);
    await page.getByRole('button', { name: 'Valider la connexion' }).click();
    await page.waitForFunction(() => globalThis.__kxEssai?.ctx?.remote, null, { timeout: 60_000 });
    await d.pret();
    await page.waitForFunction(() => globalThis.__kxEssai.sync.firstReceptionDone, null, { timeout: 90_000 });
  };
  d.ev = (f, a) => d.page.evaluate(f, a);
  /** Envoi et réception immédiats (« Synchroniser maintenant ») ; état et file restante. */
  d.synchro = () => d.ev(async () => { const { sync, journal } = globalThis.__kxEssai; await sync.flush(); return { etat: sync.state, file: (await journal.store.pendingIds()).length }; });
  d.etudier = (n, tag) => d.ev(async ({ n, tag }) => {
    const { enregistrerReponse } = await import('/v2/src/app/reponses.js');
    const { journal } = globalThis.__kxEssai; const ids = [];
    for (let i = 0; i < n; i++) { const r = await enregistrerReponse(journal, { id: `vocab:essai-${tag}-${i}`, source: 'demo' }, { ok: i % 3 !== 0 }); ids.push(r.op.op); }
    return ids;
  }, { n, tag });
  d.etat = () => d.ev(async () => {
    const { journal, ctx, sync } = globalThis.__kxEssai;
    const ops = journal.ops.map((o) => o.op).sort();
    const notes = (await ctx.docs.lister('note')).map((x) => ({ id: x.id, texte: x.data?.texte, conflits: x.conflits.length }));
    const corbeille = (await ctx.docs.lister('note', { corbeille: true })).map((x) => x.id);
    const b = new TextEncoder().encode(ops.join('\n')), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('');
    return { n: ops.length, empreinte: h.slice(0, 16), ops, notes, corbeille, etat: sync.state, file: (await journal.store.pendingIds()).length, compte: journal.account };
  });
  d.fermer = () => navigator_close(navigateur);
  return d;
}
const navigator_close = (n) => n.close().catch(() => {});
const contient = (grand, petit) => petit.every((x) => grand.includes(x));

// ——— Jetons pour les contrôles directs des règles (Node, jamais affichés) ———
async function jeton(cpt) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${CLE}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cpt, returnSecureToken: true }) });
  const j = await r.json(); if (!r.ok) throw new Error(`connexion refusée : ${j.error?.message}`);
  return { token: j.idToken, uid: j.localId };
}
const DB = `https://firestore.googleapis.com/v1/projects/${PROJET}/databases/(default)/documents`;
const brut = async (token, method, chemin, body) => { const r = await fetch(`${DB}/${chemin}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return r.status; };

const tag = Date.now().toString(36);
let dA, dB, dF, dC;
try {
  dA = await appareil('A'); dB = await appareil('B');
  await dA.connecter(A); await dB.connecter(A); // deux appareils, MÊME compte

  await scenario('S1', 'étude sur l’appareil A puis récupération sur B', async () => {
    const ids = await dA.etudier(5, `${tag}-a`);
    await dA.ev(async (t) => globalThis.__kxEssai.ctx.docs.creer('note', { texte: t }), `Note d’essai A ${tag}`);
    const a = await dA.synchro(); const b = await dB.synchro(); const eb = await dB.etat();
    const ok = a.file === 0 && contient(eb.ops, ids) && eb.notes.some((x) => x.texte === `Note d’essai A ${tag}`);
    return { ok, detail: `A : ${a.etat}, file ${a.file} ; B : ${b.etat}, ${eb.n} opérations, 5/5 réponses reçues : ${contient(eb.ops, ids)}, note reçue : ${eb.notes.some((x) => x.texte === `Note d’essai A ${tag}`)}` };
  });

  await scenario('S2', 'étude sur B puis récupération sur A', async () => {
    const ids = await dB.etudier(4, `${tag}-b`);
    await dB.ev(async () => { const { journal } = globalThis.__kxEssai; await journal.record('pref', 'affichage.furigana', { v: false }); });
    await dB.synchro(); await dA.synchro(); const ea = await dA.etat(), eb = await dB.etat();
    return { ok: contient(ea.ops, ids) && ea.empreinte === eb.empreinte, detail: `A ${ea.n} / B ${eb.n} opérations, empreintes ${ea.empreinte} / ${eb.empreinte}` };
  });

  let horsLigne = [];
  await scenario('S3', 'hors ligne : actions gardées sur l’appareil, état « hors ligne », rien de perdu', async () => {
    await dA.contexte.setOffline(true);
    horsLigne = await dA.etudier(3, `${tag}-hl`);
    await dA.ev(async (t) => globalThis.__kxEssai.ctx.docs.creer('note', { texte: t }), `Note hors ligne ${tag}`);
    const s = await dA.synchro(); const e = await dA.etat();
    return { ok: s.etat === 'hors-ligne' && s.file >= 4 && contient(e.ops, horsLigne), detail: `état ${s.etat}, file ${s.file}` };
  });

  await scenario('S4', 'reconnexion : envoi automatique au retour en ligne (sans action), réception sur B', async () => {
    await dA.contexte.setOffline(false);
    await dA.ev(() => window.dispatchEvent(new Event('online')));
    const fin = await attendre(async () => { const e = await dA.etat(); return e.file === 0 && e.etat === 'a-jour' ? e : null; }, 90_000, 2000);
    await dB.synchro(); const eb = await dB.etat();
    return { ok: !!fin && contient(eb.ops, horsLigne) && eb.notes.some((x) => x.texte === `Note hors ligne ${tag}`), detail: `A vidé automatiquement : ${!!fin} ; B a reçu les 3 réponses et la note : ${contient(eb.ops, horsLigne)}` };
  });

  await scenario('S5', 'interruption : réponse perdue pendant l’envoi, reprise sans doublon ni perte', async () => {
    const anomAvant = await dA.ev(() => globalThis.__kxEssai.sync.anomalies.length);
    const ids = await dA.etudier(3, `${tag}-int`);
    let coupe = 0;
    await dA.page.route('https://firestore.googleapis.com/**', async (r) => {
      if (!coupe && r.request().method() === 'POST' && /documents:commit$/.test(r.request().url())) { coupe++; await r.fetch().catch(() => {}); return r.abort('connectionreset').catch(() => {}); }
      return r.continue().catch(() => {});
    });
    const s1 = await dA.synchro();
    await dA.page.unroute('https://firestore.googleapis.com/**');
    const s2 = await dA.synchro();
    const rec = await dA.ev(async () => globalThis.__kxEssai.sync.reconcile({ complete: true }));
    const toutes = await dA.ev(() => globalThis.__kxEssai.sync.anomalies.map((a) => a.type));
    const anomalies = toutes.slice(anomAvant);
    if (toutes.length) console.log(`  anomalies signalées par la synchronisation de A depuis le démarrage : ${JSON.stringify(Object.fromEntries([...new Set(toutes)].map((t) => [t, toutes.filter((x) => x === t).length])))}`);
    await dB.synchro(); const eb = await dB.etat();
    const uniques = new Set(eb.ops).size === eb.ops.length;
    return { ok: coupe === 1 && s2.file === 0 && contient(eb.ops, ids) && uniques && rec.unknown === 0 && !anomalies.length,
      detail: `coupure ${coupe}, après coupure : ${s1.etat} (file ${s1.file}), reprise : ${s2.etat} (file ${s2.file}), réconciliation complète : ${JSON.stringify(rec)}, anomalies nouvelles : ${anomalies.length} ${JSON.stringify(anomalies)}, opérations uniques sur B : ${uniques}` };
  });

  await scenario('S6', 'modifications simultanées sur A et B : convergence vers le même état', async () => {
    await Promise.all([dA.etudier(4, `${tag}-simA`), dB.etudier(4, `${tag}-simB`)]);
    await Promise.all([dA.synchro(), dB.synchro()]); await dA.synchro(); await dB.synchro();
    const ea = await dA.etat(), eb = await dB.etat();
    return { ok: ea.empreinte === eb.empreinte && ea.file === 0 && eb.file === 0, detail: `A ${ea.n} / B ${eb.n} opérations, empreintes ${ea.empreinte} / ${eb.empreinte}` };
  });

  await scenario('S7', 'conflit : même note modifiée hors ligne sur A et B, deux versions visibles, résolution synchronisée', async () => {
    const id = await dA.ev(async (t) => (await globalThis.__kxEssai.ctx.docs.creer('note', { texte: t })).id ?? null, `Note à conflit ${tag}`);
    const docId = id || (await dA.etat()).notes.find((x) => x.texte === `Note à conflit ${tag}`)?.id;
    await dA.synchro(); await dB.synchro();
    await dA.contexte.setOffline(true); await dB.contexte.setOffline(true);
    const modif = (d, t) => d.ev(async ({ id, t }) => { const { docs } = globalThis.__kxEssai.ctx; const x = await docs.lire(id); await docs.modifier(id, { texte: t }, { depuis: x.obj }); }, { id: docId, t });
    await modif(dA, `Version A ${tag}`); await modif(dB, `Version B ${tag}`);
    await dA.contexte.setOffline(false); await dB.contexte.setOffline(false);
    await dA.synchro(); await dB.synchro(); await dA.synchro();
    const lire = (d) => d.ev(async (id) => { const x = await globalThis.__kxEssai.ctx.docs.lire(id); return { texte: x.data?.texte, autres: x.conflits.map((c) => c.data?.texte) }; }, docId);
    const ca = await lire(dA), cb = await lire(dB);
    const deux = (c) => c.autres.length === 1 && new Set([c.texte, ...c.autres]).size === 2 && [c.texte, ...c.autres].every((t) => t === `Version A ${tag}` || t === `Version B ${tag}`);
    await dA.ev(async ({ id, t }) => globalThis.__kxEssai.ctx.docs.resoudre(id, { texte: t }), { id: docId, t: `Fusion ${tag}` });
    await dA.synchro(); await dB.synchro();
    const rb = await lire(dB);
    return { ok: deux(ca) && deux(cb) && rb.texte === `Fusion ${tag}` && rb.autres.length === 0, detail: `conflit visible sur A : ${deux(ca)}, sur B : ${deux(cb)} ; après résolution sur A, B lit « ${rb.texte} » (${rb.autres.length} conflit)` };
  });

  if (avecFirefox) {
    await scenario('S8', 'changement de navigateur : Firefox, même compte, retrouve tout', async () => {
      dF = await appareil('F (Firefox)', firefox); await dF.connecter(A);
      await dA.synchro(); await dF.synchro();
      const ea = await dA.etat(), ef = await dF.etat();
      return { ok: ea.empreinte === ef.empreinte && ef.notes.length === ea.notes.length, detail: `Chromium ${ea.n} / Firefox ${ef.n} opérations, empreintes ${ea.empreinte} / ${ef.empreinte}, notes ${ea.notes.length} / ${ef.notes.length}` };
    });
  } else noter('S8', 'changement de navigateur (Firefox)', false, 'non lancé (--sans-firefox)');

  await scenario('S9', 'changement d’appareil : profil vierge, connexion, tout est retrouvé', async () => {
    dC = await appareil('C (profil vierge)'); await dC.connecter(A); await dC.synchro();
    await dA.synchro(); const ea = await dA.etat(), ec = await dC.etat();
    const textes = (e) => e.notes.map((x) => x.texte).sort().join('|');
    return { ok: ea.empreinte === ec.empreinte && textes(ea) === textes(ec), detail: `A ${ea.n} / C ${ec.n} opérations, empreintes ${ea.empreinte} / ${ec.empreinte}, notes identiques : ${textes(ea) === textes(ec)}` };
  });

  await scenario('S10', 'restauration d’une ancienne sauvegarde en ligne (point P1 reconstitué exactement, restauré par l’interface)', async () => {
    await dA.etudier(2, `${tag}-avantP1`); await dA.synchro(); // du nouveau : P1 est un maillon neuf
    const p1 = await dA.ev(async () => {
      const { ctx, journal } = globalThis.__kxEssai; const r = await ctx.planSauvegardeDistante.maintenant();
      return { r, id: (await journal.store.getMeta('sauvd:etat'))?.id, ops: journal.ops.map((o) => o.op).sort() };
    });
    await dA.etudier(3, `${tag}-apresP1`); await dA.synchro();
    const p2 = await dA.ev(async () => globalThis.__kxEssai.ctx.planSauvegardeDistante.maintenant());
    const verif = await dA.ev(async (attendu) => {
      const { ctx, journal } = globalThis.__kxEssai;
      const m = await import('/v2/src/infra/sauvegarde-distante.js'), bk = await import('/v2/src/infra/backup.js');
      const tetes = await ctx.remote.listSauvegardes();
      const tete = tetes.find((x) => x.id === attendu.id);
      const r = await m.reconstituer({ remote: ctx.remote, tetes, teteId: attendu.id, account: journal.account, objetsLocaux: await journal.objects() });
      if (!r.ok) return { ok: false, erreurs: r.erreurs };
      const v = await bk.verifyBackup(bk.serialize(r.backup));
      const ops = r.backup.ops.map((o) => o.op).sort();
      return { ok: v.ok, n: ops.length, exact: ops.length === attendu.ops.length && ops.every((x, i) => x === attendu.ops[i]), maillons: tetes.length, points: m.pointsConserves(tetes).length, morceaux: tete?.n };
    }, { id: p1.id, ops: p1.ops });
    // Restauration par l'interface sur l'appareil C : liste des sauvegardes en ligne, aperçu, confirmation, union.
    const c = dC.page; const avant = (await dC.etat()).n;
    await c.goto('/v2/index.html#/reglages'); await dC.pret();
    await c.getByRole('button', { name: 'Afficher les sauvegardes en ligne' }).click();
    await c.locator('#reg-sauvd-points li').first().waitFor({ timeout: 60_000 });
    const nPoints = await c.locator('#reg-sauvd-points li').count();
    const ligneP1 = c.locator(`#reg-sauvd-points li[data-point="${p1.id}"]`);
    const p1Liste = await ligneP1.count();
    await (p1Liste ? ligneP1 : c.locator('#reg-sauvd-points li').last()).getByRole('button').click();
    await c.getByRole('heading', { name: 'Confirmer la restauration' }).waitFor({ timeout: 60_000 });
    const apercu = (await c.locator('#reg-apercu-titre + p').textContent()).trim();
    await c.getByRole('button', { name: 'Ajouter ces données' }).click();
    await c.getByText(/Restauration faite/).waitFor({ timeout: 60_000 });
    const apres = (await dC.etat()).n;
    return { ok: p1.r.etat === 'faite' && p2.etat === 'faite' && verif.ok && verif.exact && p1Liste > 0 && apres >= avant,
      detail: `P1 ${p1.r.etat} (${p1.ops.length} opérations), P2 ${p2.etat} ; P1 reconstitué : ${verif.ok ? `${verif.n} opérations, identique à l’état d’alors : ${verif.exact}, ${verif.maillons} maillon(s) en ligne, ${verif.points} point(s) proposé(s)` : JSON.stringify(verif.erreurs)} ; interface (C) : ${nPoints} point(s) listé(s), P1 listé : ${p1Liste > 0}, aperçu « ${apercu} », opérations ${avant} → ${apres} (rien retiré)` };
  });

  await scenario('S11', 'suppression accidentelle : corbeille synchronisée et restaurable, base locale effacée puis retrouvée, sauvegardes en ligne non supprimables', async () => {
    const note = (await dA.etat()).notes.find((x) => x.texte === `Note d’essai A ${tag}`);
    await dA.ev(async (id) => globalThis.__kxEssai.ctx.docs.corbeille(id), note.id);
    await dA.synchro(); await dB.synchro();
    const bCorbeille = (await dB.etat()).corbeille.includes(note.id);
    await dB.ev(async (id) => globalThis.__kxEssai.ctx.docs.restaurer(id), note.id);
    await dB.synchro(); await dA.synchro();
    const aRetrouve = (await dA.etat()).notes.some((x) => x.id === note.id);
    // Base locale de A effacée (données du site supprimées), puis reconnexion : tout revient par la synchronisation.
    const avant = await dA.etat();
    await dA.ev(async () => { localStorage.clear(); for (const d of await indexedDB.databases()) await new Promise((r) => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
    await dA.page.close(); await dA.nouvellePage();
    await dA.connecter(A); await dA.synchro();
    const apres = await dA.etat();
    // Les sauvegardes en ligne ne se suppriment ni ne se modifient depuis un appareil (règles en création seule).
    const { token, uid } = await jeton(A);
    const tetes = await dB.ev(async () => (await globalThis.__kxEssai.ctx.remote.listSauvegardes()).map((x) => x.id));
    const id = encodeURIComponent(tetes[0]);
    const del = await brut(token, 'DELETE', `users/${uid}/sauv/${id}`), patch = await brut(token, 'PATCH', `users/${uid}/sauv/${id}?updateMask.fieldPaths=at`, { fields: { at: { integerValue: '1' } } });
    const delM = await brut(token, 'DELETE', `users/${uid}/sauv-m/${encodeURIComponent(`${tetes[0]}~0`)}`);
    return { ok: bCorbeille && aRetrouve && apres.empreinte === avant.empreinte && del === 403 && patch === 403 && delM === 403,
      detail: `corbeille reçue sur B : ${bCorbeille}, restaurée depuis B et revue sur A : ${aRetrouve} ; base de A effacée : ${avant.n} → ${apres.n} opérations retrouvées (empreintes ${avant.empreinte} / ${apres.empreinte}) ; suppression d’une sauvegarde en ligne : HTTP ${del}, modification : HTTP ${patch}, suppression d’un morceau : HTTP ${delM}` };
  });

  await scenario('ISO', 'isolation : un second compte ne lit, ne liste ni n’écrit rien du compte A', async () => {
    const a = await jeton(A), b = await jeton(B);
    if (a.uid === b.uid) return { ok: false, detail: 'les deux comptes d’essai sont identiques' };
    const s = await Promise.all([
      brut(b.token, 'GET', `users/${a.uid}/lots?pageSize=1`), brut(b.token, 'GET', `users/${a.uid}/obj?pageSize=1`),
      brut(b.token, 'GET', `users/${a.uid}/sauv?pageSize=1`), brut(b.token, 'GET', `users/${a.uid}/sauv-m?pageSize=1`),
      brut(b.token, 'POST', `users/${a.uid}/sauv?documentId=${encodeURIComponent('ku:sauv:00000000-0000-7000-8000-000000000000')}`, { fields: { dev: { stringValue: 'x' } } }),
      brut(null, 'GET', `users/${a.uid}/sauv?pageSize=1`), brut(a.token, 'GET', `users/${a.uid}/sauv?pageSize=1`)]);
    return { ok: s.slice(0, 6).every((x) => x === 403) && s[6] === 200, detail: `B lit lots/obj/sauv/sauv-m de A : ${s.slice(0, 4).join(', ')} ; B écrit une sauvegarde chez A : ${s[4]} ; sans jeton : ${s[5]} ; A lit ses sauvegardes : ${s[6]}` };
  });
} finally {
  for (const d of [dA, dB, dF, dC]) if (d) await d.fermer();
  serveur.kill();
}

const bilan = { projet: PROJET, port: PORT, duree_s: Math.round((Date.now() - t0) / 1000), requetesFirestore: Object.fromEntries(compteurs), resultats };
writeFileSync(join(DIR, `essai-sync-reel-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify(bilan, null, 1));
const ko = resultats.filter((r) => r.statut !== 'réussi').length;
console.log(`\n${resultats.length - ko}/${resultats.length} réussis en ${bilan.duree_s} s ; requêtes Firestore par appareil : ${JSON.stringify(bilan.requetesFirestore)}`);
process.exit(ko ? 1 : 0);

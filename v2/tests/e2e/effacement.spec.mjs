// KOTONOHA 2 · cycle de vie d'un effacement (E3, E4, annulation) dans le navigateur : vraie IndexedDB, vrais
// rechargements de page, vrais onglets (Web Locks) ; SERVEUR FACTICE côté Node, relié par `exposeFunction`
// (il survit au rechargement). SIMULATION du fournisseur : ne valide pas PH-2 (V-REG-05 et V-REG-07).
import { test, expect } from '@playwright/test';
import { fakeServer } from '../lib/serveur-factice.mjs';

const M = '/v2/src/';
const D = 72 * 3600_000, MARGE = 3600_000;
const METHODS = ['createLot', 'getLot', 'listLots', 'listLotIds', 'createObj', 'getObj', 'serverTime', 'createEraseLot', 'getEraseLot', 'listEraseLots', 'createUnerase', 'listUnerase', 'createErased', 'replaceErased', 'getErased', 'listErased', 'deleteObj', 'createDeletion', 'getDeletion', 'deleteDeletion', 'listDocIds', 'purgeDelete'];
const uniq = () => Math.random().toString(36).slice(2, 10);

async function ready(page, baseURL) {
  await page.route((u) => !u.toString().startsWith(baseURL + '/'), (r) => r.abort());
  await page.goto('/v2/diagnostic.html');
  await expect(page.locator('html')).toHaveAttribute('data-pret', '1');
}
async function bridge(page, server, uid) {
  const { remote } = server.login(uid);
  await page.exposeFunction('kxRemote', async (method, args) => { try { return { v: await remote[method](...args) }; } catch (e) { return { e: { code: e.code, message: e.message } }; } });
}
/** Dans la page : un « appareil » (base IndexedDB), sa synchronisation et son cycle de vie d'effacement. */
async function openDevice(page, db) {
  await page.evaluate(async ([M, db, METHODS]) => {
    const { openIdbStore } = await import(M + 'infra/store-idb.js');
    const { openJournal } = await import(M + 'app/journal.js');
    const { createSync } = await import(M + 'infra/sync.js');
    const { createErasure } = await import(M + 'infra/effacement.js');
    const { createAccountDeletion } = await import(M + 'infra/suppression-compte.js');
    const call = (m) => async (...a) => { const r = await window.kxRemote(m, a); if (r.e) throw Object.assign(new Error(r.e.message), { code: r.e.code }); return r.v; };
    const remote = Object.fromEntries(METHODS.map((m) => [m, call(m)]));
    const store = await openIdbStore(db);
    window.__j = await openJournal({ store });
    window.__d = createAccountDeletion({ remote });
    window.__s = createSync({ journal: window.__j, remote, halt: () => window.__d.gele() });
    window.__e = createErasure({ journal: window.__j, remote, halt: () => window.__d.gele() });
    window.__c = async () => { await window.__s.cycle(); return window.__e.cycle(); };
    window.__err = async (p) => { try { await p; return null; } catch (e) { return e.code; } };
  }, [M, db, METHODS]);
}
const reload = async (page, db) => { await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-pret', '1'); await openDevice(page, db); };
const phase = (page, era) => page.evaluate(async (e) => { const d = await window.__e.decrire(e); return `${d.phase}/${d.sub}`; }, era);
const etat = (page) => page.evaluate(async () => JSON.stringify({ ops: window.__j.ops.map((o) => o.op).sort(), recs: await window.__j.store.listMeta('eff:e:'), objs: (await window.__j.store.allObjs()).map((o) => o.id).sort() }));

test('deux appareils, vrais rechargements entre E2, E3, E4 et la destruction ; cancelErase refusé ensuite, y compris après rechargement et depuis l’autre appareil', async ({ page, context, baseURL }) => {
  const server = fakeServer(), uid = `u${uniq()}`, dbA = `kotonoha2-u-eff-${uid}-a`, dbB = `kotonoha2-u-eff-${uid}-b`;
  const pB = await context.newPage();
  await bridge(page, server, uid); await bridge(pB, server, uid);
  await ready(page, baseURL); await ready(pB, baseURL);
  await openDevice(page, dbA); await openDevice(pB, dbB);
  const { obj, era, doc } = await page.evaluate(async () => {
    const doc = window.__j.newDocId(), { obj } = await window.__j.revise(doc, 'texte à effacer : 準備');
    await window.__c();
    const { op } = await window.__j.erase([obj.id]);
    return { doc, obj: obj.id, era: op.subject };
  });
  await pB.evaluate(() => window.__c());
  expect(await pB.evaluate((o) => window.__j.store.allObjs().then((x) => x.map((y) => y.id).includes(o)), obj)).toBe(true);
  // E2 → E3, rechargement
  await page.evaluate(() => window.__e.steps.freeze());
  expect(await phase(page, era)).toBe('E2/fige');
  await reload(page, dbA);
  expect(await phase(page, era)).toBe('E2/fige');
  expect(server.admin.eraseLots(uid).size).toBe(0);
  expect(await page.evaluate(() => window.__j.cancelErase && window.__j.pendingErases().length)).toBe(1);
  await page.evaluate(() => window.__c());
  expect(await phase(page, era)).toBe('E3/marque');
  await reload(page, dbA);
  expect(await phase(page, era)).toBe('E3/marque');
  expect(await page.evaluate((e) => window.__err(window.__j.cancelErase(e)), era)).toBe('erase-engage');
  expect(await pB.evaluate(async (e) => { await window.__c(); return window.__err(window.__j.cancelErase(e)); }, era)).toBe('not-author');
  // E3 → E4 : T atteint, rien n'est détruit
  server.advance(D + 60_000);
  await page.evaluate(() => window.__c());
  expect(await phase(page, era)).toBe('E4/confirme');
  expect(await page.evaluate(() => window.__j.store.allObjs().then((x) => x.length))).toBe(1);
  await reload(page, dbA);
  expect(await phase(page, era)).toBe('E4/confirme');
  expect(await page.evaluate((e) => window.__err(window.__j.cancelErase(e)), era)).toBe('erase-definitif');
  // E4 → destruction à T + M
  server.advance(MARGE);
  await page.evaluate(() => window.__c());
  await reload(page, dbA);
  expect(await phase(page, era)).toBe('E4/detruit');
  expect(await page.evaluate(() => window.__j.store.allObjs().then((x) => x.length))).toBe(0);
  expect(await page.evaluate(() => window.__j.store.erasedIds())).toEqual([obj]);
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  const before = await etat(page);
  expect(await page.evaluate((e) => window.__err(window.__j.cancelErase(e)), era)).toBe('erase-definitif');
  expect(await etat(page)).toBe(before);
  // registre des destructions : la vraie base IndexedDB refuse de stocker de nouveau l'objet détruit
  const back = await page.evaluate(async (o) => { const { makeObject } = await import('/v2/src/core/objects.js'); const x = (await makeObject('autre', Date.now())).obj; await window.__j.store.destroyObjs([x.id]); await window.__j.store.appendOps([], [x]); await window.__j.receive([], [x]); return (await window.__j.store.allObjs()).map((y) => y.id).includes(x.id); }, obj);
  expect(back).toBe(false);
  // l'autre appareil détruit aussi, puis refuse depuis son propre état (même après rechargement)
  await pB.evaluate(() => window.__c());
  await reload(pB, dbB);
  expect(await pB.evaluate(() => window.__j.store.allObjs().then((x) => x.length))).toBe(0);
  expect(await pB.evaluate((e) => window.__err(window.__e.annuler(e)), era)).toBe('erase-definitif');
  // le document reste au journal des deux appareils, masqué ; aucun texte n'est revenu
  for (const p of [page, pB]) expect(await p.evaluate((d) => window.__j.view.docs[d].heads, doc)).toEqual([]);
  expect(server.admin.objs(uid).size).toBe(0);
});

test('reprises dans le navigateur : coupure, réponse perdue, rechargement à chaque étape ; aucun lot doublé', async ({ page, baseURL }) => {
  const server = fakeServer(), uid = `u${uniq()}`, db = `kotonoha2-u-eff-${uid}-r`;
  await bridge(page, server, uid); await ready(page, baseURL); await openDevice(page, db);
  const { obj, era } = await page.evaluate(async () => {
    const { obj } = await window.__j.revise(window.__j.newDocId(), 'texte : 再開');
    await window.__c();
    const { op } = await window.__j.erase([obj.id]);
    return { obj: obj.id, era: op.subject };
  });
  server.faults.offline = true;
  expect(await page.evaluate(async () => (await window.__e.cycle()).state)).toBe('hors-ligne');
  await reload(page, db); server.faults.offline = false;
  server.faults.loseReply = 1;
  expect(await page.evaluate(async () => (await window.__e.cycle()).state)).toBe('hors-ligne');
  expect(server.admin.eraseLots(uid).size).toBe(1);
  expect(await phase(page, era)).toBe('E2/envoye-non-confirme');
  expect(await page.evaluate((e) => window.__err(window.__j.cancelErase(e)), era)).toBe('erase-incertain');
  await reload(page, db);
  expect(await page.evaluate((e) => window.__err(window.__j.cancelErase(e)), era)).toBe('erase-incertain');
  await page.evaluate(() => window.__e.cycle());
  expect(await phase(page, era)).toBe('E3/marque');
  expect(server.admin.eraseLots(uid).size).toBe(1);
  // destruction interrompue entre la copie locale et le serveur
  server.advance(D + MARGE + 60_000);
  server.faults.failWrites = 1;
  await page.evaluate(() => window.__e.cycle());
  expect(await page.evaluate(() => window.__j.store.allObjs().then((x) => x.length))).toBe(0);
  expect(server.admin.objs(uid).has(obj)).toBe(true);
  await reload(page, db);
  await page.evaluate(() => window.__e.cycle());
  expect(await phase(page, era)).toBe('E4/detruit');
  expect(server.admin.objs(uid).has(obj)).toBe(false);
});

test('deux onglets, même IndexedDB (Web Locks réels) : lot et annulation croisés dans les deux ordres ; jamais un lot envoyé ET annulé', async ({ page, context, baseURL }) => {
  const server = fakeServer(), uid = `u${uniq()}`, db = `kotonoha2-u-eff-${uid}-t`;
  const tab2 = await context.newPage();
  await bridge(page, server, uid); await bridge(tab2, server, uid);
  await ready(page, baseURL); await ready(tab2, baseURL);
  await openDevice(page, db); await openDevice(tab2, db);
  const issues = { annule: 0, engage: 0 };
  for (let i = 0; i < 12; i++) {
    const era = await page.evaluate(async () => {
      const { obj } = await window.__j.revise(window.__j.newDocId(), `texte ${Math.random()}`);
      const { op } = await window.__j.erase([obj.id]);
      return op.subject;
    });
    const [first, second] = i % 2 ? [page, tab2] : [tab2, page];
    const [, code] = await Promise.all([
      first.evaluate(() => window.__e.cycle()),
      second.evaluate(async (e) => { await new Promise((r) => setTimeout(r, Math.random() * 15)); return window.__err(window.__j.cancelErase(e)); }, era),
    ]);
    await page.evaluate(() => window.__e.cycle());
    const hasLot = server.admin.eraseLots(uid).has(era);
    const cancelled = await page.evaluate(async (e) => { await window.__j.reload(); return window.__j.ops.some((o) => o.type === 'erase.cancel' && o.subject === e); }, era);
    expect(hasLot && cancelled, `essai ${i} : lot sur le serveur ET annulation au journal`).toBe(false);
    if (code === null) { expect(hasLot).toBe(false); expect(cancelled).toBe(true); issues.annule++; } else { expect(['erase-engage', 'erase-incertain']).toContain(code); expect(hasLot).toBe(true); issues.engage++; }
  }
  expect(issues.annule + issues.engage).toBe(12);
});

test('suppression différée du compte dans le navigateur : demande, rechargement, gel, refus de l’annulation, suppression à T + M après rechargement', async ({ page, context, baseURL }) => {
  const server = fakeServer(), uid = `u${uniq()}`, dbA = `kotonoha2-u-del-${uid}-a`, dbB = `kotonoha2-u-del-${uid}-b`;
  const pB = await context.newPage();
  await bridge(page, server, uid); await bridge(pB, server, uid);
  await ready(page, baseURL); await ready(pB, baseURL);
  await openDevice(page, dbA); await openDevice(pB, dbB);
  await page.evaluate(async () => { const { obj } = await window.__j.revise(window.__j.newDocId(), 'texte du compte'); await window.__j.erase([obj.id]); await window.__c(); });
  expect(server.admin.eraseLots(uid).size).toBe(1);
  const st = await page.evaluate(() => window.__d.demander());
  expect(st.phase).toBe('differee');
  await reload(page, dbA);
  expect((await pB.evaluate(() => window.__d.status())).phase).toBe('differee');
  server.advance(D + 60_000);
  await reload(page, dbA);
  const w = server.calls.filter((c) => /^create|^delete/.test(c)).length;
  expect(await page.evaluate(async () => (await window.__c()).state)).toBe('suppression-compte');
  expect(server.calls.filter((c) => /^create|^delete/.test(c)).length).toBe(w);
  expect(await page.evaluate(() => window.__err(window.__d.annuler()))).toBe('suppression-definitive');
  expect(await pB.evaluate(() => window.__err(window.__d.annuler()))).toBe('suppression-definitive');
  expect(await page.evaluate(() => window.__err(window.__d.purger()))).toBe('suppression-non-ouverte');
  server.advance(MARGE);
  await reload(page, dbA);
  const r = await page.evaluate(() => window.__d.purger());
  expect(r.done).toBe(true);
  for (const m of [server.admin.lots(uid), server.admin.objs(uid), server.admin.eraseLots(uid), server.admin.erased(uid)]) expect(m.size).toBe(0);
  expect(server.admin.deletion(uid)).not.toBeNull();
});

test('ANO-016 : erase.cancel portant le dev de l’auteur, injecté avant le premier cycle d’effacement (E2) : le texte ne part pas, y compris après un vrai rechargement', async ({ page, baseURL }) => {
  const { makeOp, SCHEMA } = await import('../../src/core/ops.js'), { lotBody } = await import('../../src/infra/sync.js'), { newId } = await import('../../src/core/ids.js');
  const server = fakeServer(), uid = `u${uniq()}`, dbA = `kotonoha2-u-eff-${uid}-a`;
  await bridge(page, server, uid);
  await ready(page, baseURL); await openDevice(page, dbA);
  await page.evaluate(() => window.__c()); // première réception faite
  const { obj, era, dev, hlc, t } = await page.evaluate(async () => {
    const { obj } = await window.__j.revise(window.__j.newDocId(), 'texte effacé, jamais synchronisé : 秘密');
    const { op } = await window.__j.erase([obj.id]);
    return { obj: obj.id, era: op.subject, dev: window.__j.dev, hlc: op.hlc, t: op.t };
  });
  expect(server.admin.objs(uid).size).toBe(0);
  const forged = makeOp({ type: 'erase.cancel', subject: era, payload: {}, dev, hlc: [hlc[0] + 10_000, 0], t: t + 10_000 });
  const { body, sha256 } = await lotBody([forged]);
  await server.login(uid).remote.createLot({ id: newId('lot'), dev: 'dev:intrus', schema: SCHEMA, n: 1, sha256, body });
  await page.evaluate(() => window.__s.cycle()); // réception puis envoi, avant tout cycle d'effacement
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  expect(await page.evaluate(() => window.__j.status.usurped.length)).toBe(1);
  await reload(page, dbA);
  await page.evaluate(() => window.__c()); await page.evaluate(() => window.__c());
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  // Correctif n° 2 : la trace du rejet survit au rechargement (méta IndexedDB) et suspend l'effacement ; rien ne part, rien n'est figé.
  expect(await page.evaluate(() => window.__j.status.usurped.length)).toBe(1);
  expect(await page.evaluate(() => window.__j.suspendedErases())).toEqual([era]);
  expect(server.admin.eraseLots(uid).size).toBe(0);
  expect(await page.evaluate(async (o) => (await window.__e.masque()).has(o), obj)).toBe(true);
  await page.evaluate((e) => window.__j.resumeErase(e), era); await page.evaluate(() => window.__c());
  expect(server.admin.eraseLots(uid).size).toBe(1);
  expect(server.admin.objs(uid).has(obj)).toBe(false);
});

test('ANO-016 (correctif n° 2) : erase concurrente forgée sur le même sujet (HLC antérieur, dev d’un tiers, autres objets) : le texte ne part pas, y compris après un vrai rechargement (IndexedDB)', async ({ page, baseURL }) => {
  const { makeOp, SCHEMA } = await import('../../src/core/ops.js'), { lotBody } = await import('../../src/infra/sync.js'), { newId } = await import('../../src/core/ids.js'), { makeObject } = await import('../../src/core/objects.js');
  const server = fakeServer(), uid = `u${uniq()}`, dbA = `kotonoha2-u-eff-${uid}-p1`;
  await bridge(page, server, uid);
  await ready(page, baseURL); await openDevice(page, dbA);
  await page.evaluate(() => window.__c());
  const { obj, era, hlc, t } = await page.evaluate(async () => {
    const { obj } = await window.__j.revise(window.__j.newDocId(), 'texte effacé, jamais synchronisé : 秘密');
    const { op } = await window.__j.erase([obj.id]);
    return { obj: obj.id, era: op.subject, hlc: op.hlc, t: op.t };
  });
  await page.evaluate(() => window.__s.cycle()); // l'erase de l'auteur est publiée, l'objet retenu
  expect(server.admin.objs(uid).size).toBe(0);
  const decoy = (await makeObject('leurre', Date.now())).ref.id;
  const forged = makeOp({ type: 'erase', subject: era, payload: { objs: [decoy] }, dev: newId('dev'), hlc: [hlc[0] - 1, 0], t: t - 1 });
  const { body, sha256 } = await lotBody([forged]);
  await server.login(uid).remote.createLot({ id: newId('lot'), dev: 'dev:intrus', schema: SCHEMA, n: 1, sha256, body });
  await page.evaluate(() => window.__s.cycle());
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  await reload(page, dbA);
  await page.evaluate(() => window.__c()); await page.evaluate(() => window.__c());
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  expect(await page.evaluate(() => window.__j.pendingErases().map((p) => p.id))).toEqual([era]);
  expect(await page.evaluate(async (o) => (await window.__e.masque()).has(o), obj)).toBe(true);
  const lots = [...server.admin.eraseLots(uid).values()];
  expect(lots.length).toBe(1);
  expect(lots[0].objIds).toEqual([obj]);
});

test('ANO-016 (correctif n° 3) : unerase/ posé par un tiers du compte avant le lot : le texte ne part pas, y compris après un vrai rechargement ; seule la confirmation sur l’appareil auteur le renvoie', async ({ page, baseURL }) => {
  const server = fakeServer(), uid = `u${uniq()}`, dbA = `kotonoha2-u-eff-${uid}-n3`;
  await bridge(page, server, uid);
  await ready(page, baseURL); await openDevice(page, dbA);
  await page.evaluate(() => window.__c());
  const { obj, era } = await page.evaluate(async () => {
    const { obj } = await window.__j.revise(window.__j.newDocId(), 'texte effacé, jamais synchronisé : 秘密');
    const { op } = await window.__j.erase([obj.id]);
    return { obj: obj.id, era: op.subject };
  });
  await page.evaluate(() => window.__s.cycle()); // l'erase est publiée, l'objet retenu
  await server.login(uid).remote.createUnerase(era); // tiers : jeton volé ou client modifié
  await page.evaluate(() => window.__c()); await page.evaluate(() => window.__c());
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  await reload(page, dbA);
  await page.evaluate(() => window.__c()); await page.evaluate(() => window.__c());
  expect(server.admin.objs(uid).has(obj)).toBe(false);
  expect(await page.evaluate(async () => (await window.__e.annulationsDistantes()).length)).toBe(1);
  expect(await page.evaluate((e) => window.__e.decrire(e).then((d) => d.sub), era)).toBe('annule-a-distance');
  expect(await page.evaluate((o) => window.__j.store.allObjs().then((x) => x.some((y) => y.id === o)), obj)).toBe(true);
  await page.evaluate((e) => window.__e.confirmerAnnulationDistante(e), era);
  await page.evaluate(() => window.__c()); await page.evaluate(() => window.__c());
  expect(server.admin.objs(uid).has(obj)).toBe(true);
});

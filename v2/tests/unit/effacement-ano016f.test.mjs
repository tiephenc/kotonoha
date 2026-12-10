// KOTONOHA 2.0 · ANO-016, correctif n° 6 : variante d'E-1 par un enregistrement `refuse` (5e revue de sécurité).
// Deux effacements du même objet, tous deux annulés sur A ; un tiers du compte crée erase-lot/ sur le second : l'objet ne doit pas être détruit.
// POC revue 5 : E-1 via un enregistrement `refuse` (deja-efface) puis annulation locale ; lot forgé aux mêmes objets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const W = new URL('../../', import.meta.url).href;
const { openJournal } = await import(W + 'src/app/journal.js');
const { memoryStore } = await import(W + 'src/infra/store-memory.js');
const { createSync } = await import(W + 'src/infra/sync.js');
const { createErasure } = await import(W + 'src/infra/effacement.js');
const { D_MS, M_MS } = await import(W + 'src/infra/effacement-etat.js');
const { fakeServer } = await import(W + 'tests/lib/serveur-factice.mjs');
const T0 = 1_794_000_000_000;
async function device(server, uid, store = memoryStore()) {
  let t = T0; const journal = await openJournal({ store, now: () => (t += 1000) });
  const { remote } = server.login(uid); const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, store, sync, er, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
// Scénario commun : e1 en E3, e2 sur le même objet refusé (« déjà effacé »), puis les deux annulés sur A.
async function deuxEffacementsAnnules({ avantN6 = false } = {}) {
  const server = fakeServer(), uid = 'u77';
  const A = await device(server, uid);
  const obj = (await A.j.revise(A.j.newDocId(), 'texte')).obj.id;
  await A.cycle();
  const { op: e1 } = await A.j.erase([obj]); await A.cycle();
  const { op: e2 } = await A.j.erase([obj]); await A.cycle();
  assert.equal((await A.store.getMeta('eff:e:' + e2.subject))?.status, 'refuse');
  await A.er.annuler(e1.subject); await A.cycle();
  await A.er.annuler(e2.subject); await A.cycle();
  const k = 'eff:e:' + e2.subject;
  // Base antérieure au n° 6 : l'annulation locale laissait l'enregistrement à `refuse`.
  if (avantN6) await A.store.setMeta(k, { ...(await A.store.getMeta(k)), status: 'refuse' });
  return { server, uid, A, obj, e2 };
}
async function lotForgeEtTerme({ server, uid, A, obj, e2 }) {
  await server.login(uid).remote.createEraseLot({ id: e2.subject, objIds: [obj] });
  await A.cycle();
  server.advance(D_MS + M_MS + 1);
  await A.cycle(); await A.cycle();
  return { surA: (await A.j.objects()).some((x) => x.id === obj), surS: server.admin.objs(uid).has(obj) };
}

test('E-1 variante : un effacement refusé puis annulé sur A passe à « annule-local »', async () => {
  const { A, e2 } = await deuxEffacementsAnnules();
  assert.equal((await A.store.getMeta('eff:e:' + e2.subject))?.status, 'annule-local');
});

test('E-1 variante : rec refuse + marque annulée + erase-lot forgé : objet conservé sur A et sur le serveur', async () => {
  const s = await deuxEffacementsAnnules();
  const { surA, surS } = await lotForgeEtTerme(s);
  assert.equal(surA, true, 'objet détruit sur A'); assert.equal(surS, true, 'objet détruit sur le serveur');
});

test('E-1 variante, base antérieure au n° 6 (rec resté `refuse`) : la garde de refresh refuse le lot forgé, signalé une fois', async () => {
  const s = await deuxEffacementsAnnules({ avantN6: true });
  const { surA, surS } = await lotForgeEtTerme(s);
  assert.equal(surA, true, 'objet détruit sur A'); assert.equal(surS, true, 'objet détruit sur le serveur');
  assert.equal(s.A.er.anomalies.filter((a) => a.type === 'lot-annule-localement').length, 1);
});

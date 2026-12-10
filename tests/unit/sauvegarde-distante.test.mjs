// Sauvegardes distantes (src/infra/sauvegarde-distante.js) : découpage, compression, intégrité, chaîne incrémentale, conservation,
// reprise d'un envoi interrompu, restauration par union sur un appareil vierge, retour à un point ancien, textes effacés absents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { verifyBackup, planRestore, applyRestore } from '../../src/infra/backup.js';
import { encoder, decoder, decouper, preparerMaillon, sauvegarderMaintenant, chaines, pointsConserves, reconstituer, etatDistant, MORCEAU } from '../../src/infra/sauvegarde-distante.js';

const T0 = 1_794_100_000_000;
const device = async (account = 'u1') => { let t = T0; const j = await openJournal({ store: memoryStore(), account, now: () => (t += 1000) }); return { j, set: (x) => { t = x; } }; };

/** Port distant factice : création seule (une tête ou un morceau existant n'est jamais remplacé), pannes injectables. */
function portFactice() {
  const tetes = new Map(), morceaux = new Map(), objs = new Map();
  const f = { coupureApres: Infinity, ecritures: 0 };
  let horloge = T0;
  return {
    f, tetes, morceaux, objs,
    async createSauvegarde(tete, ms) {
      for (const m of ms) {
        if (f.ecritures++ >= f.coupureApres) throw Object.assign(new Error('coupure'), { code: 'offline' });
        if (morceaux.has(m.id)) { if (morceaux.get(m.id).sha256 !== m.sha256) throw Object.assign(new Error('différent'), { code: 'exists' }); continue; }
        morceaux.set(m.id, { ...m });
      }
      if (tetes.has(tete.id)) return {};
      tetes.set(tete.id, { ...tete, receivedAt: (horloge += 10) });
      return {};
    },
    async listSauvegardes() { return [...tetes.values()]; },
    async getSauvegardeMorceau(id) { return morceaux.get(id) ? { ...morceaux.get(id) } : null; },
    async getObj(id) { return objs.get(id) || null; },
  };
}

test('découpage : morceaux bornés, recollage exact, paires de substitution intactes', () => {
  const s = 'a'.repeat(10) + '𠀋'.repeat(5) + '語'.repeat(7);
  for (const n of [1, 2, 3, 7, 1000]) { const p = decouper(s, n); assert.equal(p.join(''), s); for (const x of p) { assert.ok(x.length <= n || (n === 1 && x.length === 2)); assert.ok(!/[\uD800-\uDBFF]$/.test(x) || x === p[p.length - 1]); } }
  assert.deepEqual(decouper(''), ['']);
  assert.ok(MORCEAU < 750_000); // règle Firestore sauv-m : data.size() <= 750000
});

test('compression gzip-b64 : aller-retour exact (japonais compris) ; encodage brut sans compression', async () => {
  const s = JSON.stringify({ t: '食べる', n: Array.from({ length: 500 }, (_, i) => i) });
  const g = await encoder(s); assert.equal(g.enc, 'gzip-b64'); assert.match(g.data, /^[A-Za-z0-9+/=]+$/); assert.ok(g.data.length < s.length);
  assert.equal(await decoder(g.enc, g.data), s);
  const b = await encoder(s, { compression: false }); assert.equal(b.enc, 'json'); assert.equal(await decoder('json', b.data), s);
  await assert.rejects(() => decoder('autre', 'x'), /encodage inconnu/);
});

test('chaîne incrémentale : premier maillon complet, suivants ne portent que les nouveautés ; rien de nouveau → aucun maillon', async () => {
  const a = await device(), r = portFactice();
  for (let i = 0; i < 5; i++) await a.j.record('answer', `kc:item:${i}`, { ok: true });
  const d1 = await a.j.revise(a.j.newDocId(), 'premier texte');
  const s1 = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 });
  assert.equal(s1.etat, 'faite'); assert.equal(s1.tete.seq, 0); assert.equal(s1.tete.prev, ''); assert.equal(s1.tete.ops, 6); assert.equal(s1.tete.objs, 1);
  assert.equal((await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 2e6 })).etat, 'rien');
  await a.j.record('answer', 'kc:item:9', { ok: false });
  const s2 = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 3e6 });
  assert.equal(s2.tete.seq, 1); assert.equal(s2.tete.prev, s1.tete.id); assert.equal(s2.tete.ops, 1); assert.equal(s2.tete.objs, 0); assert.equal(s2.tete.cumOps, 7);
  // Aucun texte dans le corps : seulement des références (le texte vit dans obj/, soumis à l'effacement définitif).
  const corps = await decoder(s1.tete.enc, r.morceaux.get(`${s1.tete.id}~0`).data);
  assert.ok(!corps.includes('premier texte')); assert.ok(corps.includes(d1.obj.id));
  assert.equal((await etatDistant(a.j.store)).id, s2.tete.id);
});

test('envoi interrompu : repris à l’identique, aucun trou dans la chaîne', async () => {
  const a = await device(), r = portFactice();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  r.f.coupureApres = 0;
  await assert.rejects(() => sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 }), /coupure/);
  assert.equal(r.tetes.size, 0);
  await a.j.record('answer', 'kc:item:2', { ok: true });
  r.f.coupureApres = Infinity;
  const rep = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 2e6 });
  assert.equal(rep.etat, 'reprise'); assert.equal(rep.tete.ops, 1); // le maillon figé, pas un nouveau
  const n = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 3e6 });
  assert.equal(n.tete.seq, 1); assert.equal(n.tete.ops, 1);
});

test('restauration sur un appareil vierge (même compte) : union vérifiée, textes repris du serveur, même état', async () => {
  const a = await device(), r = portFactice();
  for (let i = 0; i < 4; i++) await a.j.record('answer', `kc:item:${i}`, { ok: i % 2 === 0 });
  await a.j.revise(a.j.newDocId(), 'note de voyage');
  await a.j.record('pref', 'affichage.theme', { v: 'nuit' });
  for (const o of await a.j.objects()) r.objs.set(o.id, { ...o, receivedAt: 1 }); // déjà envoyés par la synchronisation
  await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 });
  await a.j.record('answer', 'kc:item:7', { ok: true });
  await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 2e6 });
  const tetes = await r.listSauvegardes(), dernier = pointsConserves(tetes)[0];
  const b = await device();
  const x = await reconstituer({ remote: r, tetes, teteId: dernier.id, account: 'u1' });
  assert.equal(x.ok, true, x.erreurs.join()); assert.deepEqual(x.manquants, []);
  assert.equal((await verifyBackup(JSON.stringify(x.backup))).ok, true);
  const plan = await planRestore(b.j, x.backup);
  assert.equal(plan.ok, true); assert.equal(plan.add.length, a.j.ops.length);
  const rr = await applyRestore(b.j, plan, T0 + 3e6);
  assert.equal(rr.ok, true);
  const ids = (j) => j.ops.filter((o) => o.type !== 'restore').map((o) => o.op).sort().join();
  assert.equal(ids(b.j), ids(a.j)); assert.equal((await b.j.objects()).length, 1);
  // Autre compte : refusé (la sauvegarde porte le compte d'origine).
  const c = await device('u2');
  assert.equal((await planRestore(c.j, x.backup)).code, 'autre-compte');
});

test('point ancien : reconstitué tel qu’il était ; union sans retrait sur l’appareil courant', async () => {
  const a = await device(), r = portFactice();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  const s1 = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 });
  await a.j.record('answer', 'kc:item:2', { ok: true });
  await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 2e6 });
  const x = await reconstituer({ remote: r, tetes: await r.listSauvegardes(), teteId: s1.tete.id, account: 'u1', objetsLocaux: await a.j.objects() });
  assert.equal(x.ok, true); assert.equal(x.backup.ops.length, 1);
  const plan = await planRestore(a.j, x.backup);
  assert.equal(plan.add.length, 0); assert.equal(plan.identical, 1); // rien n'est retiré, rien d'ajouté
});

test('intégrité : morceau altéré, morceau absent, maillon manquant, empreinte cumulée → refus sans écriture', async () => {
  const a = await device(), r = portFactice();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  const s1 = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 });
  await a.j.record('answer', 'kc:item:2', { ok: true });
  const s2 = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 2e6 });
  const tetes = await r.listSauvegardes();
  const m0 = r.morceaux.get(`${s1.tete.id}~0`);
  r.morceaux.set(m0.id, { ...m0, data: m0.data.slice(0, -4) + 'AAAA' });
  assert.match((await reconstituer({ remote: r, tetes, teteId: s2.tete.id, account: 'u1' })).erreurs[0], /altéré/);
  r.morceaux.delete(m0.id);
  assert.match((await reconstituer({ remote: r, tetes, teteId: s2.tete.id, account: 'u1' })).erreurs[0], /absent/);
  r.morceaux.set(m0.id, m0);
  assert.match((await reconstituer({ remote: r, tetes: tetes.filter((t) => t.id !== s1.tete.id), teteId: s2.tete.id, account: 'u1' })).erreurs[0], /rang 0 absent/);
  const faux = tetes.map((t) => (t.id === s2.tete.id ? { ...t, cumOps: 9 } : t));
  assert.match((await reconstituer({ remote: r, tetes: faux, teteId: s2.tete.id, account: 'u1' })).erreurs[0], /cumulée/);
  assert.equal((await reconstituer({ remote: r, tetes, teteId: s2.tete.id, account: 'u1' })).ok, true);
});

test('texte effacé définitivement (absent du serveur) : signalé manquant, jamais réintroduit ; texte masqué jamais référencé', async () => {
  const a = await device(), r = portFactice();
  const d = await a.j.revise(a.j.newDocId(), 'à effacer');
  const garde = await a.j.revise(a.j.newDocId(), 'à garder');
  for (const o of await a.j.objects()) if (o.id === garde.obj.id) r.objs.set(o.id, o); // le texte effacé n'est plus dans obj/
  const s = await sauvegarderMaintenant({ journal: a.j, remote: r, t: T0 + 1e6 });
  const x = await reconstituer({ remote: r, tetes: await r.listSauvegardes(), teteId: s.tete.id, account: 'u1' });
  assert.deepEqual(x.manquants, [d.obj.id]); assert.equal(x.backup.objs.length, 1);
  // Effacement en préparation : le maillon suivant ne référence pas le texte masqué.
  const b = await device();
  const e = await b.j.revise(b.j.newDocId(), 'secret');
  await b.j.erase([e.obj.id]);
  const m = await preparerMaillon({ journal: b.j, t: T0 + 2e6 });
  assert.equal(m.tete.objs, 0);
});

test('conservation : 7 jours, 4 semaines, 6 mois, toujours le dernier ; chaînes par appareil', () => {
  const J = 864e5, base = Date.UTC(2026, 10, 30, 12);
  const tetes = Array.from({ length: 400 }, (_, i) => ({ id: `ku:sauv:${String(i).padStart(8, '0')}-0000-7000-8000-000000000000`, dev: i % 2 ? 'dev:a' : 'dev:b', seq: Math.floor(i / 2), n: 1, at: base - i * J }));
  const p = pointsConserves(tetes);
  assert.equal(p[0].at, base);
  const jours = new Set(p.map((x) => new Date(x.at).toISOString().slice(0, 10)));
  for (let i = 0; i < 7; i++) assert.ok(jours.has(new Date(base - i * J).toISOString().slice(0, 10)));
  assert.ok(p.length <= 7 + 4 + 6 + 1 && p.length >= 13);
  assert.ok(p.some((x) => base - x.at > 150 * J)); // un point de plus de 5 mois reste proposé
  const { par, ecartees } = chaines([...tetes, { id: 'x' }]);
  assert.equal(par.get('dev:a').length, 200); assert.deepEqual(ecartees, ['x']);
});

// Tests des sauvegardes : T-BAK-01 à T-BAK-04, et T-DEL-02 (partie locale : registre appliqué).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { backupJournal, verifyBackup, planRestore, applyRestore, serialize, autoBackup, verifyChain, chainOf, chainPoint, purgeErased, retained } from '../../src/infra/backup.js';
import { hashOf } from '../../src/core/canon.js';

const T0 = 1_794_000_000_000;
async function device(account = null) { let t = T0; const store = memoryStore(); const j = await openJournal({ store, account, now: () => (t += 1000) }); return { j, store, set: (x) => { t = x; } }; }
async function filled(account = null) {
  const d = await device(account);
  for (let i = 0; i < 12; i++) await d.j.record('answer', `kc:item:${i % 5}`, { ok: i % 2 === 0, ms: 800 + i });
  await d.j.record('pref', 'theme', { v: 'nuit' });
  const doc = d.j.newDocId(); const r = await d.j.revise(doc, 'Mon premier texte japonais : 今日は。');
  await d.j.revise(doc, 'Deuxième version', r.obj.id);
  return d;
}

test('T-BAK-01 aller-retour : sauvegarde vérifiée, restaurée dans une base vierge, même état', async () => {
  const a = await filled();
  const { text, backup } = await backupJournal(a.j, T0 + 5e6);
  assert.equal(backup.parts.ops.count, a.j.ops.length);
  const v = await verifyBackup(text);
  assert.ok(v.ok, v.errors.join());
  const b = await device();
  const plan = await planRestore(b.j, v.backup);
  assert.equal(plan.add.length, a.j.ops.length);
  const rep = await applyRestore(b.j, plan, T0 + 6e6);
  assert.ok(rep.ok && rep.traceSaved);
  const beforeTrace = (await import('../../src/core/derive.js')).derive(b.j.ops.filter((o) => o.type !== 'restore'));
  assert.equal(await hashOf(beforeTrace.view.docs), await hashOf(a.j.view.docs));
  assert.deepEqual(beforeTrace.view.learn, a.j.view.learn);
  assert.equal((await b.j.objects()).length, 2);
  assert.equal(b.j.view.restores.length, 1, 'restauration tracée');
  assert.equal((await b.store.listBackups()).filter((x) => x.kind === 'avant-restauration').length, 1, 'copie préalable');
});

test('T-BAK-02 sauvegarde corrompue : refusée, sans aucun effet', async () => {
  const a = await filled();
  const { backup } = await backupJournal(a.j, T0 + 5e6);
  const c = (f) => { const x = JSON.parse(serialize(backup)); f(x); return serialize(x); };
  const cases = {
    tronquée: serialize(backup).slice(0, 500),
    'opération modifiée': c((x) => { x.ops[0].payload.ok = !x.ops[0].payload.ok; }),
    'opération retirée': c((x) => { x.ops.pop(); }),
    'objet modifié': c((x) => { x.objs[0].content += ' !'; }),
    'empreinte générale': c((x) => { x.sha256 = '0'.repeat(64); }),
    'schéma plus récent': c((x) => { x.header.schema = 99; }),
    'autre format': c((x) => { x.header.format = 'kotonoha-v1'; }),
    'opération invalide recalculée': c((x) => { x.ops[0].payload.texte = 'texte libre'; }),
  };
  const b = await device(); const h0 = b.j.hash;
  for (const [name, txt] of Object.entries(cases)) {
    const v = await verifyBackup(txt);
    assert.equal(v.ok, false, name);
    assert.ok(v.errors.length, name);
  }
  assert.equal((await verifyBackup(cases['schéma plus récent'])).code, 'schema-newer');
  assert.equal(b.j.ops.length, 0); assert.equal(b.j.hash, h0);
});

test('T-BAK-03 restauration par union, partielle, par coupure, puis annulation ; autre compte refusé', async () => {
  const a = await filled();
  const { backup } = await backupJournal(a.j, T0 + 5e6);
  // union : n'ajoute que l'absent, ne retire rien
  const b = await device();
  await b.j.receive(a.j.ops.slice(0, 5), []);
  const mine = (await b.j.record('pref', 'aides', { v: true })).op.op;
  const plan = await planRestore(b.j, backup);
  assert.equal(plan.identical, 5); assert.equal(plan.add.length, a.j.ops.length - 5);
  const rep = await applyRestore(b.j, plan, T0 + 6e6);
  assert.ok(b.j.ops.some((o) => o.op === mine), 'rien n’est retiré');
  // annulation de la restauration : coupure qui liste les opérations ajoutées
  const und = await b.j.undoRestore(rep.added);
  assert.ok(und.saved);
  assert.equal(Object.keys(b.j.view.docs).length, 0);
  assert.equal(b.j.view.prefs.aides.v, true);
  assert.equal(b.j.ops.length, 5 + 1 + plan.add.length + 1 + 1, 'aucune opération supprimée');
  // l'annulation elle-même est annulable
  await b.j.uncut(und.cut);
  assert.equal(Object.keys(b.j.view.docs).length, 1);
  // partielle : documents seulement (DC-6), avec leurs objets
  const c = await device();
  const pp = await planRestore(c.j, backup, { mode: 'partielle', cats: ['DC-6'] });
  assert.deepEqual(Object.keys(pp.byCat), ['DC-6']);
  await applyRestore(c.j, pp, T0 + 7e6);
  assert.equal(Object.keys(c.j.view.learn).length, 0); assert.equal((await c.j.objects()).length, 2);
  // par coupure : revenir à une date
  const cut = await a.j.backToDate(a.j.ops[6].t, ['DC-2']);
  assert.ok(cut.saved && a.j.derived.neutralized.length > 0);
  await a.j.uncut(cut.cut); assert.equal(a.j.derived.neutralized.length, 0);
  // autre compte : toujours refusé en PH-1 (pas d'espace séparé)
  const other = await device('compte-b');
  assert.equal((await planRestore(other.j, backup)).code, 'autre-compte');
  assert.equal((await planRestore(other.j, backup, { allowOtherAccount: true })).code, 'autre-compte');
  // la sauvegarde est revérifiée par planRestore : un objet modifié est refusé sans effet
  const bad = JSON.parse(serialize(backup)); bad.objs[0].content += ' !';
  const r = await planRestore(c.j, bad);
  assert.equal(r.ok, false); assert.equal(r.code, 'altere');
});

test('M2 sauvegarde refusée si le magasin contient des opérations illisibles par cette version', async () => {
  const a = await filled();
  const raw = { ...a.j.ops[0], op: a.j.ops[0].op.slice(0, -4) + 'ffff', s: 99 };
  await a.store.appendOps([raw], [], { queue: false });
  await a.j.reload();
  assert.equal(a.j.status.updateRequired, true);
  await assert.rejects(backupJournal(a.j, T0 + 5e6), (e) => e.code === 'backup-incomplete');
});

test('M1 « revenir à une date » sur les documents ne lève jamais un effacement', async () => {
  const a = await filled();
  const head = Object.values(a.j.view.docs)[0].heads[0];
  const since = a.j.ops[a.j.ops.length - 1].t;
  await a.j.erase([head]);
  assert.ok(a.j.view.erase[head]);
  const cut = await a.j.backToDate(since, ['DC-6']);
  assert.ok(cut.saved);
  assert.ok(a.j.view.erase[head], 'l’effacement reste en vigueur');
  assert.ok(!a.j.derived.neutralized.includes(a.j.ops.find((o) => o.type === 'erase').op));
});

test('T-DEL-02 (local) un objet désigné par un effacement n’est jamais réintroduit par une restauration', async () => {
  const a = await filled();
  const { backup } = await backupJournal(a.j, T0 + 5e6); // contient les deux objets
  const b = await device();
  await applyRestore(b.j, await planRestore(b.j, backup), T0 + 6e6);
  const head = Object.values(b.j.view.docs)[0].heads[0];
  await b.j.erase([head]);
  const c = await device();
  await c.j.receive(b.j.ops, []); // C connaît l'effacement, pas les objets
  const plan = await planRestore(c.j, backup);
  assert.deepEqual(plan.objsRefused, [head]);
  await applyRestore(c.j, plan, T0 + 8e6);
  assert.ok(!(await c.j.objects()).some((o) => o.id === head));
});

test('T-BAK-04 chaîne automatique sur 420 jours : rotation par fusion, chaque point restaurable, purge des objets effacés', async () => {
  const a = await device();
  const day = 864e5;
  for (let k = 0; k < 420; k++) {
    a.set(T0 + k * day);
    await a.j.record('answer', `kc:item:${k % 9}`, { ok: k % 2 === 0 });
    if (k % 50 === 0) { const doc = a.j.newDocId(); await a.j.revise(doc, `texte du jour ${k}`); }
    const r = await autoBackup(a.j, T0 + k * day + 3600_000);
    assert.ok(r.check.ok, r.check.errors.join());
    if (k % 60 === 0 || k === 419) {
      const links = chainOf(await a.store.listBackups());
      const v = await verifyChain(links);
      assert.ok(v.ok, v.errors.join());
    }
  }
  const links = chainOf(await a.store.listBackups());
  assert.ok(links.length <= 7 + 4 + 12 + 1, `maillons : ${links.length}`);
  assert.equal(retained(links).size, links.length);
  // le dernier point restaure tout ; chaque point est un préfixe cohérent du journal
  const who = { account: a.j.account, dev: a.j.dev };
  const last = await chainPoint(links, links.length - 1, who);
  assert.equal(last.ops.length, a.j.ops.length);
  for (let i = 0; i < links.length; i++) {
    const p = await chainPoint(links, i, who);
    assert.equal(p.ops.length, links[i].cum.count); assert.equal(p.objs.length, links[i].cum.objs);
    assert.ok((await verifyBackup(serialize(p))).ok, `point ${i}`);
  }
  // restauration réelle d'un point intermédiaire dans une base vierge du même compte
  const mid = Math.floor(links.length / 2), pm = await chainPoint(links, mid, who);
  const b = await device();
  const rep = await applyRestore(b.j, await planRestore(b.j, serialize(pm)), T0 + 500 * day);
  assert.ok(rep.ok);
  assert.equal(b.j.ops.filter((o) => o.type !== 'restore').length, links[mid].cum.count);
  assert.equal((await b.j.objects()).length, links[mid].cum.objs);
  // deux sauvegardes automatiques concurrentes : aucun maillon en double, chaîne vérifiée
  const [x, y] = await Promise.all([autoBackup(a.j, T0 + 421 * day), autoBackup(a.j, T0 + 421 * day + 1)]);
  assert.ok(x.check.ok && y.check.ok);
  assert.equal(y.link.ops.length + x.link.ops.length, 0);
  // purge des objets effacés (liste fournie : l'état définitif E4 relève de PH-2)
  const objs = (await a.j.objects()).map((o) => o.id);
  const r = await purgeErased(a.store, [objs[0]]);
  assert.equal(r.purged, 1);
  const after = chainOf(await a.store.listBackups());
  assert.ok((await verifyChain(after)).ok);
  assert.ok(!after.some((l) => l.objs.some((o) => o.id === objs[0])));
  // un maillon suivant ne réintroduit pas l'objet purgé
  const nxt = await autoBackup(a.j, T0 + 430 * day);
  assert.ok(nxt.check.ok, nxt.check.errors.join());
  assert.ok(!chainOf(await a.store.listBackups()).some((l) => l.objs.some((o) => o.id === objs[0])), 'objet purgé réintroduit');
});

test('m8 chaîne : un maillon créé avec une heure antérieure au précédent (onglet en retard, horloge reculée) garde l’ordre de la chaîne', async () => {
  const a = await device();
  await a.j.record('answer', 'kc:item:1', { ok: true });
  const x = await autoBackup(a.j, T0 + 10_000);
  await a.j.record('answer', 'kc:item:2', { ok: false });
  const y = await autoBackup(a.j, T0 + 5_000);
  assert.ok(x.check.ok && y.check.ok, y.check.errors.join());
  assert.ok(y.link.at > x.link.at);
  const links = chainOf(await a.store.listBackups());
  assert.equal(links[links.length - 1].id, y.link.id);
  assert.ok((await verifyChain(links)).ok);
});

test('08 §10.1 avant une action risquée : copie complète vérifiée avant une coupure ou un effacement (objets à effacer exclus) ; un échec empêche l’action', async () => {
  let t = T0, j;
  const store = memoryStore();
  const { riskyBackupHook, RISKY_KEEP_MS } = await import('../../src/infra/backup.js');
  j = await openJournal({ store, now: () => (t += 1000), beforeRisky: riskyBackupHook(() => j, () => t) });
  for (let i = 0; i < 4; i++) await j.record('answer', `kc:item:${i}`, { ok: true });
  const r1 = await j.revise(j.newDocId(), 'texte gardé'), r2 = await j.revise(j.newDocId(), 'texte à effacer');
  await j.restart();
  let copies = (await store.listBackups()).filter((b) => b.kind === 'avant-coupure');
  assert.equal(copies.length, 1);
  const v = await verifyBackup(copies[0].text);
  assert.ok(v.ok); assert.equal(v.backup.ops.filter((o) => o.type === 'cut').length, 0, 'copie prise AVANT la coupure');
  await j.erase([r2.obj.id]);
  const e = (await store.listBackups()).find((b) => b.kind === 'avant-effacement');
  const ve = await verifyBackup(e.text);
  assert.ok(ve.ok);
  assert.deepEqual(ve.backup.objs.map((o) => o.id), [r1.obj.id], 'l’objet à effacer n’est pas copié');
  // échec de la copie : l'action n'a pas lieu
  const n = j.ops.length;
  const j2 = await openJournal({ store, now: () => (t += 1000), beforeRisky: async () => { throw Object.assign(new Error('disque plein'), { code: 'backup-check' }); } });
  await assert.rejects(j2.backToDate(T0, ['DC-6']), /disque plein/);
  await assert.rejects(j2.erase([r1.obj.id]), /disque plein/);
  assert.equal((await store.allOps()).length, n, 'rien n’a été écrit');
  // conservation de 90 jours
  t += RISKY_KEEP_MS + 5000;
  await j.backToDate(T0, ['DC-6']);
  copies = (await store.listBackups()).filter((b) => b.kind.startsWith('avant-'));
  assert.equal(copies.length, 1, 'les copies de plus de 90 jours sont retirées');
});

test('copie de sécurité altérée à l’écriture : relecture refusée ; restauration et action risquée abandonnées sans rien écrire', async () => {
  const { riskyBackupHook } = await import('../../src/infra/backup.js');
  // magasin dont les sauvegardes sont abîmées à l'enregistrement (support défaillant)
  const damaged = () => { const s = memoryStore(); return { ...s, name: s.name, async putBackup(b) { return s.putBackup({ ...b, text: b.text.slice(0, -2) + 'x}' }); } }; };
  const a = await filled();
  const { backup } = await backupJournal(a.j, T0 + 5e6);
  let t = T0;
  const store = damaged();
  const b = await openJournal({ store, now: () => (t += 1000) });
  const plan = await planRestore(b, backup);
  assert.ok(plan.ok);
  await assert.rejects(applyRestore(b, plan, T0 + 6e6), /copie préalable illisible/);
  assert.equal((await store.allOps()).length, 0, 'restauration : rien n’a été ajouté');
  let j;
  const s2 = damaged();
  j = await openJournal({ store: s2, now: () => (t += 1000), beforeRisky: riskyBackupHook(() => j, () => t) });
  await j.record('answer', 'kc:item:1', { ok: true });
  const r = await j.revise(j.newDocId(), 'texte');
  const n = (await s2.allOps()).length;
  await assert.rejects(j.restart(), /copie de sécurité illisible/);
  await assert.rejects(j.erase([r.obj.id]), /copie de sécurité illisible/);
  assert.equal((await s2.allOps()).length, n, 'action risquée : rien n’a été écrit');
});

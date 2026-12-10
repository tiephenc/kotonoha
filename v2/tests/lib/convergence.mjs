// T-SYNC-14 (partie locale de PH-1) : propriété de convergence (INV-08) sur des entrelacements
// aléatoires à graine fixe. Trois appareils simulés, chacun avec son journal sur un magasin en
// mémoire et une horloge décalée ; échanges partiels d'opérations, coupures, annulations, effacements,
// redémarrages depuis un instantané. Aucun serveur : la synchronisation réelle relève de PH-2.
// La fonction ne capture rien : elle est aussi exécutée dans les navigateurs (toString).

/**
 * @param {{openJournal: Function, memoryStore: Function, derive: Function, viewHash: Function, deriveFrom: Function}} deps
 * @param {number} seed @param {number} steps
 */
export async function runConvergence(deps, seed, steps) {
  const { openJournal, memoryStore, derive, viewHash, deriveFrom } = deps;
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const T0 = 1_794_000_000_000;
  let step = 0;
  const devs = [];
  for (let i = 0; i < 3; i++) {
    const skew = Math.floor(rnd() * 120_000) - 60_000;
    const store = memoryStore();
    devs.push({ store, skew, j: await openJournal({ store, now: () => T0 + skew + step * 1000 }) });
  }
  const docs = [], stats = { ops: 0, cuts: 0, uncuts: 0, erases: 0, restarts: 0, exchanges: 0, snapshots: 0 };
  const deliver = async (from, to, ids) => {
    const ops = from.j.ops.filter((o) => ids.has(o.op));
    const objs = (await from.j.objects()).filter((b) => ops.some((o) => o.payload?.obj?.id === b.id));
    await to.j.receive(ops, objs); stats.exchanges++;
  };
  for (step = 0; step < steps; step++) {
    const d = pick(devs), r = rnd();
    if (r < 0.30) await d.j.record('answer', pick(['kc:item:a', 'kc:item:b', 'kc:item:c', 'kc:item:d']), { ok: rnd() < 0.7, ms: Math.floor(rnd() * 5000) });
    else if (r < 0.40) await d.j.record('pref', pick(['rythme', 'theme', 'aides']), { v: pick(['a', 'b', 'c', 1, 2, true]) });
    else if (r < 0.45) await d.j.record('plan', `2026-11-${10 + Math.floor(rnd() * 9)}|kc:lecon:x`, { v: pick(['deplace', 'repos', null]) });
    else if (r < 0.55) {
      const docId = docs.length && rnd() < 0.6 ? pick(docs) : d.j.newDocId(); if (!docs.includes(docId)) docs.push(docId);
      const v = d.j.view.docs[docId]; await d.j.revise(docId, `texte ${seed}-${step}`, v?.heads?.length ? pick(v.heads) : null);
    } else if (r < 0.60 && docs.length) {
      const docId = pick(docs), v = d.j.view.docs[docId];
      if (v?.trash?.length && rnd() < 0.5) await d.j.untrash(docId, [pick(v.trash)]); else if (v) await d.j.trash(docId);
    } else if (r < 0.63) { const objs = Object.values(d.j.view.docs).flatMap((x) => x.heads); if (objs.length) { await d.j.erase([pick(objs)]); stats.erases++; } }
    else if (r < 0.67) { const c = rnd() < 0.5 ? await d.j.restart() : await d.j.backToDate(T0 + d.skew + Math.floor(rnd() * step) * 1000); if (c.cut) stats.cuts++; }
    else if (r < 0.70) { const cs = d.j.derived.cuts; if (cs.length) { await d.j.uncut(pick(cs).id); stats.uncuts++; } }
    else if (r < 0.75) { await d.j.snapshot(); stats.snapshots++; }
    else if (r < 0.80) { // redémarrage : nouveau journal sur le même magasin
      const old = d.j; d.j = await openJournal({ store: d.store, now: () => T0 + d.skew + step * 1000 }); stats.restarts++;
      if (d.j.hash !== old.hash) return { ok: false, seed, step, why: 'redémarrage : état différent' };
      if (d.j.started.fromSnapshot && d.j.started.snapshotAgrees === false) return { ok: false, seed, step, why: 'instantané divergent' };
    } else { // échange partiel, dans un ordre quelconque
      const to = pick(devs.filter((x) => x !== d)); const ids = new Set(d.j.ops.filter(() => rnd() < 0.6).map((o) => o.op));
      if (ids.size) await deliver(d, to, ids);
    }
  }
  stats.ops = new Set(devs.flatMap((x) => x.j.ops.map((o) => o.op))).size;
  // Diffusion complète, puis comparaison des états dérivés.
  for (const a of devs) for (const b of devs) if (a !== b) await deliver(a, b, new Set(a.j.ops.map((o) => o.op)));
  // Mêmes opérations partout (une empreinte égale ne suffit pas : une opération sans effet sur la vue pourrait manquer).
  const sets = devs.map((x) => x.j.ops.map((o) => o.op).sort().join(','));
  if (new Set(sets).size !== 1 || devs[0].j.ops.length !== stats.ops) return { ok: false, seed, why: 'ensembles d’opérations différents' };
  const hashes = devs.map((x) => x.j.hash);
  if (new Set(hashes).size !== 1) return { ok: false, seed, why: 'divergence', hashes };
  // Indépendance de l'ordre d'arrivée et chemin par instantané.
  const all = devs[0].j.ops, shuffled = [...all].sort(() => rnd() - 0.5);
  if ((await viewHash(derive(shuffled).view)) !== hashes[0]) return { ok: false, seed, why: 'ordre d’arrivée' };
  const snap = await devs[1].j.snapshot();
  const fromSnap = await deriveFrom(snap, all);
  if (!fromSnap || (await viewHash(fromSnap.view)) !== hashes[0]) return { ok: false, seed, why: 'instantané final' };
  const n = devs[0].j.derived;
  return { ok: true, seed, hash: hashes[0], ops: all, stats: { ...stats, neutralized: n.neutralized.length, activeCuts: n.cuts.length, late: n.late.length, conflicts: Object.values(n.view.docs).filter((x) => x.conflict).length, masked: Object.values(n.view.docs).reduce((k, x) => k + x.masked.length, 0) } };
}

// Migration V1 sur la base RÉELLE de l'apprenant : admise seulement avec accord explicite ET empreinte d'un export complet vérifié ;
// la sauvegarde préalable vérifiée est prise ; l'import s'annule en place, de façon réversible (coupure `undo-restore`), sans rien perdre.
// Export V1 SYNTHÉTIQUE (tests/lib/v1-synthetique.mjs) : aucune donnée réelle n'est lue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../../src/infra/store-memory.js';
import { openJournal } from '../../src/app/journal.js';
import { canonical } from '../../src/core/canon.js';
import { verifyBackup } from '../../src/infra/backup.js';
import { migrerV1, estMagasinDeTest } from '../../src/infra/migration-v1.js';
import { genererExportV1, texteExport, catalogueDe } from '../lib/v1-synthetique.mjs';
import { backupJournal } from '../../src/infra/backup.js';

const T0 = 1_794_000_000_000;

async function base() {
  const store = Object.assign(memoryStore(), { name: 'kotonoha2-local' });
  assert.equal(estMagasinDeTest(store), false, 'magasin traité comme une base réelle');
  let t = T0;
  const journal = await openJournal({ store, now: () => (t += 1000) });
  await journal.record('answer', 'kc:essai:existant', { ok: true, ctx: 'pratique' });
  await journal.record('pref', 'affichage.furigana', { v: false });
  return { store, journal };
}
const export1 = () => { const e = genererExportV1({ graine: 7 }); return { e, texte: texteExport(e), catalogue: catalogueDe(e.state) }; };

test('base réelle : refus sans accord, refus avec une empreinte invalide ; rien n’est écrit', async () => {
  const { store } = await base(), { texte, catalogue } = export1();
  const avant = canonical(await store.allOps());
  for (const accordReel of [null, { accord: false, exportVerifie: 'a'.repeat(64) }, { accord: true, exportVerifie: 'pas-une-empreinte' }, { accord: true }]) {
    await assert.rejects(migrerV1({ entree: texte, catalogue, mode: 'ecriture', store, now: () => T0, accordReel }), (x) => x.code === 'base-reelle-refusee');
  }
  assert.equal(canonical(await store.allOps()), avant);
  assert.equal((await store.listBackups()).length, 0, 'aucune sauvegarde préalable prise : la garde passe avant');
});

test('base réelle avec accord et export vérifié : import complet, sauvegarde préalable relue, annulation en place réversible', async () => {
  const { store, journal } = await base(), { texte, catalogue } = export1();
  const vueAvant = canonical({ learn: journal.view.learn, prefs: journal.view.prefs, docs: journal.view.docs });
  // L'export « récent » : sauvegarde complète construite, vérifiée, dont l'empreinte est passée à la migration.
  const exp = await backupJournal(journal, T0, 'complete');
  const v = await verifyBackup(exp.text);
  assert.equal(v.ok, true);
  const r = await migrerV1({ entree: texte, catalogue, mode: 'ecriture', store, now: () => T0, accordReel: { accord: true, exportVerifie: v.backup.sha256 ?? exp.sha256 } });
  assert.equal(r.ok, true, r.message);
  assert.ok(r.ops.length > 0);
  assert.equal(r.integrite.ok, true);
  const bak = (await store.listBackups()).find((b) => b.kind === 'avant-migration-v1');
  assert.ok(bak && (await verifyBackup(bak.text)).ok, 'sauvegarde préalable enregistrée et vérifiable');
  await journal.reload();
  assert.notEqual(canonical({ learn: journal.view.learn, prefs: journal.view.prefs, docs: journal.view.docs }), vueAvant, 'la progression V1 apparaît');
  // Les opérations importées partent vers les autres appareils (file d'envoi).
  const enFile = new Set(await store.pendingIds());
  assert.ok(r.ops.every((o) => enFile.has(o.op)));
  // Annulation : coupure qui neutralise exactement les opérations importées ; la vue revient à l'état d'avant.
  const c = await journal.undoRestore(r.ops.map((o) => o.op));
  assert.equal(c.saved, true);
  assert.equal(canonical({ learn: journal.view.learn, prefs: journal.view.prefs, docs: journal.view.docs }), vueAvant);
  // Rien n'est détruit : les opérations importées sont toujours dans le magasin, et l'annulation elle-même s'annule.
  const ids = new Set((await store.allOps()).map((o) => o.op));
  assert.ok(r.ops.every((o) => ids.has(o.op)));
  await journal.uncut(c.cut);
  assert.notEqual(canonical({ learn: journal.view.learn, prefs: journal.view.prefs, docs: journal.view.docs }), vueAvant);
});

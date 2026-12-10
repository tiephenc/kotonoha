// L20-01 · interface d'effacement : routage, présentation des états (domaine pur) et deux propriétés du module que l'écran affirme
// à l'apprenant (confirmation d'une annulation distante APRÈS le terme ; annulation distante demandée APRÈS le terme refusée).
// SERVEUR FACTICE : les règles y sont imitées, jamais éprouvées (ne valide pas PH-2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyser, hashPour, entreeCourante, SANS_CATALOGUE } from '../../src/ui/app/routeur.js';
import { presenter, termeFr, nbTextes, DELAI_HEURES, RANG } from '../../src/ui/app/effacement-etats.js';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { createSync } from '../../src/infra/sync.js';
import { createErasure } from '../../src/infra/effacement.js';
import { D_MS, M_MS } from '../../src/infra/effacement-etat.js';
import { fakeServer } from '../lib/serveur-factice.mjs';

test('routage : #/effacement est une vue connue, sans catalogue, rattachée à Réglages', () => {
  assert.deepEqual(analyser('#/effacement'), { vue: 'effacement' });
  assert.deepEqual(analyser('#/effacement/'), { vue: 'effacement' });
  assert.equal(analyser('#/effacement/x').vue, 'introuvable');
  assert.equal(analyser(hashPour('effacement')).vue, 'effacement');
  assert.equal(entreeCourante({ vue: 'effacement' }), 'reglages');
  assert.ok(SANS_CATALOGUE.includes('effacement'));
});

test('présentation : un état par situation, annulable seulement en E2 et E3, terme repris du lot', () => {
  const T = 1_794_000_000_000 + D_MS;
  const cas = [
    [{ phase: 'E2', sub: 'prepare' }, null, 'prepare', true],
    [{ phase: 'E2', sub: 'fige' }, { status: 'fige' }, 'prepare', true],
    [{ phase: 'E2', sub: 'envoye-non-confirme' }, { status: 'fige', tentative: true }, 'envoye', true],
    [{ phase: 'E2', sub: 'refuse', why: 'lot-different' }, { status: 'refuse' }, 'refuse', true],
    [{ phase: 'E3', sub: 'confirme', terme: T }, { status: 'lot' }, 'attente', true],
    [{ phase: 'E3', sub: 'marque', terme: T }, { status: 'marques' }, 'attente', true],
    [{ phase: 'E4', sub: 'confirme', terme: T }, { status: 'definitif' }, 'definitif', false],
    [{ phase: 'E4', sub: 'detruit-localement', terme: T }, { status: 'definitif' }, 'definitif', false],
    [{ phase: 'E4', sub: 'detruit', terme: T }, { status: 'detruit' }, 'detruit', false],
    [{ phase: 'E0', sub: 'annule' }, { status: 'annule' }, 'annule', false],
    [{ phase: 'E2', sub: 'annule-a-distance', confirmationRequise: true }, { status: 'annule', distant: true }, 'distant', false],
  ];
  for (const [d, rec, cle, annulable] of cas) { const p = presenter(d, rec); assert.equal(p.cle, cle, d.sub); assert.equal(p.annulable, annulable, d.sub); assert.ok(p.etat && p.detail, d.sub); }
  const att = presenter({ phase: 'E3', sub: 'confirme', terme: T }, { status: 'lot' });
  assert.ok(att.detail.includes(termeFr(T)), 'le terme est affiché');
  assert.equal(att.terme, T);
  assert.match(termeFr(T), /^\d{1,2} \S+ \d{4} à \d{2}:\d{2} UTC$/);
  assert.equal(DELAI_HEURES, 72);
  assert.equal(nbTextes(1), '1 texte'); assert.equal(nbTextes(3), '3 textes');
  assert.equal(presenter({ phase: 'E3', sub: 'marque', terme: T }, { status: 'marques', wantUnerase: true, foreign: true }).annulationEnAttente, true);
  assert.equal(presenter({ phase: 'E3', sub: 'marque', terme: T }, { status: 'marques', foreign: true }).etranger, true);
  assert.ok(RANG.distant < RANG.attente && RANG.attente < RANG.annule, 'ce qui demande une décision passe en premier');
});

test('la présentation n’utilise jamais l’horloge de l’appareil : même entrée, même sortie à deux dates', () => {
  const vrai = Date.now;
  const d = { phase: 'E3', sub: 'confirme', terme: 1_794_259_200_000 }, rec = { status: 'lot' };
  try { Date.now = () => 1; const a = JSON.stringify(presenter(d, rec)); Date.now = () => 9e12; assert.equal(JSON.stringify(presenter(d, rec)), a); } finally { Date.now = vrai; }
});

const T0 = 1_794_000_000_000;
async function device(server, uid, skew = 0) {
  let t = T0 + skew;
  const journal = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  const { remote } = server.login(uid);
  const sync = createSync({ journal, remote }), er = createErasure({ journal, remote });
  return { j: journal, sync, er, remote, cycle: async () => { await sync.cycle(); return er.cycle(); } };
}
async function annuleAilleurs() {
  const server = fakeServer(), uid = 'u-ui-1';
  const A = await device(server, uid), C = await device(server, uid, 500);
  await A.cycle(); await C.cycle();
  const { obj } = await A.j.revise(A.j.newDocId(), 'secret : himitsu');
  const { op: era } = await A.j.erase([obj.id]);
  await A.cycle(); await C.cycle();
  return { server, uid, A, C, obj: obj.id, era: era.subject };
}

test('annulation distante : confirmée sur l’appareil auteur APRÈS le terme et la marge, elle aboutit (le serveur l’avait acceptée avant T)', async () => {
  const { server, A, C, obj, era } = await annuleAilleurs();
  await C.er.annuler(era); // acceptée avant T
  await A.cycle();
  assert.equal((await A.er.annulationsDistantes()).length, 1);
  server.advance(D_MS + M_MS + 1000); // le terme ET la marge passent, A n'a pas confirmé
  await A.cycle(); await A.cycle();
  assert.equal((await A.er.annulationsDistantes()).length, 1, 'la demande attend toujours');
  assert.equal((await A.er.masque()).has(obj), true, 'rien n’est réexposé sans confirmation');
  assert.equal((await A.er.decrire(era)).confirmationRequise, true);
  assert.equal((await A.j.objects()).some((x) => x.id === obj), true, 'le texte n’a pas été détruit');
  assert.equal(server.admin.objs('u-ui-1').has(obj), false, 'rien n’est parti');
  await A.er.confirmerAnnulationDistante(era);
  await A.cycle(); await A.cycle();
  assert.equal((await A.er.masque()).has(obj), false);
  assert.equal(server.admin.objs('u-ui-1').has(obj), true, 'renvoyé après la confirmation');
});

test('annulation distante demandée APRÈS le terme : refusée par le serveur, l’effacement reste définitif', async () => {
  const { server, A, C, obj, era } = await annuleAilleurs();
  await A.cycle();
  server.advance(D_MS + 1000);
  await assert.rejects(C.er.annuler(era), (e) => e.code === 'erase-definitif' && /définitif le/.test(e.message));
  await A.cycle();
  assert.equal((await A.er.annulationsDistantes()).length, 0);
  assert.equal((await A.er.masque()).has(obj), true);
  server.advance(M_MS);
  await A.cycle(); await A.cycle();
  assert.equal((await A.er.etatObjet(obj)).phase, 'E4');
});

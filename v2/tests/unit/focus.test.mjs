// Focus (F-M09), machine d'états : horloge simulée, veille, bornes, gardes. Aucune horloge réelle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../../src/core/focus.js';

const MIN = 60_000, T0 = 1_000_000;
const e0 = () => F.creer({ travailMin: 25, pauseMin: 5 });

test('état initial : repos, durées par défaut 50/10, figé', () => {
  const e = F.creer();
  assert.deepEqual([e.phase, e.travailMin, e.pauseMin, e.finMs, e.resteMs, e.totalMs], ['idle', 50, 10, null, null, 0]);
  assert.ok(Object.isFrozen(e));
  assert.throws(() => { e.phase = 'work'; });
});

test('normalisation des durées : entiers, bornes 5–180 et 1–60, valeurs illisibles = défaut', () => {
  const n = F.normaliserDurees;
  assert.deepEqual(n(25, 5), { travailMin: 25, pauseMin: 5 });
  assert.deepEqual(n(4, 0), { travailMin: 5, pauseMin: 1 });
  assert.deepEqual(n(181, 61), { travailMin: 180, pauseMin: 60 });
  assert.deepEqual(n(5, 1), { travailMin: 5, pauseMin: 1 });
  assert.deepEqual(n(180, 60), { travailMin: 180, pauseMin: 60 });
  assert.deepEqual(n(24.6, 4.4), { travailMin: 25, pauseMin: 4 });
  assert.deepEqual(n('30', '7'), { travailMin: 30, pauseMin: 7 });
  assert.deepEqual(n('', NaN), { travailMin: 50, pauseMin: 10 });
  assert.deepEqual(n(undefined, 'abc'), { travailMin: 50, pauseMin: 10 });
  assert.deepEqual(n(Infinity, -Infinity), { travailMin: 50, pauseMin: 10 });
  assert.deepEqual(n(-3, null), { travailMin: 5, pauseMin: 10 });
});

test('cycle complet : démarrer, fin de bloc, pause, fin de pause, nouveau bloc', () => {
  let e = F.demarrer(e0(), T0);
  assert.equal(e.phase, 'work'); assert.equal(e.finMs, T0 + 25 * MIN); assert.equal(e.totalMs, 25 * MIN);
  let r = F.synchroniser(e, T0 + 25 * MIN - 1);
  assert.equal(r.etat, e); assert.deepEqual(r.evenements, []);
  r = F.synchroniser(e, T0 + 25 * MIN);
  assert.equal(r.etat.phase, 'wdone'); assert.deepEqual(r.evenements, [{ type: 'fin', phase: 'work', retardMs: 0 }]);
  e = F.lancerPause(r.etat, T0 + 26 * MIN);
  assert.equal(e.phase, 'brk'); assert.equal(e.finMs, T0 + 31 * MIN);
  r = F.synchroniser(e, T0 + 31 * MIN);
  assert.equal(r.etat.phase, 'bdone'); assert.deepEqual(r.evenements, [{ type: 'fin', phase: 'brk', retardMs: 0 }]);
  e = F.demarrer(r.etat, T0 + 40 * MIN);
  assert.equal(e.phase, 'work'); assert.equal(e.finMs, T0 + 65 * MIN);
});

test('enchaîner un bloc depuis « bloc terminé » sans pause', () => {
  const w = F.synchroniser(F.demarrer(e0(), T0), T0 + 25 * MIN).etat;
  const e = F.demarrer(w, T0 + 30 * MIN);
  assert.equal(e.phase, 'work'); assert.equal(e.finMs, T0 + 55 * MIN);
});

test('pause et reprise : le reste est figé, la nouvelle fin part de l\'heure de reprise', () => {
  let e = F.demarrer(e0(), T0);
  e = F.pause(e, T0 + 10 * MIN);
  assert.equal(e.finMs, null); assert.equal(e.resteMs, 15 * MIN);
  assert.equal(F.restantMs(e, T0 + 999 * MIN), 15 * MIN);
  assert.deepEqual(F.synchroniser(e, T0 + 999 * MIN).evenements, [], 'un bloc suspendu ne se termine jamais seul');
  e = F.reprendre(e, T0 + 100 * MIN);
  assert.equal(e.finMs, T0 + 115 * MIN); assert.equal(e.resteMs, null);
  assert.equal(F.restantMs(e, T0 + 105 * MIN), 10 * MIN);
});

test('pause et reprise sans effet hors de leur état', () => {
  const e = e0();
  assert.equal(F.pause(e, T0), e); assert.equal(F.reprendre(e, T0), e);
  const run = F.demarrer(e, T0);
  assert.equal(F.reprendre(run, T0 + 1), run, 'reprendre un bloc qui court ne change rien');
  const susp = F.pause(run, T0 + 1);
  assert.equal(F.pause(susp, T0 + 2), susp, 'suspendre deux fois ne change rien');
});

test('démarrer pendant un bloc (en cours ou suspendu) ne le relance pas', () => {
  const run = F.demarrer(e0(), T0);
  assert.equal(F.demarrer(run, T0 + 5 * MIN), run);
  const susp = F.pause(run, T0 + 5 * MIN);
  assert.equal(F.demarrer(susp, T0 + 6 * MIN), susp);
  const brk = F.lancerPause(F.synchroniser(run, T0 + 25 * MIN).etat, T0 + 25 * MIN);
  assert.equal(F.demarrer(brk, T0 + 26 * MIN), brk);
});

test('lancer la pause : seulement depuis « bloc terminé »', () => {
  const w = F.synchroniser(F.demarrer(e0(), T0), T0 + 25 * MIN).etat;
  const bdone = F.synchroniser(F.lancerPause(w, T0 + 25 * MIN), T0 + 30 * MIN).etat;
  assert.equal(bdone.phase, 'bdone');
  for (const e of [e0(), F.demarrer(e0(), T0), bdone]) assert.equal(F.lancerPause(e, T0 + 10 * MIN), e, e.phase);
});

test('passer : le travail devient « terminé », la pause devient un bloc de travail, le repos reste', () => {
  const run = F.demarrer(e0(), T0);
  const w = F.passer(run, T0 + 5 * MIN);
  assert.deepEqual([w.phase, w.finMs, w.resteMs, w.totalMs], ['wdone', null, null, 0]);
  const susp = F.passer(F.pause(run, T0 + 5 * MIN), T0 + 6 * MIN);
  assert.equal(susp.phase, 'wdone');
  const brk = F.lancerPause(w, T0 + 6 * MIN);
  const n = F.passer(brk, T0 + 7 * MIN);
  assert.deepEqual([n.phase, n.finMs], ['work', T0 + 7 * MIN + 25 * MIN]);
  const idle = e0();
  assert.equal(F.passer(idle, T0), idle);
  assert.equal(F.passer(w, T0), w);
});

test('arrêter : retour au repos, durées conservées, depuis tout état', () => {
  const durs = F.regler(F.creer(), 30, 7);
  for (const e of [durs, F.demarrer(durs, T0), F.pause(F.demarrer(durs, T0), T0 + 1), F.synchroniser(F.demarrer(durs, T0), T0 + 30 * MIN).etat]) {
    assert.deepEqual(F.arreter(e), { phase: 'idle', travailMin: 30, pauseMin: 7, totalMs: 0, finMs: null, resteMs: null });
  }
});

test('réglage des durées : refusé pendant un bloc, normalisé sinon', () => {
  const run = F.demarrer(e0(), T0);
  assert.equal(F.regler(run, 90, 15), run);
  const susp = F.pause(run, T0 + 1);
  assert.equal(F.regler(susp, 90, 15), susp);
  const r = F.regler(e0(), 1000, 0);
  assert.deepEqual([r.travailMin, r.pauseMin], [180, 1]);
  const w = F.synchroniser(run, T0 + 25 * MIN).etat;
  const x = F.regler(w, 30, 6);
  assert.deepEqual([x.travailMin, x.pauseMin], [30, 6]);
});

test('veille : après une très longue absence, une seule fin de bloc, retard mesuré, aucun rattrapage', () => {
  const e = F.demarrer(e0(), T0);
  const r = F.synchroniser(e, T0 + 25 * MIN + 8 * 3600_000);
  assert.equal(r.etat.phase, 'wdone');
  assert.deepEqual(r.evenements, [{ type: 'fin', phase: 'work', retardMs: 8 * 3600_000 }]);
  const r2 = F.synchroniser(r.etat, T0 + 99 * 3600_000);
  assert.equal(r2.etat, r.etat); assert.deepEqual(r2.evenements, [], 'un bloc terminé ne produit pas de nouvel évènement');
  assert.equal(F.restantMs(r.etat, T0), 5 * MIN, 'à « bloc terminé », on propose la durée de la pause');
});

test('veille pendant une pause : une seule fin de pause', () => {
  const b = F.lancerPause(F.synchroniser(F.demarrer(e0(), T0), T0 + 25 * MIN).etat, T0 + 25 * MIN);
  const r = F.synchroniser(b, T0 + 25 * MIN + 5 * MIN + 1234);
  assert.equal(r.etat.phase, 'bdone'); assert.deepEqual(r.evenements, [{ type: 'fin', phase: 'brk', retardMs: 1234 }]);
});

test('une commande reçue après l\'heure de fin applique d\'abord la fin du bloc', () => {
  const e = F.demarrer(e0(), T0);
  const tard = T0 + 30 * MIN;
  assert.equal(F.pause(e, tard).phase, 'wdone', 'pause après la fin : le bloc est fini, rien n\'est suspendu');
  assert.equal(F.reprendre(e, tard).phase, 'wdone');
  assert.equal(F.passer(e, tard).phase, 'wdone');
  assert.equal(F.lancerPause(e, tard).phase, 'brk', 'lancer la pause juste après une fin non synchronisée');
});

test('retour de l\'horloge en arrière : le reste reste borné à la durée du bloc', () => {
  const e = F.demarrer(e0(), T0);
  assert.equal(F.restantMs(e, T0 - 10 * MIN), 25 * MIN);
  assert.equal(F.progression(e, T0 - 10 * MIN), 0);
  assert.equal(F.pause(e, T0 - 10 * MIN).resteMs, 25 * MIN);
});

test('bornes du reste : jamais négatif, jamais au-delà du bloc', () => {
  const e = F.demarrer(e0(), T0);
  assert.equal(F.restantMs(e, T0), 25 * MIN);
  assert.equal(F.restantMs(e, T0 + 25 * MIN), 0);
  assert.equal(F.restantMs(e, T0 + 26 * MIN), 0);
  assert.equal(F.restantMs(F.creer(), T0), 50 * MIN);
});

test('progression : 0 au repos, croissante pendant le bloc, 1 à la fin', () => {
  const e = F.demarrer(e0(), T0);
  assert.equal(F.progression(F.creer(), T0), 0);
  assert.equal(F.progression(e, T0), 0);
  assert.equal(F.progression(e, T0 + 5 * MIN), 0.2);
  assert.equal(F.progression(F.pause(e, T0 + 5 * MIN), T0 + 99 * MIN), 0.2);
  assert.equal(F.progression(F.synchroniser(e, T0 + 25 * MIN).etat, T0), 1);
});

test('formatage : arrondi par excès, minutes au-delà de 59, jamais négatif', () => {
  assert.equal(F.formater(0), '00:00');
  assert.equal(F.formater(1), '00:01');
  assert.equal(F.formater(999), '00:01');
  assert.equal(F.formater(1000), '00:01');
  assert.equal(F.formater(1001), '00:02');
  assert.equal(F.formater(59_001), '01:00');
  assert.equal(F.formater(25 * MIN), '25:00');
  assert.equal(F.formater(90 * MIN), '90:00');
  assert.equal(F.formater(-5), '00:00');
});

test('délai avant le prochain changement d\'affichage', () => {
  const e = F.demarrer(e0(), T0);
  assert.equal(F.delaiAffichage(F.creer(), T0), null);
  assert.equal(F.delaiAffichage(F.pause(e, T0 + 1), T0 + 2), null);
  assert.equal(F.delaiAffichage(e, T0), 1000, 'sur un multiple de seconde : une seconde pleine');
  assert.equal(F.delaiAffichage(e, T0 + 300), 700);
  assert.equal(F.delaiAffichage(e, T0 + 999), 1);
  assert.equal(F.delaiAffichage(e, T0 + 25 * MIN), 0);
  for (const dt of [0, 1, 300, 999, 1500]) {
    const a = T0 + dt, d = F.delaiAffichage(e, a);
    assert.notEqual(F.formater(F.restantMs(e, a)), F.formater(F.restantMs(e, a + d)));
    assert.equal(F.formater(F.restantMs(e, a)), F.formater(F.restantMs(e, a + d - 1)));
  }
});

test('heure invalide : refusée', () => {
  const e = e0();
  for (const f of [F.demarrer, F.pause, F.reprendre, F.passer, F.lancerPause, F.synchroniser, F.restantMs]) assert.throws(() => f(e, NaN), TypeError);
  assert.throws(() => F.demarrer(e, undefined), TypeError);
  assert.throws(() => F.demarrer(e, '123'), TypeError);
});

test('la machine ne retient ni série, ni total, ni score (D-34)', () => {
  const champs = ['finMs', 'pauseMin', 'phase', 'resteMs', 'totalMs', 'travailMin'];
  assert.deepEqual(Object.keys(F.creer()).sort(), champs);
  let e = F.creer();
  for (let i = 0; i < 5; i++) {
    const t = T0 + i * 100 * MIN;
    e = F.synchroniser(F.demarrer(e, t), t + 60 * MIN).etat;
    e = F.synchroniser(F.demarrer(e, t + 61 * MIN), t + 99 * MIN).etat;
  }
  assert.deepEqual(Object.keys(e).sort(), champs);
});

test('déterminisme : mêmes entrées, mêmes états', () => {
  const run = () => { let e = F.creer({ travailMin: 25, pauseMin: 5 }); e = F.demarrer(e, T0); e = F.pause(e, T0 + 7 * MIN); e = F.reprendre(e, T0 + 9 * MIN); return F.synchroniser(e, T0 + 40 * MIN); };
  assert.deepEqual(run(), run());
});

test('le domaine n\'appelle ni Date, ni timers, ni DOM', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/core/focus.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const mot of ['Date', 'setTimeout', 'setInterval', 'document', 'window', 'performance', 'localStorage', 'Math\\.random', 'fetch']) assert.ok(!new RegExp('\\b' + mot + '\\b').test(src), mot);
});

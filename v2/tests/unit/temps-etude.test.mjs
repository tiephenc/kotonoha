// Temps d'étude actif : le chronomètre compte les moments d'activité (silences plafonnés), n'écrit pas les passages éclair, et la
// séance produite est une opération `session` valide du journal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerChrono, installerTempsEtude, PLAFOND, MIN_ACTIF, VUES_ETUDE } from '../../src/ui/app/temps-etude.js';
import { TYPES } from '../../src/core/ops.js';
import { newId } from '../../src/core/ids.js';

test('chronomètre : l’activité compte, un long silence est plafonné', () => {
  const c = creerChrono();
  c.debut(0);
  for (let t = 10e3; t <= 120e3; t += 10e3) c.activite(t);   // 2 min d'activité régulière
  c.activite(120e3 + 10 * 60e3);                             // 10 min sans rien : compte pour PLAFOND
  const s = c.fin(120e3 + 10 * 60e3);
  assert.deepEqual(s, { start: 0, end: 720e3, active: 120e3 + PLAFOND });
  assert.equal(c.enCours, false);
});

test('chronomètre : une séance trop courte n’est pas écrite', () => {
  const c = creerChrono();
  c.debut(1000); c.activite(1000 + MIN_ACTIF - 1);
  assert.equal(c.fin(1000 + MIN_ACTIF - 1), null);
  assert.equal(c.fin(5000), null, 'sans séance en cours, rien');
});

test('la séance écrite est une opération session valide', () => {
  const c = creerChrono(); const t0 = Date.UTC(2026, 11, 7, 9);
  c.debut(t0); c.activite(t0 + 60e3); const s = c.fin(t0 + 65e3);
  assert.equal(TYPES.session.subject(newId('ku', 'ses', t0)), true);
  assert.equal(TYPES.session.payload(s), true);
});

test('installation : l’étude ouvre une séance, la quitter l’écrit au journal', () => {
  let vue = 'lecon', t = 0; const ecrits = [];
  const cibles = () => { const l = {}; return { l, addEventListener: (e, f) => { l[e] = f; }, removeEventListener: () => {} }; };
  const doc = { visibilityState: 'visible', ...cibles() }, fen = cibles();
  const te = installerTempsEtude({ vueDe: () => vue, ecrire: (sujet, p) => ecrits.push([sujet, p]), maintenant: () => t, doc, fen });
  for (t = 20e3; t <= 180e3; t += 20e3) doc.l.keydown();
  vue = 'maison'; te.maj();
  assert.equal(ecrits.length, 1);
  assert.match(ecrits[0][0], /^ku:ses:/);
  assert.equal(ecrits[0][1].active, 200e3, "9 activités espacées de 20 s, puis 20 s avant de partir");
  t += 60e3; doc.l.pointerdown();                            // la maison n'est pas de l'étude
  vue = 'fiches'; te.maj(); t += 30e3; doc.l.keydown();
  doc.visibilityState = 'hidden'; doc.l.visibilitychange();  // arrière-plan : la séance s'écrit
  assert.equal(ecrits.length, 2);
  assert.equal(ecrits[1][1].active, 30e3);
  assert.ok(VUES_ETUDE.has('lecon') && !VUES_ETUDE.has('jeux'));
});

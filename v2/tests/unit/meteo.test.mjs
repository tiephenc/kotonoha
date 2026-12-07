// La météo de la maison : tirée au hasard par tranches de trois heures, selon la saison ; un éclair ne flashe jamais.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meteoDe, METEOS, LIBELLES, eclair, texteMeteo } from '../../src/ui/app/espaces/maison/meteo.js';
import { INTERNE } from '../../src/ui/app/espaces/maison/ambiance.js';

const annee = (saison, mois) => { const vus = new Map(); for (let j = 1; j <= 28; j++) for (const m of mois) for (let hr = 0; hr < 24; hr += 3) { const w = meteoDe(new Date(2026, m - 1, j, hr).getTime(), saison); vus.set(w, (vus.get(w) ?? 0) + 1); } return vus; };

test('météo : la même à la même heure, variée au fil des jours, fidèle à la saison', () => {
  const t = new Date(2026, 6, 14, 13, 5).getTime();
  assert.equal(meteoDe(t, 'ete'), meteoDe(t + 30 * 60000, 'ete')); // même tranche de trois heures
  const ete = annee('ete', [6, 7, 8]), hiver = annee('hiver', [12, 1, 2]), automne = annee('automne', [9, 10, 11]);
  for (const m of ['beau', 'pluie', 'orage', 'canicule', 'typhon']) assert.ok(ete.get(m) > 0, `été : ${m}`);
  for (const m of ['neige', 'brume', 'nuages']) assert.ok(hiver.get(m) > 0, `hiver : ${m}`);
  assert.ok(automne.get('typhon') > 0);
  assert.ok(!ete.has('neige') && !hiver.has('canicule') && !hiver.has('typhon'));
  assert.ok(ete.get('beau') < [...ete.values()].reduce((a, b) => a + b) * 0.6, 'il ne fait pas toujours beau');
  assert.equal(meteoDe(t, 'ete', 'orage'), 'orage'); assert.equal(meteoDe(t, 'ete', 'n’importe quoi'), meteoDe(t, 'ete'));
  for (const m of METEOS) assert.ok(LIBELLES[m] && texteMeteo(m).includes(' · '));
});

test('météo : un éclair monte en une demi-seconde au moins et s’éteint lentement (pas de flash)', () => {
  let max = 0, avant = 0, saut = 0;
  for (let t = 0.01; t < 600; t += 0.05) { const e = eclair(t); assert.ok(e >= 0 && e <= 1); saut = Math.max(saut, Math.abs(e - avant)); avant = e; max = Math.max(max, e); }
  assert.ok(max > 0.9); assert.ok(saut <= 0.11, `variation trop brusque : ${saut}`);
  assert.equal(eclair(0), 0); // mouvement réduit : le temps est figé à 0
});

test('météo : la pluie s’entend, le tonnerre roule, les oiseaux se taisent', () => {
  const { programme } = INTERNE;
  const beau = programme('jardin', false, 'ete', 'beau', true), orage = programme('jardin', false, 'ete', 'orage', true);
  assert.ok(orage.nappes.length > beau.nappes.length);
  assert.ok(orage.ev.some(([e]) => e === 'tonnerre')); assert.ok(!orage.ev.some(([e]) => e === 'oiseau' || e === 'semi'));
  assert.ok(programme('salon', false, 'ete', 'pluie', false).nappes.length > programme('salon', false, 'ete', 'beau', false).nappes.length);
  for (const m of METEOS) for (const [e] of programme('port', true, 'automne', m, true).ev) assert.ok(INTERNE.EVENEMENTS[e], e);
});

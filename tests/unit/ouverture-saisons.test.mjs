// Ouverture animée : choix de la saison (palette du site, sinon date), hasard déterministe des particules, quatre musiques.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAISONS, saisonOuverture, hasard } from '../../src/ui/app/ouverture/commun.js';
import { PROGRAMMES, RESUMES } from '../../src/ui/app/ouverture/musiques.js';

const html = (saison) => ({ dataset: saison ? { saison } : {} });

test('la saison de la palette du site prime ; sans palette (« classique »), celle de la date', () => {
  for (const s of SAISONS) assert.equal(saisonOuverture(html(s), 1), s);
  const attendu = ['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'ete', 'ete', 'ete', 'automne', 'automne', 'automne', 'hiver'];
  attendu.forEach((s, i) => assert.equal(saisonOuverture(html(null), i + 1), s, `mois ${i + 1}`));
  assert.equal(saisonOuverture(html('inconnue'), 7), 'ete');
});

test('hasard déterministe, dans [0, 1[', () => {
  const a = hasard(11), b = hasard(11);
  for (let i = 0; i < 200; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); }
});

test('une musique propre à chaque saison, calée entre 0 et 6,4 s', () => {
  for (const s of SAISONS) {
    assert.equal(typeof PROGRAMMES[s], 'function'); assert.equal(typeof RESUMES[s], 'function');
    // boîte d'instruments factice : on relève les instants demandés et les instruments joués
    const instants = [], joues = new Set();
    // objet audio factice : toute propriété, tout appel, toute affectation rendent ce même objet
    const tout = new Proxy(function () {}, { get: () => tout, apply: () => tout, set: () => true });
    const instrument = (nom) => new Proxy(function () {}, { get: () => tout, apply: () => { joues.add(nom); return tout; } });
    const k = new Proxy({ HZ: (m) => 440 * 2 ** ((m - 69) / 12), maintenant: 0,
      bref: (r, fn) => { instants.push(r); fn(r); }, nappe: (r, d, fn) => { instants.push(r, r + d); fn(r, d, false); } }, {
      get: (o, nom) => (nom in o ? o[nom] : instrument(nom)),
    });
    PROGRAMMES[s](k);
    assert.ok(instants.length > 20, s);
    assert.ok(Math.min(...instants) >= 0 && Math.max(...instants) <= 6.41, s);
    assert.ok(joues.size >= 5, `${s} : ${[...joues]}`);
  }
});

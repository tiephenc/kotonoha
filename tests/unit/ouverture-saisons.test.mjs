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

test('jours de fête : Nouvel An (1er-3 janv.), Tanabata (7 juil.), Obon (13-16 août)', async () => {
  const { FETES } = await import('../../src/ui/app/ouverture/fetes.js');
  const du = (m, j) => FETES.filter((f) => f.jours(m, j)).map((f) => f.id);
  assert.deepEqual(du(1, 1), ['nouvel-an']); assert.deepEqual(du(1, 3), ['nouvel-an']); assert.deepEqual(du(1, 4), []);
  assert.deepEqual(du(7, 7), ['tanabata']); assert.deepEqual(du(7, 8), []);
  assert.deepEqual(du(8, 13), ['obon']); assert.deepEqual(du(8, 16), ['obon']); assert.deepEqual(du(8, 17), []);
  for (const f of FETES) assert.ok(SAISONS.includes(f.saison));
});

test('fiches Histoire citées : japonais sans furigana, français sans diacritiques, pas de faux amis', async () => {
  const { fichesCitees } = await import('../../src/ui/app/espaces/histoire/citations.js');
  const ids = (t) => fichesCitees(t).map((f) => f.id);
  assert.deepEqual(ids('京{きょう}都{と}へ行{い}きます。'), ['kyoto']);
  assert.deepEqual(ids('Je vais à Kyoto, puis à Osaka.'), ['kyoto', 'osaka']);
  assert.ok(ids('東京{とうきょう}に住{す}んでいます。').includes('edo'));
  assert.deepEqual(ids('日光{にっこう}を浴{あ}びる。'), []); // 日光 : aussi « lumière du soleil »
  assert.deepEqual(ids('Les Osakaïens'), []); // mot entier seulement
  assert.equal(fichesCitees('京都 大阪 富士山 東京 奈良', 2).length, 2);
});

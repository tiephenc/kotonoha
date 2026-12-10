// Les jeux de la maison : l'enquête est cohérente (chaque choix mène à une scène, chaque fin est atteignable, assez d'indices
// pour conclure), le quiz tire des questions distinctes aux réponses distinctes, la pêche use le papier comme prévu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, INDICES, DEDUCTION, FINS, finPour, MIN_INDICES, lirePartie, NOMS } from '../../src/ui/app/espaces/maison/enquete.js';
import { QUESTIONS, tirer, PAR_PARTIE, verdict } from '../../src/ui/app/espaces/maison/quiz.js';
import { usure, chance } from '../../src/ui/app/espaces/maison/kingyo.js';
import { peindre, LIEUX_IMAGE, PERSONNAGES, LARGEUR, HAUTEUR } from '../../src/ui/app/espaces/maison/enquete-art.js';
import { segmenterFurigana } from '../../src/core/catalogue.js';

test('enquête : chaque choix mène à une scène, chaque locuteur, lieu et personnage existe', () => {
  for (const [id, s] of Object.entries(SCENES)) {
    assert.ok(s.lignes.length > 0, id);
    assert.ok(LIEUX_IMAGE.includes(s.lieu), `${id} : lieu ${s.lieu}`);
    for (const p of s.qui) assert.ok(PERSONNAGES.includes(p), `${id} : ${p}`);
    for (const [qui, texte, ja] of s.lignes) {
      assert.ok(qui in NOMS, `${id} : ${qui}`); assert.ok(texte.length > 3);
      if (ja) assert.doesNotThrow(() => segmenterFurigana(ja), ja);
    }
    for (const c of s.suite ?? []) { assert.ok(c.vers in SCENES, `${id} -> ${c.vers}`); if (c.si) assert.ok(c.si in INDICES); }
    for (const i of s.indices ?? []) assert.ok(i in INDICES, i);
  }
});

test('enquête : tous les indices se trouvent, la déduction s’ouvre, les trois fins sont atteignables', () => {
  const trouves = new Set(Object.values(SCENES).flatMap((s) => s.indices ?? []));
  assert.deepEqual([...trouves].sort(), Object.keys(INDICES).sort());
  assert.ok(trouves.size >= MIN_INDICES);
  const fins = new Set();
  const [qui, pourquoi, ou] = DEDUCTION;
  for (const [a] of qui.rep) for (const [b] of pourquoi.rep) for (const [c] of ou.rep) fins.add(finPour({ qui: a, pourquoi: b, ou: c }));
  assert.deepEqual([...fins].sort(), Object.keys(FINS).sort());
  assert.equal(finPour({ qui: 'duo', pourquoi: 'reparer', ou: 'cabane' }), 'grues');
  for (const f of Object.keys(FINS)) assert.ok(`fin-${f}` in SCENES);
});

test('enquête : une partie abîmée redonne une partie neuve, les fins trouvées restent', () => {
  const stock = (v) => ({ getItem: () => v });
  assert.equal(lirePartie(stock('{pas du json')).scene, 'intro');
  const p = lirePartie(stock(JSON.stringify({ scene: 'inconnue', fins: ['grues', 'x'], indices: ['cle'] })));
  assert.equal(p.scene, 'intro'); assert.deepEqual(p.fins, ['grues']);
  const q = lirePartie(stock(JSON.stringify({ scene: 'quartier', ligne: 99, indices: ['cle', 'cle', 'faux'], rep: { qui: 'duo', ou: 'lune' } })));
  assert.equal(q.ligne, 0); assert.deepEqual(q.indices, ['cle']); assert.deepEqual(q.rep, { qui: 'duo' });
});

test('quiz : quarante questions, quatre réponses distinctes, tirage sans doublon', () => {
  assert.ok(QUESTIONS.length >= 40);
  for (const [q, bonne, fausses, info] of QUESTIONS) {
    assert.equal(new Set([bonne, ...fausses]).size, 4, q);
    assert.ok(q.endsWith('?') && info.length > 10, q);
  }
  let graine = 1; const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const t = tirer(PAR_PARTIE, hasard);
  assert.equal(t.length, PAR_PARTIE);
  assert.equal(new Set(t.map((x) => x.q)).size, PAR_PARTIE);
  for (const x of t) assert.equal(x.reps[x.bonne], QUESTIONS.find(([q]) => q === x.q)[1]);
  assert.ok(verdict(0) && verdict(PAR_PARTIE).includes('parfait'));
});

test('kingyo : le papier s’use plus vite en allant vite, les gros poissons sont plus durs', () => {
  assert.ok(usure(1, 0) > 0);
  assert.ok(usure(1, 300) > usure(1, 20) * 3);
  assert.ok(chance(1, false) > chance(1, true));
  assert.equal(chance(0, false), 0);
});

test('images : chaque décor et chaque personnage se peint sans erreur', () => {
  const g = { fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, fillRect() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {} };
  for (const l of LIEUX_IMAGE) for (const nuit of [false, true]) peindre(g, l, PERSONNAGES.slice(0, 2), 1.5, nuit);
  for (const p of PERSONNAGES) peindre(g, 'rue', [p], 0);
  assert.ok(LARGEUR === 80 && HAUTEUR === 40);
});

// Écriture interactive des kana : yōon (きゃ…ぴょ, キャ…ピョ) et petits kana (ゃ, っ, ぁ…), reconnaissance de la taille et de la position du petit signe
// (core/kana-yoon.js), sur les VRAIS tracés KanjiVG de donnees/niv0/kana-traces.json. Seuils provisoires [Hyp] : ces tests fixent le comportement attendu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dispositionYoon, dispositionPetit, preparerDisposition, corrigerDisposition, traceDeDisposition, boiteAttendue, DISPOSITION } from '../../src/core/kana-yoon.js';
import { itemsEcriture, groupesEcriture } from '../../src/core/niv0-ecriture.js';
import { groupesParcours } from '../../src/core/niv0-lecon.js';

const lire = (p) => JSON.parse(readFileSync(new URL(`../../donnees/${p}`, import.meta.url), 'utf8'));
const KANA = lire('niv0/kana.json'), TRACES = lire('niv0/kana-traces.json');
const ITEMS = itemsEcriture(KANA, TRACES);
const prepare = (entreeId) => preparerDisposition(ITEMS.find((i) => i.entreeId === entreeId).disposition);
const KYA = prepare('niv0:hira:kya');
const NB1 = TRACES.kana['niv0:hira:ki'].traits.length;      // き : 4 traits ; ゃ : 3 traits
function alea(graine) { let a = graine; return () => (a = (a * 1664525 + 1013904223) >>> 0) / 2 ** 32; }
const trembler = (trace, amp, g = alea(7)) => trace.map((t) => { let ox = 0, oy = 0; return t.map(([x, y]) => { ox = ox * 0.7 + (g() - 0.5) * amp; oy = oy * 0.7 + (g() - 0.5) * amp; return [x + ox, y + oy]; }); });
const transformer = (trace, s, dx, dy) => trace.map((t) => t.map(([x, y]) => [x * s + dx, y * s + dy]));
/** Transforme seulement les traits du petit signe (indices ≥ nb1) : échelle k autour du centre du petit signe attendu, puis décalage. */
function surPetit(pd, trace, k, dx = 0, dy = 0) {
  const b = pd.parties.at(-1).place.boite, c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], n1 = pd.nb - pd.parties.at(-1).modele.traits.length;
  return trace.map((t, i) => (i < n1 ? t : t.map(([x, y]) => [c[0] + (x - c[0]) * k + dx, c[1] + (y - c[1]) * k + dy])));
}
const types = (r) => r.diagnostics.map((d) => d.type);

test('yōon : 66 items (33 hiragana, 33 katakana), identité stable, deux parties, hors parcours exclus', () => {
  const yoon = ITEMS.filter((i) => i.disposition?.parties.length === 2);
  assert.equal(yoon.length, 66);
  assert.equal(yoon.filter((i) => i.ecriture === 'hiragana').length, 33);
  assert.equal(yoon.filter((i) => i.ecriture === 'katakana').length, 33);
  assert.ok(yoon.every((i) => /^niv0:item:ecriture:(hira|kata):[a-z]+$/.test(i.id) && i.facette === 'S-ECR' && i.disposition.parties[1].petit));
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  assert.equal(ITEMS.length, 163 + 66);
  assert.ok(!ITEMS.some((i) => ['dya', 'dyu', 'dyo'].some((c) => i.entreeId.endsWith(`:${c}`))));
  // le dakuten et le handakuten sont couverts : ぎゃ (ぎ + ゃ), ぴょ (ぴ + ょ), じゃ, ジュ
  for (const id of ['niv0:hira:gya', 'niv0:hira:pyo', 'niv0:hira:ja', 'niv0:kata:ju', 'niv0:kata:cha']) assert.ok(ITEMS.some((i) => i.entreeId === id), id);
  assert.equal(ITEMS.find((i) => i.entreeId === 'niv0:hira:gya').traits.length, TRACES.kana['niv0:hira:gi'].traits.length + TRACES.kana['niv0:hira:xya'].traits.length);
});

test('tous les groupes du parcours ont maintenant leurs signes (yōon compris) ; chaque signe a un item', () => {
  const g = groupesEcriture(groupesParcours(KANA), TRACES);
  const signes = g.flatMap((x) => x.signes);
  assert.ok(signes.every((s) => ITEMS.some((i) => i.entreeId === s.id)));
  const attendus = KANA.entrees.filter((e) => e.parcours !== false).length;
  assert.equal(signes.length, attendus);
  // ordre des étapes : base → dakuten → yōon → petit っ (hiragana), puis katakana dans le même ordre, avec ー après le petit ッ
  const etapes = [...new Set(g.map((x) => x.etape))];
  const pos = (e) => etapes.indexOf(e);
  assert.ok(pos('hira-rangees') < pos('hira-dakuten') && pos('hira-dakuten') < pos('hira-yoon') && pos('hira-yoon') < pos('hira-sokuon'));
  assert.ok(pos('hira-sokuon') < pos('kata-voyelles') && pos('kata-dakuten') < pos('kata-yoon') && pos('kata-yoon') < pos('kata-sokuon') && pos('kata-sokuon') < pos('kata-choon'));
});

test('un yōon reproduit (trait par trait, dans l’ordre) est reconnu, quelle que soit la taille ou la place du dessin dans la zone', () => {
  const modele = traceDeDisposition(KYA);
  const r = corrigerDisposition(KYA, modele);
  assert.equal(r.reussi, true); assert.equal(r.score, 100); assert.deepEqual(r.diagnostics, []); assert.equal(r.nbAttendus, 7); assert.equal(r.nbTraces, 7);
  assert.equal(corrigerDisposition(KYA, transformer(modele, 0.6, 20, 30)).reussi, true);
  assert.equal(corrigerDisposition(KYA, transformer(modele, 2, -40, -60)).reussi, true);
  assert.equal(corrigerDisposition(KYA, trembler(transformer(modele, 0.8, 12, 10), 3)).reussi, true);
});

test('les 66 yōon : tracé fidèle, réduit et décalé, avec tremblement léger → reconnu', () => {
  for (const it of ITEMS.filter((i) => i.disposition?.parties.length === 2)) {
    const pd = preparerDisposition(it.disposition), m = traceDeDisposition(pd);
    assert.equal(corrigerDisposition(pd, m).reussi, true, `${it.caractere} fidèle`);
    const r = corrigerDisposition(pd, trembler(transformer(m, 0.7, 15, 12), 2.5));
    assert.equal(r.reussi, true, `${it.caractere} : ${r.diagnostics.map((d) => d.message)}`);
  }
});

test('petit signe tracé en grand : diagnostic « trop grand », trait(s) du petit signe en faute ; un peu plus grand reste toléré', () => {
  const m = traceDeDisposition(KYA);
  const r = corrigerDisposition(KYA, surPetit(KYA, m, 1.8));
  assert.equal(r.reussi, false); assert.deepEqual(types(r), ['trop-grand']);
  assert.match(r.diagnostics[0].message, /Le petit signe est trop grand/);
  assert.equal(r.diagnostics[0].trait, NB1 + 1);
  assert.deepEqual(r.fautifs, [5, 6, 7]);
  assert.ok(r.score <= 99);
  // même un signe tracé « plein format » (taille du premier) est refusé
  assert.deepEqual(types(corrigerDisposition(KYA, surPetit(KYA, m, 1.5))), ['trop-grand']);
  assert.equal(corrigerDisposition(KYA, surPetit(KYA, m, 1.2)).reussi, true);
});

test('petit signe tracé trop petit : diagnostic « trop petit »', () => {
  const r = corrigerDisposition(KYA, surPetit(KYA, traceDeDisposition(KYA), 0.4));
  assert.deepEqual(types(r), ['trop-reduit']); assert.match(r.diagnostics[0].message, /trop petit/);
});

test('petit signe mal placé : trop haut, trop à gauche, trop à droite (diagnostic de position, avec la consigne)', () => {
  const m = traceDeDisposition(KYA);
  const haut = corrigerDisposition(KYA, surPetit(KYA, m, 1, 0, -32));
  assert.deepEqual(types(haut), ['position-petit']); assert.match(haut.diagnostics[0].message, /trop haut\. Il se pose sur la même ligne du bas/);
  const gauche = corrigerDisposition(KYA, surPetit(KYA, m, 1, -85, 0));
  assert.deepEqual(types(gauche), ['position-petit']); assert.match(gauche.diagnostics[0].message, /trop à gauche/);
  const droite = corrigerDisposition(KYA, surPetit(KYA, m, 1, 55, 0));
  assert.deepEqual(types(droite), ['position-petit']); assert.match(droite.diagnostics[0].message, /trop à droite/);
  const bas = corrigerDisposition(KYA, surPetit(KYA, m, 1, 0, 35));
  assert.match(bas.diagnostics[0].message, /trop bas/);
  assert.deepEqual(haut.fautifs, [5, 6, 7]);
});

test('petit signe à la hauteur du centre du premier (au lieu de la ligne du bas) : refusé', () => {
  // le petit signe attendu a son pied vers y = 95 ; centré verticalement sur き (y ≈ 52) il aurait son pied vers y ≈ 74
  assert.deepEqual(types(corrigerDisposition(KYA, surPetit(KYA, traceDeDisposition(KYA), 1, 0, -21))), ['position-petit']);
});

test('yōon : traits manquants, en trop, à l’envers ou dans le mauvais ordre : diagnostics numérotés sur le signe entier', () => {
  const m = traceDeDisposition(KYA);
  const manque = corrigerDisposition(KYA, m.slice(0, -1));
  assert.equal(manque.reussi, false); assert.ok(types(manque).includes('nombre')); assert.ok(types(manque).includes('manquant'));
  const entrop = corrigerDisposition(KYA, [...m, [[10, 10], [60, 80]]]);
  assert.ok(types(entrop).includes('nombre'));
  // dernier trait du petit signe tracé à l'envers : numéro 7 (et non 3)
  const envers = m.map((t, i) => (i === 6 ? [...t].reverse() : t));
  const r = corrigerDisposition(KYA, envers);
  assert.deepEqual(types(r), ['sens']); assert.match(r.diagnostics[0].message, /Le trait 7 est tracé à l’envers/); assert.deepEqual(r.fautifs, [7]);
  // deux traits du premier signe échangés : l'ordre est signalé avec les bons numéros
  const ordre = [m[1], m[0], ...m.slice(2)];
  assert.ok(types(corrigerDisposition(KYA, ordre)).includes('ordre'));
  assert.equal(corrigerDisposition(KYA, []).diagnostics[0].type, 'vide');
});

test('petit kana seul (っ, ゃ, ぁ) : petit, en bas à gauche de la case → reconnu ; en grand ou au centre → diagnostic', () => {
  for (const id of ['niv0:hira:xtsu', 'niv0:kata:xtsu', 'niv0:hira:xya', 'niv0:kata:xyu', 'niv0:hira:xa']) {
    const pd = prepare(id), m = traceDeDisposition(pd);
    assert.equal(pd.parties.length, 1);
    const b = pd.parties[0].place.boite;
    assert.ok(b.x0 >= DISPOSITION.gauche - 0.01 && b.x1 < 70 && Math.abs(b.y1 - DISPOSITION.bas) < 0.01, `${id} : coin bas gauche ${JSON.stringify(b)}`);
    assert.equal(corrigerDisposition(pd, m).reussi, true, id);
    assert.equal(corrigerDisposition(pd, trembler(m, 2)).reussi, true, `${id} tremblé`);
    // tracé « plein format » (pas de recalage possible pour le jugement de la taille) : trop grand
    const grand = corrigerDisposition(pd, transformer(m, 2, -50, -50));
    assert.deepEqual(types(grand), ['trop-grand'], id);
    assert.match(grand.diagnostics[0].message, /Le signe est trop grand : un petit kana tient dans le coin en bas à gauche/);
    // même taille, mais au centre de la case : position
    const centre = corrigerDisposition(pd, transformer(m, 1, 24, -24));
    assert.deepEqual(types(centre), ['position-petit'], id);
    assert.match(centre.diagnostics[0].message, /Un petit kana se place en bas à gauche de la case/);
  }
});

test('petit kana seul : trop petit, trait en trop, vide', () => {
  const pd = prepare('niv0:hira:xtsu'), m = traceDeDisposition(pd);
  assert.deepEqual(types(corrigerDisposition(pd, transformer(m, 0.4, 20, 60))), ['trop-reduit']);
  assert.equal(corrigerDisposition(pd, []).diagnostics[0].type, 'vide');
  assert.ok(types(corrigerDisposition(pd, [...m, [[5, 5], [80, 20]]])).includes('nombre'));
});

test('disposition : géométrie (petit signe à 0,75, case entière + case étroite), boîte attendue', () => {
  assert.equal(DISPOSITION.echelle, 0.75);
  const d = dispositionYoon(TRACES.kana['niv0:hira:ki'].traits, TRACES.kana['niv0:hira:xya'].traits);
  assert.equal(d.largeur, DISPOSITION.largeurYoon);
  const b = boiteAttendue(d.parties[1]);
  assert.ok(b.x0 >= 109 + DISPOSITION.gauche - 0.01 && b.x1 <= d.largeur, 'dans la seconde case');
  assert.equal(Math.round(b.y1), DISPOSITION.bas);
  assert.equal(dispositionPetit(TRACES.kana['niv0:hira:xtsu'].traits).largeur, 109);
  assert.deepEqual(boiteAttendue(d.parties[0]), preparerDisposition(d).parties[0].place.boite);
});

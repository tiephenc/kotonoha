// La maison : pièces, poses d'objets, compagnons, récompenses (trophées, carnets), teintes de l'avatar et géométrie des pièces
// (sans navigateur). Les valeurs écrites dans le journal doivent passer sa validation (minuscules, 32 caractères au plus).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { possede, choixValide } from '../../src/core/boutique.js';
import { TROPHEES } from '../../src/core/jeu.js';
import { OBJETS, OBJET, ECHOPPES, PIECES, PIECE_ID, RECOMPENSES, EFFETS, SURFACES, surfaceDe } from '../../src/ui/app/espaces/maison/catalogue.js';
import { lirePose, textePose, sujetPose, sujetCompagnon, sujetAvatar, piecesOuvertes, imageObjet } from '../../src/ui/app/espaces/maison/etat.js';
import { PEAUX, CHEVEUX, teinteValide, marcher, pattes, miroir, COMPAGNONS } from '../../src/ui/app/espaces/maison/avatar.js';
import { PALETTE, taille } from '../../src/ui/app/espaces/maison/pixel.js';
import * as IM from '../../src/ui/app/espaces/maison/images-maison.js';
import { W, H, GEOMETRIE, borner, destination, chemin, dansObstacle, meubleEn } from '../../src/ui/app/espaces/maison/geometrie.js';

const SUJET = /^[a-z][a-z0-9._-]{0,63}$/, VALEUR = /^[a-z0-9][a-z0-9._-]{0,31}$/;

test('les récompenses ne s’achètent pas : elles sont à soi seulement une fois débloquées', () => {
  const daruma = OBJET.daruma, parapluie = OBJET.parapluie;
  assert.equal(possede(daruma, new Map()), false);
  assert.equal(possede(daruma, new Map([['daruma', 0]])), false);
  assert.equal(possede(daruma, new Map(), new Set(['daruma'])), true);
  assert.equal(possede(parapluie, new Map(), new Set(['parapluie'])), true);
  assert.equal(choixValide('compagnon-lapin', OBJETS, new Map(), null), null);
  assert.equal(choixValide('compagnon-lapin', OBJETS, new Map(), null, new Set(['compagnon-lapin'])), 'compagnon-lapin');
});

test('chaque récompense renvoie à un trophée existant ou à un carnet du coin cinéma', () => {
  const trophees = new Set(TROPHEES.map((t) => t.id));
  for (const o of RECOMPENSES) {
    assert.equal(o.prix, 0, o.id);
    assert.ok(!!o.succes !== !!o.film, `${o.id} : trophée ou carnet`);
    if (o.succes) assert.ok(trophees.has(o.succes), `${o.id} : trophée ${o.succes}`);
    if (o.film) assert.equal(OBJET[o.film]?.type, 'recos', `${o.id} : carnet ${o.film}`);
    assert.ok(imageObjet(o), `${o.id} : image`);
  }
  assert.ok(Object.values(ECHOPPES).flat().every((o) => !o.succes && !o.film), 'rien de tout cela en échoppe');
});

test('les pièces : salon et chambre ouverts, jardin et toit avec une clé vendue en voyage', () => {
  assert.deepEqual(piecesOuvertes(new Map()), ['salon', 'chambre']);
  for (const p of PIECES.filter((x) => x.cle)) {
    const cle = OBJET[p.cle];
    assert.equal(cle?.type, 'piece', p.id); assert.equal(cle.piece, p.id); assert.ok(cle.prix > 0 && cle.ville, `${p.id} : clé en vente`);
  }
  assert.deepEqual(piecesOuvertes(new Map([['cle-toit', 60]])), ['salon', 'chambre', 'toit']);
  for (const p of PIECES) assert.ok(GEOMETRIE[p.id], `${p.id} : géométrie`);
});

test('les préférences de la maison passent la validation du journal', () => {
  for (const o of OBJETS) { assert.match(sujetPose(o.id), SUJET, o.id); assert.match(sujetCompagnon(o.id), SUJET, o.id); }
  for (const p of ['tenue', 'coiffure', 'coiffe', 'accessoire', 'peau', 'cheveux', 'compagnon']) assert.match(sujetAvatar(p), SUJET);
  for (const [v] of [...PEAUX, ...CHEVEUX]) assert.match(v, VALEUR, v);
  for (const p of PIECES) for (const [x, y] of [[0, 0], [W, H], [383.6, 215.4]]) {
    const v = textePose(p.id, x, y); assert.match(v, VALEUR, v); assert.deepEqual(lirePose(v), { piece: p.id, x: Math.round(x), y: Math.round(y) });
  }
  assert.equal(lirePose('aucun'), null); assert.equal(lirePose('cave.1.2'), null); assert.equal(lirePose('salon.1'), null); assert.equal(lirePose(42), null);
});

test('teintes de l’avatar : les anciens réglages (lettres de palette) sont repris, l’inconnu revient au défaut', () => {
  assert.equal(teinteValide(PEAUX, 'f'), 'mate'); assert.equal(teinteValide(PEAUX, 'd'), 'foncee'); assert.equal(teinteValide(PEAUX, 'F'), 'claire');
  assert.equal(teinteValide(CHEVEUX, 'S'), 'gris'); assert.equal(teinteValide(CHEVEUX, 'roux'), 'roux');
  assert.equal(teinteValide(PEAUX, 'vert'), 'claire'); assert.equal(teinteValide(CHEVEUX, null), 'noirs');
});

test('décorations : surface connue, effet sur une image existante, images de la maison bien formées', () => {
  for (const o of OBJETS.filter((x) => x.type === 'deco')) assert.ok(SURFACES[surfaceDe(o)], o.id);
  const cles = new Set(OBJETS.map((o) => o.cle));
  for (const k of Object.keys(EFFETS)) assert.ok(cles.has(k), `effet sans objet : ${k}`);
  for (const [groupe, liste] of Object.entries(IM)) for (const [k, img] of Object.entries(liste)) {
    const t = taille(img);
    img.forEach((l, y) => { assert.equal(l.length, t.w, `${groupe}.${k} : ligne ${y}`); for (const ch of l) assert.ok(ch === '.' || PALETTE[ch], `${groupe}.${k} : « ${ch} »`); });
  }
  for (const [k, img] of Object.entries(COMPAGNONS)) {
    assert.equal(taille(img).w, 16, k); assert.equal(taille(img).h, 10, k);
    for (const f of [pattes(img, 1), pattes(img, 2), miroir(img)]) assert.deepEqual(taille(f), taille(img), k);
  }
});

test('l’avatar a deux images de marche de même taille', () => {
  const a = Array.from({ length: 24 }, () => 'FFFFFFFFFFFFFFFF');
  for (const p of [1, 2]) { const m = marcher(a, p); assert.equal(m.length, 24); assert.ok(m.every((l) => l.length === 16)); }
});

test('géométrie : sols, surfaces et meubles dans le canvas ; on pose borné, on marche hors des obstacles', () => {
  for (const [id, g] of Object.entries(GEOMETRIE)) {
    assert.ok(g.sol.x0 >= 0 && g.sol.x1 <= W && g.sol.y0 >= 0 && g.sol.y1 <= H, `${id} : sol`);
    for (const m of g.meubles) {
      assert.ok(m.x >= 0 && m.y >= 0 && m.x + m.w <= W && m.y + m.h <= H, `${id}.${m.id} : dans le canvas`);
      assert.ok(m.coin || m.action, `${id}.${m.id} : coin ou action`);
      assert.equal(meubleEn(id, m.x + 1, m.y + 1)?.id, m.id);
      const d = destination(id, m.acces[0], m.acces[1]);
      assert.ok(!dansObstacle(id, d.x, d.y), `${id}.${m.id} : accès praticable`);
    }
    for (const s of Object.keys(g.surfaces)) assert.ok(SURFACES[s], `${id} : surface ${s}`);
  }
  assert.deepEqual(borner('salon', 'sol', -50, 999), { x: 16, y: 212 });
  assert.deepEqual(borner('salon', 'plafond', 200, 150), { x: 200, y: 10 });
  assert.equal(borner('jardin', 'mur', 10, 10), null);
  const d = destination('jardin', 112, 172);
  assert.ok(!dansObstacle('jardin', d.x, d.y), 'le centre du bassin renvoie au bord');
  const etapes = chemin('jardin', { x: 30, y: 170 }, { x: 200, y: 172 });
  assert.ok(etapes.length === 3, 'on contourne le bassin');
  for (const e of etapes) assert.ok(!dansObstacle('jardin', e.x, e.y));
  assert.deepEqual(chemin('salon', { x: 30, y: 170 }, { x: 200, y: 180 }), [{ x: 200, y: 180 }]);
});

test('les pièces fermées ne sont pas des pièces inconnues', () => {
  for (const p of PIECES) assert.equal(PIECE_ID[p.id], p);
});

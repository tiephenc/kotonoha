// Boutique et maison : monnaie dérivée de l'XP, achats, et intégrité du catalogue et des images en pixel art (sans navigateur).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monGagnes, porteMonnaie, achatsDe, verifierAchat, possede, choixValide, sujetAchat, AUCUN, XP_PAR_MON, SUJET_REMISE, dedommagementDe, DEDOMMAGEMENT } from '../../src/core/boutique.js';
import { OBJETS, ECHOPPES, GRATUITS, TYPES, NOREN, SURFACES, surfaceDe } from '../../src/ui/app/espaces/maison/catalogue.js';
import { imageObjet } from '../../src/ui/app/espaces/maison/etat.js';
import { PALETTE, taille, superposer, teinter } from '../../src/ui/app/espaces/maison/pixel.js';
import { PIECE, ECHOPPE, SOUVENIRS, DECOS, GENERIQUES } from '../../src/ui/app/espaces/maison/images.js';
import { imageAvatar, TENUES, COIFFURES, COIFFES, ACCESSOIRES, COMPAGNONS } from '../../src/ui/app/espaces/maison/avatar.js';
import { LIEUX } from '../../src/ui/app/espaces/voyage/voyage-donnees.js';

const pref = (v) => ({ v, op: 'x' });

test('les pièces se gagnent à 1 pour 10 XP, sans arrondi au-dessus', () => {
  assert.equal(XP_PAR_MON, 10);
  assert.equal(monGagnes(0), 0); assert.equal(monGagnes(9), 0); assert.equal(monGagnes(10), 1); assert.equal(monGagnes(305), 30);
  assert.equal(monGagnes(-50), 0); assert.equal(monGagnes(NaN), 0);
});

test('le solde se recalcule à partir des achats du journal (entrées {v} ou valeurs nues)', () => {
  const prefs = { [sujetAchat('omamori')]: pref(35), [sujetAchat('furin')]: 25, 'etude.l1': pref(true), [sujetAchat('casse')]: pref('abc'), [sujetAchat('annule')]: pref(0) };
  const a = achatsDe(prefs);
  assert.deepEqual([...a.entries()].sort(), [['furin', 25], ['omamori', 35]]);
  const b = porteMonnaie(1000, prefs);
  assert.equal(b.gagnes, 100); assert.equal(b.depenses, 60); assert.equal(b.solde, 40);
});

test('un achat est refusé s’il est gratuit, déjà fait, fermé ou trop cher', () => {
  const item = { id: 'x', prix: 50 };
  const achats = new Map();
  assert.deepEqual(verifierAchat(null, { solde: 99, achats, ouvert: true }), { ok: false, raison: 'inconnu' });
  assert.equal(verifierAchat({ id: 'g', prix: 0 }, { solde: 99, achats, ouvert: true }).raison, 'gratuit');
  assert.equal(verifierAchat(item, { solde: 99, achats: new Map([['x', 50]]), ouvert: true }).raison, 'possede');
  assert.equal(verifierAchat(item, { solde: 99, achats, ouvert: false }).raison, 'ferme');
  assert.deepEqual(verifierAchat(item, { solde: 20, achats, ouvert: true }), { ok: false, raison: 'solde', manque: 30 });
  assert.deepEqual(verifierAchat(item, { solde: 50, achats, ouvert: true }), { ok: true });
});

test('un choix d’avatar ou de décor non possédé revient au défaut ; « aucun » est un choix', () => {
  const items = [{ id: 'a', prix: 0 }, { id: 'b', prix: 40 }];
  assert.equal(possede(items[0], new Map()), true);
  assert.equal(possede(items[1], new Map()), false);
  assert.equal(choixValide('b', items, new Map(), 'a'), 'a');
  assert.equal(choixValide('b', items, new Map([['b', 40]]), 'a'), 'b');
  assert.equal(choixValide('inconnu', items, new Map(), 'a'), 'a');
  assert.equal(choixValide(AUCUN, items, new Map(), 'a'), null);
});

test('chaque destination du voyage a son échoppe, aux prix croissants le long de l’itinéraire', () => {
  const ordre = [...LIEUX].sort((x, y) => x.pts - y.pts).map((l) => l.id);
  assert.deepEqual(Object.keys(ECHOPPES).sort(), [...ordre].sort());
  assert.deepEqual(Object.keys(NOREN).sort(), [...ordre].sort());
  let prec = 0;
  for (const v of ordre) {
    const l = ECHOPPES[v];
    assert.ok(l.length >= 4, `${v} : au moins quatre objets`);
    assert.ok(l.every((o) => Number.isInteger(o.prix) && o.prix > 0), `${v} : prix entiers positifs`);
    const min = Math.min(...l.map((o) => o.prix));
    assert.ok(min >= prec * 0.6, `${v} : prix cohérents avec l’étape précédente`);
    prec = min;
  }
});

test('le catalogue est cohérent : ids uniques, types et emplacements connus, contenus présents, images existantes', () => {
  const ids = OBJETS.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length, 'ids uniques');
  assert.ok(ids.every((id) => /^[a-z0-9][a-z0-9-]*$/.test(id)), 'ids sûrs pour une préférence');
  assert.ok(GRATUITS.every((o) => o.prix === 0));
  assert.ok(DECOS.table);
  for (const o of OBJETS) {
    assert.ok(TYPES[o.type], `${o.id} : type`);
    assert.ok(o.nom && typeof o.resume === 'string', `${o.id} : nom et résumé`);
    if (o.type === 'deco') { assert.ok(SURFACES[surfaceDe(o)], `${o.id} : surface`); assert.ok(imageObjet(o), `${o.id} : image`); }
    if (o.type === 'souvenir') { assert.ok(SOUVENIRS[o.cle], `${o.id} : image`); assert.ok(o.texte?.length && o.mots?.length, `${o.id} : fiche`); }
    if (o.type === 'histoire' || o.type === 'fiche') { assert.ok(o.texte?.length >= 2, `${o.id} : texte`); assert.ok(GENERIQUES[o.cle], `${o.id} : image`); }
    if (o.type === 'recos') { assert.ok(o.recos?.length >= 3, `${o.id} : recommandations`); for (const r of o.recos) assert.ok(r.titre && r.auteur && r.pourquoi, `${o.id} : ${r.titre}`); }
    if (o.type === 'tenue') assert.ok(TENUES[o.cle], `${o.id} : tenue`);
    if (o.type === 'coiffure') assert.ok(COIFFURES[o.cle], `${o.id} : coiffure`);
    if (o.type === 'coiffe') assert.ok(COIFFES[o.cle], `${o.id} : coiffe`);
    if (o.type === 'accessoire') assert.ok(ACCESSOIRES[o.cle], `${o.id} : accessoire`);
    if (o.type === 'compagnon') assert.ok(COMPAGNONS[o.cle], `${o.id} : compagnon`);
    // furigana bien formés : accolades appariées, lecture en kana
    for (const t of [o.ja, ...(o.texte ?? []), ...(o.mots ?? []).map((m) => m[0])].filter(Boolean)) {
      for (const m of t.matchAll(/\{([^}]*)\}/g)) assert.match(m[1], /^[぀-ゟ゠-ヿー]+$/u, `${o.id} : lecture « ${m[1]} »`);
      assert.equal((t.match(/\{/g) ?? []).length, (t.match(/\}/g) ?? []).length, `${o.id} : accolades`);
    }
  }
});

test('le contenu ne vend rien de l’apprentissage : aucune leçon, aucune XP, aucune série', () => {
  for (const o of OBJETS) assert.doesNotMatch(`${o.nom} ${o.resume}`, /\bXP\b|leçon|série de jours|révision/i, o.id);
});

test('les images en pixel art sont rectangulaires et n’emploient que la palette', () => {
  const verifier = (nom, img, w, h) => {
    const t = taille(img);
    if (w) assert.equal(t.w, w, `${nom} : largeur`);
    if (h) assert.equal(t.h, h, `${nom} : hauteur`);
    img.forEach((l, y) => { assert.equal(l.length, t.w, `${nom} : ligne ${y}`); for (const ch of l) assert.ok(ch === '.' || PALETTE[ch], `${nom} : « ${ch} »`); });
  };
  verifier('pièce', PIECE, 10, 10);
  verifier('échoppe', teinter(ECHOPPE, { Q: 'B' }), 32, 20);
  for (const [k, im] of Object.entries({ ...SOUVENIRS, ...DECOS, ...GENERIQUES })) verifier(k, im, 16, 16);
  for (const [k, im] of Object.entries(COMPAGNONS)) verifier(k, im, 16, 10);
  for (const t of Object.keys(TENUES)) for (const c of Object.keys(COIFFURES)) verifier(`${t}/${c}`, imageAvatar({ tenue: t, coiffure: c, coiffe: 'kitsune', accessoire: 'echarpe', peau: 'd', cheveux: 'r' }), 16, 24);
  assert.deepEqual(superposer(['ab', '..'], ['.c', 'd.']), ['ac', 'd.']);
});

test('ancienne remise à zéro de la maison : les pièces sont rendues, avec un dédommagement de 500 mon', () => {
  assert.equal(DEDOMMAGEMENT, 500);
  assert.equal(dedommagementDe({}), 0);
  assert.equal(dedommagementDe({ [SUJET_REMISE]: pref(-3) }), 0);
  assert.equal(dedommagementDe({ [SUJET_REMISE]: pref('abc') }), 0);
  assert.equal(dedommagementDe({ [SUJET_REMISE]: pref(null) }), 0);
  const p = { [SUJET_REMISE]: pref(120), [sujetAchat('furin')]: pref(0) };
  assert.deepEqual(porteMonnaie(1200, p), { gagnes: 620, depenses: 0, solde: 620, achats: new Map() });
  assert.equal(porteMonnaie(1200, { [sujetAchat('furin')]: pref(0) }).solde, 120); // achat annulé : remboursé
});

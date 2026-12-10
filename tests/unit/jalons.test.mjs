// Jalons de maîtrise (core/jalons.js, core/jalons-bilan.js) : récompense uniquement à une maîtrise prouvée par répétition espacée,
// jamais à l'activité ; marqueurs écrits une seule fois et jamais retirés ; rattrapage silencieux ; une scène par jour au plus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { etatsRevision, sujetRevision, HORIZON_VALIDATION } from '../../src/core/revision-lecons.js';
import { consolidate } from '../../src/core/consolidation.js';
import { TYPES } from '../../src/core/ops.js';
import { jalonsAtteints, planifierJalons, ecrituresScene, compterRetenus, indexLexique, lireMarques, reglagesJalons, sujetJalon, sujetVu, RE_ID, SUJET_INIT, aUneScene } from '../../src/core/jalons.js';
import { texteJalon, bilanJalon, MENTION_BILAN, MENTION_REVISION, VIDE_FRAGILE, TEXTE_RENARD, NB } from '../../src/core/jalons-bilan.js';

const J = 864e5, dayOf = (t) => Math.floor(t / J);
let k = 0;
const pref = (jour, subject, v = true) => ({ op: `op${k++}`, type: 'pref', subject, t: jour * J + 1000, payload: { v } });
const rev = (jour, n, ok) => ({ op: `op${k++}`, type: 'answer', subject: sujetRevision(n), t: jour * J + 2000, payload: { ok } });
const der = (sorted, neutralized = []) => ({ sorted, neutralized });
const lecon = (numero, niveau = 'N4', module = 0) => ({ numero, niveau, module, ordreChamps: ['grammar'], grammaire: [{ motif: 'x', exemples: [] }], vocabulaire: [], kanji: [], champs: {} });

// Catalogue réduit : N4 = modules 0 (leçons 1-3) et 1 (4-5) ; N3 = module 2 (6-7) ; N2 = module 3 (8).
const LECONS = [lecon(1, 'N4', 0), lecon(2, 'N4', 0), lecon(3, 'N4', 0), lecon(4, 'N4', 1), lecon(5, 'N4', 1), lecon(6, 'N3', 2), lecon(7, 'N3', 2), lecon(8, 'N2', 3)];
const maitres = (...ns) => ({ etats: new Map(ns.map((n) => [n, { validee: true }])), degres: new Map(ns.map((n) => [n, 'maitrise'])) });
const entrees = (ns, facets = {}, marques = []) => ({ lecons: LECONS, ...maitres(...ns), facets, marques });
const facette = (facet, item, state = 'M3', ok = true) => ({ facet, item, state, prior: null, history: [{ ev: ok ? 'reussite' : 'echec' }] });
const mots = (n, { sens = true, lecture = true, etat = 'M3' } = {}) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`m${i}`, i]).flatMap(([, i]) => [
  ...(sens ? [[`kf:v${i}#V-SEN`, facette('V-SEN', `kc:v${i}`, etat)]] : []), ...(lecture ? [[`kf:v${i}#V-LEC`, facette('V-LEC', `kc:v${i}`, etat)]] : [])]));
const kanjis = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`kf:k${i}#K-SEN`, facette('K-SEN', `kc:k${i}`)]));

test('journal vide : aucun jalon, aucune écriture hormis l’initialisation éventuelle', () => {
  const e = etatsRevision(der([]), LECONS, { dayOf });
  const a = jalonsAtteints({ lecons: LECONS, etats: e, degres: new Map(), facets: consolidate(der([]), { dayOf }).facets });
  assert.equal(a.size, 0);
  const p = planifierJalons({ atteints: a, prefs: {}, jour: 10, activite: false });
  assert.deepEqual(p.ecritures, []);
  assert.equal(p.scene, null);
});

test('100 jours d’activité et 5 000 réponses sans leçon validée : aucun jalon', () => {
  const ops = [];
  for (let i = 0; i < 5000; i++) ops.push({ op: `a${i}`, type: 'answer', subject: `kf:v${i % 50}#V-SEN`, t: (i % 100) * J + i + 1, payload: { ok: true, fmt: 'qcm', item: `kc:q${i % 7}`, prv: 3 } });
  for (let n = 1; n <= 8; n++) ops.push(pref(0, `etude.l${n}`));
  const d = der(ops.sort((a, b) => a.t - b.t));
  const etats = etatsRevision(d, LECONS, { dayOf });
  const facets = consolidate(d, { dayOf }).facets;
  const a = jalonsAtteints({ lecons: LECONS, etats, degres: new Map(LECONS.map((l) => [l.numero, 'maitrise'])), facets });
  assert.equal(a.size, 0);
  assert.equal(compterRetenus(facets).mots, 0, 'une seule facette par mot ne suffit pas');
});

test('J1 : l’écart de validation, 20 jours faux, 21 jours vrai, et le degré « maîtrisé » est exigé', () => {
  const avec = (ecart) => etatsRevision(der([pref(0, 'etude.l1'), rev(1, 1, true), rev(1 + ecart, 1, true)]), [LECONS[0]], { dayOf });
  assert.equal(HORIZON_VALIDATION, 21);
  const e20 = avec(20), e21 = avec(21);
  assert.equal(e20.get(1).validee, false);
  assert.equal(e21.get(1).validee, true);
  const degre = (d) => new Map([[1, d]]);
  assert.equal(jalonsAtteints({ lecons: LECONS, etats: e20, degres: degre('maitrise'), facets: {} }).size, 0);
  assert.deepEqual([...jalonsAtteints({ lecons: LECONS, etats: e21, degres: degre('maitrise'), facets: {} })].sort(), ['lecon.1', 'premiere']);
  assert.equal(jalonsAtteints({ lecons: LECONS, etats: e21, degres: degre('compris'), facets: {} }).size, 0, 'validée mais pas maîtrisée : pas de jalon');
});

test('un jalon marqué n’est jamais retiré, même si la validation est perdue ensuite', () => {
  const perdue = jalonsAtteints({ lecons: LECONS, etats: new Map([[1, { validee: false }]]), degres: new Map([[1, 'compris']]), facets: {}, marques: ['lecon.1', 'premiere', 'mots.100'] });
  assert.deepEqual([...perdue].sort(), ['lecon.1', 'mots.100', 'premiere']);
  const prefs = { 'jalon.lecon.1': { v: 5 }, 'jalon.init': { v: true } };
  const p = planifierJalons({ atteints: perdue, prefs, jour: 99 });
  assert.ok(p.ecritures.every(([s]) => s !== 'jalon.lecon.1'), 'jamais réécrit');
  assert.ok(p.ecritures.every(([, v]) => v !== null), 'jamais retiré');
  assert.equal(lireMarques(prefs).get('lecon.1'), 5);
});

test('J2 à J4 : bornes N−1 et N, module puis niveau', () => {
  const ids = (ns) => [...jalonsAtteints(entrees(ns))].sort();
  assert.deepEqual(ids([1, 2]), ['lecon.1', 'lecon.2', 'premiere']);
  assert.ok(!ids([1, 2]).includes('module.0'), 'N−1 leçons : pas de module');
  assert.ok(ids([1, 2, 3]).includes('module.0'));
  assert.ok(!ids([1, 2, 3]).includes('niveau.n4'));
  assert.ok(!ids([1, 2, 3, 4]).includes('niveau.n4'), 'un module sur deux : pas de niveau');
  assert.ok(!ids([1, 2, 3, 4]).includes('module.1'));
  const tous = ids([1, 2, 3, 4, 5]);
  assert.ok(tous.includes('module.1') && tous.includes('niveau.n4'));
  assert.ok(!tous.includes('niveau.n3') && !tous.includes('niveau.n2'));
  assert.ok(ids([6, 7]).includes('module.2') && ids([6, 7]).includes('niveau.n3'));
  assert.ok(ids([8]).includes('niveau.n2'));
});

test('J5 : les deux facettes sont exigées, bornes 99 et 100 ; J6 : bornes 24 et 25', () => {
  const m = (f) => [...jalonsAtteints({ lecons: LECONS, etats: new Map(), degres: new Map(), facets: f })].filter((x) => x.startsWith('mots.'));
  assert.deepEqual(m(mots(99)), []);
  assert.deepEqual(m(mots(100)), ['mots.100']);
  assert.deepEqual(m(mots(250)), ['mots.100', 'mots.250']);
  assert.deepEqual(m(mots(100, { lecture: false })), [], 'le sens seul ne suffit pas');
  assert.deepEqual(m(mots(100, { sens: false })), [], 'la lecture seule non plus');
  assert.deepEqual(m(mots(100, { etat: 'M2' })), [], 'sous M3 : non');
  assert.deepEqual(m(mots(100, { etat: 'MF' })), [], 'MF (à rafraîchir) : non');
  const faux = mots(100); faux['kf:v3#V-LEC'] = facette('V-LEC', 'kc:v3', 'M3', false);
  assert.deepEqual(m(faux), [], 'dernière réponse fausse : non');
  const ka = (f) => [...jalonsAtteints({ lecons: LECONS, etats: new Map(), degres: new Map(), facets: f })].filter((x) => x.startsWith('kanji.'));
  assert.deepEqual(ka(kanjis(24)), []);
  assert.deepEqual(ka(kanjis(25)), ['kanji.25']);
  assert.deepEqual(ka(kanjis(100)), ['kanji.25', 'kanji.100']);
  assert.deepEqual(ka({ ...kanjis(25), 'kf:k0#K-SEN': facette('K-SEN', 'kc:k0', 'M2') }), [], 'un kanji sous M3 manque');
});

test('déterminisme : mêmes entrées, mêmes jalons, quel que soit l’ordre', () => {
  const f = { ...mots(100), ...kanjis(25) };
  const inverse = Object.fromEntries(Object.entries(f).reverse());
  const a = [...jalonsAtteints(entrees([1, 2, 3], f))], b = [...jalonsAtteints(entrees([3, 2, 1], inverse))];
  assert.deepEqual([...a].sort(), [...b].sort());
  const pa = planifierJalons({ atteints: a, prefs: {}, jour: 7 }), pb = planifierJalons({ atteints: b.reverse(), prefs: {}, jour: 7 });
  assert.deepEqual(pa.ecritures, pb.ecritures);
});

const appliquer = (prefs, ecritures) => { const o = { ...prefs }; for (const [s, v] of ecritures) o[s] = { v }; return o; };

test('écriture unique : une seconde détection n’écrit rien', () => {
  const at = jalonsAtteints(entrees([1, 2, 3]));
  const p1 = planifierJalons({ atteints: at, prefs: { [SUJET_INIT]: { v: true } }, jour: 20 });
  assert.deepEqual(p1.nouveaux.sort(), ['lecon.1', 'lecon.2', 'lecon.3', 'module.0', 'premiere']);
  assert.ok(p1.ecritures.some(([s, v]) => s === 'jalon.lecon.1' && v === 20));
  const prefs = appliquer({ [SUJET_INIT]: { v: true } }, p1.ecritures);
  const p2 = planifierJalons({ atteints: at, prefs, jour: 21 });
  assert.deepEqual(p2.ecritures, []);
  assert.equal(lireMarques(prefs).get('premiere'), 20, 'le jour d’obtention ne change pas');
});

test('rattrapage de dix jalons déjà remplis : aucun scène, tout est marqué comme vu', () => {
  const at = new Set(['lecon.1', 'lecon.2', 'lecon.3', 'premiere', 'module.0', 'mots.100', 'mots.250', 'kanji.25', 'kanji.100', 'niveau.n4']);
  const p = planifierJalons({ atteints: at, prefs: {}, jour: 30 });
  assert.equal(p.rattrapage, true);
  assert.equal(p.scene, null);
  assert.equal(p.nouveaux.length, 10);
  for (const id of at) assert.ok(p.ecritures.some(([s, v]) => s === sujetVu(id) && v === true), `${id} marqué vu`);
  assert.ok(p.ecritures.some(([s]) => s === SUJET_INIT));
  const apres = appliquer({}, p.ecritures);
  const p2 = planifierJalons({ atteints: at, prefs: apres, jour: 31 });
  assert.equal(p2.scene, null);
  assert.deepEqual(p2.ecritures, []);
});

test('une scène par jour civil au plus ; les autres attendent ; J1 n’a pas de scène', () => {
  let prefs = { [SUJET_INIT]: { v: true } };
  const at = new Set(['lecon.1', 'premiere', 'module.0']);
  const p = planifierJalons({ atteints: at, prefs, jour: 40 });
  assert.equal(p.scene, 'module.0', 'le plus large d’abord');
  assert.equal(aUneScene('lecon.1'), false);
  prefs = appliquer(appliquer(prefs, p.ecritures), ecrituresScene('module.0', 40));
  const memeJour = planifierJalons({ atteints: at, prefs, jour: 40 });
  assert.equal(memeJour.scene, null, 'déjà une scène aujourd’hui');
  const lendemain = planifierJalons({ atteints: at, prefs, jour: 41 });
  assert.equal(lendemain.scene, 'premiere');
  prefs = appliquer(prefs, ecrituresScene('premiere', 41));
  assert.equal(planifierJalons({ atteints: at, prefs, jour: 42 }).scene, null, 'plus rien à montrer');
});

test('réglages : désactivés, aucune écriture ni scène ; scènes seules désactivées, marqueurs écrits sans scène', () => {
  const at = new Set(['premiere']);
  assert.deepEqual(reglagesJalons({}), { actif: true, scene: true });
  const off = planifierJalons({ atteints: at, prefs: { 'jalon.actif': { v: false } }, jour: 3 });
  assert.deepEqual(off.ecritures, []);
  assert.equal(off.scene, null);
  const sansScene = planifierJalons({ atteints: at, prefs: { [SUJET_INIT]: { v: true }, 'jalon.scene': { v: false } }, jour: 3 });
  assert.equal(sansScene.scene, null);
  assert.ok(sansScene.ecritures.some(([s]) => s === 'jalon.premiere'));
});

test('les sujets de préférence respectent la règle de core/ops.js', () => {
  const ids = ['lecon.1', 'lecon.210', 'premiere', 'module.0', 'module.31', 'niveau.n4', 'niveau.n3', 'niveau.n2', 'mots.100', 'mots.1000', 'kanji.25', 'kanji.250'];
  for (const id of ids) {
    assert.ok(RE_ID.test(id), id);
    for (const s of [sujetJalon(id), sujetVu(id)]) assert.ok(TYPES.pref.subject(s), s);
  }
  for (const s of ['jalon.init', 'jalon.scene.jour', 'jalon.actif', 'jalon.scene']) assert.ok(TYPES.pref.subject(s), s);
  assert.ok(TYPES.pref.payload({ v: 12345 }) && TYPES.pref.payload({ v: true }));
  assert.ok(!RE_ID.test('niveau.<n4>'));
  // les marqueurs ne se confondent pas avec les autres sujets
  assert.equal(lireMarques({ 'jalon.vu.lecon.1': { v: true }, 'jalon.scene': { v: true }, 'jalon.scene.jour': { v: 5 }, 'jalon.init': { v: true }, 'jalon.mots.100': { v: 9 } }).size, 1);
});

// ——— Bilan et lexique ———
const banque = [1, 2].flatMap((lecon) => ['a', 'b', 'c', 'd'].map((x) => ({ lecon, element: `l${lecon}${x}`, facette: 'G-COMP', question: `Question ${x}${lecon} {lecture}`, niveau: 'N4' })));
const sujetDe = (it) => `kf:${it.element}#${it.facette}`;
const mkFacets = () => Object.fromEntries(banque.map((it, i) => [sujetDe(it), { facet: 'G-COMP', item: `kc:${it.element}`, state: i < 3 ? 'M2' : i < 5 ? 'MF' : 'M3', prior: i < 5 && i >= 3 ? 'M3' : null, lapses: i, fails: 1, history: [{ ev: i < 3 ? 'echec' : 'reussite' }] }]));
const base = () => {
  const facets = mkFacets();
  return { lecons: LECONS, etats: new Map([[1, { validee: true, due: 99, historique: [{ jour: 40, note: 3, ecart: 25 }, { jour: 70, note: 3, ecart: 30 }] }], [2, { validee: false, due: 10, historique: [] }]]), facets,
    parLecon: new Map([[1, { travaillees: 6, stables: 4 }], [2, { travaillees: 2, stables: 0 }]]),
    erreurs: banque.filter((_, i) => i < 2).map((it) => ({ item: it, lecon: it.lecon, echecs: 1 })), banque, derniere: new Map([[sujetDe(banque[5]), { ok: true, aid: 'partielle' }]]),
    jour: 20000, prochaine: { numero: 3, titre: 'Suite' }, nomsModules: () => 'Fondations', etiquette: String };
};

test('bilan : quatre blocs, mention fixe, état actuel daté, au plus cinq points fragiles triés par récidive', () => {
  const b = bilanJalon('module.0', base());
  assert.equal(b.mention, MENTION_BILAN);
  assert.match(b.etat, /^État actuel au \d+ \S+ \d{4}$/u);
  assert.ok(b.maitrise[0].includes('Questions retenues sur questions travaillées'));
  assert.ok(b.maitrise[0].includes('4 sur 8'));
  assert.ok(b.maitrise.some((x) => /Dernière révision validée.* le \d+ \S+ \d{4}, 30\s+jours après la précédente/.test(x)));
  assert.equal(b.mentionRevision, MENTION_REVISION);
  assert.ok(b.fragile.length > 0 && b.fragile.length <= 5);
  assert.match(b.fragile[0].texte, /à revoir$/);
  assert.ok(b.fragile.some((x) => /à rafraîchir$/.test(x.texte)));
  assert.ok(b.fragile.some((x) => /juste, avec hésitation$/.test(x.texte)));
  assert.ok(b.fragile.every((x) => !x.texte.includes('{')), 'balisage de furigana retiré');
  assert.equal(b.suite.href, '#/lecon/2', 'une leçon échue d’abord');
  assert.equal(b.activite.href, '#/erreurs');
  assert.equal(b.videFragile, VIDE_FRAGILE);
});

test('bilan : sans leçon à réviser, la prochaine leçon ; J4 propose l’examen d’entraînement ; aucune fragilité : message dédié', () => {
  const e = base();
  e.etats.get(1).due = 99999; e.etats.get(2).due = 99999; e.erreurs = []; e.facets = Object.fromEntries(Object.entries(e.facets).map(([s, r]) => [s, { ...r, state: 'M3', history: [{ ev: 'reussite' }] }])); e.derniere = new Map();
  const b = bilanJalon('niveau.n4', e);
  assert.deepEqual(b.fragile, []);
  assert.equal(b.videFragile, 'Aucun point à rafraîchir pour l’instant.');
  assert.equal(b.suite.href, '#/lecon/3');
  assert.equal(b.activite.href, '#/examen/N4');
  assert.match(b.activite.texte, /pour s’entraîner/);
  assert.match(b.texte, /Ce n’est pas une équivalence JLPT/);
});

const INTERDITS = /(?<![\p{L}])(échec\p{L}*|retard\p{L}*|raté\p{L}*|série\p{L}*|points|xp|dette\p{L}*)(?![\p{L}])|BRAVO/iu;
const typographie = (s, d) => {
  assert.ok(!/ [:;?!»]/.test(s), `espace ordinaire avant ponctuation haute : ${d} « ${s} »`);
  assert.ok(!/« /.test(s), `espace ordinaire après « : ${d}`);
  assert.ok(!s.includes("'"), `apostrophe droite : ${d} « ${s} »`);
  assert.ok(!INTERDITS.test(s), `mot interdit : ${d} « ${s} »`);
};

test('lexique interdit et typographie française dans tous les textes de jalons', () => {
  const ids = ['lecon.12', 'premiere', 'module.3', 'niveau.n4', 'niveau.n3', 'niveau.n2', 'mots.100', 'mots.1000', 'kanji.25', 'kanji.250'];
  const textes = [MENTION_BILAN, MENTION_REVISION, VIDE_FRAGILE, TEXTE_RENARD];
  for (const id of ids) {
    const t = texteJalon(id, { nomModule: 'Fondations' });
    textes.push(t.nom, t.titre, t.texte);
    const b = bilanJalon(id, base());
    textes.push(b.etat, ...b.maitrise, ...b.fragile.map((x) => x.texte), b.suite.texte, b.activite.texte);
  }
  for (const s of textes) typographie(s, 'texte');
  assert.ok(textes.some((s) => s.includes(NB)), 'espaces insécables présentes');
  assert.match(texteJalon('niveau.n4').texte, /Ce n’est pas une équivalence JLPT/);
  // sources de l'interface : aucun mot interdit dans les textes visibles
  for (const f of ['src/ui/app/jalons.js', 'src/ui/app/espaces/profil/jalons-section.js']) {
    const src = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
    const m = INTERDITS.exec(src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''));
    assert.equal(m, null, `${f} : mot interdit « ${m?.[0]} »`);
  }
});

test('mots et kanji : un mot en kana compte sur son sens seul, et un même mot ou kanji vu dans deux leçons ne compte qu’une fois', () => {
  const lecons = [
    { vocabulaire: [{ loc: 'L1#v0', mot: 'すぐ', lecture: 'すぐ' }, { loc: 'L1#v1', mot: '学校', lecture: 'がっこう' }], kanji: [{ loc: 'L1#k0', caractere: '学' }] },
    { vocabulaire: [{ loc: 'L2#v0', mot: '学校', lecture: 'がっこう' }], kanji: [{ loc: 'L2#k0', caractere: '学' }] },
  ];
  const pool = (l) => l.vocabulaire.flatMap((v) => [{ element: v.loc.replace(/#/g, '~'), facette: 'V-SEN' }, ...(v.lecture !== v.mot ? [{ element: v.loc.replace(/#/g, '~'), facette: 'V-LEC' }] : [])]);
  const lex = indexLexique(lecons, pool);
  assert.ok(lex.sansLecture.has('kc:L1~v0') && !lex.sansLecture.has('kc:L1~v1'));
  const f = {
    a: facette('V-SEN', 'kc:L1~v0'),
    b: facette('V-SEN', 'kc:L1~v1'), c: facette('V-LEC', 'kc:L1~v1'),
    d: facette('V-SEN', 'kc:L2~v0'), e: facette('V-LEC', 'kc:L2~v0'),
    g: facette('K-SEN', 'kc:L1~k0'), h: facette('K-SEN', 'kc:L2~k0'),
  };
  assert.deepEqual(compterRetenus(f, lex), { mots: 2, kanji: 1 });
  // sans index : comportement prudent (le mot en kana n'est pas compté, les doublons le sont)
  assert.deepEqual(compterRetenus(f), { mots: 2, kanji: 2 });
  // un mot avec kanji dont seule la lecture manque ne compte pas, même avec l'index
  assert.equal(compterRetenus({ b: f.b }, lex).mots, 0);
});

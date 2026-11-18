// NIV-0, lot K1 : ordre et groupes [Hyp], incertains d'AC-2 résolus, romanisation Hepburn, paires minimales (っ, ー, voyelles longues).
// Contrôle AUTOMATIQUE : ni relecture AC-2 / AC-3 ni certification. Les mots d'exemple sont du contenu nouveau, à relire (AC-2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chargerBloques } from '../../src/core/bloques.js';
import { controlerKana, controlerMots, mesurerBanqueMots, kanaVersHepburn, graphiesEquivalentes, kanaEquivalents } from '../../tools/niv0/controle.mjs';
import { banqueKana, banqueMots, ciblesMots, motsDesPaires } from '../../src/core/niv0-items.js';
import { controlerBanque } from '../../src/core/banque-items.js';
import { genererBanque } from '../../src/core/banque-items.js';
import { selectionner } from '../../src/core/selection-evaluation.js';

const lire = (p) => readFileSync(new URL(`../../donnees/${p}`, import.meta.url), 'utf8');
const DOC = JSON.parse(lire('niv0/kana.json')), MOTS = JSON.parse(lire('niv0/mots-longueurs.json'));
const BLOQUES = await chargerBloques(lire('identifiants-bloques-1890.tsv'));
const cp = (o) => structuredClone(o);
const echecsK = (d) => Object.entries(controlerKana(d, BLOQUES).controles).filter(([, c]) => !c.ok).map(([n]) => n);
const ecartsK = (d, nom = 'parcours-ordre-groupes') => controlerKana(d, BLOQUES).controles[nom].ecarts.join(' | ');
const ecartsM = (m, nom) => controlerMots(m, DOC, BLOQUES).controles[nom].ecarts.join(' | ');
const echecsM = (m, d = DOC) => Object.entries(controlerMots(m, d, BLOQUES).controles).filter(([, c]) => !c.ok).map(([n]) => n);
const ent = (d, c) => d.entrees.find((e) => e.caractere === c);

test('fichiers réels : tous les contrôles passent (kana et mots) ; empreinte du fichier kana.json consignée', () => {
  assert.deepEqual(echecsK(DOC), []); assert.deepEqual(echecsM(MOTS), []);
  const r = JSON.parse(lire('controles/AC0-NIV0.json'));
  assert.equal(r.sha256, createHash('sha256').update(lire('niv0/kana.json')).digest('hex'));          // le FICHIER, pas la sortie de l'outil
  assert.equal(r.empreintes['v2/donnees/niv0/kana.json'], r.sha256);
  assert.equal(r.mots.sha256DonneesMots, createHash('sha256').update(lire('niv0/mots-longueurs.json')).digest('hex'));
  assert.notEqual(r.sha256, createHash('sha256').update(lire('controles/AC0-NIV0.json')).digest('hex'));
  assert.equal(r.ok, true); assert.equal(r.mots.ok, true);
});

test('parcours [Hyp] : 227 signes ordonnés 1..227 en 86 groupes de 5 au plus ; vocabulaire de l’ordre proposé', () => {
  const pc = DOC.entrees.filter((e) => e.parcours), G = DOC.parcours.groupes;
  assert.equal(DOC.parcours.hypothese, true); assert.match(DOC.parcours.note, /\[Hyp\]/);
  assert.equal(pc.length, 227); assert.equal(G.length, 86); assert.ok(G.every((g) => g.signes.length >= 1 && g.signes.length <= 5));
  assert.deepEqual(pc.map((e) => e.ordre).sort((a, b) => a - b), Array.from({ length: 227 }, (_, i) => i + 1));
  assert.deepEqual(G[0].signes.map((id) => DOC.entrees.find((e) => e.id === id).caractere), ['あ', 'い', 'う']);
  assert.deepEqual(DOC.parcours.etapes.map((s) => s.id).slice(0, 8), ['hira-voyelles', 'hira-rangees', 'hira-dakuten', 'hira-yoon', 'hira-sokuon', 'hira-voyelles-longues', 'hira-petites-voyelles', 'kata-voyelles']);
  assert.equal(DOC.parcours.etapes.find((s) => s.id === 'hira-voyelles-longues').groupes.length, 0);   // aucun nouveau signe : s'appuie sur les paires minimales
  assert.deepEqual(DOC.entrees.filter((e) => !e.parcours).map((e) => e.caractere).sort(), [...'ぢゃぢゅぢょゎヂャヂュヂョヮ'.match(/ぢゃ|ぢゅ|ぢょ|ゎ|ヂャ|ヂュ|ヂョ|ヮ/g)].sort());
});

test('parcours : confusables jamais dans la même séquence ; chacun introduit avant d’apparaître avec l’autre ; katakana après leur paire', () => {
  const g = (c, ecr) => DOC.entrees.find((e) => e.caractere === c && e.ecriture === ecr).groupe;
  for (const [a, b] of [['シ', 'ツ'], ['ソ', 'ン'], ['ツ', 'ン'], ['ソ', 'シ'], ['ワ', 'ヲ']]) assert.notEqual(g(a, 'katakana'), g(b, 'katakana'), `${a}/${b}`);
  for (const [a, b] of [['ぬ', 'め'], ['は', 'ほ'], ['る', 'ろ'], ['あ', 'お'], ['さ', 'き']]) assert.notEqual(g(a, 'hiragana'), g(b, 'hiragana'), `${a}/${b}`);
  for (const e of DOC.entrees.filter((x) => x.ecriture === 'katakana' && x.paire)) assert.ok(e.ordre === null || e.ordre > DOC.entrees.find((h) => h.id === e.paire).ordre, e.id);
  for (const e of DOC.entrees.filter((x) => x.transformeDe)) assert.ok(DOC.entrees.find((h) => h.id === e.transformeDe).ordre < e.ordre, e.id);
  assert.ok(ent(DOC, 'ー').ordre > DOC.entrees.find((e) => e.id === 'niv0:kata:xtsu').ordre);
});

test('incertains AC-2 résolus : ー (type déclaré, lecture), っ/ッ (tenue, sans « pause »), ぢ/づ (systèmes nommés), hors parcours', () => {
  assert.ok('allongement' in DOC.types);
  assert.equal(ent(DOC, 'ー').lectureFr, 'allonge la voyelle précédente (durée double)');
  for (const c of ['っ', 'ッ']) { assert.equal(ent(DOC, c).lectureFr, 'tenue brève avant la consonne suivante : きって = kitté'); assert.ok(!/pause/i.test(ent(DOC, c).lectureFr)); }
  assert.deepEqual(ent(DOC, 'ぢ').variantesSystemes, { di: ['Nihon-shiki', 'saisie au clavier'], zi: ['Kunrei-shiki'] });
  assert.deepEqual(ent(DOC, 'づ').variantesSystemes, { du: ['Nihon-shiki', 'saisie au clavier'] });
  assert.deepEqual(ent(DOC, 'し').variantesSystemes, { si: ['Kunrei-shiki', 'Nihon-shiki'] });
  assert.deepEqual(ent(DOC, 'を').variantesSystemes, { wo: ['Nihon-shiki', 'saisie au clavier'] });
  for (const e of DOC.entrees) for (const [v, l] of Object.entries(e.variantesSystemes || {})) if (/^d[iuy]/.test(v)) assert.ok(!l.includes('Kunrei-shiki'), `${e.id} ${v}`);
  for (const c of ['ぢゃ', 'ぢゅ', 'ぢょ', 'ヂャ', 'ヂュ', 'ヂョ', 'ゎ', 'ヮ']) { const e = ent(DOC, c); assert.equal(e.parcours, false); assert.equal(e.ordre, null); assert.equal(e.groupe, null); assert.ok(e.raisonHorsParcours); }
});

test('identifiants : AUCUN identifiant niv0: existant n’a changé (235 identifiants, mêmes clés)', () => {
  const ids = DOC.entrees.map((e) => e.id);
  assert.equal(ids.length, 235); assert.equal(new Set(ids).size, 235);
  assert.ok(ids.every((id) => id === `niv0:${DOC.entrees.find((e) => e.id === id).ecriture === 'hiragana' ? 'hira' : 'kata'}:${DOC.entrees.find((e) => e.id === id).cle}`));
  for (const [c, id] of [['あ', 'niv0:hira:a'], ['ぢ', 'niv0:hira:di'], ['づ', 'niv0:hira:du'], ['を', 'niv0:hira:wo'], ['っ', 'niv0:hira:xtsu'], ['ー', 'niv0:kata:choon'], ['ヂャ', 'niv0:kata:dya'], ['ゎ', 'niv0:hira:xwa']]) assert.equal(ent(DOC, c).id, id);
});

// ——— Mutants des gardes de l'ordre et des groupes ———
test('mutant : séquence de plus de 5 signes → parcours-ordre-groupes', () => {
  const d = cp(DOC); const g0 = d.parcours.groupes[2]; for (const e of d.entrees.filter((x) => x.groupe === d.parcours.groupes[4].id)) e.groupe = g0.id;   // か き く + さ し す
  assert.match(ecartsK(d), /6 signes/);
});
test('mutant : deux confondables (シ, ツ) dans la même séquence → parcours-ordre-groupes', () => {
  const d = cp(DOC); const shi = ent(d, 'シ'), tsu = ent(d, 'ツ'); tsu.groupe = shi.groupe; assert.match(ecartsK(d), /signes confondables ensemble/);
});
test('mutant : ordre dupliqué, ou trou dans l’ordre → parcours-ordre-groupes', () => {
  const d = cp(DOC); ent(d, 'い').ordre = ent(d, 'あ').ordre; assert.ok(echecsK(d).includes('parcours-ordre-groupes'));
  const e = cp(DOC); e.entrees.find((x) => x.ordre === 227).ordre = 300; assert.ok(echecsK(e).includes('parcours-ordre-groupes'));
});
test('mutant : katakana avant sa paire hiragana, dakuten avant son signe de base → parcours-ordre-groupes', () => {
  const d = cp(DOC); const a = ent(d, 'あ'), A = ent(d, 'ア'); [a.ordre, A.ordre] = [A.ordre, a.ordre]; assert.match(ecartsK(d), /katakana présenté avant ou sans sa paire hiragana/);
  const e = cp(DOC); const ka = ent(e, 'か'), ga = ent(e, 'が'); [ka.ordre, ga.ordre] = [ga.ordre, ka.ordre]; assert.match(ecartsK(e), /dakuten ou handakuten avant son signe de base/);
});
test('mutant : ordre proposé rompu (yōon avant dakuten, っ avant les yōon), parcours non marqué [Hyp] → parcours-ordre-groupes', () => {
  const d = cp(DOC); const kya = ent(d, 'きゃ'), ga = ent(d, 'が'); [kya.ordre, ga.ordre] = [ga.ordre, kya.ordre]; assert.match(ecartsK(d), /« petit ya yu yo » doit précéder « yōon »/);
  const e = cp(DOC); e.parcours.note = 'ordre'; assert.match(ecartsK(e), /non marqué/);
  const f = cp(DOC); ent(f, 'ぢゃ').parcours = true; assert.match(ecartsK(f), /hors parcours/);
});
test('mutant : type allongement non déclaré, lectures d’AC-2 non résolues, di donné pour du Kunrei → types-schema, incertains-ac2, variantes-systemes', () => {
  const d = cp(DOC); delete d.types.allongement; assert.ok(echecsK(d).includes('types-schema'));
  const e = cp(DOC); ent(e, 'っ').lectureFr = 'pause : double la consonne suivante'; assert.ok(echecsK(e).includes('incertains-ac2'));
  const f = cp(DOC); ent(f, 'ー').lectureFr = 'prolonge d’un temps la voyelle précédente'; assert.ok(echecsK(f).includes('incertains-ac2'));
  const g = cp(DOC); ent(g, 'ぢ').variantesSystemes.di = ['Kunrei-shiki']; assert.ok(echecsK(g).includes('variantes-systemes'));
  const h = cp(DOC); delete ent(h, 'し').variantesSystemes; assert.ok(echecsK(h).includes('variantes-systemes'));
});

// ——— Romanisation Hepburn et paires minimales ———
test('convention Hepburn : macron pour aa/ii/uu/ee/oo, ou et ー ; えい reste ei ; autres graphies déclarées', () => {
  const t = new Map(DOC.entrees.filter((e) => e.romanisation).map((e) => [e.caractere, e.romanisation]));
  for (const [kana, rom] of [['おばあさん', 'obāsan'], ['おじいさん', 'ojīsan'], ['すうじ', 'sūji'], ['ねえ', 'nē'], ['とおり', 'tōri'], ['とうり', 'tōri'], ['ビール', 'bīru'], ['ベール', 'bēru'],
    ['えいが', 'eiga'], ['きって', 'kitte'], ['バッグ', 'baggu'], ['まっちゃ', 'matcha'], ['ゆうき', 'yūki']]) assert.equal(kanaVersHepburn(kana, t), rom, kana);
  assert.deepEqual(graphiesEquivalentes('tōri').sort(), ['toori', 'touri']); assert.deepEqual(graphiesEquivalentes('obāsan'), ['obaasan']); assert.deepEqual(graphiesEquivalentes('kitte'), []);
  assert.deepEqual(kanaEquivalents('とおり'), ['とうり']); assert.deepEqual(kanaEquivalents('とうり'), ['とおり']); assert.deepEqual(kanaEquivalents('おばあさん'), []);
  assert.match(DOC.conventionRomanisation.voyellesLongues, /えい reste « ei »/);
  for (const m of motsDesPaires(MOTS)) assert.ok(!/aa|ii|uu|ee|oo|ou/.test(m.romanisation), m.romanisation);
});

test('paires minimales : 15 paires (30 mots), nouveau, hors-niveau, chacune « à relire (AC-2) » ; paires attendues présentes', () => {
  assert.equal(MOTS.paires.length, 15); assert.equal(motsDesPaires(MOTS).length, 30);
  for (const p of MOTS.paires) { assert.equal(p.origine, 'nouveau'); assert.equal(p.niveau, null); assert.equal(p.statutNiveau, 'hors-niveau'); assert.equal(p.relecture, 'à relire (AC-2)'); }
  const rom = MOTS.paires.map((p) => p.mots.map((m) => m.kana).join('/'));
  for (const x of ['きて/きって', 'おばさん/おばあさん', 'ビル/ビール', 'とり/とおり']) assert.ok(rom.includes(x), x);
  assert.deepEqual([...new Set(MOTS.paires.map((p) => p.theme))].sort(), ['sokuon', 'voyelle-longue']);
});

test('mutant : paire non minimale, romanisation sans macron, graphies équivalentes oubliées → paires-minimales, romanisation-hepburn', () => {
  const m = cp(MOTS); m.paires[0].mots[1].romanisation = 'kitto'; assert.match(ecartsM(m, 'paires-minimales'), /ne diffère pas seulement/);
  const k = cp(MOTS); k.paires[0].mots[0].romanisation = 'kote'; k.paires[0].mots[1].romanisation = 'kotte'; assert.deepEqual(echecsM(k), ['romanisation-hepburn']); assert.match(ecartsM(k, 'romanisation-hepburn'), /se romanise/);   // paire encore minimale, romanisation fausse
  const n = cp(MOTS); n.paires.find((p) => p.id.endsWith('tori-toori')).mots[1].romanisation = 'toori'; assert.ok(echecsM(n).includes('romanisation-hepburn'));
  const o = cp(MOTS); o.paires.find((p) => p.id.endsWith('tori-toori')).mots[1].equivalentes = ['toori']; assert.ok(echecsM(o).includes('romanisation-hepburn'));
  const q = cp(MOTS); q.paires.find((p) => p.id.endsWith('tori-toori')).mots[1].kanaEquivalents = []; assert.ok(echecsM(q).includes('romanisation-hepburn'));
  const r = cp(MOTS); r.paires[1].mots[0].kana = r.paires[1].mots[1].kana; assert.ok(echecsM(r).includes('paires-minimales') || echecsM(r).includes('paires-structure'));
});
test('mutant : mention « à relire », origine, statut, nombre de paires, kana non encore introduit → paires-structure, mots-introduits', () => {
  const a = cp(MOTS); delete a.paires[0].relecture; assert.ok(echecsM(a).includes('paires-structure'));
  const b = cp(MOTS); b.paires[3].statutNiveau = 'verifie'; assert.ok(echecsM(b).includes('paires-structure'));
  const c = cp(MOTS); c.paires.length = 9; assert.ok(echecsM(c).includes('paires-structure'));
  const d = cp(MOTS); d.paires[0].niveau = 'N5'; assert.ok(echecsM(d).includes('paires-structure'));
  const e = cp(MOTS); e.paires.find((p) => p.id.endsWith('biru-biiru')).etape = 'hira-voyelles-longues'; assert.ok(echecsM(e).includes('mots-introduits'));
  const f = cp(MOTS); f.paires[0].etape = 'inconnue'; assert.ok(echecsM(f).includes('paires-structure'));
  const g = cp(MOTS); g.paires[0].mots[0].id = BLOQUES.values().next().value; assert.ok(echecsM(g).includes('paires-structure'));
});

// ——— Items de reconnaissance ———
test('items mots : 30 + 30, déterministes, §5.7 conforme, hors-niveau, nouveau, à relire', () => {
  for (const sens of ['lecture', 'kana']) {
    const items = banqueMots(MOTS, sens, { graine: 'k1' });
    assert.equal(items.length, 30); assert.deepEqual(items, banqueMots(MOTS, sens, { graine: 'k1' })); assert.notDeepEqual(items, banqueMots(MOTS, sens, { graine: 'k2' }));
    assert.equal(controlerBanque(items, { n: 4 }).ok, true);
    for (const it of items) { assert.equal(it.statut, 'hors-niveau'); assert.equal(it.niveau, null); assert.equal(it.extra.origine, 'nouveau'); assert.equal(it.extra.aRelire, 'AC-2'); }
  }
  const m = mesurerBanqueMots(MOTS); assert.equal(m.lecture.ok, true); assert.equal(m.kana.ok, true); assert.equal(m.lecture.effectif, 30);
});

test('items mots : clé unique ; la paire minimale est toujours une option ; aucune autre graphie correcte de la clé n’est une option', () => {
  const parM = new Map(motsDesPaires(MOTS).map((m) => [m.id, m]));
  for (const sens of ['lecture', 'kana']) for (const it of banqueMots(MOTS, sens, { graine: 'u' })) {
    const m = parM.get(it.extra.cible), partenaire = sens === 'lecture' ? m.partenaire.romanisation : m.partenaire.kana, autres = sens === 'lecture' ? m.equivalentes : m.kanaEquivalents;
    assert.equal(it.options.filter((o) => o === it.reponse).length, 1, it.id); assert.equal(it.reponse, sens === 'lecture' ? m.romanisation : m.kana);
    assert.ok(it.options.includes(partenaire), `${it.id} : paire minimale absente`);
    for (const o of it.options) if (o !== it.reponse) assert.ok(!autres.includes(o), `${it.id} : ${o}`);
  }
  const lec = banqueMots(MOTS, 'lecture', { graine: 'u' }), kan = banqueMots(MOTS, 'kana', { graine: 'u' });
  const t = lec.find((i) => i.extra.cible === 'niv0:mot:toori'), tk = kan.find((i) => i.extra.cible === 'niv0:mot:toori');
  assert.equal(t.reponse, 'tōri'); assert.ok(!t.options.includes('toori') && !t.options.includes('touri') && t.options.includes('tori'));
  assert.equal(tk.reponse, 'とおり'); assert.ok(!tk.options.includes('とうり') && tk.options.includes('とり'));
});
test('mutant items : une autre graphie correcte glissée parmi les distracteurs est retirée des options ; la clé elle-même n’est jamais dupliquée', () => {
  const m = cp(MOTS), p = m.paires.find((x) => x.id.endsWith('tori-toori')), toori = p.mots[1];
  toori.distracteursLecture.unshift('toori', 'touri', 'tōri'); toori.distracteursKana.unshift('とうり', 'とおり');
  const l = banqueMots(m, 'lecture', { graine: 'm' }).find((i) => i.extra.cible === toori.id), k = banqueMots(m, 'kana', { graine: 'm' }).find((i) => i.extra.cible === toori.id);
  assert.ok(!l.options.includes('toori') && !l.options.includes('touri')); assert.equal(l.options.filter((o) => o === 'tōri').length, 1);
  assert.ok(!k.options.includes('とうり')); assert.equal(k.options.filter((o) => o === 'とおり').length, 1);
  for (let g = 0; g < 40; g++) {
    const a = banqueMots(m, 'lecture', { graine: `g${g}` }).find((i) => i.extra.cible === toori.id), b = banqueMots(m, 'kana', { graine: `g${g}` }).find((i) => i.extra.cible === toori.id);
    assert.ok(!a.options.includes('toori') && !a.options.includes('touri') && !b.options.includes('とうり'), `graine g${g}`);
    assert.equal(a.options.filter((o) => o === 'tōri').length, 1); assert.equal(b.options.filter((o) => o === 'とおり').length, 1);
  }
  assert.equal(mesurerBanqueMots(m).lecture.ok, true);
  // les cibles ne portent jamais l'autre graphie dans leurs candidats
  for (const c of ciblesMots(m, 'lecture').filter((x) => x.extra.cible === toori.id)) for (const pal of c.candidats) assert.ok(!pal.valeurs.includes('toori'));
});
test('mutant items : la paire minimale reste toujours une option, même absente des listes de voisins', () => {
  const m = cp(MOTS);
  for (const p of m.paires) p.mots.forEach((w, i) => { const q = p.mots[1 - i]; w.distracteursLecture = w.distracteursLecture.filter((x) => x !== q.romanisation); w.distracteursKana = w.distracteursKana.filter((x) => x !== q.kana); });
  for (const g of ['a', 'b', 'c']) for (const sens of ['lecture', 'kana']) for (const it of banqueMots(m, sens, { graine: g })) {
    const w = motsDesPaires(m).find((x) => x.id === it.extra.cible);
    assert.ok(it.options.includes(sens === 'lecture' ? w.partenaire.romanisation : w.partenaire.kana), it.id);
  }
});
test('banque générique : une valeur égale à la clé n’est jamais une seconde option', () => {
  const b = genererBanque({ cibles: [{ id: 'x', enonce: 'e', reponse: 'a', candidats: [{ raison: 'r', valeurs: ['a', 'a', 'b', 'c', 'd'] }] }], graine: 3 });
  assert.equal(b[0].options.filter((o) => o === 'a').length, 1); assert.equal(b[0].options.length, 4);
});
test('items mots : hors-niveau, donc refusés en examen et admis en entraînement hors plafond', () => {
  const items = [...banqueMots(MOTS, 'lecture', { graine: 'x' }), ...banqueMots(MOTS, 'kana', { graine: 'x' })];
  assert.equal(selectionner(items, { mode: 'examen', n: 10, graine: 1 }).items.length, 0);
  const r = selectionner(items, { mode: 'entrainement', n: 20, graine: 1 });
  assert.equal(r.items.length, 20); assert.equal(r.rapport.partEstimee, 0);
  const k = banqueKana(DOC, 'lecture', { graine: 'x' }); assert.ok(k.every((i) => i.statut === 'hors-niveau' && i.niveau === null));
  assert.equal(selectionner(k, { mode: 'examen', n: 5, graine: 1 }).items.length, 0);
});
test('items kana : `jusquA` ne montre que des signes déjà introduits ; hors parcours jamais proposés', () => {
  const ord = new Map(DOC.entrees.filter((e) => e.romanisation).map((e) => [e.caractere, e.ordre]));
  for (const jusquA of [5, 20, 60]) {
    for (const it of banqueKana(DOC, 'kana', { graine: 'o', jusquA })) {
      assert.ok(ord.get(it.reponse) <= jusquA, it.id); for (const o of it.options) assert.ok(ord.get(o) <= jusquA, `${it.id} ${o}`);
    }
    const lec = banqueKana(DOC, 'lecture', { graine: 'o', jusquA }); assert.ok(lec.every((i) => ord.get(i.enonce) <= jusquA));
  }
  const tout = new Set(banqueKana(DOC, 'lecture', { graine: 'o' }).map((i) => i.enonce));
  for (const c of ['ぢゃ', 'ぢゅ', 'ぢょ', 'ヂャ']) assert.ok(!tout.has(c), c);
  assert.throws(() => banqueKana(DOC, 'lecture', { graine: 1, jusquA: 'x' }), /entier/);
});

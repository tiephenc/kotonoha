// Fiches natives : construction à partir du catalogue réel (V1 + suppléments N5 et N1), déterminisme, identifiants, contenu réel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerFiches, construireFiches, rapportCouverture, contenuReel, TYPES, FACETTES_FICHES } from '../../src/core/fiches/index.js';
import { chargerCatalogue, sansFurigana } from '../../src/core/catalogue.js';
import { FACETS, parseFacet } from '../../src/core/consolidation.js';
import { construireMots, idJournal as idVocab } from '../../src/ui/app/espaces/vocab/logique.js';
import { construireKanji, idJournal as idKan } from '../../src/ui/app/espaces/kanji/logique.js';
import { contientLeMot, motAvecLecture } from '../../src/core/fiches/correspondance.js';

const dossier = new URL('../../donnees/', import.meta.url);
const lire = (n) => readFile(new URL(`catalogue-v1/${n}`, dossier), 'utf8');
const lireSupp = (f) => readFile(new URL(f, dossier), 'utf8');
const cat = await chargerCatalogue(lire, { lireSupplement: lireSupp });
// Corpus brut, sans la surcouche de corrections (choix explicite) : les lignes des fiches se comparent à `cat`, lui aussi brut.
// L'application des corrections aux fiches est prouvée par corrections-20261130.test.mjs.
const res = await chargerFiches(lire, { lireSupplement: lireSupp, corrections: null });
const v1seul = await chargerFiches(lire, { corrections: null });

test('déterminisme : deux constructions donnent exactement les mêmes fiches, dans le même ordre', async () => {
  const bis = construireFiches(await chargerCatalogue(lire, { lireSupplement: lireSupp }));
  assert.equal(JSON.stringify(bis.fiches), JSON.stringify(res.fiches));
});

test('identifiants : uniques, stables (dérivés des localisateurs du corpus), sans hasard', () => {
  const ids = res.fiches.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of res.fiches) {
    assert.match(f.id, /^fiche:(ctx:)?[A-Z]-[A-Z]{3,4}:v[12]:[a-z]+:[A-Za-z0-9._-]+(#\d+)?(@(\d+|v[12]:exemple:[A-Za-z0-9._-]+#\d+))?$/, f.id);
    assert.ok(f.id.includes(f.loc), `${f.id} dérivé de ${f.loc}`);
  }
  assert.ok(v1seul.parId.has('fiche:V-SEN:v1:vocab:1#0'));
  assert.ok(v1seul.parId.has('fiche:G-COMP:v1:grammaire:g1-1'));
  assert.ok(v1seul.parId.has('fiche:ctx:G-COMP:v1:grammaire:g1-1@v1:exemple:g1-1#0'));
  // les fiches V1 gardent le même identifiant, élément, sujet et facette avec ou sans suppléments (un mot repris dans une leçon N1 reste le même)
  for (const f of v1seul.fiches) { const g = res.parId.get(f.id); if (!g && (f.facette === 'V-FOR' || f.facette === 'K-REC' || f.facette === 'K-LCT')) continue; /* une glose ou un masque devenu ambigu avec les suppléments n'a plus de fiche */ assert.ok(g, f.id); assert.deepEqual([g.element, g.sujet, g.facette, g.loc], [f.element, f.sujet, f.facette, f.loc], f.id); }
});

test('sujets : exactement ceux des espaces Vocabulaire et Kanji (aucune progression en double)', () => {
  const lecons = cat.lecons();
  const mots = construireMots(lecons).mots, kan = construireKanji(lecons).liste;
  const elements = (type) => [...new Set(res.fiches.filter((f) => f.type === type).map((f) => f.element))].sort();
  assert.deepEqual(elements('vocabulaire'), mots.map((m) => idVocab(m.id)).sort());
  assert.deepEqual(elements('kanji'), kan.map((k) => idKan(k.id)).sort());
  for (const f of res.fiches) {
    const p = parseFacet(f.sujet);
    assert.ok(p, f.sujet);
    assert.equal(p.facet, f.facette);
    assert.equal(p.item, `kc:${f.element}`);
    assert.ok(FACETS[f.facette], f.facette);
  }
  const fac = (t) => new Set(res.fiches.filter((f) => f.type === t).map((f) => f.facette));
  for (const x of ['V-SEN', 'V-FOR', 'V-LEC']) assert.ok(fac('vocabulaire').has(x));
  assert.ok(fac('kanji').has('K-ECR'));
  for (const t of TYPES) for (const x of fac(t)) assert.ok(FACETTES_FICHES[t].includes(x), `${t} ${x}`);
  for (const [s, l] of res.parSujet) assert.ok(l.every((f) => f.sujet === s));
});

test('aucune fiche sans contenu réel ; aucun champ vide', () => {
  assert.equal(res.fiches.filter((f) => !contenuReel(f)).length, 0);
  for (const f of res.fiches) {
    assert.ok(f.recto.invite.length > 0 && f.recto.lignes.length > 0 && f.verso.lignes.length > 0, f.id);
    for (const l of [...f.recto.lignes, ...f.verso.lignes]) assert.ok(l.texte.trim() && l.etiquette, f.id);
  }
});

test('chaque ligne d’une fiche est un champ du corpus ou une citation exacte (rien d’inventé)', () => {
  const corpus = [];
  for (const l of cat.lecons()) {
    corpus.push(l.titre ?? '', l.champs?.nuance ?? '');
    for (const v of l.vocabulaire) corpus.push(v.mot, v.lecture, v.sens);
    for (const k of l.kanji) corpus.push(k.caractere, k.sens, k.on, k.kun, k.exemples);
    for (const g of l.grammaire) { corpus.push(g.motif, g.forme, g.sens, g.explication); for (const e of g.exemples) corpus.push(e.jp, e.fr); }
  }
  const brut = corpus.join('\u0001'), sans = sansFurigana(brut);
  const citable = (t) => t.split(/ ; /).every((p) => brut.includes(p) || sans.includes(p) || sans.includes(sansFurigana(p)));
  for (const f of res.fiches) for (const l of [...f.recto.lignes, ...f.verso.lignes]) {
    if (l.etiquette === 'Leçon d’origine' || l.etiquette === 'Source') continue;
    if (['Mot', 'Mot complet'].includes(l.etiquette) && l.texte.includes('＿')) continue; // mot du corpus dont le kanji visé est masqué
    if (l.etiquette === 'Vocabulaire associé') { for (const part of l.texte.split(' ; ')) assert.ok(sans.includes(part.replace(/ \(.*\)$/, '')), `${f.id} ${part}`); continue; }
    if (l.etiquette === 'Lecture' && f.donnees.mot) { assert.ok(brut.includes(f.donnees.mot.brut), f.id); assert.equal(motAvecLecture(f.donnees.mot.brut).lecture, l.texte); continue; } // lecture = recomposition exacte des furigana du corpus
    if (['Lectures on', 'Lectures kun'].includes(l.etiquette)) { for (const p of l.texte.split(' ; ')) assert.ok(brut.includes(p), `${f.id} ${p}`); continue; }
    assert.ok(citable(l.texte), `${f.id} · ${l.etiquette} · ${l.texte}`);
  }
});

test('exemples d’un mot : seulement des phrases du corpus qui contiennent exactement le mot', () => {
  const phrasesCorpus = new Map();
  for (const l of cat.lecons()) for (const g of l.grammaire) for (const e of g.exemples) phrasesCorpus.set(e.loc, e);
  let n = 0;
  for (const f of res.fiches.filter((x) => x.type === 'vocabulaire' && x.facette === 'V-SEN')) {
    assert.ok(f.donnees.exemples.length <= f.donnees.exemplesTotal);
    for (const e of f.donnees.exemples) {
      const src = phrasesCorpus.get(e.loc);
      assert.ok(src, e.loc);
      assert.equal(e.ja, src.jp); assert.equal(e.fr, src.fr);
      assert.ok(contientLeMot(f.donnees.expression, f.donnees.lecture, e.ja), `${f.id} / ${e.loc}`);
      assert.ok(sansFurigana(e.ja).includes(f.donnees.expression));
      n++;
    }
    assert.equal(f.verso.lignes.filter((l) => /^(Autre )?[Ee]xemple$/.test(l.etiquette)).length, f.donnees.exemples.length);
  }
  assert.ok(n > 300);
  for (const f of res.fiches.filter((x) => x.type === 'contexte' && x.facette === 'V-SEN')) {
    assert.ok(contientLeMot(f.donnees.cible.expression, f.donnees.cible.lecture, f.donnees.phrase.ja), f.id);
    assert.equal(f.recto.lignes[0].texte, f.donnees.phrase.ja);
    assert.ok(f.verso.lignes.some((l) => l.etiquette === 'Traduction de la phrase' && l.texte === phrasesCorpus.get(f.donnees.phrase.loc).fr));
  }
});

test('grammaire : exemples rattachés par identifiant de grammaire ; nuances et restrictions citées telles quelles', () => {
  const gram = new Map();
  for (const l of cat.lecons()) for (const g of l.grammaire) gram.set(g.loc, g);
  const comp = res.fiches.filter((f) => f.type === 'grammaire' && f.facette === 'G-COMP');
  assert.equal(comp.length, gram.size);
  for (const f of comp) {
    const g = gram.get(f.loc);
    assert.deepEqual(f.donnees.exemples.map((e) => e.loc), g.exemples.map((e) => e.loc));
    assert.equal(f.donnees.construction, g.forme); assert.equal(f.donnees.emploi, g.sens); assert.equal(f.donnees.explication, g.explication);
    for (const t of [...f.donnees.nuances, ...f.donnees.restrictions]) assert.ok(g.explication.includes(t), `${f.id} : ${t}`);
    const ctx = res.fiches.filter((x) => x.type === 'contexte' && x.facette === 'G-COMP' && x.element === f.element);
    assert.equal(ctx.length, g.exemples.length);
    for (const c of ctx) assert.equal(c.donnees.phrase.grammaire, g.loc);
  }
});

test('V-FOR : aucune glose portée par deux mots ; K-REC : masque non numérique, sens du mot au recto', () => {
  const gl = new Map();
  for (const f of res.fiches.filter((x) => x.type === 'vocabulaire' && x.facette === 'V-SEN' && x.donnees.langueSens === 'fr')) gl.set(f.donnees.sens.trim().toLowerCase(), (gl.get(f.donnees.sens.trim().toLowerCase()) ?? 0) + 1);
  for (const f of res.fiches.filter((x) => x.facette === 'V-FOR')) assert.equal(gl.get(f.donnees.sens.trim().toLowerCase()), 1, f.id);
  for (const f of res.fiches.filter((x) => x.facette === 'K-REC')) {
    assert.ok(f.recto.lignes.some((l) => l.etiquette === 'Sens du mot'), f.id);
    assert.ok(f.recto.lignes[0].texte.includes('＿') && !f.recto.lignes[0].texte.includes('〇'), f.id);
  }
  for (const f of res.fiches.filter((x) => x.type === 'contexte' && x.facette === 'V-SEN')) assert.ok(!f.donnees.sens.includes(';'), f.id);
  for (const f of res.fiches.filter((x) => x.facette === 'K-LCT' && x.donnees.mot.sens)) assert.notEqual(f.donnees.mot.sens.trim().toLowerCase(), String(f.donnees.sens).trim().toLowerCase(), f.id);
});

test('kanji : vocabulaire associé tel que donné ; aucune « distinction » inventée', () => {
  const k = res.parId.get('fiche:K-SEN:v1:kanji:1#3');
  assert.equal(k.donnees.kanji, '閉');
  assert.deepEqual(k.donnees.vocabulaireAssocie.map((a) => a.brut), ['閉{し}める', '閉店{へいてん}']);
  assert.equal(k.donnees.vocabulaireAssocie[0].lecture, 'しめる');
  assert.equal(res.fiches.some((f) => 'distinctions' in f.donnees), false);
  for (const f of res.fiches.filter((x) => x.facette === 'K-LCT')) assert.ok(f.donnees.mot.ecriture.includes(f.donnees.kanji) && f.donnees.mot.lecture);
});

test('couverture : volumes du corpus, aucune fiche vide, comptes cohérents', () => {
  const r = rapportCouverture(res);
  assert.equal(r.fichesSansContenuReel, 0);
  assert.equal(r.total, Object.values(r.parType).reduce((a, b) => a + b, 0));
  assert.equal(r.vocabulaire.mots, r.vocabulaire.avecExempleReel + r.vocabulaire.sansExempleReel);
  assert.equal(r.kanji.avecDistinctions, 0);
  const rv1 = rapportCouverture(v1seul);
  assert.equal(rv1.elements.grammaire, 628);
  assert.equal(rv1.contexte.grammaire, 1884);
  assert.equal(r.elements.grammaire, 628 + 36 * 2);
});

test('jmv optionnel : un sens anglais reste en anglais et signalé ; un mot déjà au vocabulaire n’est pas dupliqué', () => {
  const jmv = {
    lists: [{ id: 'jm-01', ids: ['j1', 'j2'] }],
    notes: [
      ['j1', '', 0, 'jm', 1, 1, 0, '起きる', '', 'おきる', 'to get up', '', 'Verb'],
      ['j2', '', 0, 'jm', 1, 1, 0, '安保', '', 'あんぽ', 'security', '', 'None'],
    ],
  };
  const r = construireFiches(cat, { jmv });
  const sup = r.parId.get('fiche:V-SEN:jmv:j2');
  assert.equal(sup.donnees.langueSens, 'en');
  assert.equal(sup.element, 'vocab:j2');
  assert.equal(sup.donnees.categorie, null);
  assert.equal(sup.verso.lignes.find((l) => l.etiquette.startsWith('Sens')).etiquette, 'Sens (anglais, JMdict)');
  const ori = r.fiches.filter((f) => f.type === 'vocabulaire' && f.facette === 'V-SEN' && f.donnees.expression === '起きる');
  assert.equal(ori.length, 1);
  assert.equal(ori[0].donnees.sensAnglais, 'to get up');
  assert.equal(ori[0].donnees.langueSens, 'fr');
});

test('motif de grammaire : balisé japonais seulement s’il n’a aucune lettre latine (un intitulé français n’est jamais lang="ja")', () => {
  const motifs = res.fiches.filter((f) => f.type === 'grammaire').flatMap((f) => [...f.recto.lignes, ...f.verso.lignes]).filter((l) => l.etiquette === 'Motif');
  assert.ok(motifs.length > 0);
  for (const l of motifs) {
    const latin = /[A-Za-zÀ-ÿ]/u.test(l.texte), ja = /[぀-ヿ㐀-鿿]/u.test(l.texte);
    assert.equal(!!l.ja, ja && !latin, `motif « ${l.texte} »`);
  }
  assert.ok(motifs.some((l) => !l.ja) && motifs.some((l) => l.ja), 'les deux cas existent dans le corpus');
});

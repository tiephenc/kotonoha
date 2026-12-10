// KOTONOHA 2.0 · parcours N5 et N1 rédigés pour la V2 (suppléments du catalogue, donnees/catalogue-n5/, catalogue-n1/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chargerCatalogue, elementsDeLecon, segmenterFurigana, sansFurigana, identifiantsDuCatalogue, appliquerCorrections, STATUT_NIVEAU_SUPPLEMENT, VOLUMES } from '../../src/core/catalogue.js';
import { poolComplet, preparer } from '../../src/core/exercices.js';
import { sectionsDeLecon, groupesParModule } from '../../src/core/parcours.js';
import { etiquetteModule, etiquetteLecon } from '../../src/ui/app/routeur.js';

const donnees = new URL('../../donnees/', import.meta.url), v1 = new URL('catalogue-v1/', donnees);
const lire = (d) => (n) => readFile(new URL(n, d), 'utf8');
const complet = () => chargerCatalogue(lire(v1), { lireSupplement: lire(donnees) });
const NIV = { N5: [211, 222], N1: [223, 234] };
const duNiveau = (c, n) => c.lecons().filter((l) => l.niveau === n);
/** Leçons d'enseignement (hors bilans de module). */
const leconsDu = (c, n) => duNiveau(c, n).filter((l) => !l.champs.bilan);
/** Bilans de module, numérotés après toutes les leçons : N5 235-237, N1 238-240. */
const BILANS = { N5: 235, N1: 238 };
/** Ordre d'étude : les 4 leçons de chaque module, puis son bilan. */
const ordre = (n) => [0, 1, 2].flatMap((m) => [...Array.from({ length: 4 }, (_, i) => NIV[n][0] + 4 * m + i), BILANS[n] + m]);

test('suppléments : N5 (211-222) et N1 (223-234) ajoutés au corpus V1, qui reste identique', async () => {
  const seul = await chargerCatalogue(lire(v1)), c = await complet();
  assert.equal(c.nombre, 240);
  assert.deepEqual(Object.keys(c.niveaux), ['N5', 'N4', 'N3', 'N2', 'N1']);
  for (const n of Object.keys(NIV)) assert.deepEqual(c.niveaux[n].unites, ordre(n));
  for (let n = 1; n <= 210; n++) assert.deepEqual(c.lecon(n), seul.lecon(n), `leçon ${n} inchangée`);
  for (const n of Object.keys(NIV)) for (const l of leconsDu(c, n)) {
    assert.equal(l.statutNiveau, STATUT_NIVEAU_SUPPLEMENT); assert.equal(l.origine, 'produit'); assert.match(l.loc, /^v2:unite:2\d\d$/);
    assert.ok(l.titre && l.champs.intro.length > 100, `intro ${l.numero}`);
    assert.deepEqual(sectionsDeLecon(l).map((s) => s.cle), ['intro', 'grammar', 'vocab', 'kanji', 'reading', 'listen']);
    assert.ok(l.grammaire.length >= 3 && l.grammaire.every((g) => g.exemples.length === 3 && g.explication.length > 80));
    assert.ok(l.vocabulaire.length >= 8 && l.kanji.length >= 6 && l.quiz.length >= 5 && l.lecture.qs.length >= 3 && l.ecoute.qs.length >= 2);
    // nuance et production : textes de la leçon elle-même (pas de champ `origine` propre, comme en V1) ; leur origine est celle de la leçon
    assert.ok(elementsDeLecon(l).every((e) => (['nuance', 'production'].includes(e.famille) ? l.origine : e.el.origine) === 'produit' && e.loc.startsWith('v2:')));
    // production : une consigne par point de grammaire, rangée hors des sections à cocher ; nuances au N1 seulement
    assert.equal(l.champs.prod.length, l.grammaire.length);
    for (const [fr, modele] of l.champs.prod) { assert.match(fr, /(.+)$/, 'forme visée entre parenthèses'); segmenterFurigana(modele); assert.match(modele, /[。？]$/); }
    assert.equal(typeof l.champs.nuance === 'string', n === 'N1');
    assert.ok(!l.ordreChamps.includes('prod') && !l.ordreChamps.includes('nuance'));
  }
});

test('suppléments : furigana bien formés, phrases à ordonner fidèles, QCM à 4 options distinctes et expliqués, typographie', async () => {
  const c = await complet();
  for (const n of Object.keys(NIV)) for (const l of leconsDu(c, n)) {
    const ex = l.grammaire.flatMap((g) => g.exemples);
    for (const t of [...ex.map((e) => e.jp), ...l.lecture.paras, ...l.ecoute.lines.map((x) => x[1]), ...l.kanji.map((k) => k.exemples)]) segmenterFurigana(t);
    assert.equal(l.ordonner.length, ex.length);
    for (const o of l.ordonner) assert.equal(o.segments.join(''), ex.find((e) => e.loc === o.exemple).jp);
    for (const q of [...l.quiz.map((x) => ({ o: x.options, w: x.explication })), ...[...l.lecture.qs, ...l.ecoute.qs].map((x) => ({ o: x.o, w: x.w }))]) {
      assert.equal(new Set(q.o.map(sansFurigana)).size, 4); assert.ok(q.w.length > 5);
    }
    for (const t of [l.champs.intro, ...l.grammaire.map((g) => g.explication), ...ex.map((e) => e.fr)]) assert.doesNotMatch(t, / [:;?!]/, t);
  }
});

test('suppléments : kanji jamais enseignés deux fois ; tous les kanji N5 absents de la V1 sont couverts', async () => {
  const c = await complet();
  const k = (n) => duNiveau(c, n).flatMap((l) => l.kanji.map((x) => x.caractere));
  const v1k = new Set(['N4', 'N3', 'N2'].flatMap(k));
  const n5 = k('N5'), n1 = k('N1');
  assert.deepEqual([n5.length, n1.length], [95, 72]);
  assert.equal(new Set([...n5, ...n1]).size, 95 + 72);
  assert.deepEqual([...n5, ...n1].filter((x) => v1k.has(x)), []);
});

test('suppléments : chacun vérifié à part (empreinte, volumes) ; la V1 reste vérifiée seule', async () => {
  const alterer = (fichier, de, vers) => async (f) => { const t = await lire(donnees)(f); return f === fichier ? t.replace(de, vers) : t; };
  await assert.rejects(chargerCatalogue(lire(v1), { lireSupplement: alterer('catalogue-n5/n5.json', 'Se présenter', 'Se presenter') }), /catalogue N5 altéré/);
  await assert.rejects(chargerCatalogue(lire(v1), { lireSupplement: alterer('catalogue-n1/n1.json', 'À peine', 'A peine') }), /catalogue N1 altéré/);
  await assert.rejects(chargerCatalogue(async (n) => { const t = await lire(v1)(n); return n === 'v1-quiz.json' ? t.replace('書{か}きます', '書{か}きまず') : t; }, { lireSupplement: lire(donnees) }), /catalogue V1 altéré/);
  assert.equal(VOLUMES.unites, 210);
});

test('suppléments : les fichiers servis correspondent exactement aux sources rédactionnelles', () => {
  for (const n of ['N5', 'N1']) {
    const sortie = execFileSync(process.execPath, [fileURLToPath(new URL('../../tools/supplements/construire.mjs', import.meta.url)), n, '--verifier'], { encoding: 'utf8' });
    assert.match(sortie, /conforme à la source/, n);
  }
});

test('suppléments : ouverture servie avec corrections et identifiants bloqués, sans collision', async () => {
  const { chargerCatalogueServi } = await import('../../src/infra/catalogue-fetch.js');
  const f = async (adresse) => { const nom = adresse.slice(adresse.lastIndexOf('/donnees/') + 9); return { ok: true, status: 200, text: async () => readFile(new URL(nom, donnees), 'utf8') }; };
  const c = await chargerCatalogueServi({ base: 'http://x/v2/donnees/catalogue-v1/', baseSupplements: 'http://x/v2/donnees/', manifesteBloques: 'http://x/v2/donnees/identifiants-bloques-1890.tsv', corrections: 'http://x/v2/donnees/corrections/CORRECTIONS.json', fetch: f });
  assert.equal(c.nombre, 240);
  assert.ok(c.corrections.taille > 0, 'corrections V1 toujours appliquées');
  assert.deepEqual(c.modulesSupplement.map((m) => m[3]), ['N5', 'N5', 'N5', 'N1', 'N1', 'N1']);
  const ids = identifiantsDuCatalogue(c);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(appliquerCorrections(c, { corrections: [] }), c);
});

test('suppléments : modules et numéros propres au niveau, exercices disponibles en étude personnelle seulement', async () => {
  const c = await complet();
  const tables = JSON.parse(await lire(v1)('v1-tables.json'));
  const modules = [...tables.MODULES, ...c.modulesSupplement];
  assert.deepEqual(groupesParModule(c, modules, 'N5').map((x) => [etiquetteModule(x.module, modules), x.nom, x.lecons.length]), [['N5-1', 'Premiers pas', 5], ['N5-2', 'Lieux, temps et choses', 5], ['N5-3', 'Dire ce qu’on veut et ce qu’on fait', 5]]);
  assert.deepEqual(groupesParModule(c, modules, 'N1').map((x) => [etiquetteModule(x.module, modules), x.lecons.length]), [['N1-1', 5], ['N1-2', 5], ['N1-3', 5]]);
  assert.equal(etiquetteModule(0, modules), '1');
  assert.deepEqual([210, 211, 222, 223, 234, 235, 237, 238, 240].map(etiquetteLecon), ['210', 'N5-1', 'N5-12', 'N1-1', 'N1-12', 'N5-B1', 'N5-B3', 'N1-B1', 'N1-B3']);
  for (const n of Object.keys(NIV)) for (const l of leconsDu(c, n)) {
    const pool = poolComplet(l);
    assert.equal(pool.length, l.quiz.length + l.lecture.qs.length + l.ecoute.qs.length + l.ordonner.length);
    const p = preparer(pool, { personnel: true, graine: l.numero });
    assert.equal(p.disponible, true); assert.equal(p.items.length, 5);
    // hors étude personnelle, le plafond des contenus estimés s'applique comme pour la V1
    assert.equal(preparer(pool, { personnel: false }).disponible, false);
  }
});

test('bilans de module N5 et N1 : un par module, après ses leçons ; synthèse relue, test tiré des leçons du module seulement', async () => {
  const c = await complet();
  for (const n of Object.keys(NIV)) {
    const bilans = duNiveau(c, n).filter((l) => l.champs.bilan);
    assert.deepEqual(bilans.map((l) => l.numero), [0, 1, 2].map((m) => BILANS[n] + m));
    bilans.forEach((l, m) => {
      const unites = Array.from({ length: 4 }, (_, i) => NIV[n][0] + 4 * m + i);
      assert.deepEqual(l.champs.units, unites);
      assert.ok(unites.every((u) => c.lecon(u).module === l.module), 'bilan rangé dans son module');
      assert.match(l.titre, /^Bilan : /); assert.equal(l.statutNiveau, STATUT_NIVEAU_SUPPLEMENT); assert.equal(l.origine, 'produit');
      assert.deepEqual(sectionsDeLecon(l).map((s) => s.cle), ['intro']);
      assert.ok(l.champs.tips.length >= 4 && l.champs.tips.every(([t, x]) => t && x.length > 60));
      for (const [, x] of l.champs.tips) { segmenterFurigana(x); assert.doesNotMatch(x, / [:;?!]/, 'typographie'); }
      assert.equal(l.grammaire.length + l.quiz.length + l.vocabulaire.length, 0, 'rien de nouveau n’est enseigné dans un bilan');
      const pool = unites.flatMap((u) => poolComplet(c.lecon(u)));
      const p = preparer(pool, { personnel: true, graine: l.numero, n: 15 });
      assert.equal(p.items.length, 15); assert.ok(p.items.every((it) => unites.includes(it.lecon)));
    });
  }
});

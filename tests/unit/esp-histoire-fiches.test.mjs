// Histoire du Japon : intégrité des fiches (personnages, lieux, récits) et des époques de la carte : identifiants, liens croisés,
// renvois ⟦n⟧, furigana, typographie française, coordonnées, couverture de chaque époque, URL consultées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { segmenterFurigana } from '../../src/core/catalogue.js';
import { SYMBOLES, SOURCES } from '../../src/ui/app/espaces/histoire/donnees.js';
import { CHAPITRES, PERSONNAGES, LIEUX, RECITS, EPOQUES, liensDe, lieuxDeLEpoque } from '../../src/ui/app/espaces/histoire/index.js';
import { EPOQUE_DU_CHAPITRE } from '../../src/ui/app/espaces/histoire/epoques.js';
import { projeter, LARGEUR, HAUTEUR } from '../../src/ui/app/espaces/histoire/carte-geo.js';

const SEGMENT = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const ids = (t) => new Set(t.map((x) => x.id));
const TABLES = { personnages: PERSONNAGES, lieux: LIEUX, recits: RECITS, chapitres: CHAPITRES };
const EP = ids(EPOQUES);
const FAMILLES = [['personnages', PERSONNAGES], ['lieux', LIEUX], ['recits', RECITS]];
const textes = (x) => [x.resume, ...x.texte, x.sens, ...(x.discute ?? []).map((d) => d.t), ...(x.epoques && !Array.isArray(x.epoques) ? Object.values(x.epoques) : [])].filter((s) => typeof s === 'string');

test('fiches : nombre, identifiants uniques et valides, aucun conflit avec les adresses de l’espace', () => {
  assert.ok(PERSONNAGES.length >= 45 && LIEUX.length >= 40 && RECITS.length >= 25, `${PERSONNAGES.length} / ${LIEUX.length} / ${RECITS.length}`);
  const reserves = new Set(['carte', 'personnages', 'lieux', 'recits', 'personnage', 'lieu', 'recit']);
  for (const c of CHAPITRES) assert.ok(!reserves.has(c.id), c.id);
  for (const [nom, t] of FAMILLES) {
    assert.equal(ids(t).size, t.length, `${nom} : identifiant en double`);
    for (const x of t) assert.match(x.id, SEGMENT, `${nom} : ${x.id}`);
  }
});

test('fiches : chaque lien croisé désigne une fiche, un chapitre ou une époque qui existe', () => {
  for (const [nom, t] of FAMILLES) for (const x of t) {
    for (const [k, table] of Object.entries(TABLES)) for (const id of x[k] ?? []) assert.ok(ids(table).has(id), `${nom}/${x.id} : ${k} « ${id} » inconnu`);
    const eps = nom === 'lieux' ? Object.keys(x.epoques) : nom === 'personnages' ? x.epoques : [];
    for (const e of eps) assert.ok(EP.has(e), `${nom}/${x.id} : époque « ${e} » inconnue`);
    assert.ok(liensDe(nom, x.id), x.id);
  }
});

test('fiches : champs obligatoires, renvois ⟦n⟧ et symboles des points discutés', () => {
  for (const [nom, t] of FAMILLES) for (const x of t) {
    const id = `${nom}/${x.id}`;
    assert.ok((x.nom ?? x.titre)?.trim() && x.ja?.trim() && x.resume?.trim(), `${id} : nom, japonais ou résumé manquant`);
    assert.ok(Array.isArray(x.texte) && x.texte.length >= 2, `${id} : texte trop court`);
    if (nom === 'personnages') assert.ok(x.dates && x.role && x.epoques.length >= 1, id);
    if (nom === 'recits') { assert.ok(['mythe', 'croyance', 'legende'].includes(x.type), id); assert.ok(x.origine && x.sens, id); }
    const discute = x.discute ?? [];
    const cites = new Set([...x.texte.join(' ').matchAll(/⟦(\d+)⟧/g)].map((m) => Number(m[1])));
    for (const n of cites) assert.ok(n >= 1 && n <= discute.length, `${id} : ⟦${n}⟧ sans point discuté`);
    for (const d of discute) assert.ok(Object.hasOwn(SYMBOLES, d.s), `${id} : symbole ${d.s}`);
    for (const k of x.sources ?? []) assert.ok(Object.hasOwn(SOURCES, k), `${id} : source ${k}`);
    assert.ok((x.liens ?? []).length >= 1, `${id} : aucune page consultée`);
    for (const u of x.liens ?? []) assert.match(u, /^https:\/\/(fr|en|ja)\.wikipedia\.org\/wiki\/\S+$/, `${id} : ${u}`);
  }
});

test('fiches : japonais à furigana bien formé, vocabulaire lu', () => {
  for (const [nom, t] of FAMILLES) for (const x of t) {
    for (const s of [x.ja, ...textes(x), ...(x.vocab ?? []).map((v) => v[0])]) assert.doesNotThrow(() => segmenterFurigana(s), `${nom}/${x.id} : ${s}`);
    assert.ok(/\{/.test(x.ja) || /^[぀-ヿー・]+$/.test(x.ja), `${nom}/${x.id} : ${x.ja} sans lecture`);
    for (const [mot, sens] of x.vocab ?? []) { assert.ok(/[{぀-ヿ]/.test(mot), `${nom}/${x.id} : ${mot} sans lecture`); assert.ok(sens.trim()); }
  }
});

test('fiches : typographie française (apostrophe courbe, espaces insécables, guillemets)', () => {
  for (const [nom, t] of FAMILLES) for (const x of t) for (const s of [x.nom ?? x.titre, x.role, x.origine, x.region, ...textes(x), ...(x.vocab ?? []).map((v) => v[1])].filter(Boolean)) {
    assert.ok(!/'/.test(s), `${nom}/${x.id} : apostrophe droite dans « ${s.slice(0, 60)} »`);
    assert.ok(!/ [:;?!»]/.test(s) && !/« /.test(s), `${nom}/${x.id} : espace ordinaire avant ponctuation haute ou dans les guillemets : « ${s.slice(0, 80)} »`);
    assert.ok(!/[^\s ]»|«[^\s ]/.test(s), `${nom}/${x.id} : guillemets sans espace : « ${s.slice(0, 80)} »`);
  }
});

test('lieux : coordonnées réelles, sur la carte, rôles par époque rédigés', () => {
  for (const l of LIEUX) {
    assert.ok(l.lat > 24 && l.lat < 46 && l.lon > 122 && l.lon < 146, `${l.id} : ${l.lat}, ${l.lon}`);
    const [x, y] = projeter(l.lat, l.lon);
    assert.ok(x > 0 && x < LARGEUR && y > 0 && y < HAUTEUR, `${l.id} hors de la carte`);
    const eps = Object.entries(l.epoques);
    assert.ok(eps.length >= 1 && eps.length <= 5, l.id);
    for (const [, phrase] of eps) assert.match(phrase, /^[a-zà-ÿœ0-9].*\.$/su, `${l.id} : ${phrase}`);
  }
});

test('époques : ordre, chapitres tous rattachés une fois, capitales présentes à leur époque, au moins trois lieux chacune', () => {
  const rattaches = EPOQUES.flatMap((e) => e.chapitres);
  assert.equal(new Set(rattaches).size, rattaches.length);
  for (const c of CHAPITRES) if (c.id !== 'lire') assert.ok(EPOQUE_DU_CHAPITRE[c.id], `chapitre ${c.id} sans époque`);
  for (const id of rattaches) assert.ok(ids(CHAPITRES).has(id), id);
  for (const e of EPOQUES) {
    const lieux = lieuxDeLEpoque(e.id);
    assert.ok(lieux.length >= 3, `${e.id} : ${lieux.length} lieux`);
    for (const cap of e.capitales) assert.ok(lieux.some((l) => l.id === cap && l.capitale), `${e.id} : capitale ${cap} absente de la carte`);
    assert.doesNotThrow(() => segmenterFurigana(e.ja));
  }
});

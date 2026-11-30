// VOYAGE et KAMON : déblocage DÉRIVÉ du journal (aucun compteur stocké), points, étapes, kamon, dates d'origine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bilanDepuis, bilanDuJournal, pointsVoyage, etapes, equivalences, ordonner, BAREME, modulesTermines, niveauTermine, NB_MODULES, SEUIL_JOUR_SEANCE_MS } from '../../src/ui/app/espaces/voyage/voyage-progression.js';
import { statutsKamon, appliquerDatesOrigine, REGLES } from '../../src/ui/app/espaces/voyage/kamon-regles.js';
import { MODULES_PARCOURS } from '../../src/ui/app/espaces/voyage/voyage-parcours.js';
import { LIEUX, LIAISONS } from '../../src/ui/app/espaces/voyage/voyage-donnees.js';
import { KAMON } from '../../src/ui/app/espaces/voyage/kamon-donnees.js';
import { ART_KAMON } from '../../src/ui/app/espaces/voyage/kamon-art.js';
import { POINTS_INTERET } from '../../src/ui/app/espaces/voyage/voyage-poi.js';
import { SOUVENIRS } from '../../src/ui/app/espaces/voyage/voyage-souvenirs.js';

const MIDI = Date.UTC(2026, 5, 10, 12); // midi UTC : le même jour civil dans tous les fuseaux courants
const jour = (n) => MIDI + n * 864e5;
const rep = (n, t = MIDI, sujet = 'kc:vocab:x') => Array.from({ length: n }, (_, i) => ({ type: 'answer', subject: sujet + i, t: t + i, op: 'a' + t + i, payload: { ok: true } }));
const pref = (sujet, v = true) => [sujet, { v }];

test('bilan vide : aucun point, aucune destination au-delà de Tokyo', () => {
  const b = bilanDepuis();
  const p = pointsVoyage(b);
  assert.equal(p.total, 0);
  const e = etapes(ordonner(LIEUX), p.total);
  assert.equal(e.filter((x) => x.atteinte).length, 1, 'Tokyo (seuil 0)');
  assert.equal(e[0].lieu.id, 'tokyo'); assert.equal(e[1].suivante, true);
});

test('barème : chaque source rapporte ses points et rien n’est compté deux fois', () => {
  const ops = [...rep(10), { type: 'session', subject: 'ku:ses:1', t: MIDI, op: 's1', payload: { start: MIDI, end: MIDI + 3e6, active: 125 * 60000 } }];
  const prefs = Object.fromEntries([pref('etude.l1'), pref('etude.l2'), pref('etude.l1.grammar'), pref('etude.l1.vocab'), pref('etude.l3.kanji', false), pref('reglage.autre')]);
  const b = bilanDepuis({ ops, prefs, textes: 2, lectures: 3, facets: { a: { state: 'M4', facet: 'V-LEC' }, b: { state: 'M5', facet: 'K-REC' }, c: { state: 'M3', facet: 'V-LEC' } } });
  const p = pointsVoyage(b);
  assert.equal(b.reponses, 10); assert.equal(b.minutes, 125); assert.equal(b.sections, 2); assert.equal(b.leconsMarquees.size, 2); assert.equal(b.facettesM4, 2); assert.equal(b.motsM4, 1);
  assert.equal(p.total, 10 * BAREME.reponses + 2 * BAREME.sections + 2 * BAREME.lecons + 2 * BAREME.facettes + 125 * BAREME.minutes + 2 * BAREME.textes + 3 * BAREME.lectures);
  assert.equal(p.parts.reduce((s, x) => s + x.pts, 0), p.total);
});

test('une étape ou une leçon démarquée ne rapporte plus (état dérivé des préférences courantes)', () => {
  const avec = bilanDepuis({ prefs: Object.fromEntries([pref('etude.l5'), pref('etude.l5.intro')]) });
  const sans = bilanDepuis({ prefs: Object.fromEntries([pref('etude.l5', false), pref('etude.l5.intro', false)]) });
  assert.equal(pointsVoyage(avec).total, BAREME.lecons + BAREME.sections); assert.equal(pointsVoyage(sans).total, 0);
});

test('déblocage : les destinations s’ouvrent aux seuils, dans l’ordre, et le reste est annoncé', () => {
  const l = ordonner(LIEUX);
  assert.deepEqual(l.map((x) => x.id), ['tokyo', 'kamakura', 'nikko', 'hakone', 'kyoto', 'nara', 'osaka', 'kanazawa', 'kumano', 'hiroshima', 'miyajima', 'matsushima', 'hakodate', 'sapporo']);
  const a79 = etapes(l, 79), a80 = etapes(l, 80), tout = etapes(l, 5000);
  assert.equal(a79.filter((x) => x.atteinte).length, 1); assert.equal(a79[1].reste, 1);
  assert.equal(a80.filter((x) => x.atteinte).length, 2); assert.equal(a80[2].suivante, true); assert.equal(a80[2].reste, 120);
  assert.equal(tout.every((x) => x.atteinte), true);
  for (let i = 1; i < l.length; i++) assert.ok(l[i].pts >= l[i - 1].pts, 'seuils croissants : le chemin est continu');
  assert.deepEqual(etapes(l, 79).map((x) => x.etat).slice(0, 3), ['atteinte', 'suivante', 'lointaine']);
});

test('ce qu’il reste : équivalences en actions, arrondies au-dessus ; rien si le seuil est atteint', () => {
  const e = equivalences(7);
  assert.equal(e[0].n, 7); assert.equal(e[1].n, 2); assert.equal(e[2].n, 7);
  assert.match(e[1].texte, /2 étapes de leçon marquées/); assert.match(equivalences(1)[0].texte, /^1 réponse$/);
  assert.deepEqual(equivalences(0), []);
});

test('le déblocage suit le journal : retirer des opérations (effacement, synchro) recalcule sans état résiduel', () => {
  const ops = rep(600);
  const avant = etapes(ordonner(LIEUX), pointsVoyage(bilanDepuis({ ops })).total).filter((x) => x.atteinte).length;
  const apres = etapes(ordonner(LIEUX), pointsVoyage(bilanDepuis({ ops: ops.slice(0, 100) })).total).filter((x) => x.atteinte).length;
  assert.equal(avant, 5); assert.equal(apres, 2);
  // même journal, même résultat (déterminisme) ; l'ordre des opérations ne compte pas
  assert.deepEqual(pointsVoyage(bilanDepuis({ ops: [...ops].reverse() })).total, pointsVoyage(bilanDepuis({ ops })).total);
});

test('jours d’étude : distincts, non consécutifs, séances de 10 minutes ou réponse', () => {
  const ops = [...rep(2, jour(0)), ...rep(1, jour(0) + 3600e3, 'kc:b'), ...rep(1, jour(5)), ...rep(1, jour(40)),
    { type: 'session', subject: 'ku:ses:1', t: jour(41), op: 's1', payload: { start: jour(41), end: jour(41) + 1e6, active: SEUIL_JOUR_SEANCE_MS } },
    { type: 'session', subject: 'ku:ses:2', t: jour(42), op: 's2', payload: { start: jour(42), end: jour(42) + 1e6, active: SEUIL_JOUR_SEANCE_MS - 1 } }];
  assert.equal(bilanDepuis({ ops }).joursEtude, 4);
});

test('kamon : les 24 ont une règle, un dessin, des sources ; les clés de la V1 sont conservées', () => {
  assert.equal(KAMON.length, 24);
  for (const k of KAMON) {
    assert.ok(REGLES[k.unlock], `règle ${k.unlock}`); assert.ok(ART_KAMON[k.id], `dessin ${k.id}`); assert.ok(k.src.length >= 1); assert.ok(k.sens.length && k.hist.length && k.recit.length);
    for (const [t] of [...k.sens, ...k.hist, ...k.recit]) assert.ok(['fait', 'tradition', 'légende', 'interprétation', 'fiction'].includes(t), `${k.id} : ${t}`);
  }
  assert.equal(new Set(KAMON.map((k) => k.id)).size, 24);
  for (const [id, a] of Object.entries(ART_KAMON)) { assert.ok(!/style=/.test(a.svg), `${id} : pas d’attribut style (CSP)`); assert.ok(a.cr === null || (a.cr.url && a.cr.author && a.cr.lic), `${id} : crédit`); }
  assert.equal(Object.values(ART_KAMON).filter((a) => a.cr).length, 19); assert.equal(Object.values(ART_KAMON).filter((a) => !a.cr).length, 5);
});

test('kamon : obtention dérivée des jalons (jours, réponses, modules, niveaux, voyage)', () => {
  const statut = (b, ctx) => Object.fromEntries(statutsKamon(KAMON, b, ctx).map((s) => [s.id, s]));
  const b0 = statut(bilanDepuis());
  assert.equal(Object.values(b0).filter((s) => s.obtenu).length, 0);
  const ops = [...rep(1, jour(0)), ...rep(1, jour(2)), ...rep(98, jour(3))];
  const s1 = statut(bilanDepuis({ ops, prefs: Object.fromEntries([pref('etude.l1')]) }));
  assert.equal(s1.katabami.obtenu, true, 'première leçon');
  assert.equal(s1.kaji.obtenu, true, '3 jours'); assert.equal(s1.myoga.obtenu, false); assert.equal(s1.myoga.n, 3); assert.equal(s1.myoga.cible, 7);
  assert.equal(s1.tomoe.obtenu, true, '100 réponses'); assert.equal(s1.hikiryo.obtenu, false); assert.equal(s1.hikiryo.n, 100);
  const sv = statut(bilanDepuis(), { voyageComplet: true, destinationsAtteintes: 14, destinationsTotal: 14 });
  assert.equal(sv.kiku.obtenu, true); assert.equal(statut(bilanDepuis(), { voyageComplet: false, destinationsAtteintes: 3, destinationsTotal: 14 }).kiku.detail, '3 sur 14 destinations');
  const ex = statut(bilanDepuis({ ops: [{ type: 'answer', subject: 'kc:x', t: MIDI, op: 'e', payload: { ok: true, ctx: 'simulation' } }] }));
  assert.equal(ex.takanoha.obtenu, true);
  const anki = statut(bilanDepuis({ ops: rep(20, MIDI, 'kc:anki:1-') }));
  assert.equal(anki.jumonji.obtenu, true);
});

test('modules et niveaux : copie identique à la table du catalogue, kamon de modules et de niveaux', () => {
  const t = JSON.parse(readFileSync(new URL('../../donnees/catalogue-v1/v1-tables.json', import.meta.url), 'utf8')).MODULES;
  assert.deepEqual(MODULES_PARCOURS.map((m) => [...m]), t, 'voyage-parcours.js doit rester identique à v1-tables.json');
  assert.equal(NB_MODULES, 27); // V1 : 27 modules avec bilan (le kamon « 24 modules » reste atteignable)
  const toutes = (a, b) => new Set(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  assert.equal(modulesTermines(new Set()), 0);
  assert.equal(modulesTermines(toutes(1, 6)), 1);
  assert.equal(modulesTermines(toutes(1, 5)), 0, 'une leçon manque : pas terminé');
  assert.equal(modulesTermines(toutes(1, 210)), 27);
  assert.equal(niveauTermine('N4', toutes(1, 55)), true); assert.equal(niveauTermine("N4", toutes(1, 50)), false); assert.equal(niveauTermine('N3', toutes(1, 55)), false);
  const b = bilanDepuis({ prefs: Object.fromEntries(Array.from({ length: 55 }, (_, i) => pref('etude.l' + (i + 1)))) });
  const s = Object.fromEntries(statutsKamon(KAMON, b).map((x) => [x.id, x]));
  assert.equal(s.hishi.obtenu, true, 'bilan N4'); assert.equal(s.aoi.obtenu, false);
  assert.equal(s.rindo.obtenu, false);
  assert.ok(s.umebachi.obtenu && s.kikyo.obtenu && s.rokumonsen.obtenu, 'modules 1, 3 et 6'); assert.equal(s.kuyo.obtenu, false, '8 modules seulement dans le N4');
  assert.equal(MODULES_PARCOURS.filter((m) => m[3] === 'N4' && m[4] === 1).length, 8);
});

test('dates d’origine : fonction pure, facultative, sans rien inventer', () => {
  const st = statutsKamon(KAMON, bilanDepuis());
  assert.equal(appliquerDatesOrigine(st, undefined), st); assert.equal(appliquerDatesOrigine(st, null), st); assert.equal(appliquerDatesOrigine(st, []), st); assert.equal(appliquerDatesOrigine(st, {}), st);
  const t = Date.UTC(2025, 0, 15);
  const a = appliquerDatesOrigine(st, { tsuru: t, inconnu: t, katabami: 'hier', kaji: -5, aoi: 1.5 });
  assert.equal(a.find((s) => s.id === 'tsuru').obtenu, true); assert.equal(a.find((s) => s.id === 'tsuru').obtenuLe, t); assert.equal(a.find((s) => s.id === 'tsuru').origine, true);
  assert.equal(a.filter((s) => s.obtenu).length, 1);
  const b = appliquerDatesOrigine(st, [{ id: 'tomoe', t }, { id: 'kiri', t: NaN }, null]);
  assert.equal(b.filter((s) => s.obtenu).length, 1); assert.equal(st.every((s) => !s.obtenu), true, 'l’entrée n’est pas modifiée');
  // une date d'origine ne retire jamais un kamon obtenu par la règle V2
  const c = appliquerDatesOrigine(statutsKamon(KAMON, bilanDepuis({ ops: rep(100) })), { tomoe: t });
  assert.equal(c.find((s) => s.id === 'tomoe').obtenu, true);
});

test('bilanDuJournal : ignore les opérations neutralisées et gère une consolidation en échec', () => {
  const ops = rep(5);
  const journal = { derived: { sorted: ops, neutralized: [ops[0].op, ops[1].op] }, view: { prefs: {} }, ops };
  assert.equal(bilanDuJournal(journal).reponses, 3);
  assert.equal(bilanDuJournal(journal, { consolider: () => { throw new Error('x'); } }).facettesM4, 0);
  assert.equal(bilanDuJournal(journal, { consolider: () => ({ facets: { a: { state: 'M4', facet: 'K-REC' } } }) }).facettesM4, 1);
});

test('données du voyage : 14 destinations complètes, mêmes sources et kamon liés qui existent', () => {
  assert.equal(LIEUX.length, 14);
  const kamon = new Set(KAMON.map((k) => k.id));
  for (const l of LIEUX) {
    assert.ok(l.story && l.culture && l.souvenir.length === 2 && l.src.length >= 2, l.id);
    assert.ok(kamon.has(l.kamon), `${l.id} : kamon ${l.kamon}`); assert.ok(SOUVENIRS[l.souvenir[0]], `souvenir ${l.souvenir[0]}`);
    assert.equal(POINTS_INTERET[l.id].length, 3, `${l.id} : 3 points d’intérêt`);
    for (const [, u] of l.src) assert.match(u, /^https:\/\/ja\.wikipedia\.org\/wiki\//);
  }
  const ids = new Set(LIEUX.map((l) => l.id));
  for (const r of LIAISONS) { assert.ok(ids.has(r.a) && ids.has(r.b)); assert.ok(r.seg.length >= 1); }
});

// Calculs purs des espaces de suivi (Profil, Progrès, Maîtrise, Calendrier, Carnet) : jours, semaines, mesures du journal, degrés de
// maîtrise, éléments libres, périodes, états d'un jour, rythme vers l'examen, notes (étiquettes, filtre, export, fusion).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/ui/app/espaces/profil/calculs.js';

const utc = (t) => Math.floor(t / 864e5);
const J = (iso) => C.numeroDe(iso);
const t = (iso, h = 12) => Date.parse(`${iso}T00:00:00Z`) + h * 3600e3;

test('jours civils : aller-retour, lundi de la semaine, grille du mois', () => {
  assert.equal(C.isoDe(J('2026-11-29')), '2026-11-29');
  assert.equal(C.numeroDe('2026-02-30'), null); assert.equal(C.numeroDe('hier'), null);
  assert.equal(C.isoDe(C.lundiDe(J('2026-11-29'))), '2026-11-23'); // dimanche
  assert.equal(C.isoDe(C.lundiDe(J('2026-11-23'))), '2026-11-23'); // lundi
  assert.equal(C.jourDeSemaine(J('2026-11-29')), 0);
  const g = C.grilleMois(2026, 10); // novembre 2026 : du lundi 26 octobre au dimanche 6 décembre
  assert.equal(g.length, 6); assert.ok(g.every((s) => s.length === 7));
  assert.equal(C.isoDe(g[0][0]), '2026-10-26'); assert.equal(C.isoDe(g.at(-1)[6]), '2026-12-06');
  assert.equal(C.grilleMois(2027, 1).length, 4); // février 2027 : exactement quatre semaines
  assert.deepEqual(C.moisDecale(2026, 11, 1), { annee: 2027, mois: 0 });
  assert.deepEqual(C.moisDecale(2026, 0, -1), { annee: 2025, mois: 11 });
});

const op = (type, subject, payload, tt, extra = {}) => ({ type, subject, payload, t: tt, ...extra });
const rep = (s, ok, tt, extra) => op('answer', s, { ok }, tt, extra);
const ses = (id, tt, minutes) => op('session', `ku:ses:${id}`, { start: tt, end: tt + minutes * 60000 * 1.5, active: minutes * 60000 }, tt);

test('mesures : seules les opérations v2 à horloge sûre ; une révision est une réponse sur un sujet déjà répondu', () => {
  const ops = [rep('kf:a#V-LEC', true, t('2026-11-02')), rep('kf:a#V-LEC', false, t('2026-11-03')), rep('kf:b#V-LEC', true, t('2026-11-03')),
    rep('kf:c#V-LEC', true, t('2026-11-03'), { origin: 'v1-import' }), rep('kf:d#V-LEC', true, t('2026-11-03'), { tu: 5 }), ses('s1', t('2026-11-03'), 20)];
  const m = C.mesures(ops, utc);
  assert.equal(m.reponses.length, 3); assert.equal(m.sessions.length, 1);
  assert.deepEqual(m.reponses.map((r) => r.revision), [false, true, false]);
  const tot = C.totaux(m);
  assert.deepEqual([tot.reponses, tot.justes, tot.revisions, tot.seances, tot.activeMs, tot.joursActifs], [3, 2, 1, 1, 20 * 60000, 2]);
  assert.equal(C.taux(2, 3), 67); assert.equal(C.taux(0, 0), null);
});

test('évolution par semaine : minutes, réponses, justes, révisions, bornes de la fenêtre', () => {
  const ops = [ses('a', t('2026-11-24'), 30), ses('b', t('2026-11-30'), 10), ses('c', t('2026-01-05'), 99), rep('kf:a#V-LEC', true, t('2026-11-24')), rep('kf:a#V-LEC', false, t('2026-11-26'))];
  const m = C.mesures(ops, utc), evo = C.evolution(m, J('2026-11-29'), 4);
  assert.equal(evo.length, 4); assert.equal(C.isoDe(evo[3].debut), '2026-11-23');
  assert.deepEqual([evo[3].minutes, evo[3].seances, evo[3].reponses, evo[3].justes, evo[3].revisions], [30, 1, 2, 1, 1]);
  assert.equal(evo.reduce((s, x) => s + x.minutes, 0), 30); // la séance du 30 est hors fenêtre, celle de janvier aussi
  const a = C.activiteDuJour(m, J('2026-11-24'));
  assert.deepEqual([a.minutes, a.reponses, a.justes], [30, 1, 1]);
});

test('compétences : classement des questions du parcours et des sujets libres', () => {
  assert.equal(C.competenceItem({ source: 'lecture' }), 'lecture');
  assert.equal(C.competenceItem({ source: 'ecoute' }), 'ecoute');
  assert.equal(C.competenceItem({ source: 'ordonner' }), 'grammaire');
  assert.equal(C.competenceItem({ source: 'quiz', facette: 'V-LEC' }), 'vocabulaire');
  assert.equal(C.competenceItem({ source: 'quiz', facette: 'G-COMP' }), 'grammaire');
  assert.equal(C.competenceItem({ source: 'quiz' }), 'grammaire');
  assert.equal(C.competenceSujet('kf:vocab:jm01#V-LEC'), 'vocabulaire');
  assert.equal(C.competenceSujet('kf:kanji:u98df#K-ECR'), 'ecriture');
  assert.equal(C.competenceSujet('kc:lire:t1'), 'lecture');
  assert.equal(C.competenceSujet('kc:ecoute:x'), 'ecoute');
  assert.equal(C.competenceSujet('kc:autre'), null); assert.equal(C.competenceSujet('ku:doc:1'), null);
});

// facette synthétique : état, dernière étape
const facette = (state, ev = 'reussite') => ({ state, history: [{ ev, day: 1 }], fails: ev === 'echec' ? 1 : 0, lapses: 0 });
const item = (lecon, element, niveau = 'N4', source = 'quiz') => ({ lecon, element, facette: 'V-LEC', niveau, source });

test('suivi complet : leçon, niveau, compétence, retenues (M3+)', () => {
  const banque = [1, 2, 3, 4, 5, 6].map((i) => item(10, `e${i}`)).concat([item(11, 'z1')]);
  const facets = {};
  ['M3', 'M3', 'M4', 'M3', 'M2'].forEach((s, i) => { facets[`kf:e${i + 1}#V-LEC`] = facette(s); });
  facets['kf:e6#V-LEC'] = facette('M0', 'echec-avant');
  facets['kf:vocab:x1#V-LEC'] = facette('M3');
  const sv = C.suiviComplet(facets, banque);
  const l10 = sv.parLecon.get(10);
  assert.deepEqual([l10.total, l10.travaillees, l10.reussies, l10.aRevoir, l10.stables], [6, 6, 5, 1, 4]);
  assert.equal(sv.parNiveau.N4.stables, 4);
  assert.equal(sv.parCompetence.vocabulaire.total, 7);
  assert.equal(sv.parCompetence.vocabulaire.travaillees, 7); // les six du parcours + vocab:x1
  assert.equal(sv.erreurs.length, 1);
});

test('degrés de maîtrise : le plus haut dont la règle est remplie', () => {
  assert.equal(C.degreLecon('non-commencee', undefined), null);
  assert.equal(C.degreLecon('en-cours', undefined), 'consulte');
  assert.equal(C.degreLecon('non-commencee', { travaillees: 1, reussies: 0, stables: 0 }), 'consulte');
  assert.equal(C.degreLecon('terminee', undefined), 'etudie');
  assert.equal(C.degreLecon('terminee', { travaillees: 4, reussies: 4, stables: 4 }), 'etudie'); // moins de 5 questions : pas encore compris
  assert.equal(C.degreLecon('non-commencee', { travaillees: 5, reussies: 4, stables: 0 }), 'compris'); // sans avoir coché la leçon
  assert.equal(C.degreLecon('terminee', { travaillees: 5, reussies: 3, stables: 0 }), 'etudie'); // 60 % < 80 %
  assert.equal(C.degreLecon('terminee', { travaillees: 10, reussies: 9, stables: 7 }), 'compris'); // 70 % retenues
  assert.equal(C.degreLecon('terminee', { travaillees: 10, reussies: 9, stables: 8 }), 'maitrise');
  assert.equal(C.DEGRES.length, 4); assert.ok(C.DEGRES.every((d) => d.regle.length > 40));
  assert.deepEqual(C.compterDegres([{ degre: null }, { degre: 'compris' }, { degre: 'compris' }, { degre: 'maitrise' }]), { consulte: 0, etudie: 0, compris: 2, maitrise: 1, aucun: 1 });
  assert.equal(C.rangDegre('maitrise'), 4); assert.equal(C.rangDegre(null), 0);
});

test('éléments libres vocabulaire et kanji : états, kanji décodé', () => {
  const learn = { 'kc:kanji:u98df': { n: 4, ok: 1 }, 'kc:kanji:u98f2': { n: 3, ok: 3 }, 'kc:vocab:jm1': { n: 1, ok: 0 }, 'kc:lire:t': { n: 9, ok: 9 } };
  const facets = { 'kf:kanji:u4eba#K-REC': facette('M3'), 'kf:kanji:u6c34#K-REC': facette('M2', 'echec') };
  facets['kf:kanji:u6c34#K-REC'].history = [{ ev: 'echec', day: 3 }];
  const k = C.elementsLibres(facets, learn, 'kanji');
  assert.deepEqual(k.map((e) => [e.id, e.etat]), [['kanji:u98df', 'a-revoir'], ['kanji:u6c34', 'a-revoir'], ['kanji:u98f2', 'reussie'], ['kanji:u4eba', 'reussie']]);
  assert.equal(k.find((e) => e.id === 'kanji:u4eba').maitrise, true);
  assert.equal(k.find((e) => e.id === 'kanji:u98f2').maitrise, false); // pas de facette : jamais « maîtrisé »
  assert.equal(C.elementsLibres(facets, learn, 'vocab').length, 1);
  assert.equal(C.elementsLibres(facets, learn, 'vocab')[0].etat, 'vu'); // une seule réponse : rien à conclure
  assert.equal(C.kanjiDe('kanji:u98df'), '食'); assert.equal(C.kanjiDe('kanji:zzz'), null); assert.equal(C.kanjiDe('kanji:u110000'), null);
});

test('périodes de travail et de pause', () => {
  const a = new Set([10, 11, 12, 14, 20, 21]);
  assert.deepEqual(C.periodes(a, { de: 10, a: 21 }), [{ type: 'travail', de: 10, a: 14, jours: 4 }, { type: 'pause', de: 15, a: 19, jours: 0 }, { type: 'travail', de: 20, a: 21, jours: 2 }]);
  assert.deepEqual(C.periodes(new Set([10]), { de: 4, a: 20 }), [{ type: 'pause', de: 4, a: 9, jours: 0 }, { type: 'travail', de: 10, a: 10, jours: 1 }, { type: 'pause', de: 11, a: 20, jours: 0 }]);
  assert.deepEqual(C.periodes(new Set(), { de: 1, a: 10 }), [{ type: 'pause', de: 1, a: 10, jours: 0 }]);
  assert.deepEqual(C.periodes(new Set([5, 7]), { de: 4, a: 8 }), [{ type: 'travail', de: 5, a: 7, jours: 2 }]); // pauses de moins de trois jours : ignorées
});

test('plan : séances, jours de repos, pauses, séances reportées', () => {
  const d = (id, data) => ({ id, data });
  const p = C.indexerPlan([d('s1', { jour: '2026-12-02', minutes: 20 }), d('s2', { jour: '2026-12-05', depuis: '2026-12-03' }), d('x', { jour: 'nimporte' })],
    [d('r1', { jour: '2026-12-06' }), d('r2', { jour: '2026-12-20', fin: '2026-12-22', label: 'Vacances' }), d('r3', { jour: '2026-12-30', fin: '2026-12-01' })]);
  assert.equal(p.seances.size, 2); assert.equal(p.reportees.get(J('2026-12-03')), J('2026-12-05'));
  assert.ok(p.repos.has(J('2026-12-06'))); assert.ok(p.repos.has(J('2026-12-30'))); // fin avant début : simple jour de repos
  assert.deepEqual([...p.pauses.keys()].map(C.isoDe), ['2026-12-20', '2026-12-21', '2026-12-22']);
});

test('état d’un jour : huit états, jamais de jour « manqué » avant le début du suivi', () => {
  const plan = C.indexerPlan([{ id: 's', data: { jour: '2026-12-05', depuis: '2026-12-03' } }], [{ id: 'r', data: { jour: '2026-12-02' } }, { id: 'p', data: { jour: '2026-12-10', fin: '2026-12-12' } }]);
  const base = { plan, reposSemaine: [0, 6], aujourdhui: J('2026-12-08'), depuis: J('2026-12-01'), activite: null };
  const e = (iso, activite = null, extra = {}) => C.etatDuJour(J(iso), { ...base, activite, ...extra });
  const fait = { minutes: 15, reponses: 0 };
  assert.equal(e('2026-12-01', fait), 'faite'); // mardi prévu, fait
  assert.equal(e('2026-12-05', fait), 'faite'); // samedi (repos habituel) mais séance reportée là : prévue, donc faite
  assert.equal(e('2026-12-06', fait), 'bonus'); // dimanche : repos habituel, séance faite quand même
  assert.equal(e('2026-12-04'), 'nonfaite'); // vendredi passé, prévu, rien : sans conséquence
  assert.equal(e('2026-12-04', null, { depuis: J('2026-12-08') }), 'libre'); // avant le début du suivi
  assert.equal(e('2026-12-03'), 'reportee'); assert.equal(e('2026-12-02'), 'repos');
  assert.equal(e('2026-12-11'), 'pause'); assert.equal(e('2026-12-11', fait), 'faite');
  assert.equal(e('2026-12-09'), 'prevue'); assert.equal(e('2026-12-13'), 'repos'); // dimanche futur : repos habituel
  assert.equal(C.estFaite({ minutes: 9, reponses: 9 }), false); assert.equal(C.estFaite({ minutes: 0, reponses: 10 }), true);
  assert.ok(!/retard|manqu/i.test(Object.values(C.ETATS_JOUR).join(' ')));
});

test('rythme vers l’examen et sessions habituelles du JLPT', () => {
  const auj = J('2026-11-29');
  assert.deepEqual(C.rythmeExamen({ aujourdhui: auj, examen: null, reposSemaine: [], repos: new Set(), actifs: new Set() }), { defini: false, parSemaine: 0 });
  assert.equal(C.rythmeExamen({ aujourdhui: auj, examen: auj - 1, reposSemaine: [], repos: new Set(), actifs: new Set() }).passe, true);
  const r = C.rythmeExamen({ aujourdhui: auj, examen: auj + 14, reposSemaine: [0, 6], repos: new Set([auj + 2]), actifs: new Set([auj, auj - 1, auj - 8, auj - 40]) });
  assert.deepEqual([r.jours, r.semaines], [14, 2]);
  assert.equal(r.joursEtude, 9); // 14 jours, moins 4 jours de repos habituel (dimanche 29, samedi 5, dimanche 6, samedi 12), moins le 1er décembre
  assert.equal(r.parSemaine, 0.8); // 3 jours actifs sur 28 jours
  assert.deepEqual(C.prochainesSessions(auj).map((s) => s.iso), ['2026-12-06', '2027-07-04', '2027-12-05']);
  assert.ok(C.prochainesSessions(auj).every((s) => C.jourDeSemaine(s.jour) === 0));
  assert.equal(C.joursDepuisActivite(new Set([auj - 9, auj - 3]), auj), 3); assert.equal(C.joursDepuisActivite(new Set(), auj), null);
});

test('révisions prévues sur 14 jours et carte des jours d’étude', () => {
  const f = (state, due) => ({ state, due, facet: 'V-LEC', history: [] });
  const out = C.revisionsPrevues({ a: f('M2', 99), b: f('M3', 100), c: f('M2', 103), d: f('M0', 100), e: f('M2', 130), g: f('M2', null) }, 100);
  assert.equal(out.length, 14); assert.deepEqual([out[0], out[3]], [2, 1]); assert.equal(out.reduce((s, x) => s + x, 0), 3);
  const m = C.mesures([ses('a', t('2026-11-25'), 45), rep('kf:a#V-LEC', true, t('2026-11-26'))], utc);
  const c = C.carteJours(m, J('2026-11-29'), 3);
  assert.equal(c.semaines.length, 3); assert.equal(c.joursActifs, 2);
  assert.equal(c.semaines[2][1].niveau, 0); // mardi 24 : rien
  assert.equal(c.semaines[2][2].niveau, 3);
  assert.equal(c.semaines[2][3].niveau, 1); // jeudi : une réponse
  assert.equal(C.intensite({ minutes: 20, reponses: 0 }), 2); assert.equal(C.intensite(undefined), 0);
});

test('carnet : étiquettes, normalisation, filtre, inventaire, fusion', () => {
  assert.deepEqual(C.lireEtiquettes('Grammaire, #questions  grammaire;N3'), ['grammaire', 'questions', 'n3']);
  assert.equal(C.lireEtiquettes('a b c d e f g h i j').length, 8);
  const n = C.normaliserNote({ titre: `  ${'x'.repeat(200)} `, texte: 'y'.repeat(7000), genre: 'inconnu', etiquettes: 'a, a, B' });
  assert.equal(n.titre.length, 120); assert.equal(n.texte.length, 6000); assert.equal(n.genre, 'libre'); assert.deepEqual(n.etiquettes, ['a', 'b']);
  assert.deepEqual(C.normaliserNote(undefined), { titre: '', texte: '', genre: 'libre', etiquettes: [] });
  const notes = [{ id: '1', data: { titre: 'は et が', texte: 'Thème ou sujet', genre: 'nuance', etiquettes: ['grammaire'] } }, { id: '2', data: { titre: 'Été', texte: 'まつり', genre: 'expression', etiquettes: ['culture', 'grammaire'] } }, { id: '3', data: { titre: 'Autre' } }];
  assert.deepEqual(C.filtrerNotes(notes, { q: 'ete' }).map((x) => x.id), ['2']); // sans accents ni casse
  assert.deepEqual(C.filtrerNotes(notes, { q: 'theme sujet' }).map((x) => x.id), ['1']);
  assert.deepEqual(C.filtrerNotes(notes, { etiquette: 'grammaire' }).map((x) => x.id), ['1', '2']);
  assert.deepEqual(C.filtrerNotes(notes, { genre: 'expression', q: 'まつり' }).map((x) => x.id), ['2']);
  assert.deepEqual(C.filtrerNotes(notes, { q: 'nuance grammaticale' }).map((x) => x.id), ['1']); // le genre est cherchable
  assert.deepEqual(C.inventaireEtiquettes(notes), [{ nom: 'grammaire', nb: 2 }, { nom: 'culture', nb: 1 }]);
  const f = C.fusionNotes({ titre: 'A', texte: 'un', etiquettes: ['x'] }, { titre: 'B', texte: 'deux', etiquettes: ['y', 'x'] });
  assert.equal(f.titre, 'A / B'); assert.ok(f.texte.includes('un') && f.texte.includes('deux')); assert.deepEqual(f.etiquettes, ['x', 'y']);
  assert.equal(C.fusionNotes({ titre: 'A', texte: 'un' }, { titre: 'A', texte: 'un' }).texte, 'un');
});

test('carnet : exports Markdown et JSON', () => {
  const notes = [{ id: 'ku:doc:1', cree: t('2026-11-02'), t: t('2026-11-05'), data: { titre: 'は et が', texte: 'Thème ou sujet.', genre: 'nuance', etiquettes: ['grammaire', 'n3'] } }, { id: 'ku:doc:2', cree: t('2026-11-06'), t: t('2026-11-06'), data: { texte: 'Sans titre.' } }];
  const md = C.exporterMarkdown(notes, { exporte: t('2026-11-29') });
  assert.ok(md.startsWith('# Carnet KOTONOHA')); assert.ok(md.includes('Exporté le 2026-11-29 · 2 notes'));
  assert.ok(md.includes('## は et が') && md.includes('*Nuance grammaticale · créée le 2026-11-02 · modifiée le 2026-11-05*') && md.includes('Étiquettes : #grammaire #n3'));
  assert.ok(md.includes('## Sans titre'));
  const j = JSON.parse(C.exporterJson(notes, { exporte: t('2026-11-29') }));
  assert.equal(j.format, 'kotonoha2-carnet'); assert.equal(j.notes.length, 2); assert.deepEqual(j.notes[0].etiquettes, ['grammaire', 'n3']); assert.equal(j.notes[0].cree, '2026-11-02T12:00:00.000Z');
});

test('profil : niveau visé, objectifs, avancement marqué', () => {
  assert.equal(C.niveauVise('n3'), 'N3'); assert.equal(C.niveauVise('n9'), null); assert.equal(C.niveauVise(null), null);
  assert.deepEqual(C.normaliserObjectif({ texte: `  ${'a'.repeat(300)}`, fait: 'oui' }), { texte: 'a'.repeat(160), fait: false });
  const prefs = { 'etude.l1': { v: true }, 'etude.l2': { v: false }, 'etude.l3.grammar': { v: true }, 'etude.l3.vocab': { v: true }, 'affichage.theme': { v: 'nuit' }, 'etude.l9': { v: true } };
  assert.deepEqual(C.avancementMarques(prefs), { unites: 2, sections: 2 });
});

test('plan du jour : séances, repos isolé et pause d’un jour donné', () => {
  const s = { id: 's1', data: { jour: '2026-12-02', minutes: 20 } };
  const r = { id: 'r1', data: { jour: '2026-12-03' } };
  const p = { id: 'p1', data: { jour: '2026-12-05', fin: '2026-12-07' } };
  const plan = C.indexerPlan([s], [r, p]);
  assert.deepEqual(C.planDuJour(J('2026-12-02'), plan), { seances: [s], repos: null, pause: null });
  assert.deepEqual(C.planDuJour(J('2026-12-03'), plan), { seances: [], repos: r, pause: null });
  assert.equal(C.planDuJour(J('2026-12-06'), plan).pause, p);
  assert.deepEqual(C.planDuJour(J('2026-12-10'), plan), { seances: [], repos: null, pause: null });
});

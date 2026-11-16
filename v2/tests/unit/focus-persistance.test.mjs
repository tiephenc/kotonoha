// Focus (PH-7, lot 2), persistance : sérialisation, lecture stricte, reprise, une seule annonce, horloge reculée.
// Domaine pur : aucune horloge réelle, aucun stockage réel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../../src/core/focus.js';
import { TEXTES, CLE_STOCKAGE, VUE_FOCUS } from '../../src/ui/focus.js';

const MIN = 60_000, T0 = 1_000_000_000;
const REG = { arretFin: false, carillon: true, notification: true, volume: 0.35 };
const enCours = () => F.demarrer(F.creer({ travailMin: 25, pauseMin: 5 }), T0);
const modif = (fn, etat = enCours(), reglages = REG) => { const o = JSON.parse(F.serialiser(etat, reglages)); fn(o); return JSON.stringify(o); };

test('aller-retour : un bloc en cours reprend avec le bon reste et les mêmes réglages', () => {
  const lu = F.lire(F.serialiser(enCours(), REG), T0 + 10 * MIN);
  assert.equal(lu.statut, 'ok'); assert.equal(lu.raison, null);
  assert.deepEqual(lu.evenements, []);
  assert.equal(F.restantMs(lu.etat, T0 + 10 * MIN), 15 * MIN);
  assert.deepEqual({ ...lu.reglages }, REG);
  assert.equal(lu.etat.travailMin, 25); assert.equal(lu.etat.pauseMin, 5);
});

test('aller-retour : un bloc suspendu garde son reste figé, quelle que soit la durée de l’absence', () => {
  const susp = F.pause(enCours(), T0 + 7 * MIN);
  const lu = F.lire(F.serialiser(susp, REG), T0 + 9999 * MIN);
  assert.equal(lu.statut, 'ok'); assert.deepEqual(lu.evenements, []);
  assert.equal(F.enSuspens(lu.etat), true); assert.equal(lu.etat.resteMs, 18 * MIN);
});

test('aller-retour : chaque phase (repos, terminé, pause, pause terminée) est restituée telle quelle', () => {
  let e = F.creer({ travailMin: 30, pauseMin: 7 });
  const vus = [e];
  e = F.synchroniser(F.demarrer(e, T0), T0 + 30 * MIN).etat; vus.push(e);
  e = F.lancerPause(e, T0 + 31 * MIN); vus.push(e);
  e = F.synchroniser(e, T0 + 38 * MIN).etat; vus.push(e);
  assert.deepEqual(vus.map((x) => x.phase), ['idle', 'wdone', 'brk', 'bdone']);
  for (const v of vus) {
    const lu = F.lire(F.serialiser(v), T0 + 31 * MIN + 1);
    if (v.phase === 'brk') { assert.equal(lu.statut, 'ok'); assert.deepEqual(lu.etat, v); continue; }
    assert.equal(lu.statut, 'ok', v.phase); assert.deepEqual(lu.etat, v, v.phase);
  }
});

test('rien de stocké : statut « vide », repos, réglages par défaut', () => {
  for (const brut of [null, undefined]) {
    const lu = F.lire(brut, T0);
    assert.equal(lu.statut, 'vide'); assert.equal(lu.etat.phase, 'idle'); assert.deepEqual({ ...lu.reglages }, { ...F.REGLAGES_DEFAUT });
  }
  assert.deepEqual({ ...F.REGLAGES_DEFAUT }, { arretFin: true, carillon: false, notification: false, volume: 0.6 });
});

test('une seule annonce : la fin est constatée à la lecture ; l’état rendu, relu, ne la répète pas', () => {
  const brut = F.serialiser(enCours(), REG);
  const t = T0 + 25 * MIN + 12 * MIN;
  const a = F.lire(brut, t);
  assert.deepEqual(a.evenements, [{ type: 'fin', phase: 'work', retardMs: 12 * MIN }]);
  assert.equal(a.etat.phase, 'wdone');
  // l'interface enregistre aussitôt cet état : le rechargement suivant ne constate plus rien
  for (const plus of [0, 1, 60 * MIN, 24 * 60 * MIN]) {
    const b = F.lire(F.serialiser(a.etat, a.reglages), t + plus);
    assert.deepEqual(b.evenements, [], `+${plus}`); assert.equal(b.etat.phase, 'wdone');
  }
});

test('très longue absence : une seule fin, aucun rattrapage de cycles, retard mesuré', () => {
  const lu = F.lire(F.serialiser(enCours(), REG), T0 + 90 * 24 * 60 * MIN);
  assert.equal(lu.evenements.length, 1);
  assert.equal(lu.evenements[0].retardMs, 90 * 24 * 60 * MIN - 25 * MIN);
  assert.equal(lu.etat.phase, 'wdone');
});

test('pause (brk) expirée : une seule fin de pause', () => {
  const e = F.lancerPause(F.synchroniser(enCours(), T0 + 25 * MIN).etat, T0 + 26 * MIN);
  const lu = F.lire(F.serialiser(e), T0 + 40 * MIN);
  assert.deepEqual(lu.evenements, [{ type: 'fin', phase: 'brk', retardMs: 9 * MIN }]); assert.equal(lu.etat.phase, 'bdone');
});

test('heure de fin exactement atteinte : terminé, retard nul', () => {
  const lu = F.lire(F.serialiser(enCours()), T0 + 25 * MIN);
  assert.deepEqual(lu.evenements, [{ type: 'fin', phase: 'work', retardMs: 0 }]);
});

test('horloge qui recule : le reste est ramené à la durée du bloc, jamais au-delà, signalé', () => {
  const lu = F.lire(F.serialiser(enCours()), T0 - 3 * 3600_000);
  assert.equal(lu.statut, 'ok'); assert.equal(lu.horlogeReculee, true); assert.deepEqual(lu.evenements, []);
  assert.equal(F.restantMs(lu.etat, T0 - 3 * 3600_000), 25 * MIN);
  assert.equal(lu.etat.finMs, T0 - 3 * 3600_000 + 25 * MIN);
  const peu = F.lire(F.serialiser(enCours()), T0 - 1000);
  assert.equal(peu.horlogeReculee, true); assert.equal(F.restantMs(peu.etat, T0 - 1000), 25 * MIN);
  assert.equal(F.lire(F.serialiser(enCours()), T0).horlogeReculee, false);
});

test('données corrompues ou hors bornes : repos, signalé, jamais d’exception', () => {
  const cas = {
    'JSON tronqué': '{"v":1,"etat":',
    'pas du JSON': 'abc',
    'null': 'null', 'tableau': '[]', 'nombre': '42', 'chaîne': '"x"',
    'version inconnue': modif((o) => { o.v = 2; }),
    'sans version': modif((o) => { delete o.v; }),
    'phase inconnue': modif((o) => { o.etat.phase = 'zzz'; }),
    'phase de prototype': modif((o) => { o.etat.phase = '__proto__'; }),
    'travail sous la borne': modif((o) => { o.etat.travailMin = 4; o.etat.totalMs = 4 * MIN; }),
    'travail au-dessus de la borne': modif((o) => { o.etat.travailMin = 181; o.etat.totalMs = 181 * MIN; }),
    'pause hors bornes': modif((o) => { o.etat.pauseMin = 61; }),
    'phase inconnue au repos': modif((o) => { o.etat = { phase: 'zzz', travailMin: 25, pauseMin: 5, totalMs: 0, finMs: null, resteMs: null }; }),
    'durée non entière au repos': modif((o) => { o.etat = { phase: 'idle', travailMin: 25.5, pauseMin: 5, totalMs: 0, finMs: null, resteMs: null }; }),
    'valide mais trop gros': modif((o) => { o.annexe = 'a'.repeat(F.TAILLE_MAX_STOCKAGE); }),
    'durée non entière': modif((o) => { o.etat.travailMin = 25.5; }),
    'durée en chaîne': modif((o) => { o.etat.travailMin = '25'; }),
    'durée null': modif((o) => { o.etat.pauseMin = null; }),
    'totalMs incohérent': modif((o) => { o.etat.totalMs = 1; }),
    'fin et reste ensemble': modif((o) => { o.etat.resteMs = 1000; }),
    'ni fin ni reste': modif((o) => { o.etat.finMs = null; }),
    'fin en chaîne': modif((o) => { o.etat.finMs = String(T0); }),
    'reste négatif': modif((o) => { o.etat.finMs = null; o.etat.resteMs = -1; }),
    'reste au-dessus du bloc': modif((o) => { o.etat.finMs = null; o.etat.resteMs = 25 * MIN + 1; }),
    'repos avec une fin': modif((o) => { o.etat.phase = 'idle'; }),
    'terminé avec un total': modif((o) => { o.etat = { phase: 'wdone', travailMin: 25, pauseMin: 5, totalMs: 5, finMs: null, resteMs: null }; }),
    'réglage non booléen': modif((o) => { o.reglages.carillon = 'oui'; }),
    'réglage absent': modif((o) => { delete o.reglages.arretFin; }),
    'volume > 1': modif((o) => { o.reglages.volume = 1.5; }),
    'volume < 0': modif((o) => { o.reglages.volume = -0.1; }),
    'volume null': modif((o) => { o.reglages.volume = null; }),
    'volume en chaîne': modif((o) => { o.reglages.volume = '0.5'; }),
    'sans état': modif((o) => { delete o.etat; }),
    'état tableau': modif((o) => { o.etat = []; }),
    'trop gros': '{"v":1,"x":"' + 'a'.repeat(F.TAILLE_MAX_STOCKAGE) + '"}',
    'type non texte': { v: 1 },
  };
  for (const [nom, brut] of Object.entries(cas)) {
    let lu;
    assert.doesNotThrow(() => { lu = F.lire(brut, T0 + MIN); }, nom);
    assert.equal(lu.statut, 'invalide', nom); assert.ok(lu.raison, nom);
    assert.equal(lu.etat.phase, 'idle', nom); assert.equal(lu.etat.finMs, null, nom);
    assert.deepEqual(lu.evenements, [], nom);
    assert.deepEqual({ ...lu.reglages }, { ...F.REGLAGES_DEFAUT }, nom);
  }
});

test('heure de lecture invalide : refusée comme partout ailleurs', () => {
  for (const m of [NaN, Infinity, '1', null, undefined]) assert.throws(() => F.lire(F.serialiser(enCours()), m), TypeError);
});

test('l’enregistrement ne contient que l’état et les réglages : ni série, ni total, ni historique (D-34)', () => {
  const o = JSON.parse(F.serialiser(enCours(), REG));
  assert.deepEqual(Object.keys(o).sort(), ['etat', 'reglages', 'v']);
  assert.deepEqual(Object.keys(o.etat).sort(), ['finMs', 'pauseMin', 'phase', 'resteMs', 'totalMs', 'travailMin']);
  assert.deepEqual(Object.keys(o.reglages).sort(), ['arretFin', 'carillon', 'notification', 'volume']);
  assert.ok(F.serialiser(enCours()).length < F.TAILLE_MAX_STOCKAGE / 4);
});

test('valeurs par défaut des réglages absents de la sérialisation', () => {
  assert.deepEqual(JSON.parse(F.serialiser(F.creer())).reglages, { arretFin: true, carillon: false, notification: false, volume: 0.6 });
});

test('interface : clé « kotonoha2.focus.v1 », route #/focus, texte de reprise neutre et typographié', () => {
  assert.equal(CLE_STOCKAGE, 'kotonoha2.focus.v1'); assert.equal(F.VERSION_STOCKAGE, 1);
  assert.deepEqual({ ...VUE_FOCUS }, { route: '#/focus', titre: 'Focus' });
  const textes = [TEXTES.reprise.illisible, ...[0, 30_000, 5 * MIN, 119 * MIN, 120 * MIN, 5 * 3600_000].flatMap((ms) => [TEXTES.reprise.fin('work', ms), TEXTES.reprise.fin('brk', ms)])];
  assert.equal(TEXTES.reprise.fin('work', 0), 'Bloc terminé à l’instant.');
  assert.equal(TEXTES.reprise.fin('work', 12 * MIN), 'Bloc terminé il y a 12 min.');
  assert.equal(TEXTES.reprise.fin('brk', 3 * 3600_000), 'Pause terminée il y a 3 h.');
  const t = textes.join('\n');
  assert.doesNotMatch(t, / [:;?!]/); assert.doesNotMatch(t, /"|'/);
  assert.doesNotMatch(t, /retard|trop tard|échec|dommage|série|score|bravo|culpab|raté|abandon|paresse/i);
});

test('interface : l’enregistrement n’est lu qu’au montage, la permission n’est demandée que dans regNotif, le son n’est jamais lancé à la reprise', () => {
  const src = readFileSync(new URL('../../src/ui/focus.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal((src.match(/\.getItem\(/g) || []).length, 1, 'une seule lecture du stockage');
  assert.equal((src.match(/requestPermission\(/g) || []).length, 1, 'une seule demande de permission');
  const reprise = src.slice(src.indexOf('let reprise = null;'), src.indexOf('rendre(); planifier();\n  return Object.freeze'));
  assert.ok(reprise.length > 200, 'bloc de reprise trouvé');
  assert.doesNotMatch(reprise, /jouerAmbiance|jouerCarillon|notifier\(|regNotif\(|regCarillon\(|requestPermission|creerContexte|finDeBloc|creerAudio|\.play\(/, 'la reprise ne sonne pas, ne demande rien');
  assert.match(reprise, /Notif\.permission === 'granted'/, 'la notification n’est restaurée que si la permission est déjà accordée');
  assert.ok(!/localStorage/.test(src.replace(/globalThis\.localStorage \?\? null/, '')), 'localStorage seulement comme stockage par défaut');
});

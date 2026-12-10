// Cadrage jusqu'au JLPT : temps quotidien recommandé, leçons par semaine, dernière ligne droite, compétence à renforcer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cadrageJlpt, competenceARenforcer, texteDuree, JOURS_LIGNE_DROITE } from '../../src/core/cadrage.js';

const base = { aujourdhui: 20000, reposSemaine: [], charge: 'normale', duree: 15 };

test('sans date, date passée, tout terminé', () => {
  assert.equal(cadrageJlpt({ ...base, examen: null, restantes: 10 }).etat, 'sans-date');
  assert.equal(cadrageJlpt({ ...base, examen: 19990, restantes: 10 }).etat, 'passe');
  assert.equal(cadrageJlpt({ ...base, examen: 20100, restantes: 0 }).etat, 'fini');
});

test('dernière ligne droite : plus de jour de leçon avant l’examen', () => {
  assert.equal(cadrageJlpt({ ...base, examen: 20000 + JOURS_LIGNE_DROITE, restantes: 5 }).etat, 'ligne-droite');
});

test('plan : 100 leçons sur 100 jours de leçons, charge normale', () => {
  const r = cadrageJlpt({ ...base, examen: 20000 + 100 + JOURS_LIGNE_DROITE, restantes: 100 });
  assert.equal(r.etat, 'plan');
  assert.equal(r.joursLecons, 100);
  // 1 leçon par jour = 20 min de leçon ; 60 % de la séance → 33,3 min, arrondi aux 5 min : 35
  assert.equal(r.minutes, 35);
  assert.equal(r.conseillee, 45);
  assert.equal(r.leconsParSemaine, 7);
  assert.equal(r.niveau, 'a-ajuster');
});

test('jours de repos exclus, rythme confortable et rythme intenable', () => {
  const r = cadrageJlpt({ ...base, examen: 20000 + 70 + JOURS_LIGNE_DROITE, restantes: 10, reposSemaine: [0, 6], duree: 30 });
  assert.equal(r.joursLecons, 50);
  assert.equal(r.niveau, 'confortable');
  assert.equal(r.minutes, 10);
  const dur = cadrageJlpt({ ...base, examen: 20000 + 30 + JOURS_LIGNE_DROITE, restantes: 200 });
  assert.equal(dur.niveau, 'intenable');
  assert.equal(dur.conseillee, null);
});

test('texte de durée et compétence à renforcer', () => {
  assert.equal(texteDuree(45), '45 min');
  assert.equal(texteDuree(60), '1 h');
  assert.equal(texteDuree(85), '1 h 25');
  assert.equal(competenceARenforcer({ Kanji: { travaillees: 10, reussies: 3 }, Grammaire: { travaillees: 10, reussies: 6 }, Lecture: { travaillees: 2, reussies: 0 } }).nom, 'Kanji');
  assert.equal(competenceARenforcer({ Kanji: { travaillees: 10, reussies: 9 } }), null);
});

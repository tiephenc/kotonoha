// Éphéméride (CULTURE) : jours fériés calculés selon la loi pour plusieurs années, équinoxes, reports, sekki, jalons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { joursFeries, equinoxe, equinoxePubliee, jourSemaine, nièmeLundi, coutumes, lacunes, sekkiAnnee, sekkiDu, semaineDe, evenementsAPartir, jalonsDu, reiwa, anneeCalculable, ecartJours, ajouterJours } from '../../src/ui/app/espaces/voyage/culture-calendrier.js';
import { EQUINOXES_PUBLIEES, JALONS, SEKKI, META, SOURCES } from '../../src/ui/app/espaces/voyage/culture-donnees.js';

const dates = (y) => [...joursFeries(y).keys()].sort();
// Listes officielles (Cabinet Office, 内閣府「国民の祝日」), contrôlées à la main.
const ATTENDU = {
  2020: ['01-01', '01-13', '02-11', '02-23', '02-24', '03-20', '04-29', '05-03', '05-04', '05-05', '05-06', '07-23', '07-24', '08-10', '09-21', '09-22', '11-03', '11-23'],
  2021: ['01-01', '01-11', '02-11', '02-23', '03-20', '04-29', '05-03', '05-04', '05-05', '07-22', '07-23', '08-08', '08-09', '09-20', '09-23', '11-03', '11-23'],
  2022: ['01-01', '01-10', '02-11', '02-23', '03-21', '04-29', '05-03', '05-04', '05-05', '07-18', '08-11', '09-19', '09-23', '10-10', '11-03', '11-23'],
  2023: ['01-01', '01-02', '01-09', '02-11', '02-23', '03-21', '04-29', '05-03', '05-04', '05-05', '07-17', '08-11', '09-18', '09-23', '10-09', '11-03', '11-23'],
  2024: ['01-01', '01-08', '02-11', '02-12', '02-23', '03-20', '04-29', '05-03', '05-04', '05-05', '05-06', '07-15', '08-11', '08-12', '09-16', '09-22', '09-23', '10-14', '11-03', '11-04', '11-23'],
  2025: ['01-01', '01-13', '02-11', '02-23', '02-24', '03-20', '04-29', '05-03', '05-04', '05-05', '05-06', '07-21', '08-11', '09-15', '09-23', '10-13', '11-03', '11-23', '11-24'],
  2026: ['01-01', '01-12', '02-11', '02-23', '03-20', '04-29', '05-03', '05-04', '05-05', '05-06', '07-20', '08-11', '09-21', '09-22', '09-23', '10-12', '11-03', '11-23'],
  2027: ['01-01', '01-11', '02-11', '02-23', '03-21', '03-22', '04-29', '05-03', '05-04', '05-05', '07-19', '08-11', '09-20', '09-23', '10-11', '11-03', '11-23'],
  2028: ['01-01', '01-10', '02-11', '02-23', '03-20', '04-29', '05-03', '05-04', '05-05', '07-17', '08-11', '09-18', '09-22', '10-09', '11-03', '11-23'],
};
for (const [y, liste] of Object.entries(ATTENDU)) {
  test(`jours fériés ${y} : liste officielle`, () => assert.deepEqual(dates(Number(y)).map((k) => k.slice(5)), liste));
}

test('2023 : le 2 janvier est un report (1er janvier un dimanche)', () => {
  assert.equal(joursFeries(2023).get('2023-01-02').genre, 'furikae');
});
test('2026 : le 22 septembre est un « jour entre deux fériés » (国民の休日), le 6 mai un report', () => {
  assert.equal(joursFeries(2026).get('2026-09-22').genre, 'kokumin');
  assert.equal(joursFeries(2026).get('2026-05-06').genre, 'furikae');
});
test('de 2020 à 2099 : aucun jour de remplacement un dimanche, entre 16 et 23 jours chômés par an', () => {
  for (let y = 2020; y <= 2099; y++) {
    const m = joursFeries(y);
    for (const [k, v] of m) if (v.genre !== 'ferie') assert.notEqual(jourSemaine(k), 0, `${k} : un jour de remplacement ne tombe pas un dimanche`);
    assert.ok(m.size >= 16 && m.size <= 23, `${y} : ${m.size} jours`);
  }
});
test('lundis mobiles', () => {
  assert.equal(nièmeLundi(2026, 1, 2), 12); assert.equal(nièmeLundi(2026, 7, 3), 20); assert.equal(nièmeLundi(2027, 1, 2), 11); assert.equal(nièmeLundi(2025, 9, 3), 15);
});
test('équinoxes : la formule retombe sur les dates publiées par l’Observatoire (2022-2028)', () => {
  const formule = (y, s) => { const t = 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4); return s === 'p' ? Math.floor(20.8431 + t) : Math.floor(23.2488 + t); };
  const officiel = { 2022: [21, 23], 2023: [21, 23], 2024: [20, 22], 2025: [20, 23] };
  for (const [y, [p, a]] of Object.entries(officiel)) {
    assert.deepEqual(equinoxe(Number(y), 'printemps'), [3, p]); assert.deepEqual(equinoxe(Number(y), 'automne'), [9, a]);
    assert.equal(formule(Number(y), 'p'), p); assert.equal(formule(Number(y), 'a'), a);
  }
  for (const [y, [p, a]] of Object.entries(EQUINOXES_PUBLIEES)) {
    assert.equal(formule(Number(y), 'p'), Number(p.slice(3)), `printemps ${y}`); assert.equal(formule(Number(y), 'a'), Number(a.slice(3)), `automne ${y}`);
    assert.equal(equinoxePubliee(Number(y), 'printemps'), true);
  }
  assert.equal(equinoxePubliee(2030, 'printemps'), false);
});
test('hors de la plage de calcul : aucune donnée inventée', () => {
  assert.equal(anneeCalculable(2019), false); assert.equal(anneeCalculable(2100), false);
  assert.equal(joursFeries(2019).size, 0); assert.equal(joursFeries(2100).size, 0);
});
test('coutumes : les dates mobiles hors des années relues sont déclarées lacunes, pas devinées', () => {
  assert.ok(coutumes(2026).some((c) => c.j.startsWith('節分')));
  assert.ok(!coutumes(2030).some((c) => c.j.startsWith('節分')));
  assert.ok(lacunes(2030).length >= 2);
  assert.deepEqual(lacunes(2026), []);
  assert.ok(coutumes(2026).some((c) => c.k === '2026-09-25'), '中秋の名月 2026');
  assert.ok(coutumes(2027).some((c) => c.k === '2027-09-15'));
  assert.ok(META.couvertureVerifiee[0] <= 2026);
});
test('chaque coutume, férié et jalon a une source (titre, adresse https)', () => {
  const ok = (s) => Array.isArray(s) && typeof s[0] === 'string' && s[0].length > 3 && /^https:\/\//.test(s[1]);
  for (const y of [2026, 2027]) { for (const v of joursFeries(y).values()) assert.ok(ok(v.src)); for (const c of coutumes(y)) assert.ok(ok(c.src), c.j); }
  for (const j of JALONS) { assert.ok(ok(j.src)); assert.ok(j.an > 1800 && j.an < 2100); assert.match(j.d, /^\d\d-\d\d$/); }
  assert.ok(ok(SOURCES.naoSekki));
});
test('24 périodes solaires, dans l’ordre, équinoxes calculées', () => {
  assert.equal(SEKKI.length, 24);
  const l = sekkiAnnee(2026); assert.equal(l.length, 24);
  assert.deepEqual(l.map((s) => s.k), [...l.map((s) => s.k)].sort());
  assert.equal(l.find((s) => s.j === '春分').k, '2026-03-20'); assert.equal(l.find((s) => s.j === '秋分').k, '2026-09-23');
  assert.equal(new Set(SEKKI.map((s) => s.j)).size, 24);
});
test('période solaire en cours', () => {
  assert.equal(sekkiDu('2026-11-29').actuelle.j, '小雪'); assert.equal(sekkiDu('2026-11-29').suivante.j, '大雪');
  assert.equal(sekkiDu('2026-01-02').actuelle.j, '冬至'); // celle de l'année précédente
  assert.equal(sekkiDu('2026-12-30').suivante.j, '小寒');
});
test('semaine : lundi à dimanche, avec ses évènements', () => {
  const s = semaineDe('2026-05-03'); // dimanche
  assert.equal(s[0].k, '2026-04-27'); assert.equal(s[6].k, '2026-05-03'); assert.equal(s[6].dow, 0);
  assert.equal(s[2].evts.some((e) => e.j.startsWith('昭和')), true); // 29 avril
  assert.equal(s[6].evts.some((e) => e.j.startsWith('憲法')), true);
  assert.equal(semaineDe('2026-11-29')[0].k, '2026-11-23');
});
test('évènements à venir : triés, sur la fenêtre demandée, au passage d’une année', () => {
  const l = evenementsAPartir('2026-12-20', 30);
  assert.deepEqual(l.map((e) => e.k), [...l.map((e) => e.k)].sort());
  assert.ok(l.some((e) => e.k === '2026-12-31') && l.some((e) => e.k === '2027-01-01') && l.some((e) => e.k === '2027-01-11'));
  assert.ok(l.every((e) => e.k >= '2026-12-20' && e.k <= '2027-01-19'));
});
test('jalons du jour et ère Reiwa', () => {
  assert.equal(jalonsDu('2026-08-06')[0].an, 1945);
  assert.deepEqual(jalonsDu('2026-03-12'), []);
  assert.equal(reiwa('2019-04-30'), null); assert.equal(reiwa('2019-05-01').texte, '令和元年'); assert.equal(reiwa('2026-11-29').texte, '令和8年');
});
test('arithmétique de dates en UTC', () => {
  assert.equal(ajouterJours('2026-12-31', 1), '2027-01-01'); assert.equal(ecartJours('2026-01-01', '2027-01-01'), 365); assert.equal(jourSemaine('2026-11-29'), 0);
});

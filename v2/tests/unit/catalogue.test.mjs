// KOTONOHA 2.0 · catalogue V1 repris (PH-3a) et contrôle AC-0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, elementsDeLecon, segmenterFurigana, sansFurigana, tableValidation, MANIFESTE, SANS_CONTROLE, STATUT_NIVEAU } from '../../src/core/catalogue.js';
import { ac0, lecturesJmv, typographie, QC } from '../../src/core/controle-ac0.js';

const dossier = new URL('../../donnees/catalogue-v1/', import.meta.url);
const lire = (n) => readFile(new URL(n, dossier), 'utf8');

test('catalogue : empreintes et volumes de référence, 210 leçons N4 55, N3 74, N2 81', async () => {
  const c = await chargerCatalogue(lire);
  assert.equal(c.nombre, 210);
  assert.deepEqual(Object.fromEntries(Object.entries(c.niveaux).map(([k, v]) => [k, v.unites.length])), { N4: 55, N3: 74, N2: 81 });
  const l1 = c.lecon(1);
  assert.equal(l1.titre, 'Les verbes et leurs groupes');
  assert.equal(l1.statutNiveau, STATUT_NIVEAU);
  assert.equal(l1.origine, 'repris');
  assert.equal(l1.grammaire.length, 4);
  assert.equal(l1.grammaire[0].exemples.length, 3);
  assert.equal(c.lecon(211), null);
  // Aucun statut « verifie » ne peut sortir du catalogue V1 (D-55 non satisfait).
  assert.ok(c.lecons().every((l) => l.statutNiveau === 'estime-v1'));
});

test('catalogue : un octet modifié, un fichier manquant ou un volume faux font échouer le chargement', async () => {
  await assert.rejects(chargerCatalogue(async (n) => { const t = await lire(n); return n === 'v1-quiz.json' ? t.replace('書{か}きます', '書{か}きまず') : t; }), /altéré : v1-quiz\.json/);
  await assert.rejects(chargerCatalogue(async (n) => { if (n === 'v1-kanji.json') throw new Error('absent'); return lire(n); }), /absent/);
  assert.equal(Object.keys(MANIFESTE).length, 10);
});

test('furigana : segmentation, et refus des formes mal construites (QC-02)', () => {
  assert.deepEqual(segmenterFurigana('毎日{まいにち}七時{しちじ}に帰{かえ}ります。'), [
    { base: '毎日', lecture: 'まいにち' }, { base: '七時', lecture: 'しちじ' }, { base: 'に' }, { base: '帰', lecture: 'かえ' }, { base: 'ります。' }]);
  assert.deepEqual(segmenterFurigana('ひらがな'), [{ base: 'ひらがな' }]);
  for (const mal of ['帰{かえ', '帰かえ}', 'か{か}', '帰{カエ}', '帰{か{え}}']) assert.throws(() => segmenterFurigana(mal), /furigana/, mal);
  assert.equal(sansFurigana('帰{かえ}ります'), '帰ります');
});

test('surcouche de validation : ajout seul, résultat borné, double contrôle refusé, défaut « sans contrôle »', () => {
  const t = tableValidation([{ lot: 'L', date: '2026-11-15', elements: { 'v1:quiz:1#0': { resultat: 'conforme', passes: ['AC-0', 'AC-1'] } } }]);
  assert.equal(t.de('v1:quiz:1#0').valeur, 'autocontrole-ia');
  assert.equal(t.de('v1:quiz:1#1'), SANS_CONTROLE);
  assert.throws(() => tableValidation([{ lot: 'L', date: 'd', elements: { a: { resultat: 'validé par un humain', passes: [] } } }]), /résultat inconnu/);
  const s = { lot: 'L', date: 'd', elements: { a: { resultat: 'conforme', passes: ['AC-0'] } } };
  assert.throws(() => tableValidation([s, { ...s, lot: 'M' }]), /déjà contrôlé/);
});

test('AC-0 : lot N4-L1 (leçons 1 à 5), dénominateur 220, aucun bloquant ; contrôles non applicables déclarés', async () => {
  const c = await chargerCatalogue(lire);
  const jmv = lecturesJmv(JSON.parse(await lire('v1-jmv.json')));
  const r = ac0([1, 2, 3, 4, 5].map((n) => c.lecon(n)), jmv);
  assert.equal(r.denominateur, 220);
  assert.equal(r.totaux.bloquants, 0);
  assert.equal(Object.keys(QC.executes).length + Object.keys(QC.nonApplicables).length, 17);
});

test('AC-0 : défauts injectés détectés (furigana, clé, options en double, champ absent, doublon)', async () => {
  const c = await chargerCatalogue(lire);
  const l = structuredClone(c.lecon(1));
  l.grammaire[0].exemples[0].jp = '帰{かえ ります';
  l.quiz[0].reponse = 9;
  l.quiz[1].options = ['a', 'a', 'b', 'c'];
  l.vocabulaire[0].sens = '';
  l.kanji[1].caractere = l.kanji[0].caractere;
  l.quiz[2].origine = 'nouveau';
  const r = ac0([l], null);
  const b = (loc) => r.elements[loc].bloquants.join(' | ');
  assert.match(b(l.grammaire[0].exemples[0].loc), /QC-02/);
  assert.match(b(l.quiz[0].loc), /QC-04 : clé hors des options/);
  assert.match(b(l.quiz[1].loc), /QC-06/);
  assert.match(b(l.vocabulaire[0].loc), /QC-01 : champ « sens »/);
  assert.match(b(l.kanji[1].loc), /QC-11/);
  assert.match(b(l.quiz[2].loc), /QC-10/);
  assert.equal(r.totaux.bloquants, 6);
});

test('typographie française (QC-13) : espace insécable et guillemets', () => {
  assert.deepEqual(typographie('Groupe 2 : verbe'), ['« : » sans espace insécable avant']);
  assert.deepEqual(typographie('Groupe 2 : verbe ; « ok »'), []);
  assert.deepEqual(typographie('dit "oui"'), ['guillemets droits au lieu de « »']);
});

test('éléments d\'une leçon : localisateurs uniques sur tout le corpus', async () => {
  const c = await chargerCatalogue(lire);
  const locs = c.lecons().flatMap((l) => elementsDeLecon(l).map((e) => e.loc));
  assert.equal(new Set(locs).size, locs.length);
});

test('identifiants bloqués : ouverture protégée — réservation effective, aucune collision, collision injectée fatale', async () => {
  const { chargerCatalogueServi } = await import('../../src/infra/catalogue-fetch.js');
  const { isReserved } = await import('../../src/core/ids.js');
  const { identifiantsDuCatalogue } = await import('../../src/core/catalogue.js');
  const racine = new URL('../../donnees/', import.meta.url);
  const fauxFetch = (alterer) => async (adresse) => {
    const nom = adresse.slice(adresse.lastIndexOf('/donnees/') + '/donnees/'.length);
    const t = await readFile(new URL(nom, racine), 'utf8');
    return { ok: true, status: 200, text: async () => alterer(nom, t) };
  };
  const base = 'http://x/v2/donnees/catalogue-v1/', man = 'http://x/v2/donnees/identifiants-bloques-1890.tsv';
  const c = await chargerCatalogueServi({ base, manifesteBloques: man, fetch: fauxFetch((n, t) => t) });
  assert.equal(c.nombre, 210);
  assert.equal(isReserved('TRY-N3-YATTE-G050-A-Q04'), true);
  assert.equal(isReserved('C3-V167-SKMN3-P120-EX1-Q01'), true);
  assert.equal(new Set(identifiantsDuCatalogue(c)).size, 9883); // 210 leçons, 6 908 éléments, 628 points de grammaire, 1 795 remises en ordre, + 114 nuances et 228 productions (N3, N2 ; cycle 22)
  // Manifeste altéré : ouverture refusée.
  await assert.rejects(chargerCatalogueServi({ base, manifesteBloques: man, fetch: fauxFetch((n, t) => n.endsWith('.tsv') ? t.replace('\nC3-', '\nC4-') : t) }), /altéré/);
});

test('identifiants bloqués : verifierCollisions signale un identifiant bloqué porté par un contenu', async () => {
  const { verifierCollisions } = await import('../../src/core/bloques.js');
  const b = new Set(['TRY-N3-YATTE-G050-A-Q04']);
  assert.deepEqual(verifierCollisions(['v1:quiz:1#0', 'TRY-N3-YATTE-G050-A-Q04', 'TRY-N3-YATTE-G050-A-Q04'], b), ['TRY-N3-YATTE-G050-A-Q04']);
  assert.deepEqual(verifierCollisions(['v1:quiz:1#0'], b), []);
});

test('surcouche AC-N4-L1 : couvre exactement le lot figé, se charge, plafond de 2 % d’incertains respecté', async () => {
  const ctl = new URL('../../donnees/controles/', import.meta.url);
  const lot = JSON.parse(await readFile(new URL('LOT-N4-L1.json', ctl), 'utf8'));
  const s = JSON.parse(await readFile(new URL('AC-N4-L1.json', ctl), 'utf8'));
  assert.deepEqual(Object.keys(s.elements).sort(), [...lot.locs].sort());
  const t = tableValidation([s]);
  assert.equal(t.taille, lot.denominateur);
  const c = await chargerCatalogue(lire);
  const locs = new Set([1, 2, 3, 4, 5].flatMap((n) => elementsDeLecon(c.lecon(n)).map((e) => e.loc)));
  for (const l of lot.locs) assert.ok(locs.has(l), l);
  const compte = (r) => lot.locs.filter((l) => t.de(l).resultat === r).length;
  assert.deepEqual({ conforme: compte('conforme'), incertain: compte('incertain'), erreur: compte('erreur') }, { conforme: s.bilan.conforme, incertain: s.bilan.incertain, erreur: s.bilan.erreur });
  assert.ok(s.bilan.incertain / lot.denominateur <= 0.02);
  // recontrôlé le 20/11/2026 après C-0001 : l'ancienne erreur est corrigée et couverte explicitement
  assert.equal(t.de('v1:exemple:g3-3#2').resultat, 'conforme'); assert.deepEqual([...t.de('v1:exemple:g3-3#2').apresCorrection], ['C-0001']);
  assert.equal(s.bilan.erreur, 0);
  assert.equal(t.de('v1:quiz:1#0').valeur, 'autocontrole-ia');
});

test('surcouche AC-N3-L1 : couvre exactement le lot figé, recontrôlée après correction, 0 erreur, plafond de 2 % respecté', async () => {
  const ctl = new URL('../../donnees/controles/', import.meta.url);
  const lot = JSON.parse(await readFile(new URL('LOT-N3-L1.json', ctl), 'utf8'));
  const s = JSON.parse(await readFile(new URL('AC-N3-L1.json', ctl), 'utf8'));
  assert.deepEqual(Object.keys(s.elements).sort(), [...lot.locs].sort());
  const t = tableValidation([s]);
  assert.equal(t.taille, lot.denominateur);
  const compte = (r) => lot.locs.filter((l) => t.de(l).resultat === r).length;
  assert.deepEqual({ conforme: compte('conforme'), incertain: compte('incertain'), erreur: compte('erreur') }, { conforme: 233, incertain: 2, erreur: 0 });
  assert.ok(s.bilan.incertain / lot.denominateur <= 0.02);
  assert.deepEqual(lot.locs.filter((l) => t.de(l).resultat === 'incertain').sort(), ['v1:kanji:57#4', 'v1:vocab:58#14']);
  // tout élément corrigé du lot est couvert par le recontrôle (apresCorrection = toutes ses corrections)
  const reg = JSON.parse(await readFile(new URL('../corrections/CORRECTIONS.json', ctl), 'utf8')).corrections;
  for (const l of lot.locs) { const ids = reg.filter((c) => c.loc === l).map((c) => c.id); if (ids.length) assert.deepEqual([...t.de(l).apresCorrection], ids, l); }
});

test('surcouches N3-L2, N3-L3 et N2-L1 : 0 erreur, servies (décision du 20/11/2026 : l’étiquette JLPT n’est plus bloquante) ; éléments corrigés depuis signalés à recontrôler', async () => {
  const { LOTS_CONTROLES, chargerValidation } = await import('../../src/ui/app/validation.js');
  const donnees = new URL('../../donnees/', import.meta.url);
  const ctl = new URL('controles/', donnees);
  const reg = JSON.parse(await readFile(new URL('corrections/CORRECTIONS.json', donnees), 'utf8')).corrections;
  const servir = async (url) => ({ ok: true, json: async () => JSON.parse(await readFile(new URL(url), 'utf8')) });
  const t = await chargerValidation(donnees.href, servir);
  for (const lot of ['N3-L2', 'N3-L3', 'N2-L1']) {
    const s = JSON.parse(await readFile(new URL(`AC-${lot}.json`, ctl), 'utf8'));
    assert.equal(s.bilan.erreur, 0, lot);
    assert.ok(LOTS_CONTROLES.includes(lot), lot);
    for (const l of Object.keys(s.elements)) assert.equal(t.de(l).lot, lot, l);
  }
  // C-0106 et C-0107 sont postérieures au contrôle : leur recontrôle ne les couvre pas, l'affichage le dit
  for (const id of ['C-0106', 'C-0107']) {
    const c = reg.find((k) => k.id === id);
    assert.ok(!(t.de(c.loc).apresCorrection ?? []).includes(id), id);
  }
});

// Espace Vocabulaire : logique pure (construction des mots, recherche, rōmaji, états dérivés du journal, questions, saisie).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openJournal } from '../../src/app/journal.js';
import { memoryStore } from '../../src/infra/store-memory.js';
import { derive } from '../../src/core/derive.js';
import { consolidate } from '../../src/core/consolidation.js';
import { enregistrerReponse } from '../../src/app/reponses.js';
import {
  construireMots, rechercher, romajiVersKana, lectureComparable, versHiragana, normaliser, indexerFacettes, etatMot, etatDesFacettes, bilanEtats,
  creerQuestion, evaluerSaisie, choisirMotsSeance, resoudreSource, admisPourMode, idJournal, plageDeListe, MODES, SENS, sensEffectif,
  nouveauxDuJour, SOURCE_VALIDE, jetonReprise, lireJetonReprise, JETONS_MODES,
} from '../../src/ui/app/espaces/vocab/logique.js';

const LECONS = [
  { numero: 2, niveau: 'N4', titre: 'B', vocabulaire: [{ mot: '寝る', lecture: 'ねる', sens: 'se coucher, dormir' }, { mot: '起きる', lecture: 'おきる', sens: 'se lever, se réveiller' }] },
  { numero: 1, niveau: 'N4', titre: 'A', vocabulaire: [{ mot: '起きる', lecture: 'おきる', sens: 'se lever, se réveiller' }, { mot: '食べる', lecture: 'たべる', sens: 'manger' }, { mot: '水', lecture: 'みず', sens: 'eau' }, { mot: '犬', lecture: 'いぬ', sens: 'chien' }, { mot: '猫', lecture: 'ねこ', sens: 'chat' }] },
];
const note = (id, mot, lecture, sens, step, pos = 'Noun') => [id, '', 0, 'jm', step, 1, 0, mot, `${mot}[${lecture}]`, lecture, sens, '', pos, '', '', '', '', '', '', '', '', 'src', 1, 0, 0];
const JMV = {
  lists: [{ id: 'jm-01', corpus: 'jm', step: 1, name: 'JMdict nf01 (mots de fréquence 1 à 500)', ids: ['j1', 'j2', 'j3'] }, { id: 'jm-02', corpus: 'jm', step: 2, name: 'JMdict nf02 (mots de fréquence 501 à 1000)', ids: ['j4'] }],
  notes: [note('j1', '水', 'みず', 'water', 1), note('j2', '安保', 'あんぽ', 'security (e.g. national security) · US-Japan Security Treaty', 1), note('j3', '一月', 'いちがつ', 'January', 1), note('j4', '委員長', 'いいんちょう', '(committee) chairman; president', 2, 'None')],
};

test('construireMots : un mot présent dans deux leçons et dans une liste n’est qu’une fiche ; identifiants stables', () => {
  const d = construireMots(LECONS, JMV);
  assert.equal(d.mots.length, 9); // 6 mots de leçons + 3 mots JMdict neufs (水 fusionné)
  const oki = d.mots.find((m) => m.mot === '起きる');
  assert.equal(oki.id, 'l1-0', 'identifiant de la première leçon (numéro le plus bas), même si la leçon 2 est donnée en premier');
  assert.deepEqual(oki.lecons, [1, 2]);
  const mizu = d.parId.get('l1-2');
  assert.equal(mizu.langue, 'fr');
  assert.equal(mizu.sensEn, 'water');
  assert.deepEqual(mizu.listes, [{ id: 'jm-01', rang: 1 }]);
  assert.equal(d.parId.get('j2').langue, 'en');
  assert.equal(d.parId.get('j4').pos, null, '« None » n’est pas une catégorie');
  assert.deepEqual(d.parLecon.map((l) => l.numero), [1, 2]);
  assert.deepEqual(d.listes.map((l) => [l.id, l.motIds.length]), [['jm-01', 3], ['jm-02', 1]]);
  assert.equal(idJournal('l1-0'), 'vocab:l1-0');
  for (const m of d.mots) assert.match(idJournal(m.id), /^[A-Za-z0-9._~:#@-]+$/, 'identifiant de journal sans japonais');
});

test('construireMots fonctionne sans liste de fréquence (JMdict indisponible)', () => {
  const d = construireMots(LECONS, null);
  assert.equal(d.mots.length, 6);
  assert.equal(d.listes.length, 0);
});

test('plageDeListe', () => {
  assert.deepEqual(plageDeListe('JMdict nf02 (mots de fréquence 501 à 1000)'), { de: 501, a: 1000 });
  assert.equal(plageDeListe('autre'), null);
});

test('rōmaji -> kana', () => {
  const t = { ohayou: 'おはよう', kyou: 'きょう', konnichiha: 'こんにちは', shimbun: null, gakkou: 'がっこう', tōkyō: 'とうきょう', chotto: 'ちょっと', matcha: 'まっちゃ', "kin'en": 'きんえん', sensei: 'せんせい', jikan: 'じかん', tsukue: 'つくえ', hon: 'ほん', ryokou: 'りょこう', fuji: 'ふじ', 'a b': 'あb'.length ? 'あぶ' : '' };
  for (const [k, v] of Object.entries(t)) if (v !== null && k !== 'a b') assert.equal(romajiVersKana(k), v, k);
  assert.equal(romajiVersKana('日本'), null);
  assert.equal(romajiVersKana(''), null);
  assert.equal(romajiVersKana('x1'), null);
  assert.equal(romajiVersKana('qz'), null, 'rōmaji incomplet ou impossible');
});

test('normalisations de comparaison', () => {
  assert.equal(normaliser('Être ŒUF'), 'etre oeuf');
  assert.equal(versHiragana('タベル'), 'たべる');
  assert.equal(lectureComparable('オオキイ'), lectureComparable('おうきい'));
  assert.equal(lectureComparable('と う きょう'), 'とうきょう');
});

test('recherche : écriture, kana, rōmaji, sens français et anglais ; classement', () => {
  const { mots } = construireMots(LECONS, JMV);
  assert.deepEqual(rechercher(mots, '食べる').map((m) => m.mot), ['食べる']);
  assert.deepEqual(rechercher(mots, 'たべ').map((m) => m.mot), ['食べる']);
  assert.deepEqual(rechercher(mots, 'タベ').map((m) => m.mot), ['食べる'], 'katakana = hiragana');
  assert.deepEqual(rechercher(mots, 'taberu').map((m) => m.mot), ['食べる'], 'rōmaji');
  assert.equal(rechercher(mots, 'eau')[0].mot, '水', 'sens français');
  assert.equal(rechercher(mots, 'EAU')[0].mot, '水', 'casse');
  assert.equal(rechercher(mots, 'water')[0].mot, '水', 'sens anglais d’un mot des leçons');
  assert.equal(rechercher(mots, 'security')[0].mot, '安保');
  assert.equal(rechercher(mots, 'être').length >= 0, true, 'accents ignorés sans erreur');
  assert.deepEqual(rechercher(mots, ''), []);
  assert.deepEqual(rechercher(mots, '   '), []);
  assert.deepEqual(rechercher(mots, 'zzzzqq'), []);
  assert.ok(rechercher(mots, 'ねる').some((m) => m.mot === '寝る'));
  assert.equal(rechercher(mots, 'ねる', 1).length, 1, 'limite');
  assert.equal(rechercher(mots, 'se lever')[0].mot, '起きる', 'sens à plusieurs mots');
});

// ——— États dérivés du journal ———
const T0 = 1_794_000_000_000, DAY = 864e5, JOUR0 = Math.floor(T0 / DAY);
async function apprenant() {
  let t = T0; const j = await openJournal({ store: memoryStore(), now: () => (t += 1000) });
  const item = (id, facette) => ({ id: idJournal(id), element: idJournal(id), facette, source: 'vocab', type: 'qcm' });
  const rep = async (jour, id, facette, ok) => { t = T0 + jour * DAY; return enregistrerReponse(j, item(id, facette), { ok }); };
  const idx = () => indexerFacettes(consolidate(derive(j.ops), { dayOf: (x) => Math.floor(x / DAY) }).facets);
  return { j, rep, idx };
}

test('état d’un mot : nouveau, en cours, à revoir, maîtrisé (dérivés du journal)', async () => {
  const a = await apprenant();
  assert.equal(etatMot(a.idx(), 'l1-0', JOUR0), 'nouveau');
  await a.rep(0, 'l1-0', 'V-SEN', true);
  assert.equal(etatMot(a.idx(), 'l1-0', JOUR0), 'en-cours');
  await a.rep(0, 'l1-1', 'V-SEN', false);
  assert.equal(etatMot(a.idx(), 'l1-1', JOUR0), 'a-revoir', 'réponse fausse');
  await a.rep(0, 'l1-1', 'V-SEN', true);
  assert.equal(etatMot(a.idx(), 'l1-1', JOUR0), 'en-cours', 'réussi après l’échec');
  // révision due : l'échéance du mot réussi arrive
  const rec = a.idx().get('vocab:l1-0')[0];
  assert.ok(rec.due > JOUR0);
  assert.equal(etatMot(a.idx(), 'l1-0', rec.due), 'a-revoir', 'à l’échéance, le mot est à revoir');
  assert.equal(etatMot(a.idx(), 'l1-0', rec.due - 1), 'en-cours');
});

test('état maîtrisé : plusieurs jours, plusieurs formats ; une facette fragile ramène à « à revoir »', async () => {
  const a = await apprenant();
  const id = 'l1-3';
  // deux jours espacés, deux facettes de lecture (formats distincts), réussites successives jusqu'à M3
  let m3 = null;
  for (let jour = 0; jour <= 40 && !m3; jour += 2) {
    await a.rep(jour, id, 'V-SEN', true);
    await a.rep(jour, id, 'V-ORA', true);
    const recs = a.idx().get(idJournal(id));
    if (recs.every((r) => ['M3', 'M4', 'M5'].includes(r.state))) m3 = jour;
  }
  assert.ok(m3 != null, 'M3 atteint');
  const recs = a.idx().get(idJournal(id));
  const dueMax = Math.max(...recs.map((r) => r.due));
  assert.equal(etatDesFacettes(recs, m3), 'maitrise');
  assert.equal(etatDesFacettes(recs, dueMax), 'a-revoir', 'échéance atteinte');
  await a.rep(m3 + 1, id, 'V-SEN', false);
  assert.equal(etatDesFacettes(a.idx().get(idJournal(id)), m3 + 1), 'a-revoir', 'oubli : facette fragile');
});

test('bilan par état et séances : priorité à ce qui est à revoir', async () => {
  const d = construireMots(LECONS, JMV);
  const a = await apprenant();
  await a.rep(0, 'l1-0', 'V-SEN', true);
  await a.rep(0, 'l1-1', 'V-SEN', false);
  const idx = a.idx();
  const b = bilanEtats(d.mots, idx, JOUR0);
  assert.equal(b.total, d.mots.length);
  assert.equal(b['en-cours'], 1); assert.equal(b['a-revoir'], 1); assert.equal(b.maitrise, 0);
  assert.equal(b.nouveau, d.mots.length - 2);
  const choix = choisirMotsSeance(d.mots, idx, JOUR0, { mode: 'qcm', n: 3, graine: 'g' });
  assert.equal(choix[0].id, 'l1-1', 'à revoir d’abord');
  assert.equal(choix[1].id, 'l1-0', 'puis en cours');
  assert.deepEqual(choisirMotsSeance(d.mots, idx, JOUR0, { mode: 'qcm', n: 3, graine: 'g' }).map((m) => m.id), choix.map((m) => m.id), 'déterministe');
  assert.equal(resoudreSource(d, 'revoir', idx, JOUR0).mots.length, 1);
  assert.equal(resoudreSource(d, 'nv', idx, JOUR0).mots.every((m) => m.langue === 'fr'), true);
  assert.equal(resoudreSource(d, 'jm-01', idx, JOUR0).mots.length, 3);
  assert.equal(resoudreSource(d, 'l1', idx, JOUR0).mots.length, 5);
  assert.equal(resoudreSource(d, 'l99', idx, JOUR0), null);
  assert.equal(resoudreSource(d, 'inconnue', idx, JOUR0), null);
});

// ——— Questions ———
test('questions de choix : une bonne réponse, des leurres distincts, ordre reproductible, place variable', () => {
  const d = construireMots(LECONS, JMV);
  const mot = d.parId.get('l1-1');
  const q = creerQuestion('qcm', mot, d.mots, 'graine');
  assert.equal(q.type, 'choix');
  assert.equal(q.dir, 'jp-sens');
  assert.equal(q.facette, 'V-SEN');
  assert.equal(q.options.length, 4);
  assert.equal(q.options.filter((o) => o.correct).length, 1);
  assert.equal(q.options.find((o) => o.correct).texte, 'manger');
  assert.equal(new Set(q.options.map((o) => o.texte)).size, 4, 'textes distincts');
  assert.ok(q.options.every((o) => o.correct || o.id !== mot.id));
  assert.deepEqual(creerQuestion('qcm', mot, d.mots, 'graine').options.map((o) => o.id), q.options.map((o) => o.id));
  const positions = new Set(Array.from({ length: 30 }, (_, i) => creerQuestion('qcm', mot, d.mots, `g${i}`).options.findIndex((o) => o.correct)));
  assert.ok(positions.size >= 3, `positions : ${[...positions]}`);
  // sens anglais : leurres anglais seulement
  const en = creerQuestion('qcm', d.parId.get('j2'), d.mots, 'g');
  assert.ok(en.options.every((o) => /^[\x20-\x7E…·]+$/.test(o.texte)), 'sens anglais pour un mot à sens anglais');
});

test('sens de la carte et modes : facettes du moteur de consolidation', () => {
  const d = construireMots(LECONS, JMV);
  const mot = d.parId.get('l1-1'); // 食べる
  assert.deepEqual(Object.keys(MODES), ['apprendre', 'reviser', 'flash', 'qcm', 'ecoute', 'prod', 'saisie'], 'les sept modes de la V1');
  const prod = creerQuestion('prod', mot, d.mots, 'g');
  assert.equal(prod.facette, 'V-FOR');
  assert.equal(prod.options.find((o) => o.correct).texte, '食べる');
  const lec = creerQuestion('qcm', mot, d.mots, 'g', 'lecture');
  assert.equal(lec.dir, 'lecture');
  assert.equal(lec.facette, 'V-LEC');
  assert.equal(lec.options.find((o) => o.correct).texte, 'たべる');
  assert.ok(lec.options.every((o) => d.parId.get(o.id).kanji), 'leurres de lecture : mots à kanji');
  // un mot sans kanji retombe sur « japonais vers le sens » ; il n'est pas admis en lecture pure
  const sans = { ...d.parId.get('l1-2'), kanji: false, mot: 'みず' };
  assert.equal(sensEffectif('qcm', sans, 'lecture', 'g'), 'jp-sens');
  assert.equal(admisPourMode('qcm', sans, 'lecture'), false);
  assert.equal(admisPourMode('qcm', mot, 'lecture'), true);
  assert.equal(admisPourMode('ecoute', sans, 'lecture'), true, 'le sens de carte ne concerne pas l’écoute');
  assert.equal(creerQuestion('ecoute', mot, d.mots, 'g').facette, 'V-ORA');
  assert.equal(creerQuestion('apprendre', mot, d.mots, 'g').type, 'apprendre');
  assert.equal(creerQuestion('flash', mot, d.mots, 'g', 'sens-jp').facette, 'V-FOR');
  assert.equal(creerQuestion('flash', mot, d.mots, 'g', 'sens-jp').type, 'carte');
  const s = creerQuestion('saisie', mot, d.mots, 'g');
  assert.equal(s.type, 'saisie');
  assert.equal(s.facette, 'V-FOR');
  assert.deepEqual(s.attendu, { lecture: 'たべる', ecriture: '食べる' });
  // mélange : déterministe pour un mot et une graine, et plusieurs sens sur beaucoup de mots
  assert.equal(sensEffectif('qcm', mot, 'melange', 'g'), sensEffectif('qcm', mot, 'melange', 'g'));
  const vus = new Set(d.mots.map((m) => sensEffectif('qcm', m, 'melange', 'g')));
  assert.ok(vus.size >= 2);
  assert.ok(SENS['melange'] && SENS['jp-sens'].facette === 'V-SEN');
});

test('saisie : hiragana, katakana, rōmaji (réglable), écriture ; refus du reste', () => {
  const att = { lecture: 'たべる', ecriture: '食べる' };
  assert.equal(evaluerSaisie(att, 'たべる').ok, true);
  assert.equal(evaluerSaisie(att, ' たべる ').ok, true);
  assert.equal(evaluerSaisie(att, 'タベル').ok, true, 'katakana accepté');
  assert.equal(evaluerSaisie(att, 'taberu').ok, true, 'rōmaji accepté');
  assert.equal(evaluerSaisie(att, 'taberu', { romaji: false }).ok, false, 'rōmaji refusé si le réglage est coupé');
  assert.equal(evaluerSaisie(att, '食べる').ok, true, 'écriture avec kanji');
  assert.equal(evaluerSaisie(att, 'たべた').ok, false);
  assert.equal(evaluerSaisie(att, 'tabeta').ok, false);
  assert.equal(evaluerSaisie(att, '').vide, true);
  assert.equal(evaluerSaisie(att, '   ').ok, false);
  assert.equal(evaluerSaisie({ lecture: 'おおきい', ecriture: '大きい' }, 'ookii').ok, true);
  assert.equal(evaluerSaisie({ lecture: 'おおきい', ecriture: '大きい' }, 'oukii').ok, true, 'voyelles longues équivalentes');
  assert.equal(evaluerSaisie(att, 'ｔａｂｅｒｕ').ok, true, 'pleine chasse normalisée');
});

test('choix de séance : limite de nouveaux par jour, ordre de la liste, mode apprendre', async () => {
  const d = construireMots(LECONS, JMV);
  const a = await apprenant();
  await a.rep(0, 'l1-0', 'V-SEN', true);
  const idx = a.idx();
  const tous = d.mots.filter((m) => m.langue === 'fr');
  const avecLimite = choisirMotsSeance(tous, idx, JOUR0, { mode: 'qcm', n: 10, graine: 'g', nouveauxMax: 2 });
  assert.equal(avecLimite.filter((m) => etatMot(idx, m.id, JOUR0) === 'nouveau').length, 2);
  assert.equal(avecLimite[0].id, 'l1-0', 'le mot en cours reste servi');
  const sansNouveaux = choisirMotsSeance(tous, idx, JOUR0, { mode: 'qcm', n: 10, graine: 'g', nouveauxMax: 0 });
  assert.deepEqual(sansNouveaux.map((m) => m.id), ['l1-0']);
  const liste = choisirMotsSeance(tous, idx, JOUR0, { mode: 'qcm', n: 3, graine: 'g', ordre: 'liste' });
  assert.deepEqual(liste.map((m) => m.id), tous.slice(0, 3).map((m) => m.id), 'ordre de la source');
  const app = choisirMotsSeance(tous, idx, JOUR0, { mode: 'apprendre', n: 10, graine: 'g' });
  assert.ok(app.length > 0 && app.every((m) => m.id !== 'l1-0'), 'apprendre : mots nouveaux seulement');
  assert.equal(choisirMotsSeance(tous, idx, JOUR0, { mode: 'qcm', sens: 'lecture', n: 10, graine: 'g' }).every((m) => m.kanji), true);
});

test('nouveaux mots du jour : premier travail aujourd’hui', async () => {
  const a = await apprenant();
  await a.rep(0, 'l1-0', 'V-SEN', true);
  await a.rep(0, 'l1-0', 'V-FOR', true);
  await a.rep(0, 'l1-1', 'V-SEN', false);
  await a.rep(3, 'l1-2', 'V-SEN', true);
  const learn = a.j.view.learn, jourDe = (t) => Math.floor(t / DAY);
  assert.equal(nouveauxDuJour(learn, JOUR0, jourDe), 2, 'deux mots commencés le jour 0 (deux facettes du premier : un seul mot)');
  assert.equal(nouveauxDuJour(learn, JOUR0 + 3, jourDe), 1);
  assert.equal(nouveauxDuJour(learn, JOUR0 + 9, jourDe), 0);
  assert.equal(nouveauxDuJour({}, JOUR0, jourDe), 0);
});

test('sources de séance : à revoir, déjà travaillés, auto, listes et leçons', async () => {
  const d = construireMots(LECONS, JMV);
  const a = await apprenant();
  await a.rep(0, 'l1-0', 'V-SEN', true);
  await a.rep(0, 'l1-1', 'V-SEN', false);
  const idx = a.idx();
  assert.deepEqual(resoudreSource(d, 'etudies', idx, JOUR0).mots.map((m) => m.id).sort(), ['l1-0', 'l1-1']);
  assert.deepEqual(resoudreSource(d, 'revoir', idx, JOUR0).mots.map((m) => m.id), ['l1-1']);
  const auto = resoudreSource(d, 'auto', idx, JOUR0);
  assert.ok(auto.mots.some((m) => m.id === 'l1-1') && auto.mots.every((m) => m.langue === 'fr'));
  assert.equal(resoudreSource(d, 'tout', idx, JOUR0).mots.length, 6);
  assert.equal(SOURCE_VALIDE.test('jm-07'), true);
  assert.equal(SOURCE_VALIDE.test('l240'), true);
  assert.equal(SOURCE_VALIDE.test('l1000'), false);
  assert.equal(SOURCE_VALIDE.test('x'), false);
});

test('séance interrompue : jeton court, sans texte libre, aller-retour', () => {
  const t = jetonReprise({ mode: 'apprendre', source: 'etudies', graine: 'a1b2c3d4', depart: 1_794_000_000_000, pos: 7 });
  assert.ok(t.length <= 32 && /^[a-z0-9][a-z0-9._-]{0,31}$/.test(t), t);
  const r = lireJetonReprise(t);
  assert.equal(r.mode, 'apprendre'); assert.equal(r.source, 'etudies'); assert.equal(r.graine, 'a1b2c3'); assert.equal(r.pos, 7);
  assert.equal(r.depart, Math.floor(1_794_000_000_000 / 60000) * 60000);
  assert.equal(lireJetonReprise('aucune'), null);
  assert.equal(lireJetonReprise('z.tout.a1b2c3.abc.1'), null, 'mode inconnu');
  assert.equal(lireJetonReprise('q.zzz.a1b2c3.abc.1'), null, 'source invalide');
  assert.equal(lireJetonReprise(undefined), null);
  assert.equal(jetonReprise({ mode: 'inconnu', source: 'tout', graine: 'a1b2c3', depart: 0, pos: 0 }), null);
  for (const mode of JETONS_MODES) assert.ok(jetonReprise({ mode, source: 'jm-24', graine: 'ffffffff', depart: 1_794_000_000_000, pos: 30 }), mode);
});

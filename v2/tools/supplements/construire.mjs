// KOTONOHA 2.0 · compile les parcours rédigés pour la V2 (n5-source.mjs, n1-source.mjs) en v2/donnees/catalogue-<niveau>/,
// aux formats du catalogue V1, et contrôle : furigana bien formés, phrases à ordonner fidèles aux exemples, QCM sans
// doublon, kanji jamais enseignés deux fois (ni dans la V1, ni dans un autre supplément), couverture des kanji N5.
//   node v2/tools/supplements/construire.mjs N5|N1            → écrit le fichier et imprime son SHA-256 (à reporter dans catalogue.js)
//   node v2/tools/supplements/construire.mjs N5|N1 --verifier → échoue si le fichier écrit diffère de la source
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { segmenterFurigana } from '../../src/core/catalogue.js';

const NIVEAUX = {
  // `bilan` : numéro du premier bilan de module, à la suite de toutes les leçons (N5 211-222, N1 223-234) : aucune leçon n'est renumérotée.
  N5: { source: './n5-source.mjs', production: './n5-production.mjs', premier: 211, bilan: 235, phase: 0, autres: [] },
  N1: { source: './n1-source.mjs', production: './n1-production.mjs', premier: 223, bilan: 238, phase: 4, autres: ['./n5-source.mjs'] },
};
const NIV = process.argv[2];
if (!NIVEAUX[NIV]) { console.error('usage : construire.mjs N5|N1 [--verifier]'); process.exit(2); }
const CONF = NIVEAUX[NIV];
const { LECONS, MODULES, NIVEAU, BILANS } = await import(CONF.source);
// Production écrite (et nuances, N1) : rangées dans la section Grammaire, hors `ordreChamps`, pour ne pas ajouter de section à cocher
// aux leçons déjà publiées (une leçon terminée le reste).
const { PRODUCTIONS, NUANCES = null } = await import(CONF.production);
const PREMIER_NUMERO = CONF.premier;
const SORTIE = new URL(`../../donnees/catalogue-${NIV.toLowerCase()}/${NIV.toLowerCase()}.json`, import.meta.url);
const tables = JSON.parse(readFileSync(new URL('../../donnees/catalogue-v1/v1-tables.json', import.meta.url), 'utf8'));
const DEBUT_MODULES = tables.MODULES.length;
const ORDRE = ['intro', 'grammar', 'quiz', 'vocab', 'kanji', 'reading', 'listen'];
// Kanji N5 absents du corpus V1 (calculé le 20/11/2026) : tous doivent être enseignés.
const KANJI_N5 = '一二三四五六七八九十百千万円日月火水木金土曜年時分半今何週毎午前後上下左右中外東南北名人男女子父母友先生学校大小高安長新古白山川田天気雨電車駅道店会語読書聞見食飲行来出入休言買国口目耳手足本';

const erreurs = [];
const verif = (c, m) => { if (!c) erreurs.push(m); };
/** Typographie française : espace insécable avant « : ; ? ! » et à l'intérieur des guillemets. */
const typo = (s) => s.replace(/ ([:;?!])/g, ' $1').replace(/« /g, '« ').replace(/ »/g, ' »');
const jp = (s, ou) => { try { segmenterFurigana(s); } catch (e) { erreurs.push(`${ou} : ${e.message}`); } return s; };

const d = { unites: [], grammaire: [], exemples: [], vocabulaire: [], kanji: [], quiz: [], lectures: [], ecoutes: [], ordonner: [] };
// Modules : à la suite de ceux de la V1, puis de ceux des suppléments précédents dans l'ordre de chargement (N5, puis N1).
const modulesAvant = (await Promise.all(CONF.autres.map((s) => import(s)))).reduce((n, m) => n + m.MODULES.length, 0);
const moduleDe = (i) => DEBUT_MODULES + modulesAvant + MODULES.findIndex(([de, a]) => i >= de && i <= a);
LECONS.forEach((L, i) => {
  const u = String(PREMIER_NUMERO + i), ou = `leçon ${NIV}-${i + 1}`;
  verif(moduleDe(i) >= DEBUT_MODULES, `${ou} : module introuvable`);
  const prod = PRODUCTIONS[i] ?? [];
  verif(prod.length === L.gram.length, `${ou} : une consigne de production par point de grammaire`);
  verif(!NUANCES || (typeof NUANCES[i] === 'string' && NUANCES[i].length > 80), `${ou} : nuance attendue`);
  d.unites.push({ loc: `v2:unite:${u}`, unite: u, niveau: NIV, module: moduleDe(i), syl: { id: Number(u), lv: NIV, t: typo(L.t), g: L.g }, ordreChamps: ORDRE,
    champs: { intro: typo(L.intro), prod: prod.map(([fr, modele], k) => [typo(jp(fr, `${ou} production ${k}`)), jp(modele, `${ou} production ${k}`)]), ...(NUANCES ? { nuance: typo(jp(NUANCES[i], `${ou} nuance`)) } : {}) } });
  let rangOrdo = 0;
  L.gram.forEach(([pat, form, mean, expl, exemples], r) => {
    const id = `${NIV.toLowerCase()}g${i + 1}-${r + 1}`;
    d.grammaire.push({ loc: `v2:grammaire:${id}`, unite: u, rang: r, id, pat: jp(pat, `${ou} motif`), form: jp(form, `${ou} forme`), mean: typo(mean), expl: typo(expl), nbExemples: exemples.length });
    exemples.forEach(([phrase, fr], k) => {
      const segments = phrase.split('|'), texte = segments.join('');
      const loc = `v2:exemple:${id}#${k}`;
      d.exemples.push({ loc, unite: u, grammaire: id, rang: k, valeur: [jp(texte, `${ou} exemple ${id}#${k}`), typo(fr)] });
      verif(segments.length >= 2 && segments.every((x) => x.length), `${ou} : ${loc} sans découpage`);
      for (const sg of segments) jp(sg, `${ou} segment ${loc}`);
      d.ordonner.push({ loc: `v2:ordonner:${u}#${rangOrdo}`, unite: u, rang: rangOrdo++, exemple: loc, valeur: segments });
    });
  });
  L.voc.forEach(([mot, lecture, sens], r) => d.vocabulaire.push({ loc: `v2:vocab:${u}#${r}`, unite: u, rang: r, valeur: [mot, lecture, typo(sens)] }));
  L.kan.forEach(([k, sens, on, kun, ex], r) => d.kanji.push({ loc: `v2:kanji:${u}#${r}`, unite: u, rang: r, valeur: [k, typo(sens), on, kun, jp(ex, `${ou} kanji ${k}`)] }));
  const qcm = (q, o, w, quoi) => { jp(q, quoi); o.forEach((x) => jp(x, quoi)); verif(o.length === 4 && new Set(o).size === 4, `${quoi} : 4 options distinctes attendues`); return { q, o: o.map(typo), a: 0, w: typo(w) }; };
  L.quiz.forEach(([q, o, w], r) => d.quiz.push({ loc: `v2:quiz:${u}#${r}`, unite: u, rang: r, valeur: qcm(q, o, w, `${ou} quiz ${r}`) }));
  d.lectures.push({ loc: `v2:lecture:${u}`, unite: u, valeur: { title: jp(L.lect.title, ou), paras: L.lect.paras.map((p) => jp(p, `${ou} lecture`)), qs: L.lect.qs.map(([q, o, w], r) => qcm(q, o, w, `${ou} lecture q${r}`)) } });
  d.ecoutes.push({ loc: `v2:ecoute:${u}`, unite: u, valeur: { title: jp(L.ecoute.title, ou), lines: L.ecoute.lines.map(([p, t]) => [p, jp(t, `${ou} écoute`)]), qs: L.ecoute.qs.map(([q, o, w], r) => qcm(q, o, w, `${ou} écoute q${r}`)) } });
  verif(L.gram.length >= 3 && L.voc.length >= 8 && L.kan.length >= 6 && L.quiz.length >= 5 && L.lect.qs.length >= 3 && L.ecoute.qs.length >= 2, `${ou} : volume minimal non atteint`);
});
// Bilans de module : synthèse (points à vérifier) et test tiré des exercices des leçons du module ; rangés après la dernière leçon du module.
verif(BILANS.length === MODULES.length && BILANS.every((b, m) => b.module === m), 'un bilan par module, dans l’ordre');
const lecons = d.unites; d.unites = [];
MODULES.forEach(([de, a, nom], m) => {
  d.unites.push(...lecons.slice(de, a + 1));
  const b = BILANS[m], u = String(CONF.bilan + m), ou = `bilan ${NIV}-B${m + 1}`;
  verif(b.tips.length >= 3, `${ou} : au moins 3 points à vérifier`);
  d.unites.push({ loc: `v2:unite:${u}`, unite: u, niveau: NIV, module: moduleDe(de), syl: { id: Number(u), lv: NIV, t: typo(`Bilan : ${nom}`), g: 'test de module' },
    ordreChamps: ['bilan', 'mod', 'units', 'intro', 'tips'],
    champs: { bilan: true, mod: moduleDe(de), units: lecons.slice(de, a + 1).map((x) => Number(x.unite)), intro: typo(b.intro), tips: b.tips.map(([t, x]) => [typo(jp(t, ou)), typo(jp(x, ou))]) } });
});
verif(d.unites.length === lecons.length + BILANS.length, 'leçons perdues au rangement des bilans');
const enseignes = new Set(d.kanji.map((k) => k.valeur[0]));
if (NIV === 'N5') { const manquants = [...KANJI_N5].filter((c) => !enseignes.has(c)); verif(!manquants.length, `kanji N5 non enseignés : ${manquants.join('')}`); }
const dejaV1 = new Set(JSON.parse(readFileSync(new URL('../../donnees/catalogue-v1/v1-kanji.json', import.meta.url), 'utf8')).map((k) => k.valeur[0]));
const dejaAutres = new Set((await Promise.all(CONF.autres.map((s) => import(s)))).flatMap((m) => m.LECONS.flatMap((l) => l.kan.map((k) => k[0]))));
const doublons = [...enseignes].filter((c) => dejaV1.has(c) || dejaAutres.has(c));
verif(!doublons.length, `kanji déjà enseignés ailleurs : ${doublons.join('')}`);
verif(enseignes.size === d.kanji.length, 'kanji enseigné deux fois');
verif(new Set(Object.values(d).flat().map((x) => x.loc)).size === Object.values(d).flat().length, 'localisateur en double');
if (erreurs.length) { console.error(erreurs.join('\n')); process.exit(1); }

const fichier = {
  format: 'kotonoha-catalogue-supplement/1',
  niveau: NIVEAU.lv, origine: 'produit pour KOTONOHA 2.0 (rédaction originale, 20/11/2026)',
  table: { lv: NIVEAU.lv, n: LECONS.length, from: PREMIER_NUMERO, to: PREMIER_NUMERO + LECONS.length - 1, bilans: [CONF.bilan, CONF.bilan + BILANS.length - 1], phase: CONF.phase, title: NIVEAU.title, goal: NIVEAU.goal },
  modules: MODULES.map(([de, a, nom, lv, x]) => [PREMIER_NUMERO + de, PREMIER_NUMERO + a, nom, lv, x]),
  ...d,
};
const texte = JSON.stringify(fichier) + '\n';
const sha = createHash('sha256').update(texte).digest('hex');
if (process.argv.includes('--verifier')) {
  const ecrit = existsSync(SORTIE) ? readFileSync(SORTIE, 'utf8') : '';
  if (ecrit !== texte) { console.error(`${NIV.toLowerCase()}.json ne correspond pas à la source : relancer construire.mjs ${NIV}`); process.exit(1); }
  console.log(`${NIV.toLowerCase()}.json conforme à la source (${sha})`);
} else {
  mkdirSync(new URL('.', SORTIE), { recursive: true });
  writeFileSync(SORTIE, texte);
  console.log(`${NIV.toLowerCase()}.json : ${LECONS.length} leçons, ${BILANS.length} bilans, ${d.grammaire.length} points de grammaire, ${d.exemples.length} exemples, ${d.vocabulaire.length} mots, ${d.kanji.length} kanji, ${d.quiz.length} quiz, ${d.lectures.length} lectures, ${d.ecoutes.length} écoutes\nSHA-256 ${sha}`);
}

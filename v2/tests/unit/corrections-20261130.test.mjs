// Corrections C-0108 à C-0111 (relecture linguistique des fiches, autorisation du 30/11/2026, relevé v2/RELEVE-CORRECTIONS-20261130.md) :
// chacune s'applique au catalogue servi ET aux fiches natives (chargerFiches reçoit le catalogue corrigé), avant ≠ après.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chargerCatalogue, appliquerCorrections, elementsDeLecon } from '../../src/core/catalogue.js';
import { chargerFiches, construireFiches } from '../../src/core/fiches/index.js';

const donnees = new URL('../../donnees/', import.meta.url);
const lire = (n) => readFile(new URL(`catalogue-v1/${n}`, donnees), 'utf8');
const lireSupplement = (f) => readFile(new URL(f, donnees), 'utf8');
const surcouche = JSON.parse(await readFile(new URL('corrections/CORRECTIONS.json', donnees), 'utf8'));
const brut = await chargerCatalogue(lire, { lireSupplement });
const corrige = appliquerCorrections(brut, surcouche);
const fichesBrutes = await chargerFiches(lire, { lireSupplement, corrections: null });
const fiches = await chargerFiches(lire, { lireSupplement, corrections: surcouche });

const element = (cat, loc) => { for (const l of cat.lecons()) for (const e of elementsDeLecon(l)) if (e.loc === loc) return e.el; return null; };
const ligne = (f, etiquette) => [...f.recto.lignes, ...f.verso.lignes].filter((x) => x.etiquette === etiquette);

// id, loc, champ, avant, après, fiches où le texte doit apparaître : [identifiant de fiche, étiquette de ligne, propriété de la ligne]
const ATTENDU = [
  ['C-0108', 'v1:kanji:149#3', 'sens', 'embrasser, porter', 'serrer dans ses bras, porter dans les bras',
    [['fiche:K-SEN:v1:kanji:149#3', 'Sens', 'texte'], ['fiche:K-ECR:v1:kanji:149#3', 'Sens', 'texte'], ['fiche:K-LCT:v1:kanji:149#3@0', 'Sens du kanji', 'texte'], ['fiche:K-REC:v1:kanji:149#3@0', 'Sens du kanji', 'texte'], ['fiche:K-LCT:v1:kanji:149#3@1', 'Sens du kanji', 'texte']]],
  ['C-0109', 'v1:vocab:166#4', 'sens', "s'acquérir", 'être acquis, être assimilé (savoir, compétence)',
    [['fiche:V-SEN:v1:vocab:166#4', 'Sens', 'texte'], ['fiche:V-LEC:v1:vocab:166#4', 'Sens', 'texte'], ['fiche:V-FOR:v1:vocab:166#4', 'Sens', 'texte'], ['fiche:ctx:V-SEN:v1:vocab:166#4@v1:exemple:g166-3#0', 'Sens', 'texte']]],
  ['C-0110', 'v1:exemple:g87-4#2', 'fr', "Tant qu'à passer l'examen, je veux le réussir.", 'Du moment que je passe l’examen, je veux le réussir.',
    [['fiche:G-COMP:v1:grammaire:g87-4', 'Autre exemple', 'fr'], ['fiche:G-PROD:v1:grammaire:g87-4', 'Autre exemple', 'fr'], ['fiche:ctx:G-COMP:v1:grammaire:g87-4@v1:exemple:g87-4#2', 'Traduction de la phrase', 'texte']]],
  ['C-0111', 'v1:exemple:g145-1#2', 'fr', 'Il est venu en mettant trois heures, juste pour me voir.', 'Rien que parce que j’avais envie de te voir, j’ai mis trois heures entières à venir.',
    [['fiche:G-COMP:v1:grammaire:g145-1', 'Autre exemple', 'fr'], ['fiche:G-PROD:v1:grammaire:g145-1', 'Autre exemple', 'fr'], ['fiche:ctx:G-COMP:v1:grammaire:g145-1@v1:exemple:g145-1#2', 'Traduction de la phrase', 'texte']]],
];

test('C-0108 à C-0111 : présentes dans la surcouche servie, autorisation du 30/11/2026 citée, avant et après conformes au relevé', () => {
  for (const [id, loc, champ, avant, apres] of ATTENDU) {
    const c = surcouche.corrections.find((k) => k.id === id);
    assert.ok(c, id);
    assert.deepEqual([c.loc, c.chemin, c.avant, c.apres], [loc, [champ], avant, apres], id);
    assert.equal(c.autorisation.date, '2026-11-30', id);
    assert.match(c.autorisation.citation, /^« J'autorise la correction des erreurs linguistiques et structurelles réellement confirmées dans les fiches\. [\s\S]+ne modifie pas les données Anki personnelles\. »$/, id);
  }
});

test('C-0108 à C-0111 : le catalogue corrigé porte le texte après, le catalogue vérifié garde le texte avant', () => {
  for (const [id, loc, champ, avant, apres] of ATTENDU) {
    assert.notEqual(avant, apres, id);
    assert.equal(element(brut, loc)[champ], avant, `${id} brut`);
    const k = element(corrige, loc);
    assert.equal(k[champ], apres, `${id} corrigé`);
    assert.equal(k.origine, 'adapté', id);
    assert.deepEqual(corrige.corrections.de(loc), [id], id);
  }
});

test('C-0108 à C-0111 : chaque fiche concernée affiche le texte corrigé (chargerFiches avec la surcouche), et le texte d’origine sans elle', () => {
  for (const [id, , , avant, apres, liste] of ATTENDU) for (const [fid, etiquette, prop] of liste) {
    const f = fiches.parId.get(fid), g = fichesBrutes.parId.get(fid);
    assert.ok(f && g, `${id} ${fid}`);
    const valeurs = (x) => ligne(x, etiquette).map((l) => l[prop]);
    assert.ok(valeurs(f).includes(apres), `${id} ${fid} corrigée`);
    assert.ok(!valeurs(f).includes(avant), `${id} ${fid} sans l'ancien texte`);
    assert.ok(valeurs(g).includes(avant), `${id} ${fid} brute`);
  }
});

test('fiches : aucune autre fiche ne change entre C-0107 et C-0111 (15 fiches modifiées, aucune créée ni supprimée)', async () => {
  const avant = await chargerFiches(lire, { lireSupplement, corrections: { corrections: surcouche.corrections.filter((c) => c.id <= 'C-0107') } });
  const apres = await chargerFiches(lire, { lireSupplement, corrections: { corrections: surcouche.corrections.filter((c) => c.id <= 'C-0111') } });
  assert.deepEqual([...avant.parId.keys()], [...apres.parId.keys()]);
  const changees = [...apres.parId.keys()].filter((k) => JSON.stringify([avant.parId.get(k).recto, avant.parId.get(k).verso]) !== JSON.stringify([apres.parId.get(k).recto, apres.parId.get(k).verso]));
  assert.deepEqual(changees.sort(), ATTENDU.flatMap((a) => a[5].map((x) => x[0])).sort());
});

test('branchement : chargerFiches exige la surcouche (ou null explicite) et donne les mêmes fiches que construireFiches(catalogue corrigé)', async () => {
  await assert.rejects(chargerFiches(lire, { lireSupplement }), /surcouche de corrections requise/);
  await assert.rejects(chargerFiches(lire), /surcouche de corrections requise/);
  assert.equal(JSON.stringify(fiches.fiches), JSON.stringify(construireFiches(corrige).fiches));
  // une surcouche dont le texte « avant » ne correspond plus fait échouer le chargement des fiches, sans fiche à moitié corrigée
  const fausse = { corrections: surcouche.corrections.map((c) => (c.id === 'C-0108' ? { ...c, avant: 'embrasser' } : c)) };
  await assert.rejects(chargerFiches(lire, { lireSupplement, corrections: fausse }), /n'est pas celui attendu/);
});

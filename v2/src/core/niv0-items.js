// KOTONOHA 2.0 · NIV-0 : cibles d'items de reconnaissance des kana, pour core/banque-items.js. Domaine pur.
// Deux sens : kana → lecture (« どれが「シ」の lecture ? ») et lecture → kana. Les distracteurs viennent par paliers :
// confusions déclarées, puis voisins de la table (même rangée, même petit caractère), puis même type, puis le reste.
import { genererBanque } from './banque-items.js';

/** Groupes de signes proches (confusions classiques). Un caractère peut figurer dans plusieurs groupes. */
export const CONFUSABLES = Object.freeze({
  hiragana: Object.freeze(['ぬめ', 'わねれ', 'はほ', 'るろ', 'さき', 'いり', 'こに', 'あお', 'まよ', 'ちさ', 'めぬの', 'けはほ', 'おあ', 'ふう', 'らう', 'ぱばは', 'ぴびひ', 'ぷぶふ', 'ぺべへ', 'ぽぼほ', 'がか', 'ざさ', 'だた']),
  katakana: Object.freeze(['シツ', 'ソン', 'クケタ', 'ウワフ', 'ヌス', 'コユ', 'ノメ', 'ミシ', 'アマヤ', 'ナメ', 'ラフ', 'チテ', 'トヒ', 'ヲラ', 'ンリ', 'ツン', 'ソシ', 'ワクヲ']),
});

const lecturable = (e) => typeof e.romanisation === 'string' && e.romanisation !== '';

/** Entrées de reconnaissance : celles qui ont une romanisation propre (ni petits caractères, ni ー). */
export function entreesLisibles(doc) { return doc.entrees.filter(lecturable); }

/** Voisins d'une entrée, par paliers de proximité (liste d'objets entrée). */
function paliers(e, pool, groupes) {
  const memeEcriture = pool.filter((x) => x.id !== e.id && x.ecriture === e.ecriture);
  const confus = groupes[e.ecriture].filter((g) => [...g].includes(e.caractere)).flatMap((g) => [...g]).filter((c) => c !== e.caractere);
  const declares = memeEcriture.filter((x) => confus.includes(x.caractere));
  const finale = [...e.caractere].at(-1);
  const voisins = memeEcriture.filter((x) => x.rangee === e.rangee || (e.type === 'yoon' && [...x.caractere].at(-1) === finale));
  const memeType = memeEcriture.filter((x) => x.type === e.type);
  return [['confusion de signes proches', declares], ['même rangée ou même petit caractère', voisins], ['même type', memeType], ['autre kana', memeEcriture]];
}

/**
 * Cibles pour `genererBanque`.
 * - sens 'lecture' : énoncé = le kana, réponse = sa romanisation ; distracteurs = romanisations de kana proches,
 *   jamais égales à la réponse (ぢ et じ partagent « ji » : aucune ne peut être le distracteur de l'autre).
 * - sens 'kana' : énoncé = la romanisation, réponse = le kana ; seules les entrées non `secondaire` sont des cibles
 *   (を, ぢ, づ… partagent leur romanisation avec une autre : la question aurait deux réponses) ; les distracteurs
 *   de même romanisation que la clé sont exclus.
 * @param {{entrees: object[]}} doc contenu de kana.json
 * @param {'lecture'|'kana'} sens
 * @param {{ecriture?: 'hiragana'|'katakana'}} [o] restreindre à une écriture
 */
export function ciblesKana(doc, sens, { ecriture } = {}) {
  if (sens !== 'lecture' && sens !== 'kana') throw new Error(`sens inconnu : ${sens}`);
  const pool = entreesLisibles(doc);
  const groupes = CONFUSABLES;
  const retenues = pool.filter((e) => (!ecriture || e.ecriture === ecriture) && (sens === 'lecture' || !e.secondaire));
  return retenues.map((e) => {
    const sansHomophone = (x) => x.romanisation !== e.romanisation;
    const ps = paliers(e, pool, groupes);
    if (sens === 'lecture') {
      return { id: `niv0:item:lecture:${e.id.slice(5)}`, enonce: e.caractere, reponse: e.romanisation,
        candidats: ps.map(([raison, l]) => ({ raison, valeurs: [...new Set(l.filter(sansHomophone).map((x) => x.romanisation))] })), extra: { cible: e.id, sens } };
    }
    return { id: `niv0:item:kana:${e.id.slice(5)}`, enonce: `« ${e.romanisation} » en ${e.ecriture}`, reponse: e.caractere,
      candidats: ps.map(([raison, l]) => ({ raison, valeurs: l.filter(sansHomophone).map((x) => x.caractere) })), extra: { cible: e.id, sens } };
  });
}

/** Banque NIV-0 complète d'un sens et d'une écriture (ou des deux), déterministe pour une graine. */
export function banqueKana(doc, sens, { graine, n = 4, ecriture } = {}) {
  return genererBanque({ cibles: ciblesKana(doc, sens, { ecriture }), n, graine });
}

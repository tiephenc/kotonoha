// KOTONOHA 2.0 · construit v2/donnees/dictionnaire/jmdict-commun.json à partir de l'édition « common » anglaise de
// jmdict-simplified (https://github.com/scriptin/jmdict-simplified, données JMdict de l'EDRDG, CC BY-SA 4.0).
// Usage : node v2/tools/dictionnaire/construire-jmdict.mjs <jmdict-eng-common-X.json>
// Format compact : [écritures en kanji, lectures, sens (3 premiers, gloses séparées par « , », sens par « ; »), 1 si le mot
// s'écrit d'ordinaire en kana]. Rien n'est traduit ni réécrit : seules la sélection et la mise en forme changent.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const entree = process.argv[2];
if (!entree) throw new Error('usage : construire-jmdict.mjs <jmdict-eng-common.json>');
const src = JSON.parse(readFileSync(entree, 'utf8'));
if (!src.commonOnly || !Array.isArray(src.words)) throw new Error('édition « common » attendue');

const mots = src.words.map((w) => {
  const sens = w.sense.slice(0, 3).map((s) => s.gloss.filter((g) => g.lang === 'eng').map((g) => g.text).join(', ')).filter(Boolean);
  const kana = w.sense.some((s) => s.misc.includes('uk')) ? 1 : 0;
  return [w.kanji.map((k) => k.text), w.kana.map((k) => k.text), sens.join(' ; '), kana];
}).filter((m) => m[2]);

const sortie = {
  licence: 'CC BY-SA 4.0 — JMdict, Electronic Dictionary Research and Development Group (EDRDG), https://www.edrdg.org/edrdg/licence.html. Édition « common » anglaise de jmdict-simplified, réduite aux trois premiers sens ; aucun sens modifié.',
  source: { nom: 'jmdict-simplified', version: src.version, dictDate: src.dictDate, entrees: src.words.length },
  format: ['kanji', 'lectures', 'sens', 'kana-usuel'],
  mots,
};
mkdirSync(new URL('../../donnees/dictionnaire/', import.meta.url), { recursive: true });
const texte = `${JSON.stringify(sortie)}\n`;
writeFileSync(new URL('../../donnees/dictionnaire/jmdict-commun.json', import.meta.url), texte);
console.log(`${mots.length} entrées, ${(texte.length / 1e6).toFixed(2)} Mo, sha256 ${createHash('sha256').update(texte).digest('hex')}`);

// KOTONOHA · HISTOIRE DU JAPON : fiches (lieux, personnages) citées dans une leçon, pour les proposer dans « Prolonger la leçon »
// (vue-test-unite.js). On cherche le nom japonais de la fiche (sans furigana) et son nom français (sans diacritiques, chaque
// variante de « Edo / Tōkyō »), en mots entiers. Les noms d'un seul caractère et ceux qui sont aussi des mots courants (日光 :
// « lumière du soleil ») sont écartés : ils donneraient de faux liens.
import { LIEUX, PERSONNAGES, FAMILLES } from './index.js';

const sansFurigana = (t) => t.replace(/\{[\u3040-\u30ff]+\}/g, '');
const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const echappe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const AMBIGUS = new Set(['日光']);
const ALIAS_JA = { edo: ['東京'] }; // la fiche « Edo / Tōkyō » couvre aussi le nom moderne

let index = null;
function construire() {
  const fiches = [...LIEUX.map((x) => ['lieux', x]), ...PERSONNAGES.map((x) => ['personnages', x])];
  return fiches.map(([famille, x]) => {
    const ja = [sansFurigana(x.ja).replace(/\{[^}]*\}/g, ''), ...(ALIAS_JA[x.id] ?? [])].filter((n) => n.length >= 2 && !AMBIGUS.has(n));
    const fr = plat(x.nom).split(' / ').map((n) => n.trim()).filter((n) => n.length >= 3);
    const motif = fr.length ? new RegExp(`(?<![\\p{L}])(?:${fr.map(echappe).join('|')})(?![\\p{L}])`, 'u') : null;
    return { famille, id: x.id, nom: x.nom, ja, motif };
  });
}

/** Texte lisible d'un élément de la page, sans les lectures en furigana (<rt>) ni les zones marquées `data-sans-citation`. */
export function texteSansLectures(el) {
  const c = el.cloneNode(true);
  for (const x of c.querySelectorAll('rt, rp, [data-sans-citation]')) x.remove();
  return c.textContent;
}

/** Fiches citées dans un texte (furigana `漢字{かな}` admis) : [{ famille, id, nom, hash }], au plus `max`, dans l'ordre des fiches. */
export function fichesCitees(brut, max = 4) {
  index ??= construire();
  const texte = sansFurigana(brut), texteFr = plat(texte);
  return index.filter((f) => f.ja.some((n) => texte.includes(n)) || f.motif?.test(texteFr)).slice(0, max)
    .map((f) => ({ famille: f.famille, id: f.id, nom: f.nom, hash: FAMILLES[f.famille].route(f.id) }));
}

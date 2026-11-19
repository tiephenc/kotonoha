// KOTONOHA 2.0 · contrôle AC-0 AUTOMATIQUE du module NIV-0 (kana). Ce n'est ni une relecture (AC-2, AC-3) ni une certification.
//   node v2/tools/niv0/controle.mjs [sortie.json]     (défaut : v2/donnees/controles/AC0-NIV0.json)
// Les tables attendues ci-dessous sont écrites ICI, indépendamment du générateur du fichier : l'exhaustivité se mesure contre elles.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chargerBloques, verifierCollisions } from '../../src/core/bloques.js';
import { banqueKana, banqueMots, CONFUSABLES } from '../../src/core/niv0-items.js';
import { STATUSES } from '../../src/core/statut-niveau.js';
import { controlerBanque } from '../../src/core/generation-items.js';

const HIRA = [0x3040, 0x309f], KATA = [0x30a0, 0x30ff];
const dans = (c, [a, b]) => c >= a && c <= b;

/** Table attendue (caractères), par type : gojūon 46, dakuten 20, handakuten 5, yōon 36, petits 10. */
export const ATTENDU = Object.freeze({
  gojuon: [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'],
  dakuten: [...'がぎぐげござじずぜぞだぢづでどばびぶべぼ'],
  handakuten: [...'ぱぴぷぺぽ'],
  yoon: ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'ぢ', 'び', 'ぴ'].flatMap((c) => ['ゃ', 'ゅ', 'ょ'].map((s) => c + s)),
  petit: [...'ぁぃぅぇぉっゃゅょゎ'],
});
export const EFFECTIFS = Object.freeze({ gojuon: 46, dakuten: 20, handakuten: 5, yoon: 36, petit: 10 });
const ID = /^niv0:(hira|kata):[a-z0-9]+$/;
const decale = (s) => [...s].map((c) => String.fromCodePoint(c.codePointAt(0) + 0x60)).join('');

/**
 * @param {{entrees: object[], points: object[]}} doc contenu de kana.json
 * @param {ReadonlySet<string>} bloques les 1 890 identifiants bloqués
 * @returns {{ ok: boolean, controles: Record<string, {ok: boolean, detail: string, ecarts: string[]}>, effectifs: object }}
 */
export function controlerKana(doc, bloques) {
  const E = doc.entrees, controles = {};
  const res = (nom, ecarts, detail) => { controles[nom] = { ok: ecarts.length === 0, detail, ecarts }; };
  const hira = E.filter((e) => e.ecriture === 'hiragana'), kata = E.filter((e) => e.ecriture === 'katakana');

  // 1. Blocs Unicode et normalisation.
  const unicode = [];
  for (const e of E) {
    const bloc = e.ecriture === 'hiragana' ? HIRA : e.ecriture === 'katakana' ? KATA : null;
    if (!bloc) { unicode.push(`${e.id} : écriture inconnue « ${e.ecriture} »`); continue; }
    if (!e.caractere || ![...e.caractere].every((c) => dans(c.codePointAt(0), bloc))) unicode.push(`${e.id} : « ${e.caractere} » hors du bloc U+${bloc[0].toString(16)}-${bloc[1].toString(16)}`);
    if ([...(e.caractere || '')].some((c) => /[゙゚]/.test(c))) unicode.push(`${e.id} : signe diacritique combinant`);
    if ((e.caractere || '') !== (e.caractere || '').normalize('NFC')) unicode.push(`${e.id} : caractère non normalisé NFC`);
  }
  res('blocs-unicode', unicode, 'hiragana U+3040-309F, katakana U+30A0-30FF, NFC, sans diacritique combinant');

  // 2. Correspondance hiragana ↔ katakana (décalage 0x60), et paire réciproque.
  const parId = new Map(E.map((e) => [e.id, e])), corr = [];
  for (const h of hira) {
    const k = parId.get(h.paire);
    if (!k) { corr.push(`${h.id} : paire ${h.paire} absente`); continue; }
    if (k.ecriture !== 'katakana') corr.push(`${h.id} : la paire n'est pas du katakana`);
    if (decale(h.caractere) !== k.caractere) corr.push(`${h.id} : ${h.caractere} +0x60 ≠ ${k.caractere}`);
    if (k.paire !== h.id) corr.push(`${h.id} : paire non réciproque`);
    for (const f of ['romanisation', 'rangee', 'type', 'cle']) if (JSON.stringify(h[f]) !== JSON.stringify(k[f])) corr.push(`${h.id} : champ « ${f} » différent de sa paire`);
  }
  for (const k of kata) if (k.paire === null ? k.caractere !== 'ー' : !parId.has(k.paire)) corr.push(`${k.id} : katakana sans paire hiragana (seul ー n'en a pas)`);
  res('correspondance-hira-kata', corr, '117 hiragana ↔ 117 katakana par décalage 0x60 ; ー seul sans paire');

  // 3. Exhaustivité contre les tables attendues (écrites dans ce fichier).
  const exh = [];
  for (const [type, att] of Object.entries(ATTENDU)) {
    if (att.length !== EFFECTIFS[type]) exh.push(`table attendue « ${type} » : ${att.length} ≠ ${EFFECTIFS[type]}`);
    for (const ecr of ['hiragana', 'katakana']) {
      const attendu = ecr === 'hiragana' ? att : att.map(decale);
      const reel = E.filter((e) => e.ecriture === ecr && e.type === type).map((e) => e.caractere);
      for (const c of attendu) if (!reel.includes(c)) exh.push(`${ecr} ${type} : « ${c} » manquant`);
      for (const c of reel) if (!attendu.includes(c)) exh.push(`${ecr} ${type} : « ${c} » inattendu`);
      if (new Set(reel).size !== reel.length) exh.push(`${ecr} ${type} : caractère en double`);
    }
  }
  if (E.filter((e) => e.type === 'allongement' && e.ecriture === 'katakana' && e.caractere === 'ー').length !== 1 || E.some((e) => e.type === 'allongement' && e.caractere !== 'ー')) exh.push('allongement : une seule entrée, ー en katakana, attendue');
  const hors = E.filter((e) => !(e.type in ATTENDU) && e.type !== 'allongement');
  for (const e of hors) exh.push(`${e.id} : type inconnu « ${e.type} »`);
  res('exhaustivite', exh, '46 gojūon + 20 dakuten + 5 handakuten + 36 yōon + 10 petits, en hiragana et en katakana, plus ー');

  // 4. Identifiants : préfixe, forme, unicité, collision avec les 1 890.
  const ids = E.map((e) => e.id), idEcarts = [];
  for (const id of ids) if (!ID.test(id)) idEcarts.push(`${id} : forme invalide`);
  for (const id of ids) if (!id.startsWith('niv0:')) idEcarts.push(`${id} : préfixe niv0: absent`);
  const vus = new Set();
  for (const id of ids) { if (vus.has(id)) idEcarts.push(`${id} : identifiant en double`); vus.add(id); }
  for (const e of E) if (!id_coherent(e)) idEcarts.push(`${e.id} : identifiant incohérent avec ecriture et cle`);
  res('identifiants-uniques', idEcarts, 'préfixe niv0:, forme niv0:(hira|kata):<clé>, aucun doublon');
  const coll = verifierCollisions(ids, bloques);
  res('collision-bloques', coll.map((id) => `${id} : identifiant bloqué`), `${bloques.size} identifiants bloqués vérifiés (verifierCollisions)`);

  // 5. Champs requis, niveau, romanisation, documentation des points discutables.
  const ch = [];
  for (const e of E) {
    if (e.niveau !== null) ch.push(`${e.id} : un niveau est attribué (« ${e.niveau} ») ; les kana sont hors échelle`);
    if (e.statutNiveau !== 'hors-niveau') ch.push(`${e.id} : statutNiveau attendu « hors-niveau »`);
    if (e.origine !== 'nouveau') ch.push(`${e.id} : origine attendue « nouveau »`);
    if (typeof e.lectureFr !== 'string' || !e.lectureFr.trim()) ch.push(`${e.id} : lectureFr absente`);
    if (typeof e.rangee !== 'string' || !e.rangee) ch.push(`${e.id} : rangée absente`);
    if (e.romanisation !== null && !/^[a-z]+$/.test(e.romanisation)) ch.push(`${e.id} : romanisation invalide`);
    if (e.romanisation === null && !['petit', 'allongement'].includes(e.type)) ch.push(`${e.id} : romanisation absente`);
    if (!Array.isArray(e.variantes) || e.variantes.some((v) => !/^[a-z]+$/.test(v))) ch.push(`${e.id} : variantes invalides`);
    if (!e.droits) ch.push(`${e.id} : droits absents`);
  }
  if (doc.niveau !== null) ch.push('le fichier attribue un niveau');
  if (doc.statutNiveau?.valeur !== 'hors-niveau' || doc.statutNiveau?.registre !== true) ch.push('statutNiveau du fichier : `hors-niveau` inscrit au registre attendu (D2)');
  if (!STATUSES.includes('hors-niveau')) ch.push('`hors-niveau` absent de STATUSES (statut-niveau.js)');
  res('champs-et-niveau', ch, 'aucun niveau N5-N1 ; statut hors-niveau inscrit dans STATUSES ; romanisation, lecture française, rangée, droits présents');
  const couverts = new Set((doc.points || []).flatMap((p) => p.caracteres));
  const DISCUTABLES = ['し', 'ち', 'つ', 'ふ', 'を', 'ん', 'ぢ', 'づ', 'じゃ', 'ー', 'っ'];
  const pt = [];
  for (const c of DISCUTABLES) { if (!couverts.has(c)) pt.push(`point discutable « ${c} » non documenté`); if (!couverts.has(decale(c)) && c !== 'ー') pt.push(`point discutable « ${decale(c)} » non documenté`); }
  for (const p of doc.points || []) if (!p.sujet || !p.retenu || !p.note) pt.push(`${p.id} : sujet, retenu ou note manquant`);
  // Une romanisation partagée par deux entrées d'une même écriture doit être déclarée : `secondaire` sur l'une d'elles, jamais sur toutes ni sur aucune.
  for (const ecr of ['hiragana', 'katakana']) {
    const parRom = Map.groupBy(E.filter((e) => e.ecriture === ecr && e.romanisation !== null), (e) => e.romanisation);
    for (const [r, l] of parRom) if (l.length > 1 && l.filter((e) => !e.secondaire).length !== 1) pt.push(`${ecr} « ${r} » partagée par ${l.map((e) => e.caractere).join(', ')} : un seul non-secondaire attendu`);
  }
  res('points-discutables', pt, 'chaque point de romanisation discutable est documenté ; les homophones sont déclarés `secondaire`');

  // 6. Types déclarés dans le schéma (incertain AC-2 : `allongement` hors de la liste).
  const sch = [];
  if (!doc.types || typeof doc.types !== 'object') sch.push('`types` absent du fichier');
  else {
    for (const t of [...Object.keys(ATTENDU), 'allongement']) if (!(t in doc.types)) sch.push(`type « ${t} » non déclaré`);
    for (const e of E) if (!(e.type in doc.types)) sch.push(`${e.id} : type « ${e.type} » hors du schéma`);
  }
  res('types-schema', sch, 'chaque type utilisé est déclaré dans `types`, dont `allongement`');

  // 7. Incertains d'AC-2 résolus : lectures françaises de ー et de っ/ッ.
  const inc = [];
  for (const e of E) {
    if (e.type === 'allongement' && e.lectureFr !== 'allonge la voyelle précédente (durée double)') inc.push(`${e.id} : lecture de ー inattendue « ${e.lectureFr} »`);
    if (e.cle === 'xtsu' && (!/^tient la consonne suivante pendant une mora entière : きって = kit-té$/.test(e.lectureFr) || /pause/i.test(e.lectureFr))) inc.push(`${e.id} : lecture de っ/ッ inattendue « ${e.lectureFr} »`);
  }
  res('incertains-ac2', inc, 'ー : type déclaré et lecture « allonge la voyelle précédente (durée double) » ; っ/ッ : « tient la consonne suivante pendant une mora entière : きって = kit-té », sans « pause »');

  // 8. Variantes nommées par système : di, du, dya… ne sont jamais du Kunrei-shiki.
  const SYSTEMES = ['Kunrei-shiki', 'Nihon-shiki', 'saisie au clavier'];
  const va = [];
  for (const e of E) {
    const vs = e.variantes || [], sy = e.variantesSystemes || {};
    if (JSON.stringify([...vs].sort()) !== JSON.stringify(Object.keys(sy).sort())) va.push(`${e.id} : variantes et variantesSystemes différentes`);
    for (const v of vs) {
      const l = sy[v];
      if (!Array.isArray(l) || !l.length || l.some((s) => !SYSTEMES.includes(s))) va.push(`${e.id} : « ${v} » sans système valide`);
      if (/^d[iuy]/.test(v) && (l || []).includes('Kunrei-shiki')) va.push(`${e.id} : « ${v} » donné pour du Kunrei-shiki (Nihon-shiki et saisie au clavier seulement)`);
      if (v === e.romanisation) va.push(`${e.id} : variante « ${v} » identique à la romanisation retenue`);
    }
  }
  res('variantes-systemes', va, 'chaque variante est rattachée à Kunrei-shiki, Nihon-shiki ou saisie au clavier ; di, du, dya… jamais Kunrei-shiki');

  // 9. Ordre et groupes d'apprentissage [Hyp] : séquences de 5 signes au plus, dakuten après le signe de base, katakana après leur paire.
  const P = doc.parcours, or = [], pc = E.filter((e) => e.parcours === true), hp = E.filter((e) => e.parcours !== true);
  if (!P || P.hypothese !== true || P.maxParGroupe !== 5 || !/\[Hyp\]/.test(P.note || '')) or.push('parcours absent, non marqué [Hyp] ou maxParGroupe ≠ 5');
  const attenduHors = ['ぢゃ', 'ぢゅ', 'ぢょ', 'ゎ'].flatMap((c) => [c, decale(c)]).sort().join('');
  if (hp.map((e) => e.caractere).sort().join('') !== attenduHors) or.push(`hors parcours : « ${hp.map((e) => e.caractere).sort().join('')} » au lieu de « ${attenduHors} »`);
  for (const e of hp) if (e.ordre !== null || e.groupe !== null || !e.raisonHorsParcours) or.push(`${e.id} : hors parcours mais ordre, groupe ou raison incohérents`);
  const ordres = pc.map((e) => e.ordre);
  if (ordres.some((o) => !Number.isInteger(o)) || [...ordres].sort((a, b) => a - b).some((o, i) => o !== i + 1)) or.push('`ordre` : entiers distincts 1..N attendus pour les signes du parcours');
  const grp = new Map((P?.groupes || []).map((g) => [g.id, g]));
  for (const g of grp.values()) {
    const membres = pc.filter((e) => e.groupe === g.id).sort((a, b) => a.ordre - b.ordre);
    if (membres.length < 1 || membres.length > 5) or.push(`${g.id} : ${membres.length} signes (1 à 5 attendus)`);
    if (JSON.stringify(membres.map((e) => e.id)) !== JSON.stringify(g.signes)) or.push(`${g.id} : liste des signes différente des entrées`);
    if (membres.some((e, i) => i && e.ordre !== membres[i - 1].ordre + 1)) or.push(`${g.id} : ordre non consécutif`);
    if (new Set(membres.map((e) => e.ecriture)).size > 1) or.push(`${g.id} : deux écritures dans une séquence`);
    // confusables : jamais deux signes proches dans la même séquence
    const cs = membres.map((e) => e.caractere);
    for (const lst of [...CONFUSABLES.hiragana, ...CONFUSABLES.katakana]) { const c = cs.filter((x) => [...lst].includes(x)); if (c.length > 1) or.push(`${g.id} : signes confondables ensemble (${c.join(', ')})`); }
  }
  for (const e of pc) if (!grp.has(e.groupe)) or.push(`${e.id} : groupe « ${e.groupe} » inconnu`);
  const etOrd = (P?.etapes || []).flatMap((s) => s.groupes.map((g) => [s.id, g]));
  if (JSON.stringify(etOrd.map(([, g]) => g)) !== JSON.stringify([...grp.keys()])) or.push('les étapes ne listent pas les groupes dans l’ordre');
  for (const g of grp.values()) if (etOrd.find(([, x]) => x === g.id)?.[0] !== g.etape) or.push(`${g.id} : étape incohérente`);
  const parId2 = new Map(E.map((e) => [e.id, e]));
  for (const k of pc.filter((e) => e.ecriture === 'katakana' && e.paire)) { const h = parId2.get(k.paire); if (!h || h.parcours !== true || h.ordre >= k.ordre) or.push(`${k.id} : katakana présenté avant ou sans sa paire hiragana`); }
  for (const e of pc.filter((x) => x.type === 'dakuten' || x.type === 'handakuten')) { const b = parId2.get(e.transformeDe); if (!b || b.ecriture !== e.ecriture || b.parcours !== true || b.ordre >= e.ordre) or.push(`${e.id} : dakuten ou handakuten avant son signe de base`); }
  for (const e of E) if (e.type !== 'dakuten' && e.type !== 'handakuten' && 'transformeDe' in e) or.push(`${e.id} : transformeDe sur un signe qui n’est ni dakuten ni handakuten`);
  const enHira = (e) => (e.ecriture === 'hiragana' ? e.caractere : String.fromCodePoint(e.caractere.codePointAt(0) - 0x60));
  for (const ecr of ['hiragana', 'katakana']) {
    const de = (t) => pc.filter((e) => e.ecriture === ecr && e.type === t).map((e) => e.ordre), mx = (l) => Math.max(...l), mn = (l) => Math.min(...l);
    const goj = pc.filter((e) => e.ecriture === ecr && e.type === 'gojuon');
    const voy = goj.filter((e) => 'あいうえお'.includes(enHira(e))).map((e) => e.ordre), reste = goj.filter((e) => !'あいうえお'.includes(enHira(e))).map((e) => e.ordre);
    const ya = pc.filter((e) => e.ecriture === ecr && e.type === 'petit' && 'ゃゅょ'.includes(enHira(e))).map((e) => e.ordre);
    const tsu = pc.filter((e) => e.cle === 'xtsu' && e.ecriture === ecr).map((e) => e.ordre);
    const suites = [['voyelles', voy], ['rangées', reste], ['dakuten', de('dakuten')], ['handakuten', de('handakuten')], ['petit ya yu yo', ya], ['yōon', de('yoon')], ['っ', tsu]];
    for (let i = 1; i < suites.length; i++) if (!(mx(suites[i - 1][1]) < mn(suites[i][1]))) or.push(`${ecr} : « ${suites[i - 1][0]} » doit précéder « ${suites[i][0]} »`);
  }
  const choon = pc.find((e) => e.type === 'allongement'), tsuK = pc.find((e) => e.cle === 'xtsu' && e.ecriture === 'katakana');
  if (!choon || !tsuK || choon.ordre <= tsuK.ordre) or.push('ー doit suivre ッ dans le parcours');
  const katMin = Math.min(...pc.filter((e) => e.ecriture === 'katakana').map((e) => e.ordre)), hirMax = Math.max(...pc.filter((e) => e.ecriture === 'hiragana').map((e) => e.ordre));
  if (!(katMin > hirMax)) or.push('les katakana viennent après l’ensemble du parcours hiragana');
  res('parcours-ordre-groupes', or, '[Hyp] `ordre` 1..N, groupes de 5 signes au plus, confondables séparés, dakuten après leur base, katakana après leur paire, hors parcours déclarés');

  const effectifs = { total: E.length, hiragana: hira.length, katakana: kata.length, parType: Object.fromEntries(Object.keys(ATTENDU).map((t) => [t, hira.filter((e) => e.type === t).length])), points: (doc.points || []).length };
  return { ok: Object.values(controles).every((c) => c.ok), controles, effectifs };
}
const id_coherent = (e) => e.id === `niv0:${e.ecriture === 'hiragana' ? 'hira' : 'kata'}:${e.cle}`;

/** Mesures de banque d'items sur les deux sens et les deux écritures (graine fixe), rapportées sans seuil de décision. */
export function mesurerBanque(doc, graine = 'niv0-ac0-1') {
  const out = {};
  for (const sens of ['lecture', 'kana']) {
    const items = banqueKana(doc, sens, { graine, n: 4 });
    const r = controlerBanque(items, { n: 4 });
    out[sens] = { effectif: r.effectif, ok: r.ok, positions: r.positions, echecs: r.echecs };
  }
  return out;
}

const NORM = { ā: 'a', ī: 'i', ū: 'u', ē: 'e', ō: 'o' };
const sansLongueur = (r) => [...r].map((c) => NORM[c] || c).join('').replace(/ii/g, 'i').replace(/([bcdfghjkmnprstwyz])\1/g, '$1').replace(/tch/g, 'ch');
/**
 * Autres graphies romanisées du MÊME kana : voyelle doublée (ā = aa, ū = uu, ē = ee, ō = oo) et « ou » (saisie au clavier)
 * seulement quand le kana d'origine écrit ō par o + う (とうり, おう). ī n'a pas d'autre graphie (ii est déjà la forme des い + い ; ビイル = biiru
 * est un autre kana). Les homophones kana (とうり pour とおり) relèvent de `kanaEquivalents`, jamais d'ici.
 */
export function graphiesEquivalentes(r, kana = '') {
  let sortie = [r];
  const cs = [...String(kana)], ou = cs.some((c, i) => i && c === 'う' && 'おこそとのほもよろをごぞどぼぽ'.includes(cs[i - 1])) ? ['oo', 'ou'] : ['oo'];
  for (const [m, vs] of Object.entries({ ā: ['aa'], ū: ['uu'], ē: ['ee'], ō: ou })) sortie = sortie.flatMap((s) => (s.includes(m) ? vs.map((v) => s.replaceAll(m, v)) : [s]));
  return sortie.filter((s) => s !== r);
}
/** Autres graphies kana d'un même mot : un ō s'écrit お ou う après une syllabe en o (とおり = とうり). */
export function kanaEquivalents(k) {
  const O = 'おこそとのほもよろをごぞどぼぽょ', cs = [...k], s = new Set();
  for (let i = 1; i < cs.length; i++) if (O.includes(cs[i - 1]) && (cs[i] === 'お' || cs[i] === 'う')) s.add([...cs.slice(0, i), cs[i] === 'お' ? 'う' : 'お', ...cs.slice(i + 1)].join(''));
  return [...s];
}
/**
 * Convertisseur indépendant kana → Hepburn modifiée (macron) pour les mots d'exemple : écrit ici, hors du fichier de données.
 * Voyelle doublée → macron SAUF i + i (reste « ii »). `frontieres` : indices (dans `mot`) où commence un nouveau morphème ;
 * à cet indice les voyelles restent séparées (おもう omou). Limite connue : sans cette information (aucun mot du lot n'en
 * porte), おう est converti en ō ; aucun mot d'exemple du lot n'est concerné.
 */
export function kanaVersHepburn(mot, table, { frontieres = [] } = {}) {
  const hira = [...mot].map((c) => (c >= '゠' && c <= 'ヿ' && c !== 'ー' ? String.fromCodePoint(c.codePointAt(0) - 0x60) : c));
  let out = '', sokuon = false, dernier = '';
  for (let i = 0; i < hira.length; i++) {
    const c = hira[i], coupe = frontieres.includes(i), voy = (x) => x === 'あ' ? 'a' : x === 'い' ? 'i' : x === 'う' ? 'u' : x === 'え' ? 'e' : x === 'お' ? 'o' : null;
    if (c === 'っ') { sokuon = true; continue; }
    if (c === 'ー') { const m = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' }[dernier]; if (!m) return null; out = out.slice(0, -1) + m; dernier = ''; continue; }
    const v = voy(c);
    if (v && dernier && !coupe && ((dernier === v && 'aueo'.includes(v)) || (dernier === 'o' && v === 'u'))) {
      const m = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' }[dernier]; out = out.slice(0, -1) + m; dernier = ''; continue;
    }
    let r = 'ゃゅょ'.includes(hira[i + 1] || ' ') ? table.get(c + hira[++i]) : table.get(c); if (r === undefined) return null;
    if (sokuon) { r = (r.startsWith('ch') ? 't' : r[0]) + r; sokuon = false; }
    out += r; dernier = c === 'ん' ? '' : r.at(-1);
  }
  return sokuon ? null : out;
}

/**
 * Contrôle AC-0 des mots d'exemple (paires minimales sur っ, ー et voyelles longues).
 * @param {{paires: object[]}} mots contenu de mots-longueurs.json
 * @param {{entrees: object[], parcours: object}} doc contenu de kana.json
 * @param {ReadonlySet<string>} bloques
 */
export function controlerMots(mots, doc, bloques) {
  const controles = {}, res = (nom, ecarts, detail) => { controles[nom] = { ok: ecarts.length === 0, detail, ecarts }; };
  const paires = mots.paires || [], tous = paires.flatMap((p) => (p.mots || []).map((m) => ({ ...m, p })));
  const st = [];
  if (paires.length < 10 || paires.length > 20) st.push(`${paires.length} paires (10 à 20 attendues)`);
  if (mots.statutNiveau?.valeur !== 'hors-niveau' || mots.niveau !== null || mots.origine !== 'nouveau') st.push('fichier : origine « nouveau », niveau nul et statut hors-niveau attendus');
  const etapes = new Map((doc.parcours?.etapes || []).map((e, i) => [e.id, i]));
  const THEMES = ['sokuon', 'voyelle-longue'];
  for (const p of paires) {
    if (!/^niv0:paire:[a-z0-9-]+$/.test(p.id)) st.push(`${p.id} : forme d’identifiant invalide`);
    if (p.origine !== 'nouveau' || p.niveau !== null || p.statutNiveau !== 'hors-niveau') st.push(`${p.id} : origine nouveau, niveau nul, statut hors-niveau attendus`);
    if (p.relecture !== 'à relire (AC-2)') st.push(`${p.id} : mention « à relire (AC-2) » absente`);
    if (!THEMES.includes(p.theme)) st.push(`${p.id} : thème inconnu`);
    if (!etapes.has(p.etape)) st.push(`${p.id} : étape inconnue « ${p.etape} »`);
    if ((p.mots || []).length !== 2) st.push(`${p.id} : deux mots exactement attendus`);
  }
  const ids = tous.map((m) => m.id);
  for (const id of ids) { if (!/^niv0:mot:[a-z]+$/.test(id)) st.push(`${id} : forme d’identifiant invalide`); if (bloques.has(id)) st.push(`${id} : identifiant bloqué`); }
  if (new Set([...ids, ...paires.map((p) => p.id)]).size !== ids.length + paires.length) st.push('identifiants en double');
  if (new Set(tous.map((m) => m.kana)).size !== tous.length) st.push('deux mots de même écriture kana');
  for (const m of tous) if (typeof m.sens !== 'string' || !m.sens.trim()) st.push(`${m.id} : sens absent`);
  res('paires-structure', st, '10 à 20 paires ; origine « nouveau », niveau nul, hors-niveau, « à relire (AC-2) » ; identifiants uniques et non bloqués');

  const pm = [];
  for (const p of paires) {
    const [a, b] = p.mots || []; if (!a || !b) continue;
    if (a.romanisation === b.romanisation) pm.push(`${p.id} : romanisations identiques`);
    if (sansLongueur(a.romanisation) !== sansLongueur(b.romanisation)) pm.push(`${p.id} : ne diffère pas seulement par la longueur ou la tenue (${a.romanisation} / ${b.romanisation})`);
    if (a.kana === b.kana) pm.push(`${p.id} : kana identiques`);
    const aRom = (r) => /[āīūēō]|ii/.test(r) || /([bcdfghjkmnprstwyz])\1/.test(r);
    if (aRom(a.romanisation) === aRom(b.romanisation)) pm.push(`${p.id} : un seul des deux mots doit porter la longueur ou la tenue`);
    if (p.theme === 'sokuon' && [a, b].filter((m) => /[っッ]/.test(m.kana)).length !== 1) pm.push(`${p.id} : un seul mot doit contenir っ ou ッ`);
    if (p.theme === 'voyelle-longue' && [a, b].filter((m) => /[āīūēō]|ii/.test(m.romanisation)).length !== 1) pm.push(`${p.id} : un seul mot doit porter un macron ou ii`);
  }
  res('paires-minimales', pm, 'chaque paire ne diffère que par la longueur d’une voyelle ou la tenue d’une consonne, un seul mot portant la marque');

  const table = new Map(doc.entrees.filter((e) => e.romanisation).map((e) => [e.caractere, e.romanisation]));
  const hep = [];
  for (const m of tous) {
    if (m.romanisation !== m.romanisation.normalize('NFC') || !/^[a-zāīūēō’]+$/.test(m.romanisation)) hep.push(`${m.id} : romanisation invalide « ${m.romanisation} »`);
    if (/aa|uu|ee|oo|ou/.test(m.romanisation)) hep.push(`${m.id} : voyelle longue non écrite au macron (« ${m.romanisation} »)`);
    if (m.romanisation.includes('ī') && !m.kana.includes('ー')) hep.push(`${m.id} : ī n’est admis que pour ー (« ${m.romanisation} » ; い + い s’écrit ii)`);
    const calc = kanaVersHepburn(m.kana, table);
    if (calc !== m.romanisation) hep.push(`${m.id} : ${m.kana} se romanise « ${calc} », non « ${m.romanisation} »`);
    if (JSON.stringify([...m.equivalentes].sort()) !== JSON.stringify(graphiesEquivalentes(m.romanisation, m.kana).sort())) hep.push(`${m.id} : autres graphies de la clé incomplètes ou en trop`);
    // Aucun distracteur kana n'est un homophone de la clé (え+い se dit ē comme ええ, o+う comme お+お) : toute forme correcte est la clé ou absente.
    const prononce = (k) => k.replace(/([えけせてねへめれげぜでべぺ])い/g, '$1え').replace(/([おこそとのほもよろごぞどぼぽ])う/g, '$1お');
    for (const d of m.distracteursKana) if (d !== m.kana && prononce(d) === prononce(m.kana)) hep.push(`${m.id} : distracteur kana « ${d} » homophone de la clé ${m.kana}`);
    for (const d of m.distracteursLecture) if (d.includes('ī') && ![m.kana, ...m.distracteursKana, ...m.p.mots.map((x) => x.kana)].some((k) => k.includes('ー'))) hep.push(`${m.id} : distracteur de lecture « ${d} » : ī sans kana en ー (い + い s’écrit ii)`);
    if (JSON.stringify([...m.kanaEquivalents].sort()) !== JSON.stringify(kanaEquivalents(m.kana).sort())) hep.push(`${m.id} : autres graphies kana de la clé incomplètes ou en trop`);
  }
  res('romanisation-hepburn', hep, 'romanisation Hepburn à macron recalculée indépendamment depuis le kana ; autres graphies romanisées du même kana (aa, uu, ee, oo ; ou seulement pour おう) déclarées ; ī seulement pour ー ; ii accepté');

  const dernierOrdre = new Map();     // étape → plus grand `ordre` introduit jusqu'à elle comprise
  let cumul = 0; for (const s of doc.parcours?.etapes || []) { for (const g of s.groupes) for (const e of doc.entrees.filter((x) => x.groupe === g)) cumul = Math.max(cumul, e.ordre); dernierOrdre.set(s.id, cumul); }
  const intro = [];
  const ordreDe = new Map(doc.entrees.filter((e) => e.parcours).map((e) => [e.caractere, e.ordre]));
  for (const m of tous) for (const c of m.kana) {
    const o = ordreDe.get(c);
    if (o === undefined) intro.push(`${m.id} : « ${c} » absent du parcours`);
    else if (o > (dernierOrdre.get(m.p.etape) ?? -1)) intro.push(`${m.id} : « ${c} » pas encore introduit à l’étape ${m.p.etape}`);
  }
  res('mots-introduits', intro, 'chaque kana d’un mot d’exemple est déjà introduit à l’étape de sa paire');
  return { ok: Object.values(controles).every((c) => c.ok), controles, effectifs: { paires: paires.length, mots: tous.length } };
}

/** Mesures de banque des mots (graine fixe) : contrôle §5.7 et gardes propres aux mots (clé unique, graphies équivalentes absentes, paire minimale présente). */
export function mesurerBanqueMots(mots, graine = 'niv0-mots-1') {
  const out = {};
  const parCible = new Map(mots.paires.flatMap((p) => p.mots.map((m, i) => [m.id, { m, partenaire: p.mots[1 - i] }])));
  for (const sens of ['lecture', 'kana']) {
    const items = banqueMots(mots, sens, { graine, n: 4 });
    const r = controlerBanque(items, { n: 4 });
    const echecs = [...r.echecs];
    for (const it of items) {
      const { m, partenaire } = parCible.get(it.extra.cible);
      const autres = sens === 'lecture' ? m.equivalentes : m.kanaEquivalents;
      if (it.options.filter((o) => o === it.reponse).length !== 1) echecs.push({ id: it.id, motif: 'clé non unique' });
      for (const o of it.options) if (o !== it.reponse && autres.includes(o)) echecs.push({ id: it.id, motif: `autre graphie correcte de la clé parmi les options : ${o}` });
      if (!it.options.includes(sens === 'lecture' ? partenaire.romanisation : partenaire.kana)) echecs.push({ id: it.id, motif: 'paire minimale absente des options' });
      if (it.statut !== 'hors-niveau' || it.niveau !== null) echecs.push({ id: it.id, motif: 'item non hors-niveau' });
    }
    out[sens] = { effectif: r.effectif, ok: echecs.length === 0, positions: r.positions, echecs };
  }
  return out;
}

/* Exécution en ligne de commande. */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const racine = new URL('../../donnees/', import.meta.url);
  const sortie = process.argv[2] || fileURLToPath(new URL('controles/AC0-NIV0.json', racine));
  const brut = await readFile(new URL('niv0/kana.json', racine), 'utf8');
  const brutMots = await readFile(new URL('niv0/mots-longueurs.json', racine), 'utf8');
  const doc = JSON.parse(brut), mots = JSON.parse(brutMots);
  const bloques = await chargerBloques(await readFile(new URL('identifiants-bloques-1890.tsv', racine), 'utf8'));
  const r = controlerKana(doc, bloques), rm = controlerMots(mots, doc, bloques);
  const sha = (s) => createHash('sha256').update(s).digest('hex');
  const rapport = {
    module: 'NIV-0', nature: 'contrôle automatique AC-0 ; ni relecture (AC-2, AC-3) ni certification', fichier: 'v2/donnees/niv0/kana.json',
    // Empreintes des FICHIERS de données (octets du fichier), jamais celle de la sortie de cet outil.
    sha256: sha(brut), empreintes: { 'v2/donnees/niv0/kana.json': sha(brut), 'v2/donnees/niv0/mots-longueurs.json': sha(brutMots) },
    ok: r.ok && rm.ok, controles: r.controles, effectifs: r.effectifs, banque: mesurerBanque(doc),
    mots: { fichier: 'v2/donnees/niv0/mots-longueurs.json', sha256DonneesMots: sha(brutMots), ok: rm.ok, controles: rm.controles, effectifs: rm.effectifs, banque: mesurerBanqueMots(mots) },
  };
  const texte = JSON.stringify(rapport, null, 1) + '\n';
  await writeFile(sortie, texte);
  const banqueOk = Object.values(rapport.banque).every((b) => b.ok) && Object.values(rapport.mots.banque).every((b) => b.ok);
  const tous = { ...r.controles, ...rm.controles };
  console.log(`NIV-0 : ${r.effectifs.total} entrées, ${rm.effectifs.paires} paires ; contrôles ${Object.values(tous).filter((c) => c.ok).length}/${Object.keys(tous).length} ; banque ${banqueOk ? 'conforme aux mesures' : 'écarts'}`);
  console.log(`  sha256 de kana.json (fichier) : ${rapport.sha256}`);
  console.log(`  sha256 de mots-longueurs.json (fichier) : ${rapport.mots.sha256DonneesMots}`);
  console.log(`  sha256 de la sortie de l'outil (${sortie}) : ${sha(texte)}`);
  for (const [n, c] of Object.entries(tous)) if (!c.ok) console.log(`  ${n} : ${c.ecarts.slice(0, 5).join(' | ')}`);
  process.exitCode = rapport.ok && banqueOk ? 0 : 1;
}

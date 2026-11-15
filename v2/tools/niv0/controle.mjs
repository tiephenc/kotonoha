// KOTONOHA 2.0 · contrôle AC-0 AUTOMATIQUE du module NIV-0 (kana). Ce n'est ni une relecture (AC-2, AC-3) ni une certification.
//   node v2/tools/niv0/controle.mjs [sortie.json]     (défaut : v2/donnees/controles/AC0-NIV0.json)
// Les tables attendues ci-dessous sont écrites ICI, indépendamment du générateur du fichier : l'exhaustivité se mesure contre elles.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chargerBloques, verifierCollisions } from '../../src/core/bloques.js';
import { banqueKana } from '../../src/core/niv0-items.js';
import { controlerBanque } from '../../src/core/banque-items.js';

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
  res('champs-et-niveau', ch, 'aucun niveau N5-N1 ; statut hors-niveau ; romanisation, lecture française, rangée, droits présents');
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

/* Exécution en ligne de commande. */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const racine = new URL('../../donnees/', import.meta.url);
  const sortie = process.argv[2] || fileURLToPath(new URL('controles/AC0-NIV0.json', racine));
  const brut = await readFile(new URL('niv0/kana.json', racine), 'utf8');
  const doc = JSON.parse(brut);
  const bloques = await chargerBloques(await readFile(new URL('identifiants-bloques-1890.tsv', racine), 'utf8'));
  const r = controlerKana(doc, bloques);
  const rapport = {
    module: 'NIV-0', nature: 'contrôle automatique AC-0 ; ni relecture (AC-2, AC-3) ni certification', fichier: 'v2/donnees/niv0/kana.json',
    sha256: createHash('sha256').update(brut).digest('hex'), ...r, banque: mesurerBanque(doc),
  };
  const texte = JSON.stringify(rapport, null, 1) + '\n';
  await writeFile(sortie, texte);
  const banqueOk = Object.values(rapport.banque).every((b) => b.ok);
  console.log(`NIV-0 : ${r.effectifs.total} entrées ; contrôles ${Object.values(r.controles).filter((c) => c.ok).length}/${Object.keys(r.controles).length} ; banque ${banqueOk ? 'conforme aux mesures' : 'écarts'} ; sha256 ${createHash('sha256').update(texte).digest('hex')}`);
  for (const [n, c] of Object.entries(r.controles)) if (!c.ok) console.log(`  ${n} : ${c.ecarts.slice(0, 5).join(' | ')}`);
  process.exitCode = r.ok && banqueOk ? 0 : 1;
}

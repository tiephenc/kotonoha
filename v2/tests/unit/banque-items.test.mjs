// PH-6 : moteur de banque d'items. Les banques ci-dessous sont des FIXTURES DE TEST générées en mémoire (textes factices
// `T123-a`) : ce n'est pas du contenu pédagogique et rien n'en sort du test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerBloques } from '../../src/core/bloques.js';
import { rng } from '../../src/core/melange.js';
import {
  FORMAT, VERSION_FORMAT, SECTIONS, validerBanque, assemblerEpreuve, rapportBanque, positionsCle, SEUIL_KHI2,
} from '../../src/core/banque-items.js';

// Le manifeste est en LF dans l'index git ; un checkout Windows (autocrlf) le convertit en CRLF et en change l'empreinte.
const TSV = readFileSync(new URL('../../donnees/identifiants-bloques-1890.tsv', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const bloques = await chargerBloques(TSV);
const UN_BLOQUE = [...bloques][0];

/** Item valide de test ; `i` détermine l'identifiant et le texte ; la clé est à l'index `cle` (0 par défaut, comme le corpus V1). */
const item = (i, o = {}) => ({
  version: VERSION_FORMAT, id: `TEST-${String(i).padStart(5, '0')}`, niveau: 'N5', statut: 'verifie', section: SECTIONS[i % 4], type: 'qcm',
  consigne: `Consigne factice ${i}`, options: ['a', 'b', 'c', 'd'].map((x) => `T${i}-${x}`), reponse: 0,
  provenance: { source: 'fixture-de-test' }, licence: 'proprietaire_kotonoha', relecture: 'relue', inedit: true, incertain: false,
  ...(SECTIONS[i % 4] === '聴解' ? { audio: 'audio-factice' } : {}), ...o,
});
const banque = (items, extra = {}) => ({ format: FORMAT, version: VERSION_FORMAT, items, ...extra });
const gros = (n) => banque(Array.from({ length: n }, (_, i) => item(i)));
const codes = (b) => validerBanque(b, { bloques }).erreurs.map((e) => e.code);

// ---------- validateur ----------
test('banque valide : aucune erreur', () => {
  assert.deepEqual(validerBanque(gros(40), { bloques }), { ok: true, erreurs: [] });
});

test('chaque violation de champ est détectée avec son code', () => {
  const cas = {
    'champ-inconnu': { surplus: 1 }, version: { version: 2 }, id: { id: 'a b' }, statut: { statut: 'valide-par-un-humain' },
    niveau: { niveau: 'N6' }, section: { section: 'écoute' }, type: { type: 'libre' }, consigne: { consigne: '  ' },
    options: { options: ['a'] }, 'options-doublons': { options: ['x', 'y', ' X ', 'z'] }, cle: { reponse: 4 },
    provenance: { provenance: { source: '' } }, licence: { licence: 'inconnue' }, relecture: { relecture: 'validee-par-humain' },
    inedit: { inedit: 'oui' }, incertain: { incertain: undefined }, synthetique: { synthetique: 'oui' },
  };
  for (const [code, over] of Object.entries(cas)) {
    assert.ok(codes(banque([item(1, over)])).includes(code), code);
  }
  assert.ok(codes(banque([item(3, { audio: undefined })])).includes('audio'));           // 聴解 sans audio
  for (const rep of [1.5, -1, '0', null, [0], [0, 1]]) assert.ok(codes(banque([item(1, { reponse: rep })])).includes('cle'), String(rep));
  assert.ok(codes(banque([item(1, { provenance: undefined })])).includes('provenance'));
  assert.ok(codes(banque([item(1, { niveau: null })])).includes('niveau'));              // niveau nul sans non-disponible
  assert.deepEqual(codes(banque([item(1, { statut: 'non-disponible', niveau: null })])), []);
  assert.ok(codes(banque([item(1, { statut: 'non-disponible' })])).includes('niveau'));
});

test('« validé par un humain » n’existe pas comme statut de niveau ; les cinq statuts connus sont acceptés', () => {
  for (const s of ['valide-humain', 'valide', 'humain', 'certifie', 'official']) assert.ok(codes(banque([item(1, { statut: s })])).includes('statut'), s);
  for (const s of ['verifie', 'estime-un-repere', 'estime-v1', 'estime-editorial-nouveau']) assert.deepEqual(codes(banque([item(1, { statut: s })])), [], s);
});

test('identifiant bloqué : refusé (casse comprise) ; ensemble des bloqués obligatoire (fail-closed)', () => {
  assert.ok(codes(banque([item(1, { id: UN_BLOQUE })])).includes('id-bloque'));
  assert.ok(codes(banque([item(1, { id: UN_BLOQUE.toLowerCase() })])).includes('id-bloque'));
  assert.ok(codes(banque([item(1, { id: 'TRY-N3-YATTE-G050-A-Q04' })])).includes('id-bloque'));
  assert.throws(() => validerBanque(gros(3)), /bloqués/);
  assert.throws(() => validerBanque(gros(3), { bloques: new Set() }), /bloqués/);
  assert.throws(() => validerBanque(gros(3), { bloques: [...bloques] }), /bloqués/);
});

test('les 1 890 bloqués sont tous refusés', () => {
  const items = [...bloques].map((id, i) => item(i, { id }));
  assert.equal(items.length, 1890);
  assert.equal(validerBanque(banque(items), { bloques }).erreurs.filter((e) => e.code === 'id-bloque').length, 1890);
});

test('unicité des identifiants (insensible à la casse) ; clé unique et options distinctes', () => {
  assert.ok(codes(banque([item(1), item(1)])).includes('id-doublon'));
  assert.ok(codes(banque([item(1), item(2, { id: 'test-00001' })])).includes('id-doublon'));
  assert.ok(codes(banque([item(1, { options: ['a', 'a', 'b', 'c'] })])).includes('options-doublons'));
});

test('banque : format, version, items ; entrées non objets', () => {
  assert.ok(codes({ format: 'x', version: 1, items: [] }).includes('format'));
  assert.ok(codes({ format: FORMAT, version: 9, items: [] }).includes('version'));
  assert.ok(codes({ format: FORMAT, version: 1 }).includes('items'));
  assert.ok(codes(banque([null])).includes('item-invalide'));
  assert.ok(codes(banque([[]])).includes('item-invalide'));
  assert.equal(validerBanque(null, { bloques }).ok, false);
});

test('cohérence du marquage synthétique ; un item synthétique n’est jamais « vérifié »', () => {
  assert.deepEqual(codes(banque([item(1, { statut: 'estime-v1', synthetique: true })], { synthetique: true })), []);
  assert.ok(codes(banque([item(1, { statut: 'estime-v1' })], { synthetique: true })).includes('synthetique-incoherent'));
  assert.ok(codes(banque([item(1, { statut: 'estime-v1', synthetique: true })])).includes('synthetique-incoherent'));
  assert.ok(codes(banque([item(1, { synthetique: true })], { synthetique: true })).includes('synthetique-verifie'));
});

test('le validateur ne modifie pas la banque', () => {
  const b = gros(20), avant = JSON.stringify(b);
  validerBanque(b, { bloques });
  assert.equal(JSON.stringify(b), avant);
});

// ---------- assemblage ----------
const QUOTAS = { 文字語彙: 5, 文法: 5, 読解: 5, 聴解: 5 };

test('assemblage : déterministe par graine, indépendant de l’ordre de la banque, sensible à la graine', () => {
  const b = gros(400), inv = banque([...b.items].reverse());
  const a1 = assemblerEpreuve(b, { quotas: QUOTAS, graine: 's1', bloques });
  assert.deepEqual(a1, assemblerEpreuve(b, { quotas: QUOTAS, graine: 's1', bloques }));
  assert.deepEqual(a1, assemblerEpreuve(inv, { quotas: QUOTAS, graine: 's1', bloques }));
  assert.notDeepEqual(a1.aExposer, assemblerEpreuve(b, { quotas: QUOTAS, graine: 's2', bloques }).aExposer);
});

test('assemblage : quotas par section respectés, sections correctes, pas de doublon, entrée non modifiée', () => {
  const b = gros(400), avant = JSON.stringify(b);
  const r = assemblerEpreuve(b, { quotas: { 文字語彙: 7, 文法: 3, 聴解: 0 }, graine: 'q', bloques });
  assert.equal(JSON.stringify(b), avant);
  assert.equal(r.items.length, 10);
  assert.equal(r.items.filter((i) => i.section === '文字語彙').length, 7);
  assert.equal(r.items.filter((i) => i.section === '文法').length, 3);
  assert.equal(new Set(r.items.map((i) => i.id)).size, 10);
  assert.ok(r.complet);
  assert.throws(() => assemblerEpreuve(b, { quotas: { inconnue: 1 }, graine: 'q', bloques }), /section inconnue/);
  assert.throws(() => assemblerEpreuve(b, { quotas: { 文法: -1 }, graine: 'q', bloques }), /quota/);
  assert.throws(() => assemblerEpreuve(b, { quotas: QUOTAS, graine: '', bloques }), /graine/);
  assert.throws(() => assemblerEpreuve(b, { quotas: QUOTAS, graine: 'x' }), /bloqués/);
});

test('assemblage : banque invalide ou identifiant bloqué = exception, aucune épreuve', () => {
  assert.throws(() => assemblerEpreuve(banque([item(1, { id: UN_BLOQUE })]), { quotas: { 文法: 1 }, graine: 'x', bloques }), /invalide/);
});

test('inédit : les items exposés ne sont jamais servis, l’épreuve reste incomplète plutôt que de les réutiliser', () => {
  const b = banque(Array.from({ length: 12 }, (_, i) => item(i * 4 + 1)));            // 12 items 文法
  const exposes = b.items.slice(0, 8).map((i) => i.id.toLowerCase());                 // casse différente : toujours exclus
  const r = assemblerEpreuve(b, { quotas: { 文法: 8 }, graine: 'i', bloques, exposes });
  assert.equal(r.items.length, 4);
  assert.equal(r.complet, false);
  assert.match(r.rapport.parSection['文法'].motif, /incomplet/);
  assert.ok(r.items.every((i) => !exposes.includes(i.id.toLowerCase())));
  assert.equal(r.rapport.parRaison.expose, 8);
  // un item marqué inedit:false (déjà exposé) est écarté aussi
  const b2 = banque([item(1, { inedit: false }), item(5)]);
  assert.deepEqual(assemblerEpreuve(b2, { quotas: { 文法: 2 }, graine: 'i', bloques }).aExposer, ['TEST-00005']);
  // deux épreuves successives, en reportant aExposer : aucun recouvrement
  const g = gros(400);
  const e1 = assemblerEpreuve(g, { quotas: QUOTAS, graine: 'A', bloques });
  const e2 = assemblerEpreuve(g, { quotas: QUOTAS, graine: 'B', bloques, exposes: e1.aExposer });
  assert.equal(e2.aExposer.filter((id) => e1.aExposer.includes(id)).length, 0);
});

test('exclusions : incertains, droits à vérifier, autre niveau ; examen = niveau vérifié ET relu seulement', () => {
  const b = banque([item(1, { incertain: true }), item(5, { licence: 'droits_a_verifier' }), item(9, { niveau: 'N4' }), item(13, { relecture: 'non-relue' }),
    item(17, { statut: 'estime-v1' }), item(21)]);
  const e = assemblerEpreuve(b, { quotas: { 文法: 6 }, graine: 'x', bloques, mode: 'examen', niveau: 'N5' });
  assert.deepEqual(e.aExposer, ['TEST-00021']);
  assert.deepEqual(e.rapport.parRaison, { incertain: 1, 'droits-a-verifier': 1, 'autre-niveau': 1, 'non-relue': 1 });
  // entraînement : plafond de 10 % sur les estimés (selectionner), jamais outrepassé
  const t = assemblerEpreuve(banque([...Array.from({ length: 9 }, (_, i) => item(i * 4 + 1)), item(101, { statut: 'estime-v1' }), item(105, { statut: 'estime-v1' })]),
    { quotas: { 文法: 11 }, graine: 'x', bloques });
  assert.ok(t.items.filter((i) => i.statut === 'estime-v1').length <= Math.floor(0.1 * t.items.length));
});

test('mélange : options conservées, clé suit son texte, ordre stable pour une graine', () => {
  const b = gros(200), r = assemblerEpreuve(b, { quotas: QUOTAS, graine: 'm', bloques });
  const parId = new Map(b.items.map((i) => [i.id, i]));
  for (const it of r.items) {
    const o = parId.get(it.id);
    assert.deepEqual([...it.options].sort(), [...o.options].sort());
    assert.equal(it.options[it.reponse], o.options[o.reponse]);
    assert.ok(Number.isInteger(it.reponse) && it.reponse >= 0 && it.reponse < it.options.length);
  }
});

test('mélange (§5.7) : clé uniforme sur les 4 positions, khi-deux et 25 ± 5 points, pour 12 graines (clé initialement TOUJOURS en 0)', () => {
  const b = gros(6400);                                                              // 1 600 par section, clé en position 0 partout
  for (let k = 0; k < 12; k++) {
    const r = assemblerEpreuve(b, { quotas: { 文字語彙: 1500, 文法: 1500, 読解: 1500, 聴解: 1500 }, graine: `graine-${k}`, bloques });
    assert.equal(r.items.length, 6000);
    const [p] = r.rapport.positionCle;
    assert.equal(p.total, 6000);
    assert.ok(p.evaluable);
    assert.ok(p.khi2 <= SEUIL_KHI2[3], `graine-${k} : khi2 = ${p.khi2.toFixed(2)} ${p.comptes}`);
    assert.ok(p.uniforme, `graine-${k} : ${p.comptes}`);
    for (const c of p.comptes) assert.ok(Math.abs((100 * c) / 6000 - 25) <= 5);
    // chaque section aussi
    for (const s of SECTIONS) assert.ok(positionsCle(r.items.filter((i) => i.section === s))[0].uniforme, `${s} graine-${k}`);
  }
});

test('le test statistique détecte un biais : clé toujours en 0 (corpus V1 non mélangé), ou presque', () => {
  const brut = gros(2000).items;
  const [p] = positionsCle(brut);
  assert.equal(p.uniforme, false);
  assert.ok(p.khi2 > SEUIL_KHI2[3]);
  const leger = brut.map((it, i) => ({ ...it, reponse: i % 10 < 4 ? 0 : (i % 3) + 1 }));       // 40 % + en position 0
  assert.equal(positionsCle(leger)[0].uniforme, false);
  assert.equal(positionsCle(brut.slice(0, 8))[0].uniforme, null);                    // échantillon trop petit : non évaluable
});

test('mélange : avec 2, 3 et 6 options, la clé reste dans les bornes et le khi-deux utilise le bon seuil', () => {
  for (const n of [2, 3, 6]) {
    const items = Array.from({ length: 6000 }, (_, i) => item(i, { section: '文法', options: Array.from({ length: n }, (_, k) => `T${i}-${k}`) }));
    const r = assemblerEpreuve(banque(items), { quotas: { 文法: 5000 }, graine: `n${n}`, bloques });
    const [p] = r.rapport.positionCle;
    assert.equal(p.options, n); assert.equal(p.seuil, SEUIL_KHI2[n - 1]);
    assert.ok(p.uniforme, `${n} options : ${p.comptes}`);
  }
});

test('propriété : sur 60 banques pseudo-aléatoires, invariants de l’assemblage', () => {
  const r = rng('proprietes');
  for (let t = 0; t < 60; t++) {
    const n = 20 + Math.floor(r() * 120);
    const items = Array.from({ length: n }, (_, i) => item(i, {
      reponse: Math.floor(r() * 4), inedit: r() > 0.3, incertain: r() < 0.1, statut: r() < 0.7 ? 'verifie' : 'estime-v1',
      niveau: ['N5', 'N4'][Math.floor(r() * 2)], licence: r() < 0.1 ? 'droits_a_verifier' : 'libre',
    }));
    const b = banque(items), exposes = items.filter(() => r() < 0.2).map((i) => i.id);
    const quotas = Object.fromEntries(SECTIONS.map((s) => [s, Math.floor(r() * 10)]));
    for (const mode of ['entrainement', 'examen']) {
      const e = assemblerEpreuve(b, { quotas, graine: `p${t}`, bloques, exposes, mode });
      const ids = e.items.map((i) => i.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const it of e.items) {
        const o = items.find((x) => x.id === it.id);
        assert.ok(o.inedit && !o.incertain && o.licence !== 'droits_a_verifier' && !exposes.includes(o.id));
        if (mode === 'examen') assert.equal(o.statut, 'verifie');
        assert.equal(it.options[it.reponse], o.options[o.reponse]);
      }
      for (const s of SECTIONS) assert.ok(e.items.filter((i) => i.section === s).length <= quotas[s]);
      assert.deepEqual(e, assemblerEpreuve(b, { quotas, graine: `p${t}`, bloques, exposes, mode }));
    }
  }
});

// ---------- rapport ----------
test('rapport : comptes par niveau, section, statut, relecture, non relus, inédits', () => {
  const b = banque([item(1), item(2, { niveau: 'N4', relecture: 'non-relue' }), item(3, { statut: 'estime-v1', inedit: false }), item(4, { relecture: 'en-relecture' })]);
  const r = rapportBanque(b, { bloques });
  assert.equal(r.total, 4);
  assert.deepEqual(r.parNiveau, { N5: 3, N4: 1 });
  assert.deepEqual(r.parStatut, { verifie: 3, 'estime-v1': 1 });
  assert.deepEqual(r.parRelecture, { relue: 2, 'non-relue': 1, 'en-relecture': 1 });
  assert.deepEqual(r.nonRelus, ['TEST-00002', 'TEST-00004']);
  assert.equal(r.inedits, 3); assert.equal(r.exposes, 1);
  assert.equal(r.valide, true); assert.equal(r.bloquee, false);
});

test('rapport : blocage strictement au-delà de 2 % d’incertains (2/100 passe, 3/100 bloque, 1/49 bloque)', () => {
  const avec = (n, k) => banque(Array.from({ length: n }, (_, i) => item(i, { incertain: i < k })));
  const r2 = rapportBanque(avec(100, 2), { bloques });
  assert.equal(r2.bloquee, false); assert.equal(r2.tauxIncertains, 0.02);
  const r3 = rapportBanque(avec(100, 3), { bloques });
  assert.equal(r3.bloquee, true); assert.match(r3.raisons[0], /au-delà de 2 %/);
  assert.equal(rapportBanque(avec(49, 1), { bloques }).bloquee, true);               // 2,04 %
  assert.equal(rapportBanque(avec(50, 1), { bloques }).bloquee, false);              // 2,00 %
  assert.equal(rapportBanque(avec(100, 0), { bloques }).bloquee, false);
  const vide = rapportBanque(banque([]), { bloques });
  assert.equal(vide.total, 0); assert.equal(vide.tauxIncertains, 0); assert.equal(vide.bloquee, false);
});

test('rapport : une banque invalide est bloquée et ses erreurs sont rendues', () => {
  const r = rapportBanque(banque([item(1, { id: UN_BLOQUE })]), { bloques });
  assert.equal(r.valide, false); assert.equal(r.bloquee, true);
  assert.equal(r.erreurs[0].code, 'id-bloque');
  assert.throws(() => rapportBanque(gros(3)), /bloqués/);
});

// ---------- outil et données d'exemple ----------
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const OUTIL = new URL('../../tools/banque/rapport-banque.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const EXEMPLE = new URL('../../tools/banque/exemple-synthetique.json', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

test('données d’exemple : strictement synthétiques, valides, jamais « vérifiées », aucun identifiant bloqué', () => {
  const b = JSON.parse(readFileSync(EXEMPLE, 'utf8'));
  assert.equal(b.synthetique, true);
  assert.equal(b.items.length, 50);
  assert.ok(b.items.every((i) => i.synthetique === true && i.statut !== 'verifie' && /^SYNTH-/.test(i.id) && /SYNTH/.test(i.consigne)));
  assert.deepEqual(validerBanque(b, { bloques }), { ok: true, erreurs: [] });
});

test('outil : rapport de l’exemple (code 0), banque bloquée (code 1), fichier absent (code 2)', () => {
  const run = (...a) => spawnSync(process.execPath, [OUTIL, ...a], { encoding: 'utf8' });
  const ok = run(EXEMPLE);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /SYNTHÉTIQUE/); assert.match(ok.stdout, /50 item/); assert.match(ok.stdout, /Non bloquée/);
  assert.equal(JSON.parse(run(EXEMPLE, '--json').stdout).total, 50);
  const dir = mkdtempSync(join(tmpdir(), 'banque-')), f = join(dir, 'b.json');
  const b = JSON.parse(readFileSync(EXEMPLE, 'utf8')); b.items.forEach((i, k) => { i.incertain = k < 3; });
  writeFileSync(f, JSON.stringify(b));
  const bl = run(f); assert.equal(bl.status, 1); assert.match(bl.stdout, /BLOQUÉE/);
  assert.equal(run(join(dir, 'absent.json')).status, 2);
  assert.equal(run().status, 2);
});

test('les deux critères sont indépendants : khi-deux seul (biais faible, grand effectif) ; tolérance 5 points seule (petit effectif)', () => {
  const avec = (comptes) => comptes.flatMap((c, pos) => Array.from({ length: c }, () => ({ options: ['a', 'b', 'c', 'd'], reponse: pos })));
  const [fin] = positionsCle(avec([5400, 4867, 4867, 4866]));          // 27 % / 24,3 % : écart < 5 points, mais significatif
  assert.ok(fin.khi2 > SEUIL_KHI2[3]); assert.equal(fin.uniforme, false);
  const [petit] = positionsCle(avec([16, 8, 8, 8]));                   // khi-deux 4,8 sous le seuil, mais 40 % en position 0
  assert.ok(petit.khi2 < SEUIL_KHI2[3]); assert.equal(petit.uniforme, false);
  assert.equal(positionsCle(avec([10, 10, 10, 10]))[0].uniforme, true);
});

// Identifiants d'exercices bloqués : manifeste de référence des 1 890 (V200 1 888 + 2 TRY), contrôle fail-closed,
// réservation, catalogue. Distinct des 11 041 notes Anki (aucune assertion ici ne porte sur elles).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerBloques, reserverBloques, controlerCatalogue, MANIFESTE_SHA256, AJOUTS, TOTAL } from '../../src/core/bloques.js';
import { isReserved, setReserved, newId } from '../../src/core/ids.js';

const TEXTE = readFileSync(new URL('../../donnees/identifiants-bloques-1890.tsv', import.meta.url), 'utf8');

test('manifeste : 1 890 identifiants distincts, 1 888 du canon V200 et les deux ajouts TRY, empreinte figée', async () => {
  const b = await chargerBloques(TEXTE);
  assert.equal(b.size, TOTAL);
  for (const a of AJOUTS) assert.ok(b.has(a));
  assert.equal(TEXTE.split('\n').filter((l) => l.includes('\tV200\t')).length, 1888);
  assert.equal(MANIFESTE_SHA256.length, 64);
  assert.ok(Object.isFrozen(b));
});

test('manifeste altéré : refusé, jamais complété ni corrigé (suppression, doublon, renommage, ajout, en-tête)', async () => {
  const lignes = TEXTE.split('\n');
  const variantes = {
    suppression: lignes.filter((_, i) => i !== 5).join('\n'),
    doublon: [...lignes.slice(0, 6), lignes[5], ...lignes.slice(6)].join('\n'),
    renommage: TEXTE.replace(lignes[3].split('\t')[0], lignes[3].split('\t')[0] + 'X'),
    ajout: TEXTE + 'NOUVEL-EXERCICE\tV230\t' + '0'.repeat(64) + '\n',
    entete: TEXTE.replace('sha256_ligne', 'empreinte'),
  };
  for (const [nom, t] of Object.entries(variantes)) await assert.rejects(chargerBloques(t), /altéré/, nom);
});

test('réservation : un identifiant bloqué n’est jamais rendu par le générateur ni réutilisé', async () => {
  const b = await chargerBloques(TEXTE);
  try {
    reserverBloques(b);
    assert.ok(isReserved('TRY-N3-YATTE-G050-A-Q04'));
    for (const id of b) assert.ok(isReserved(id));
    for (let i = 0; i < 200; i++) assert.ok(!b.has(newId('ku', 'obj')));
  } finally { setReserved([]); }
});

test('catalogue : verrou retiré, réattribution, alias sans preuve, variante libre, graphique non conforme, absence', async () => {
  const b = await chargerBloques(TEXTE);
  const [x, y, z] = [...b];
  const ref = new Map([[x, 'h-x'], [y, 'h-y']]);
  const ecarts = controlerCatalogue([
    { id: x, publication: 'PUBLIEE', empreinte: 'h-x' },
    { id: y, publication: 'BLOQUEE', empreinte: 'autre', variante: 'libre', graphique: { conforme: false } },
    { id: z, publication: 'BLOQUEE' },
    { id: 'kc:ex:nouveau', aliasDe: x },
    { id: 'kc:ex:prouve', aliasDe: y, preuveAlias: 'rapport V231 §2' },
  ], b, ref);
  const de = (id) => ecarts.filter((e) => e.id === id).map((e) => e.motif).sort();
  assert.deepEqual(de(x), ['verrou-retire']);
  assert.deepEqual(de(y), ['graphique-non-conforme', 'reattribue', 'variante-non-attestee']);
  assert.deepEqual(de(z), []);
  assert.deepEqual(de('kc:ex:nouveau'), ['alias-non-demontre']);
  assert.deepEqual(de('kc:ex:prouve'), []);
  assert.equal(ecarts.filter((e) => e.motif === 'absent').length, TOTAL - 3, 'les identifiants absents du catalogue sont signalés');
});

test('produit actuel : aucun exercice bloqué n’est encore présent dans un catalogue V2 (déclaration historique ≠ preuve)', async () => {
  const b = await chargerBloques(TEXTE);
  const ecarts = controlerCatalogue([], b);
  assert.equal(ecarts.length, TOTAL); assert.ok(ecarts.every((e) => e.motif === 'absent'));
});

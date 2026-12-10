// HISTOIRE DU JAPON : une image libre par époque. Chaque entrée a son fichier WebP (< 150 Ko), un texte alternatif, une licence
// autorisée, un auteur et une page source sur Wikimedia Commons ; chaque image est créditée dans LICENCES-IMAGES.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { IMAGES, LICENCES_AUTORISEES } from '../../src/ui/app/espaces/histoire/images.js';
import { EPOQUES } from '../../src/ui/app/espaces/histoire/epoques.js';

const DOSSIER = new URL('../../src/ui/app/espaces/histoire/', import.meta.url);
const credits = readFileSync(new URL('LICENCES-IMAGES.md', DOSSIER), 'utf8');

test('chaque époque a une image, et il n’y a pas d’image sans époque', () => {
  assert.deepEqual(Object.keys(IMAGES).sort(), EPOQUES.map((e) => e.id).sort());
});

for (const [id, im] of Object.entries(IMAGES)) {
  test(`image « ${id} » : fichier, dimensions, texte alternatif, licence et source`, () => {
    const url = new URL(`images/${im.fichier}`, DOSSIER);
    assert.ok(existsSync(url), `fichier manquant : ${im.fichier}`);
    assert.match(im.fichier, /^[a-z]+\.webp$/);
    const octets = readFileSync(url);
    assert.ok(octets.length < 150 * 1024, `${im.fichier} pèse ${octets.length} octets`);
    assert.equal(octets.subarray(0, 4).toString('latin1'), 'RIFF');
    assert.equal(octets.subarray(8, 12).toString('latin1'), 'WEBP');
    assert.ok(Number.isInteger(im.largeur) && im.largeur > 0 && im.largeur <= 960);
    assert.ok(Number.isInteger(im.hauteur) && im.hauteur > 0);
    assert.ok(im.alt.trim().length >= 40, 'texte alternatif trop court');
    assert.ok(im.legende.trim().length > 10);
    assert.ok(im.auteur.trim().length > 1);
    assert.ok(LICENCES_AUTORISEES.includes(im.licence), `licence non autorisée : ${im.licence}`);
    const u = new URL(im.source);
    assert.equal(u.protocol, 'https:');
    assert.equal(u.hostname, 'commons.wikimedia.org');
    assert.ok(u.pathname.startsWith('/wiki/File:'));
    assert.ok(credits.includes(`images/${im.fichier}`), 'absente de LICENCES-IMAGES.md');
    assert.ok(credits.includes(im.source), 'URL source absente de LICENCES-IMAGES.md');
    for (const t of [im.alt, im.legende]) assert.doesNotMatch(t, /[“”"]|\p{L}'\p{L}/u, 'typographie (apostrophe droite ou guillemets anglais)');
  });
}

test('le poids total des images reste raisonnable pour le hors ligne', () => {
  const total = Object.values(IMAGES).reduce((s, im) => s + statSync(new URL(`images/${im.fichier}`, DOSSIER)).size, 0);
  assert.ok(total < 1_200_000, `${total} octets`);
});

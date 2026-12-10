// Maison lofi en pixel art : palette de l'utilisateur, lumière du moment (la nuit assombrit tout sauf ce qui éclaire), saisons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paletteScene, melange, LOFI, MOMENTS, SAISONS_SCENE } from '../../src/ui/app/espaces/detente/scene-pixel.js';

const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('palette lofi : les cinq couleurs de référence, mélanges exacts', () => {
  assert.deepEqual(Object.values(LOFI), ['#BC6C25', '#606C38', '#DDA15E', '#FEFAE0', '#283618']);
  assert.equal(melange('#000000', '#FFFFFF', 0.5), '#808080');
  assert.equal(melange(LOFI.rouge, LOFI.creme, 0), '#bc6c25');
});

test('lumière : jour > matin > soir > nuit ; la lumière des fenêtres reste claire la nuit ; neige l’hiver', () => {
  for (const s of SAISONS_SCENE) {
    const [m, j, so, n] = MOMENTS.map((mo) => paletteScene(mo, s));
    assert.ok(lum(j.mur) >= lum(m.mur) && lum(m.mur) > lum(so.mur) && lum(so.mur) > lum(n.mur), s);
    assert.ok(lum(n.lumiere) > 200, 'la lampe éclaire');
  }
  assert.equal(paletteScene('jour', 'hiver').sol, LOFI.creme.toLowerCase());
  assert.notEqual(paletteScene('jour', 'automne').feuillage, paletteScene('jour', 'ete').feuillage);
});

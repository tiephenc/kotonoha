// Design system, jetons : chaque sémantique est définie pour le jour et la nuit, et les contrastes
// exigés par 06 §2.1 (formule WCAG 2.x) sont respectés sur chaque surface où le rôle s'emploie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/ui/jetons.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const block = (sel) => { const i = css.indexOf(sel + ' {'); assert.ok(i >= 0, sel); return css.slice(i, css.indexOf('}', i)); };
const decls = (b) => Object.fromEntries([...b.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const day = decls(block(':root')), night = { ...day, ...decls(block(':root[data-theme="nuit"]')) };
const resolve = (t, k, seen = new Set()) => {
  let v = t[k]; assert.ok(v !== undefined, `jeton absent : ${k}`);
  const m = /^var\((--[a-z0-9-]+)\)$/.exec(v);
  if (m) { assert.ok(!seen.has(m[1]), `cycle ${k}`); seen.add(m[1]); return resolve(t, m[1], seen); }
  return v;
};
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (t, k) => { const v = resolve(t, k); assert.match(v, /^#[0-9A-Fa-f]{6}$/, `${k} = ${v} : couleur opaque attendue`); return v; };

const SURFACES = ['--color-bg', '--color-surface', '--color-surface-2'];
// [rôle, contraste minimal, surfaces] (06 §2.1)
const TEXT = [['--color-text', 4.5], ['--color-text-2', 4.5], ['--color-text-3', 4.5], ['--color-link', 4.5], ['--color-success', 4.5], ['--color-error', 4.5], ['--color-warning', 4.5], ['--color-info', 4.5]];
const SEMANTIC = ['--color-bg', '--color-surface', '--color-surface-2', '--color-text', '--color-text-2', '--color-text-3', '--color-action', '--color-on-action', '--color-link', '--color-success', '--color-error', '--color-warning', '--color-info', '--color-light', '--color-dye-noren', '--color-on-dye', '--color-border', '--color-border-strong', '--color-field-border', '--color-focus', '--color-focus-on-dye', '--color-focus-on-action'];

test('chaque sémantique est déclarée pour le jour et redéfinie pour la nuit', () => {
  const n = decls(block(':root[data-theme="nuit"]'));
  for (const k of SEMANTIC) { assert.ok(day[k], `jour : ${k}`); assert.ok(n[k], `nuit : ${k}`); }
  for (const k of Object.keys(n)) assert.ok(!k.startsWith('--c-'), `la nuit ne redéfinit pas un primitif : ${k}`);
});

for (const [name, t] of [['jour', day], ['nuit', night]]) {
  test(`${name} : textes et rôles à 4,5:1 sur les trois surfaces`, () => {
    for (const [k, min] of TEXT) for (const s of SURFACES) {
      const r = ratio(hex(t, k), hex(t, s));
      assert.ok(r >= min, `${name} ${k} sur ${s} : ${r.toFixed(2)} < ${min}`);
    }
  });
  test(`${name} : action, texte sur action, teinture, champ et focus`, () => {
    const chk = (a, b, min) => { const r = ratio(hex(t, a), hex(t, b)); assert.ok(r >= min, `${name} ${a} / ${b} : ${r.toFixed(2)} < ${min}`); return r; };
    chk('--color-action', '--color-bg', 3);
    chk('--color-on-action', '--color-action', 4.5);
    chk('--color-on-dye', '--color-dye-noren', 4.5);
    for (const s of SURFACES) { chk('--color-field-border', s, 3); chk('--color-focus', s, 3); }
    chk('--color-focus-on-dye', '--color-dye-noren', 3);
    chk('--color-focus-on-action', '--color-action', 3);
    if (name === 'jour') chk('--color-focus-on-dye', '--color-action', 3); // 06 §5.2 : 5,84 sur garance (jour)
    else assert.ok(ratio(hex(t, '--color-focus-on-dye'), hex(t, '--color-action')) < 3, 'nuit : la réserve sur l’action échoue, d’où --color-focus-on-action');
  });
  test(`${name} : « ce qui est allumé » n'atteint pas 4,5:1 sur les surfaces claires (graphisme seulement)`, () => {
    if (name === 'jour') for (const s of SURFACES) assert.ok(ratio(hex(t, '--color-light'), hex(t, s)) < 4.5);
  });
}

test('valeurs documentées en 06 §2.1 retrouvées (à 0,01 près)', () => {
  const r = (t, a, b) => Number(ratio(hex(t, a), hex(t, b)).toFixed(2));
  assert.equal(r(day, '--color-text', '--color-surface'), 15.34);
  assert.equal(r(night, '--color-text', '--color-surface'), 14.04);
  assert.equal(r(day, '--color-on-action', '--color-action'), 6.32);
  assert.equal(r(night, '--color-on-action', '--color-action'), 6.47);
  assert.equal(r(day, '--color-focus-on-dye', '--color-action'), 5.84);
});

test('mouvement réduit : toutes les durées passent à zéro', () => {
  const m = /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/.exec(css);
  assert.ok(m);
  for (const k of ['--dur-fast', '--dur-base', '--dur-slow', '--dur-theme', '--dur-ceremony']) assert.match(m[1], new RegExp(`${k}: 0ms`));
});

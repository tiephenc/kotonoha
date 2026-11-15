// Focus (PH-7), textes et données de l'interface : ton sobre (PR-07), aucune récompense (D-34), sons présents et crédités.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TEXTES, AMBIANCES } from '../../src/ui/focus.js';
import { creer } from '../../src/core/focus.js';

const tous = () => {
  const e = creer({ travailMin: 25, pauseMin: 5 });
  const t = [...Object.values(TEXTES.phase), ...Object.values(TEXTES.suspendu), ...Object.values(TEXTES.annonce).map((x) => (typeof x === 'function' ? x(e) : x)), ...Object.values(TEXTES.aide).map((f) => f(e))];
  return t.join('\n');
};

test('aucun texte de récompense, de score, de série ni de reproche (D-34, PR-07)', () => {
  const t = tous();
  assert.doesNotMatch(t, /série|score|streak|point|récompense|bravo|félicit|objectif|niveau|trophée|médaille|badge|record|cumul/i);
  assert.doesNotMatch(t, /trop tard|retard|paresse|abandon|échec|dommage|déçu|culpab|vous devriez|il faut|n’avez pas|insuffisant|raté/i);
});

test('typographie française : pas d’espace ordinaire avant « : ; ? ! », guillemets « »', () => {
  const t = tous();
  assert.doesNotMatch(t, / [:;?!]/);
  assert.doesNotMatch(t, /"|'/, 'apostrophes droites et guillemets droits interdits');
});

test('neuf ambiances : chaque fichier de sons/ existe, crédit, licence et source présents', () => {
  assert.equal(AMBIANCES.length, 9);
  assert.equal(new Set(AMBIANCES.map((a) => a.id)).size, 9);
  for (const a of AMBIANCES) {
    assert.ok(existsSync(new URL(`../../../sons/${a.fichier}.mp3`, import.meta.url)), a.fichier);
    assert.ok(a.credit && a.licence && /^https:\/\//.test(a.url), a.id);
  }
});

test('le composant ne lit jamais Date directement et ne lance aucun son à l’import ou au montage', () => {
  const src = readFileSync(new URL('../../src/ui/focus.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/\bDate\.now\b|new Date\b/.test(src.replace(/\(\) => Date\.now\(\)/, '')), 'l’horloge passe par opts.maintenant (seule exception : sa valeur par défaut)');
  assert.ok(!/\.play\(\)/.test(src.slice(0, src.indexOf('function jouerAmbiance'))), 'aucune lecture avant jouerAmbiance');
  assert.ok(!/autoplay/i.test(src));
  assert.equal((src.match(/\.play\(\)/g) || []).length, 1, 'une seule lecture, dans jouerAmbiance');
});

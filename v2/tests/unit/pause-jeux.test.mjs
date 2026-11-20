// Micro-activités de l'écran de pause : géométrie et dynamique pures (core/pause-jeux.js), textes, cycle de vie des scènes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as J from '../../src/core/pause-jeux.js';
import { monterJeu, TEXTES_JEUX, ORDRE_JEUX } from '../../src/ui/pause-jeux.js';

const suite = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('ajouterPoint : reste dans la scène, ignore les points trop proches', () => {
  const t = [];
  assert.equal(J.ajouterPoint(t, -1, 5, 0), true);
  assert.deepEqual(t[0], [0, J.HAUTEUR]);
  assert.equal(J.ajouterPoint(t, 0.001, J.HAUTEUR, 0.004), false);
  assert.equal(t.length, 1);
});

test('limiterTraits : retire d’abord les traits anciens, garde toujours le dernier', () => {
  const t = [Array(10).fill([0, 0]), Array(10).fill([1, 1]), Array(10).fill([2, 2])];
  assert.equal(J.limiterTraits(t, 25).length, 2);
  assert.equal(J.limiterTraits(t, 1).length, 1);
  assert.equal(J.limiterTraits(t, 1)[0], t[2]);
  assert.equal(t.length, 3, 'la liste d’origine n’est pas modifiée');
});

test('dentsDuTrait : cinq sillons parallèles, centrés sur le geste', () => {
  const s = J.dentsDuTrait([[0.2, 0.3], [0.3, 0.3], [0.4, 0.3]], 5, 0.01);
  assert.equal(s.length, 5);
  assert.deepEqual(s.map((l) => +l[1][1].toFixed(4)), [0.28, 0.29, 0.3, 0.31, 0.32]);
  assert.ok(s.every((l) => l.length === 3));
  assert.equal(J.dentsDuTrait([[0.5, 0.5]]).length, J.DENTS, 'un trait d’un seul point ne casse rien');
});

test('deplacerCurseur : flèches seulement, bornes respectées', () => {
  assert.deepEqual(J.deplacerCurseur([0.5, 0.3], 'ArrowRight', 0.1), [0.6, 0.3]);
  assert.deepEqual(J.deplacerCurseur([0, 0], 'ArrowLeft', 0.1), [0, 0]);
  assert.equal(J.deplacerCurseur([0.5, 0.3], 'a'), null);
});

test('lucioles : restent dans la scène, sont attirées par la cible, jamais de NaN', () => {
  const rng = suite(0.1, 0.9, 0.5, 0.3);
  let ls = J.creerLucioles(12, rng);
  assert.equal(ls.length, 12);
  const cible = [0.8, 0.5], d0 = ls.reduce((s, l) => s + Math.hypot(l.x - cible[0], l.y - cible[1]), 0);
  for (let i = 0; i < 400; i++) ls = J.pasLucioles(ls, { dt: 0.05, rng, cible, attirance: 1 });
  for (const l of ls) { assert.ok(l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= J.HAUTEUR); assert.ok(Number.isFinite(l.vx + l.vy + l.phase)); }
  assert.ok(ls.reduce((s, l) => s + Math.hypot(l.x - cible[0], l.y - cible[1]), 0) < d0 * 0.5);
  assert.equal(J.creerLucioles(1000, rng).length, J.LIMITES.lucioles);
  assert.deepEqual(J.pasLucioles(ls, { dt: 0, rng }).map((l) => [l.x, l.y]), ls.map((l) => [l.x, l.y]));
});

test('attirance et éclat : croissante après immobilité, bornée ; éclat constant sans mouvement', () => {
  assert.deepEqual([0, 500, 1250, 2000, 9000].map(J.attiranceApresImmobilite), [0, 0, 0.5, 1, 1]);
  const l = { phase: 1 };
  assert.ok(J.eclat(l) >= 0.25 && J.eclat(l) <= 1);
  assert.equal(J.eclat(l, false), 0.8);
});

test('gouttes : limite, vieillissement borné, le lavis reste à la fin', () => {
  let g = [];
  for (let i = 0; i < 40; i++) g = J.ajouterGoutte(g, 0.5, 0.3, () => 0.5);
  assert.equal(g.length, J.LIMITES.gouttes);
  assert.equal(J.gouttesAuRepos(g), false);
  g = J.vieillirGouttes(g, 100);
  assert.ok(J.gouttesAuRepos(g));
  const a = J.aspectGoutte(g[0]);
  assert.ok(a.rayon > 0 && a.voile > 0 && a.anneaux.every((x) => x.alpha > 0));
  assert.equal(J.aspectGoutte({ x: 0, y: 0, age: 0, rmax: 0.1 }).rayon, 0);
});

test('pinceau et ensō : plus fin quand le geste est rapide ; cercle presque fermé', () => {
  assert.ok(J.largeurPinceau(0.003) < J.largeurPinceau(0.0002));
  assert.equal(J.largeurPinceau(-1), 0.028);
  const e = J.ensoAuto(0.5, 0.375, 0.2);
  assert.ok(e.length > 50 && e.every((p) => p.length === 3));
  const ouverture = Math.hypot(e[0][0] - e.at(-1)[0], e[0][1] - e.at(-1)[1]);
  assert.ok(ouverture > 0.05 && ouverture < 0.2, 'le cercle reste ouvert');
  assert.ok(e[0][2] > e.at(-1)[2]);
});

test('textes des activités : sobres, sans score ni reproche, aucun contenu scolaire, typographie française', () => {
  assert.deepEqual([...ORDRE_JEUX].sort(), Object.keys(TEXTES_JEUX).sort());
  const tout = Object.values(TEXTES_JEUX).flatMap((t) => Object.values(t).filter(Boolean)).join('\n');
  assert.doesNotMatch(tout, /série|score|streak|point|récompense|bravo|félicit|objectif|niveau|trophée|badge|record|cumul|leçon|question|exercice|kanji|vocabulaire/i);
  assert.doesNotMatch(tout, /trop tard|retard|paresse|abandon|échec|dommage|culpab|vous devriez|il faut|raté/i);
  assert.doesNotMatch(tout, / [:;?!]/);
  assert.doesNotMatch(tout, /"/);
});

test('les modules des scènes ne lisent jamais Date et n’utilisent ni son, ni stockage, ni réseau', () => {
  for (const f of ['../../src/ui/pause-jeux.js', '../../src/core/pause-jeux.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/\bDate\b/.test(src), f);
    assert.ok(!/\bAudio\b|AudioContext|localStorage|sessionStorage|fetch\(|XMLHttpRequest|import\(/.test(src), f);
  }
});

/** Canvas et document factices : la boucle d'animation est observable. */
function decor() {
  const ecouteurs = new Map();
  const canvas = {
    width: 0, height: 0, clientWidth: 300, getBoundingClientRect: () => ({ left: 0, top: 0, width: 300 }), setPointerCapture() {},
    getContext: () => new Proxy({}, { get: (o, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true }),
    addEventListener(n, f) { (ecouteurs.get(n) ?? ecouteurs.set(n, new Set()).get(n)).add(f); },
    removeEventListener(n, f) { ecouteurs.get(n)?.delete(f); },
  };
  const file = new Map(); let id = 0;
  const doc = { hidden: false, documentElement: { dataset: {} }, ec: new Map(), addEventListener(n, f) { (this.ec.get(n) ?? this.ec.set(n, new Set()).get(n)).add(f); }, removeEventListener(n, f) { this.ec.get(n)?.delete(f); } };
  const sauve = { document: globalThis.document, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame };
  globalThis.document = doc;
  globalThis.requestAnimationFrame = (f) => { file.set(++id, f); return id; };
  globalThis.cancelAnimationFrame = (i) => { file.delete(i); };
  return {
    canvas, doc,
    tic: (ts) => { const f = [...file.values()]; file.clear(); f.forEach((x) => x(ts)); },
    enAttente: () => file.size,
    ecouteursVivants: () => [...ecouteurs.values()].reduce((s, x) => s + x.size, 0) + [...doc.ec.values()].reduce((s, x) => s + x.size, 0),
    emettre: (n, e = {}) => ecouteurs.get(n)?.forEach((f) => f(e)),
    visibilite: (cachee) => { doc.hidden = cachee; doc.ec.get('visibilitychange')?.forEach((f) => f()); },
    rendre: () => Object.assign(globalThis, { document: sauve.document, requestAnimationFrame: sauve.raf, cancelAnimationFrame: sauve.caf }),
  };
}

test('scènes : pas d’animation tant que masquées ; suspendue page cachée ; relancée au retour ; démontage propre', () => {
  const d = decor();
  try {
    const jeu = monterJeu('lucioles', d.canvas, { reduit: () => false, rng: suite(0.2, 0.7, 0.4) });
    assert.equal(d.enAttente(), 0, 'rien ne tourne avant l’affichage');
    jeu.afficher(); assert.equal(d.enAttente(), 1);
    d.tic(16); d.tic(32); assert.equal(d.enAttente(), 1, 'les lucioles continuent');
    d.visibilite(true);
    assert.equal(d.enAttente(), 0, 'onglet masqué : suspendue');
    d.visibilite(false);
    assert.equal(d.enAttente(), 1, 'onglet visible : reprise');
    jeu.masquer(); assert.equal(d.enAttente(), 0);
    assert.equal(jeu.etat().lucioles, 12, 'l’état est conservé');
    jeu.afficher(); assert.equal(d.enAttente(), 1);
    jeu.detruire(); assert.equal(d.enAttente(), 0); assert.equal(d.ecouteursVivants(), 0);
  } finally { d.rendre(); }
});

test('scènes : sans mouvement, aucune boucle ; une goutte est posée d’emblée ; le sable garde ses traits au retour', () => {
  const d = decor();
  try {
    const encre = monterJeu('encre', d.canvas, { reduit: () => true, rng: () => 0.5 });
    encre.afficher(); d.emettre('pointerdown', { button: 0, clientX: 100, clientY: 80, pointerId: 1, timeStamp: 1 });
    assert.equal(d.enAttente(), 0); assert.equal(encre.etat().gouttes, 1);
    encre.detruire();
    const sable = monterJeu('sable', d.canvas, { reduit: () => false });
    sable.afficher();
    d.emettre('pointerdown', { button: 0, clientX: 50, clientY: 50, pointerId: 1, timeStamp: 1 });
    d.emettre('pointermove', { clientX: 90, clientY: 60, timeStamp: 20 }); d.emettre('pointerup', {});
    assert.equal(sable.etat().traits, 1); assert.equal(d.enAttente(), 0, 'le sable ne boucle jamais');
    sable.masquer(); sable.afficher(); assert.equal(sable.etat().traits, 1);
    sable.effacer(); assert.equal(sable.etat().traits, 0);
    sable.detruire();
  } finally { d.rendre(); }
});

test('scènes : les gouttes animées s’arrêtent d’elles-mêmes quand tout est posé', () => {
  const d = decor();
  try {
    const encre = monterJeu('encre', d.canvas, { reduit: () => false, rng: () => 0.5 });
    encre.afficher(); d.emettre('pointerdown', { button: 0, clientX: 100, clientY: 80, pointerId: 1, timeStamp: 1 });
    assert.equal(d.enAttente(), 1);
    for (let t = 0, i = 0; i < 200 && d.enAttente(); i++) { t += 50; d.tic(t); }
    assert.equal(d.enAttente(), 0); encre.detruire();
  } finally { d.rendre(); }
});

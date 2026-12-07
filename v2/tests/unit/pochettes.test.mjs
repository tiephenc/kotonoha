// Pochettes des DVD et des livres : chaque œuvre des carnets a son motif original, chaque film ou série a sa bande-annonce
// (identifiant YouTube bien formé, page Wikipédia, résumé), et l'adresse d'intégration passe par le domaine sans cookie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBJETS } from '../../src/ui/app/espaces/maison/catalogue.js';
import { motifDe, peindrePochette, NOMS_MOTIFS, PL, PH } from '../../src/ui/app/espaces/maison/pochettes.js';
import { BANDES_ANNONCES, adresseVideo, pageVideo } from '../../src/ui/app/espaces/maison/bandes-annonces.js';

const recos = (rayon) => OBJETS.filter((o) => o.type === 'recos' && o.rayon === rayon).flatMap((o) => o.recos);

test('chaque œuvre des carnets a un motif à elle (pas le motif par défaut)', () => {
  for (const r of [...recos('cinema'), ...recos('bibliotheque')]) {
    const [m] = motifDe(r.titre);
    assert.ok(NOMS_MOTIFS.includes(m), r.titre);
    assert.notEqual(m, 'cafe', `${r.titre} : motif par défaut`);
  }
  for (const o of OBJETS.filter((x) => x.type === 'histoire' || x.type === 'fiche')) assert.ok(NOMS_MOTIFS.includes(motifDe(o.nom, o.type)[0]), o.nom);
});

test('chaque film ou série du cinéma a sa bande-annonce, son résumé et sa page Wikipédia', () => {
  for (const r of recos('cinema')) {
    const b = BANDES_ANNONCES[r.titre];
    assert.ok(b, r.titre);
    assert.match(b.yt, /^[\w-]{11}$/);
    assert.match(b.wiki, /^https:\/\/fr\.wikipedia\.org\/wiki\//);
    assert.ok(b.resume.length > 60 && b.version && b.chaine, r.titre);
  }
  assert.equal(adresseVideo('abcDEF12345'), 'https://www.youtube-nocookie.com/embed/abcDEF12345?autoplay=1&rel=0&hl=fr&cc_lang_pref=fr');
  assert.equal(pageVideo('abcDEF12345'), 'https://www.youtube.com/watch?v=abcDEF12345');
});

test('chaque motif se peint dans le cadre de la pochette', () => {
  const hors = [];
  const g = { fillStyle: '', clearRect() {}, fillRect(x, y, w, hh) { if (x < -1 || y < -1 || x + w > PL + 1 || y + hh > PH + 1) hors.push([x, y, w, hh]); } };
  for (const r of [...recos('cinema'), ...recos('bibliotheque')]) for (const t of [0, 2.5]) peindrePochette(g, r.titre, '', t);
  assert.ok(hors.length < 40, `trop de pixels hors cadre : ${hors.length}`);
});

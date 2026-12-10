// KOTONOHA · les quatre musiques de l'ouverture, une par saison, calées sur les repères de chaque scène (voir l'en-tête de
// printemps.js, ete.js, automne.js, hiver.js). Chaque programme reçoit la boîte d'instruments de ouverture-son.js ; `bref(r, fn)`
// joue un évènement au temps r (sauté s'il est passé), `nappe(r, durée, fn)` une note tenue (reprise en fondu en cours de route).
// Compositions originales.

const FIN = 6.4, FONDU = 5.85;
/** Note d'une gamme pentatonique : degré (peut dépasser 5), octave, tonique MIDI de l'octave 3. */
const gamme = (intervalles, tonique) => (degre, octave) =>
  tonique + 12 * (octave - 3) + intervalles[((degre % 5) + 5) % 5] + 12 * Math.floor(degre / 5);

// ——— printemps : koto et boîte à musique, gamme yō (ré mi sol la si), lumineux, 3/4 souple ———
function printemps(k) {
  const { HZ, bref, nappe, koto, boite, accord, choeur, souffle, cloche, grosseCaisse } = k;
  const n = gamme([0, 2, 5, 7, 9], 50);
  // le cercle se trace : un glissando de koto (balayage des cordes)
  for (let i = 0; i < 7; i++) bref(0.02 * i, (t) => koto(HZ(n(i, 3)), t, 0.04, 0.8));
  // nappe douce, quinte à vide
  nappe(0.2, FIN - 0.2, (d, duree, tard) => choeur([50, 57, 62], d, duree, 0.018, tard));
  // les rayures du ciel : un souffle
  bref(0.5, (t) => souffle(t, 0.5, 0.03, 900, 4000));
  // le soleil monte bande par bande : boîte à musique qui grimpe
  for (let i = 0; i < 6; i++) bref(0.6 + 0.07 * i, (t) => boite(HZ(n(i + 3, 5)), t, 0.035));
  // le Fuji se lève : accord grave de koto
  bref(1.1, (t) => { koto(HZ(n(0, 2)), t, 0.1, 1.6); koto(HZ(n(3, 2)), t + 0.03, 0.07, 1.6); });
  // mélodie de koto pendant que la colline glisse et que le renard s'assoit (un motif de berceuse)
  const MOTIF = [[1.4, 2], [1.6, 4], [1.8, 5], [2.15, 4], [2.35, 2], [2.55, 1]];
  for (const [r, d] of MOTIF) bref(r, (t) => koto(HZ(n(d, 4)), t, 0.07, 1));
  // le renard s'assoit : petit coup sourd
  bref(2.0, (t) => grosseCaisse(t, 0.18));
  // le bandeau se déroule
  bref(2.55, (t) => souffle(t, 0.4, 0.04, 500, 3000));
  // une note par lettre posée
  for (let i = 0; i < 8; i++) bref(2.7 + 0.08 * i, (t) => boite(HZ(n([0, 2, 4, 5, 7, 5, 4, 7][i], 5)), t, 0.04));
  // 言の葉 en arc
  bref(3.2, (t) => { cloche(t, [[HZ(n(5, 5)), 0.03], [HZ(n(7, 5)), 0.02]]); accord(t, FIN - 3.2, [50, 54, 57, 62, 66], 0.025, 1600, false); });
  // les fleurs éclosent
  for (let i = 0; i < 6; i++) bref(3.6 + 0.07 * i, (t) => koto(HZ(n(10 - i, 4)), t, 0.045, 0.7));
  // le reflet, la bourrasque de pétales
  bref(4.2, (t) => { koto(HZ(n(0, 3)), t, 0.09, 2); koto(HZ(n(2, 4)), t + 0.04, 0.06, 2); koto(HZ(n(4, 4)), t + 0.08, 0.06, 2); });
  bref(4.5, (t) => souffle(t, 1.1, 0.045, 700, 6000));
  for (let i = 0; i < 5; i++) bref(4.6 + 0.13 * i, (t) => boite(HZ(n(9 - i, 5)), t, 0.025, 1.2));
}

// ——— été : synthwave de fête, taiko, néon qui bourdonne, feux d'artifice ———
function ete(k) {
  const { ac, HZ, bref, nappe, osc, env, vers, maitre, pince, grosseCaisse, caisseClaire, cymbale, balayage, accord,
    taiko, ka, crepite, bourdon, cuivres, cloche, souffle } = k;
  const n = gamme([0, 3, 5, 7, 10], 45); // la mineur pentatonique
  // l'étincelle court : sifflement qui monte, taiko lent (ya-ho)
  bref(0.15, (t) => balayage(t, 400, 2400, 1.4, 0.018, 'triangle'));
  for (const r of [0.15, 0.75, 1.05, 1.35]) bref(r, (t) => taiko(t, r === 0.15 ? 0.5 : 0.35));
  for (const r of [0.45, 0.9, 1.2, 1.5]) bref(r, (t) => ka(t));
  // basse pulsée qui s'ouvre jusqu'à l'allumage
  nappe(0.3, 1.4, (d, duree, tard) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 6;
    filtre.frequency.setValueAtTime(160, d); filtre.frequency.exponentialRampToValueAtTime(1600, d + duree);
    filtre.connect(vers(env(d, tard ? 0.15 : 0.3, Math.max(0.1, duree - 0.45), 0.15, 0.11), maitre));
    osc('sawtooth', HZ(33), d, duree, filtre, -6); osc('sawtooth', HZ(33), d, duree, filtre, 6);
  });
  // l'allumage : claquement, grésillement, bourdon du néon jusqu'à la fin
  bref(1.7, (t) => { grosseCaisse(t, 0.55); caisseClaire(t, 0.2); balayage(t, 60, 900, 0.08, 0.05, 'square'); });
  nappe(1.75, FIN - 1.75, (d, duree) => bourdon(d, duree, 0.012));
  // les anneaux s'ouvrent : arpège qui monte
  for (let i = 0; i < 6; i++) bref(1.9 + 0.12 * i, (t) => pince(HZ(n(i + 2, 4)), t, 0.04, 'square', 3200, 0.14));
  // groove : grosse caisse en noires, caisse claire sur 2 et 4 (tempo 120, noire 0,5 s)
  for (let r = 2.3; r < 5.8; r += 0.5) bref(r, (t) => grosseCaisse(t, 0.32));
  for (let r = 2.55; r < 5.8; r += 1) bref(r, (t) => caisseClaire(t, 0.16));
  for (let r = 2.3; r < 5.8; r += 0.25) bref(r, (t) => { const src = k.bruit(0.04), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 8000; src.connect(hp).connect(vers(env(t, 0.002, 0.005, 0.03, 0.025), maitre)); src.start(t); });
  nappe(2.3, FIN - 2.3, (d, duree, tard) => {
    accord(d, duree, [57, 60, 64, 67], 0.035, 1500, tard);
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 300;
    filtre.connect(vers(env(d, 0.05, Math.max(0.1, duree - 0.6), 0.5, 0.12), maitre));
    osc('sawtooth', HZ(33), d, duree, filtre); osc('square', HZ(45), d, duree, filtre, 4);
  });
  // les lanternes : une clochette chacune
  for (let i = 0; i < 7; i++) bref(2.8 + 0.07 * i, (t) => cloche(t, [[HZ(n(i + 5, 5)), 0.02]]));
  // les lettres au néon : cuivres en motif
  for (let i = 0; i < 8; i++) bref(3.3 + 0.08 * i, (t) => pince(HZ(n([5, 7, 8, 7, 5, 4, 5, 7][i], 4)), t, 0.05, 'sawtooth', 3400, 0.2));
  bref(4.1, (t) => { cuivres([69, 72, 76], t, 0.45, 0.05); cymbale(t, 1.4, 0.05); });
  bref(4.3, (t) => cloche(t));
  // feux d'artifice : sifflet, détonation, crépitement
  for (const r of [4.6, 5.0, 5.3]) {
    bref(r - 0.35, (t) => balayage(t, 900, 3200, 0.32, 0.012, 'sine'));
    bref(r, (t) => { taiko(t, 0.4, 70); crepite(t + 0.08, 0.9, 0.05); });
  }
  bref(5.15, (t) => balayage(t, 120, 40, 0.12, 0.04, 'square')); // la lettre qui hésite
  bref(FONDU, (t) => souffle(t, 0.5, 0.02, 4000, 600));
}

// ——— automne : city pop, piano électrique, basse slappée, shaker, cuivres en frappe ———
function automne(k) {
  const { HZ, bref, nappe, rhodes, slap, shaker, grosseCaisse, caisseClaire, cymbale, cuivres, balayage, souffle, tom, choeur, pince } = k;
  // accords (Maj7 / m7) : Fmaj7 → Em7 → Am9, tonalité de la mineur, couleur années 80
  const FMAJ7 = [53, 57, 60, 64], EM7 = [52, 55, 59, 62], AM9 = [57, 60, 64, 67, 71];
  // l'horizon se trace, le soleil monte : accord de piano électrique
  bref(0, (t) => rhodes(FMAJ7, t, 1.4, 0.03));
  bref(0.3, (t) => balayage(t, 200, 900, 0.8, 0.012, 'triangle'));
  // les bandes du soleil
  for (let i = 0; i < 5; i++) bref(0.55 + 0.07 * i, (t) => rhodes([72 + [0, 2, 4, 7, 9][i]], t, 0.4, 0.025));
  // les rayons s'ouvrent
  bref(0.9, (t) => { rhodes(EM7, t, 0.9, 0.035); souffle(t, 0.6, 0.03, 600, 3000); });
  // les rayures filent : tom qui descend
  for (let i = 0; i < 5; i++) bref(1.0 + 0.08 * i, (t) => tom(t, 220 - 25 * i, 0.18));
  // groove (tempo 112, croche 0,27 s) dès que le renard part
  const C = 0.268;
  for (let r = 1.8; r < 5.8; r += C) bref(r, (t) => shaker(t, 0.03));
  for (let r = 1.8; r < 5.8; r += 2 * C) bref(r, (t) => grosseCaisse(t, 0.3));
  for (let r = 1.8 + 2 * C; r < 5.8; r += 4 * C) bref(r, (t) => caisseClaire(t, 0.14));
  // les bonds du renard : basse slappée
  for (const [r, m] of [[1.95, 33], [2.3, 40], [2.65, 45]]) bref(r, (t) => slap(HZ(m), t, 0.2));
  // feuilles soulevées
  bref(2.8, (t) => { souffle(t, 0.7, 0.04, 800, 5000); rhodes(AM9, t, 1.2, 0.03); });
  // les lettres glissent : basse en octaves
  for (let i = 0; i < 8; i++) bref(3.1 + 0.06 * i, (t) => slap(HZ(i % 2 ? 45 : 33), t, 0.13, 0.12));
  // les ombres se déploient : glissando
  bref(3.7, (t) => { balayage(t, 300, 1400, 0.25, 0.025, 'triangle'); rhodes([76, 79, 83], t, 0.6, 0.025); });
  // la frappe : cuivres et cymbale, accord tenu
  bref(4.0, (t) => { cuivres([65, 69, 72, 76], t, 0.5, 0.06); grosseCaisse(t, 0.55); cymbale(t, 1.6, 0.06); slap(HZ(29), t, 0.22, 0.4); });
  nappe(4.0, FIN - 4.0, (d, duree, tard) => choeur([53, 60, 64, 69], d, duree, 0.018, tard));
  bref(4.25, (t) => { cuivres([72, 76, 79], t, 0.25, 0.04); rhodes([69, 72, 76, 79], t + 0.27, 1.4, 0.03); });
  // rafale de feuilles, lick final de piano
  bref(4.6, (t) => souffle(t, 1.0, 0.035, 900, 6000));
  for (const [r, m] of [[4.9, 81], [5.03, 79], [5.17, 76], [5.3, 74], [5.45, 76]]) bref(r, (t) => rhodes([m], t, 0.5, 0.025));
  bref(5.6, (t) => pince(HZ(45), t, 0.05, 'sawtooth', 900, 0.5));
}

// ——— hiver : cloches de verre (FM), chœur, vent, silence entre les notes ———
function hiver(k) {
  const { HZ, bref, nappe, cloche, choeur, vent, boite, balayage, souffle, grosseCaisse, accord } = k;
  const n = gamme([0, 2, 3, 7, 8], 52); // in (mi fa♯ sol si do), mélancolique
  const verre = (m, t, niveau = 0.03) => cloche(t, [[HZ(m), niveau], [HZ(m + 12), niveau * 0.35]]);
  // le point de lumière, le vent se lève
  bref(0, (t) => { verre(n(4, 6), t, 0.03); balayage(t, 3000, 6000, 0.5, 0.006, 'sine'); });
  nappe(0, FIN, (d, duree) => vent(d, duree, 0.03));
  // les losanges : une cloche chacun, en descendant
  for (let i = 0; i < 4; i++) bref(0.3 + 0.2 * i, (t) => verre(n(8 - i, 5), t, 0.03));
  // le chœur entre avec le cristal
  nappe(0.8, FIN - 0.8, (d, duree, tard) => choeur([40, 47, 52, 55], d, duree, 0.02, tard));
  // les six branches : boîte à musique très aiguë
  for (let i = 0; i < 6; i++) bref(0.9 + 0.08 * i, (t) => boite(HZ(n(10 + (i % 3), 5)), t, 0.025, 0.7));
  // le tracé du renard : motif lent
  for (const [i, d] of [[0, 5], [1, 4], [2, 3], [3, 4], [4, 1], [5, 2]]) bref(1.7 + 0.16 * i, (t) => verre(n(d, 5), t, 0.025));
  // le givre prend : souffle et accord
  bref(2.75, (t) => { souffle(t, 0.5, 0.035, 2000, 8000); grosseCaisse(t, 0.2); accord(t, FIN - 2.75, [52, 59, 64, 67], 0.022, 1100, false); });
  // les lettres se cristallisent
  for (let i = 0; i < 8; i++) bref(3.2 + 0.07 * i, (t) => verre(n([5, 7, 8, 7, 5, 3, 5, 9][i], 5), t, 0.022));
  bref(3.9, (t) => balayage(t, 2000, 4000, 0.3, 0.008, 'triangle'));
  bref(4.2, (t) => { verre(n(0, 4), t, 0.04); verre(n(4, 4), t + 0.05, 0.03); });
  bref(4.5, (t) => souffle(t, 0.6, 0.03, 3000, 9000));
  // éclats de givre
  for (const [r, d] of [[4.7, 10], [5.0, 12], [5.15, 9], [5.3, 13]]) bref(r, (t) => verre(n(d, 5), t, 0.015));
}

export const PROGRAMMES = { printemps, ete, automne, hiver };

// version brève (mouvement réduit) : un accord et une cloche aux couleurs de la saison
export const RESUMES = {
  printemps: ({ HZ, maintenant: t, koto, boite }) => { for (const [i, m] of [62, 64, 67, 69, 71].entries()) koto(HZ(m), t + 0.05 * i, 0.06, 1.4); boite(HZ(86), t + 0.35, 0.03); },
  ete: ({ HZ, maintenant: t, taiko, accord, cloche }) => { taiko(t + 0.02, 0.45); accord(t, 1.6, [57, 60, 64, 67], 0.06, 1500, false); cloche(t + 0.2); },
  automne: ({ HZ, maintenant: t, rhodes, slap }) => { rhodes([53, 57, 60, 64], t, 1.4, 0.04); slap(HZ(29), t, 0.18, 0.4); },
  hiver: ({ HZ, maintenant: t, cloche, choeur }) => { choeur([40, 47, 52], t, 1.6, 0.03, true); cloche(t + 0.1, [[HZ(83), 0.04], [HZ(95), 0.015]]); },
};

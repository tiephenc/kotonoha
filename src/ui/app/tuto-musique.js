// KOTONOHA · présentation de premier lancement : la musique du film. Composition ORIGINALE (aucune piste, aucune mélodie existante),
// synthétisée en direct avec le moteur et les instruments de l'ouverture (ouverture-son.js : koto, boîte à musique, chœur, cloche, taiko,
// piano électrique, réverbération, écho) : un thème de huit mesures en gamme pentatonique, tempo calme (66 à la noire), qui change de
// couleur selon le groupe de scènes (forêt, étude, voyage, nuit, final). Les changements se font à la mesure suivante, en fondu :
// les notes en cours s'éteignent d'elles-mêmes, jamais de coupure sèche. Rien ne démarre avant un geste ; l'arrêt est un fondu court
// suivi de la fermeture du contexte audio (aucun contexte laissé ouvert).
import { fabriquerKit, HZ } from './ouverture-son.js';

const TEMPO = 66, B = 60 / TEMPO;                 // une noire
const MODES = { maj: [0, 2, 4, 7, 9], in: [0, 2, 3, 7, 8] };
/** Groupe d'ambiance de chaque étape. */
export const AMBIANCE_DE = Object.freeze({ bonjour: 'foret', but: 'foret', apprendre: 'etude', pratiquer: 'etude', conseils: 'etude', session: 'etude', depart: 'etude', rythme: 'etude',
  explorer: 'voyage', perso: 'voyage', compte: 'voyage', regles: 'voyage', secrets: 'nuit', createur: 'nuit', fin: 'final' });
const AMBIANCES = {
  foret: { mode: 'maj', tonique: 62, melodie: 'koto', arpege: 0.7, pad: 1, vent: 1, taiko: 0, boite: 0 },
  etude: { mode: 'maj', tonique: 62, melodie: 'boite', arpege: 0.35, pad: 0.6, vent: 0, taiko: 0, rhodes: 1 },
  voyage: { mode: 'maj', tonique: 64, melodie: 'flute', arpege: 0.8, pad: 1, vent: 0, taiko: 1, boite: 0 },
  nuit: { mode: 'in', tonique: 62, melodie: 'cloche', arpege: 0.4, pad: 1.2, vent: 1, taiko: 0, boite: 1 },
  final: { mode: 'maj', tonique: 62, melodie: 'flute', arpege: 1, pad: 1.2, vent: 0, taiko: 1, boite: 1, rhodes: 1, ample: 1 },
};
/** Thème de huit mesures : [temps dans la mesure, degré de la gamme, durée en temps]. Les degrés dépassant 4 montent d'une octave. */
export const THEME = Object.freeze([
  [[0, 5, 1.5], [1.5, 6, 0.5], [2, 7, 2]], [[0, 6, 1], [1, 5, 1], [2, 3, 2]], [[0, 4, 1.5], [1.5, 5, 0.5], [2, 6, 2]], [[0, 5, 3]],
  [[0, 7, 1.5], [1.5, 8, 0.5], [2, 9, 2]], [[0, 8, 1], [1, 7, 1], [2, 6, 2]], [[0, 5, 1.5], [1.5, 6, 0.5], [2, 5, 0.5], [2.5, 3, 1.5]], [[0, 5, 4]],
]);
/** Accords d'une boucle de quatre mesures : [racine (demi-tons au-dessus de la tonique), tierce]. */
const ACCORDS = { maj: [[0, 4], [9, 3], [5, 4], [7, 4]], in: [[0, 3], [8, 4], [5, 3], [7, 3]] };

/** Hauteur MIDI d'un degré de gamme (degrés au-delà de 4 : octave au-dessus). */
export const hauteur = (mode, tonique, degre) => tonique + 12 * Math.floor(degre / 5) + MODES[mode][((degre % 5) + 5) % 5];

/**
 * @param {{volume?: number, creerContexte?: () => AudioContext}} o `volume` : 0 à 1 (volume de l'ouverture)
 */
export function creerMusiqueTuto({ volume = 1, creerContexte } = {}) {
  let ac = null, kit = null, minuteur = 0, joue = false, detruit = false, ambiance = 'foret', suivante = null, mesure = 0, debut = 0, courante = null;
  const niveau = 0.62 * Math.min(1, Math.max(0.0005, volume)) * 0.7;      // musique de fond : sous les voix et les effets

  const flute = (f, t, dur, n = 0.05) => {
    const g = kit.vers(kit.env(t, 0.12, Math.max(0.05, dur - 0.3), 0.3, n), kit.maitre, kit.envoi, kit.echo);
    kit.osc('sine', f, t, dur + 0.5, g); kit.osc('triangle', f * 2.003, t, dur + 0.5, kit.vers(kit.env(t, 0.2, Math.max(0.05, dur - 0.3), 0.3, n * 0.18), kit.maitre));
    kit.souffle(t, Math.min(dur, 0.9), 0.006, 2400, 3600);
  };
  function mesureSuivante(m, t) {
    const A = AMBIANCES[ambiance], mode = A.mode, ton = A.tonique, phrase = THEME[m % 8], [racine, tierce] = ACCORDS[mode][m % 4], base = ton - 12 + racine;
    const accord = [base, base + 7, base + 12, base + 12 + tierce];
    // thème
    for (const [temps, degre, dur] of phrase) {
      const tt = t + temps * B, d = dur * B;
      if (A.melodie === 'koto') kit.koto(HZ(hauteur(mode, ton, degre)), tt, 0.07, Math.min(2.2, d + 0.9));
      else if (A.melodie === 'boite') kit.boite(HZ(hauteur(mode, ton, degre) + 12), tt, 0.04, Math.min(1.4, d + 0.5));
      else if (A.melodie === 'flute') { flute(HZ(hauteur(mode, ton, degre)), tt, d, A.ample ? 0.06 : 0.048); if (A.ample) kit.koto(HZ(hauteur(mode, ton, degre) - 12), tt, 0.04, d + 0.8); }
      else kit.cloche(tt, [[HZ(hauteur(mode, ton, degre) + 12), 0.026], [HZ(hauteur(mode, ton, degre) + 24), 0.008]]);
      if (A.boite && A.melodie !== 'boite' && temps === 0) kit.boite(HZ(hauteur(mode, ton, degre) + 12), tt + 0.02, 0.022, 1.1);
    }
    // arpège de koto (croches), très doux
    if (A.arpege) [0, 1, 2, 3, 2, 1, 2, 1].forEach((k, i) => kit.koto(HZ(accord[k] + 12), t + i * B * 0.5, 0.03 * A.arpege, 1.1));
    // nappe de chœur sur deux mesures, basse au piano électrique
    if (m % 2 === 0 && A.pad) kit.choeur(accord, t, 8 * B + 0.6, 0.011 * A.pad, m > 0);
    if (A.rhodes) kit.rhodes([accord[0] - 12 + 12, accord[1]], t, 3.6 * B, 0.026);
    if (A.taiko && m % 2 === 0) kit.taiko(t + 0.01, 0.1, 80);
    if (A.vent && m % 4 === 0) kit.vent(t, 6 * B, 0.018);
    // la scène change : une petite cloche et un souffle marquent le passage
    if (courante !== ambiance) { if (courante) { kit.souffle(t, 0.7, 0.025, 700, 3600); kit.cloche(t + 0.05, [[HZ(ton + 24), 0.02]]); } courante = ambiance; }
  }
  function boucle() {
    if (!ac || detruit) return;
    // l'ambiance demandée ne change qu'au début d'une mesure
    while (debut + mesure * 4 * B < ac.currentTime + 1.6) { if (suivante) { ambiance = suivante; suivante = null; } mesureSuivante(mesure, debut + mesure * 4 * B); mesure++; }
  }
  return {
    /** Démarre (depuis un geste). Vrai si la musique joue. */
    async demarrer() {
      if (detruit || joue) return joue;
      const C = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!creerContexte && !C) return false;
      try {
        ac = creerContexte ? creerContexte() : new C();
        if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 1500))]);
        if (ac.state !== 'running' || detruit) { try { await ac.close(); } catch { /* déjà fermé */ } ac = null; return false; }
        kit = fabriquerKit(ac, 0, false, volume, { duree: 3600, enveloppe: false });
        kit.maitre.gain.cancelScheduledValues(ac.currentTime); kit.maitre.gain.setValueAtTime(0.0001, ac.currentTime); kit.maitre.gain.exponentialRampToValueAtTime(niveau, ac.currentTime + 2.2);
        debut = ac.currentTime + 0.15; mesure = 0; courante = null; joue = true;
        minuteur = setInterval(boucle, 220); boucle();
        return true;
      } catch { ac = null; joue = false; return false; }
    },
    /** Change d'ambiance (à la mesure suivante). */
    ambiance(nom) { if (AMBIANCES[nom]) { if (!joue) ambiance = nom; else if (nom !== ambiance) suivante = nom; } },
    joue: () => joue,
    /** Fondu court puis fermeture du contexte. Les ambiances demandées avant le départ sont conservées. */
    arreter() {
      if (!ac) { joue = false; return; }
      clearInterval(minuteur); joue = false;
      const c = ac, k = kit; ac = null; kit = null;
      try { const t = c.currentTime; k.maitre.gain.cancelScheduledValues(t); k.maitre.gain.setValueAtTime(Math.max(k.maitre.gain.value, 0.0001), t); k.maitre.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); } catch { /* contexte déjà fermé */ }
      setTimeout(() => { try { c.close(); } catch { /* déjà fermé */ } }, 650);
    },
    detruire() { detruit = true; this.arreter(); },
  };
}

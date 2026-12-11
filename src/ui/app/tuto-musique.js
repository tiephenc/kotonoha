// KOTONOHA · présentation de premier lancement : la musique du film. Composition ORIGINALE (aucune piste, aucune mélodie existante),
// synthétisée en direct avec le moteur et les instruments de l'ouverture (ouverture-son.js). Ambient instrumental, très en retrait :
// nappe douce, quelques notes de koto, de boîte à musique ou de cloche sur un thème pentatonique de huit mesures, arpège clairsemé,
// tempo lent (52 à la noire), sans voix ni percussions ; la couleur change selon le groupe de scènes (forêt, étude, voyage, nuit, final),
// à la mesure suivante, sans coupure. Rien ne démarre avant un geste ; l'arrêt est un fondu court suivi de la fermeture du contexte audio.
import { fabriquerKit, HZ } from './ouverture-son.js';

const TEMPO = 52, B = 60 / TEMPO;                 // une noire : lent, presque suspendu
const MODES = { maj: [0, 2, 4, 7, 9], in: [0, 2, 3, 7, 8] };
/** Groupe d'ambiance de chaque étape. */
export const AMBIANCE_DE = Object.freeze({ bonjour: 'foret', but: 'foret', apprendre: 'etude', pratiquer: 'etude', conseils: 'etude', session: 'etude', depart: 'etude', rythme: 'etude',
  explorer: 'voyage', perso: 'voyage', compte: 'voyage', regles: 'voyage', secrets: 'nuit', createur: 'nuit', fin: 'final' });
// Ambient instrumental : nappe douce (ondes sinus légèrement désaccordées), quelques notes de koto, de boîte à musique ou de cloche,
// arpège clairsemé ; ni voix, ni percussions.
const AMBIANCES = {
  foret: { mode: 'maj', tonique: 62, melodie: 'koto', arpege: 0.5, nappe: 1, vent: 1 },
  etude: { mode: 'maj', tonique: 62, melodie: 'boite', arpege: 0.35, nappe: 0.8, rhodes: 1 },
  voyage: { mode: 'maj', tonique: 64, melodie: 'koto', arpege: 0.6, nappe: 1 },
  nuit: { mode: 'in', tonique: 62, melodie: 'cloche', arpege: 0.3, nappe: 1.1, vent: 1 },
  final: { mode: 'maj', tonique: 62, melodie: 'boite', arpege: 0.7, nappe: 1.2, rhodes: 1 },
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
  const niveau = 0.48 * Math.min(1, Math.max(0.0005, volume)) * 0.7;       // musique de fond, très en retrait

  /** Nappe : deux ondes sinus à peine désaccordées, attaque et relâche lentes, envoyées dans la réverbération. */
  const nappe = (notes, t, dur, n) => {
    for (const m of notes) for (const d of [-4, 4]) {
      const g = kit.vers(kit.env(t, Math.min(2.5, dur * 0.35), Math.max(0.1, dur * 0.3), dur * 0.5, n), kit.maitre, kit.envoi);
      kit.osc('sine', HZ(m), t, dur + 0.2, g, d);
    }
  };
  function mesureSuivante(m, t) {
    const A = AMBIANCES[ambiance], mode = A.mode, ton = A.tonique, phrase = THEME[m % 8], [racine, tierce] = ACCORDS[mode][m % 4], base = ton - 12 + racine;
    const accord = [base, base + 7, base + 12, base + 12 + tierce];
    // thème clairsemé : une mesure sur deux, et seulement ses notes tenues
    if (m % 2 === 0) for (const [temps, degre, dur] of phrase) {
      if (dur < 1) continue;
      const tt = t + temps * B, d = dur * B, f = HZ(hauteur(mode, ton, degre));
      if (A.melodie === 'koto') kit.koto(f, tt, 0.045, Math.min(2.6, d + 1.2));
      else if (A.melodie === 'boite') kit.boite(f * 2, tt, 0.026, Math.min(1.8, d + 0.8));
      else kit.cloche(tt, [[f * 2, 0.016], [f * 4, 0.004]]);
    }
    // arpège très doux, en noires
    if (A.arpege) [0, 2, 1, 3].forEach((k, i) => kit.koto(HZ(accord[k] + 12), t + i * B + 0.02, 0.016 * A.arpege, 1.6));
    // nappe sur deux mesures, basse ronde au piano électrique
    if (m % 2 === 0 && A.nappe) nappe([accord[0], accord[1], accord[3]], t, 8 * B + 1, 0.007 * A.nappe);
    if (A.rhodes && m % 2 === 0) kit.rhodes([accord[0], accord[1]], t, 6 * B, 0.014);
    if (A.vent && m % 4 === 0) kit.vent(t, 6 * B, 0.01);
    // la scène change : un souffle à peine audible marque le passage
    if (courante !== ambiance) { if (courante) kit.souffle(t, 0.9, 0.01, 700, 3200); courante = ambiance; }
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

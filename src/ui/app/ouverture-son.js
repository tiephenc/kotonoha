// KOTONOHA · bande sonore de l'ouverture, synthétisée en direct (Web Audio, aucun fichier) : un moteur (contexte, bus, réverbération,
// écho, pleurage de bande) et une boîte d'instruments ; chaque saison a sa propre composition, calée sur sa scène (musiques.js).
// Peut démarrer en cours de route (après la porte, ou bouton « ♪ Activer le son ») : les évènements passés sont sautés, les nappes
// reprennent en fondu.
import { PROGRAMMES, RESUMES } from './ouverture/musiques.js';

export const HZ = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const FIN = 6.4;
const FONDU = 5.85;

function reverberation(ac, duree = 2.6, decroissance = 2.5) {
  const n = Math.floor(ac.sampleRate * duree), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decroissance; }
  const conv = ac.createConvolver(); conv.buffer = buf; return conv;
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

/** Prépare la bande (contexte audio, peut-être suspendu par le navigateur). */
export function creerBande({ reduit = false, saison = 'hiver', volume = 1 } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return { demarrer: async () => false, joue: () => false, eteindre() {}, couper() {} };
  const ac = new AC();
  let programmee = false, eteinte = false, maitre = null;
  const fermer = () => { if (ac.state !== 'closed') ac.close().catch(() => {}); };
  return {
    /** Démarre au temps `depuis` (secondes depuis le début de l'image). Vrai si le son joue. */
    async demarrer(depuis, geste) {
      if (eteinte) return false;
      if (ac.state !== 'running') { try { await Promise.race([ac.resume(), attendre(geste ? 1500 : 300)]); } catch { /* refusé */ } }
      if (ac.state !== 'running') return false;
      if (!programmee) { programmee = true; maitre = programmer(ac, reduit ? Math.max(0, depuis) : depuis, reduit, saison, volume); setTimeout(fermer, (FIN - depuis + 0.8) * 1000); }
      return true;
    },
    joue: () => programmee && !eteinte && ac.state === 'running',
    eteindre() {
      if (eteinte) return; eteinte = true;
      if (maitre) { const t = ac.currentTime; maitre.gain.cancelScheduledValues(t); maitre.gain.setValueAtTime(Math.max(maitre.gain.value, 0.0001), t); maitre.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); setTimeout(fermer, 500); }
      else fermer();
    },
    couper() { eteinte = true; fermer(); },
  };
}

/** Moteur de synthèse (bus, réverbération, écho, pleurage) et boîte d'instruments, partagés avec la bande de la présentation (tuto-musique.js). */
export function fabriquerKit(ac, depuis, reduit, volume, { duree = FIN, enveloppe = true } = {}) {
  const plein = 0.62 * Math.min(1, Math.max(0.0005, volume)); // niveau du bus maître
  const t0 = ac.currentTime + 0.03 - depuis; // temps audio du début de l'image
  const T = (rel) => t0 + rel;
  const maintenant = T(depuis);
  const maitre = ac.createGain();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  maitre.connect(comp).connect(ac.destination);
  const rev = reverberation(ac), envoi = ac.createGain(); envoi.gain.value = 0.32; envoi.connect(rev).connect(maitre);
  const echo = ac.createDelay(1), retour = ac.createGain(), echoSortie = ac.createGain();
  echo.delayTime.value = 0.3; retour.gain.value = 0.3; echoSortie.gain.value = 0.35;
  echo.connect(retour).connect(echo); echo.connect(echoSortie).connect(maitre); echoSortie.connect(envoi);
  // léger pleurage de bande magnétique
  const wow = ac.createOscillator(), wowAmp = ac.createGain(); wow.frequency.value = 0.6; wowAmp.gain.value = 4; wow.connect(wowAmp); wow.start(maintenant); wow.stop(T(duree) + 0.5);
  if (enveloppe) {
  const fin = reduit ? maintenant + 1.6 : T(FIN);
  maitre.gain.setValueAtTime(0.0001, maintenant);
  maitre.gain.exponentialRampToValueAtTime(plein, maintenant + (depuis > 0.3 ? 0.25 : 0.05));
  maitre.gain.setValueAtTime(plein, reduit ? fin - 0.5 : T(FONDU));
  maitre.gain.exponentialRampToValueAtTime(0.0001, fin);
  } else maitre.gain.value = plein;

  const osc = (type, f, debut, duree, dest, detune = 0) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; wowAmp.connect(o.detune);
    o.connect(dest); o.start(debut); o.stop(debut + duree); return o;
  };
  const env = (debut, attaque, tenue, relache, niveau) => {
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, debut);
    g.gain.exponentialRampToValueAtTime(niveau, debut + attaque);
    g.gain.setValueAtTime(niveau, debut + attaque + tenue);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + attaque + tenue + relache);
    return g;
  };
  const vers = (g, ...dest) => { for (const d of dest) g.connect(d); return g; };
  // évènement bref : sauté s'il est passé ; nappe : reprise en fondu si on arrive en cours de route
  const bref = (rel, fn) => { if (rel >= depuis - 0.02) fn(T(rel)); };
  const nappe = (rel, duree, fn) => { const f = rel + duree; if (f <= depuis + 0.1) return; const d = Math.max(rel, depuis); fn(T(d), f - d, d > rel); };
  const bruit = (duree) => { const n = Math.floor(ac.sampleRate * duree), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const src = ac.createBufferSource(); src.buffer = b; return src; };
  const pince = (f, debut, niveau, type = 'sawtooth', ouverture = 2600, duree = 0.4) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 7;
    filtre.frequency.setValueAtTime(ouverture, debut); filtre.frequency.exponentialRampToValueAtTime(280, debut + duree * 0.8);
    filtre.connect(vers(env(debut, 0.005, 0.02, duree, niveau), maitre, echo, envoi));
    osc(type, f, debut, duree + 0.1, filtre); osc('square', f * 1.002, debut, duree + 0.1, filtre, 6);
  };
  const grosseCaisse = (t, niveau = 0.55) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.28);
    o.connect(vers(env(t, 0.003, 0.04, 0.35, niveau), maitre)); o.start(t); o.stop(t + 0.5);
  };
  const caisseClaire = (t, niveau = 0.22) => {
    const src = bruit(0.4), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
    src.connect(bp).connect(vers(env(t, 0.002, 0.02, 0.2, niveau), maitre, envoi)); src.start(t);
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.1);
    o.connect(vers(env(t, 0.002, 0.01, 0.12, niveau * 0.7), maitre)); o.start(t); o.stop(t + 0.2);
  };
  const cymbale = (t, duree = 1.6, niveau = 0.06) => {
    const src = bruit(duree), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
    src.connect(hp).connect(vers(env(t, 0.004, 0.05, duree - 0.1, niveau), maitre, envoi)); src.start(t);
  };
  const balayage = (t, de, a, duree, niveau, type = 'sine') => {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + duree);
    o.connect(vers(env(t, 0.01, duree * 0.6, duree * 0.4, niveau), maitre, envoi)); o.start(t); o.stop(t + duree + 0.05);
  };
  const cloche = (debut, notes = [[HZ(86), 0.055], [HZ(81), 0.04]]) => {
    for (const [f, niveau] of notes) {
      const p = ac.createOscillator(), mod = ac.createOscillator(), indice = ac.createGain();
      p.frequency.value = f; mod.frequency.value = f * 3.5;
      indice.gain.setValueAtTime(f * 2.2, debut); indice.gain.exponentialRampToValueAtTime(f * 0.05, debut + 1.4);
      mod.connect(indice).connect(p.frequency);
      p.connect(vers(env(debut, 0.004, 0.05, 1.8, niveau), maitre, envoi, echo));
      p.start(debut); mod.start(debut); p.stop(debut + 2.2); mod.stop(debut + 2.2);
    }
  };
  const accord = (debut, duree, notes, niveau, coupure, tard) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = coupure; filtre.Q.value = 2;
    filtre.connect(vers(env(debut, tard ? 0.2 : 0.02, Math.max(0.1, duree - 0.8), 0.6, niveau), maitre, envoi));
    for (const m of notes) { osc('sawtooth', HZ(m), debut, duree, filtre, -8); osc('sawtooth', HZ(m), debut, duree, filtre, 8); }
    return filtre;
  };

  // ——— instruments ajoutés pour les saisons ———
  /** Corde pincée (koto) : triangle et harmonique, attaque sèche, filtre qui se referme. */
  const koto = (f, debut, niveau = 0.08, duree = 1.2) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 3;
    filtre.frequency.setValueAtTime(f * 8, debut); filtre.frequency.exponentialRampToValueAtTime(f * 1.5, debut + duree * 0.6);
    filtre.connect(vers(env(debut, 0.003, 0.01, duree, niveau), maitre, envoi, echo));
    osc('triangle', f, debut, duree + 0.1, filtre); osc('sawtooth', f * 2.001, debut, 0.25, filtre);
  };
  /** Boîte à musique / célesta : sinus aigu et partiel inharmonique, décroissance rapide. */
  const boite = (f, debut, niveau = 0.05, duree = 0.9) => {
    const g = vers(env(debut, 0.002, 0.01, duree, niveau), maitre, envoi);
    osc('sine', f, debut, duree + 0.1, g); const g2 = vers(env(debut, 0.002, 0.005, duree * 0.3, niveau * 0.4), maitre); osc('sine', f * 4.2, debut, duree * 0.4, g2);
  };
  /** Tambour taiko : sinus grave qui chute, peau (bruit filtré). */
  const taiko = (t, niveau = 0.55, f = 95) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.4);
    o.connect(vers(env(t, 0.004, 0.06, 0.55, niveau), maitre, envoi)); o.start(t); o.stop(t + 0.75);
    const src = bruit(0.15), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; src.connect(lp).connect(vers(env(t, 0.002, 0.01, 0.1, niveau * 0.3), maitre)); src.start(t);
  };
  /** Bord du taiko (« ka ») : clic sec. */
  const ka = (t, niveau = 0.12) => { const src = bruit(0.05), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 3; src.connect(bp).connect(vers(env(t, 0.001, 0.005, 0.04, niveau), maitre, envoi)); src.start(t); };
  /** Charleston fermé / shaker. */
  const shaker = (t, niveau = 0.03) => { const src = bruit(0.06), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500; src.connect(hp).connect(vers(env(t, 0.004, 0.01, 0.04, niveau), maitre)); src.start(t); };
  /** Crépitement (feu d'artifice) : grains de bruit brefs, éparpillés. */
  const crepite = (t, duree = 0.8, niveau = 0.06) => { for (let k = 0; k < 26; k++) { const d = t + Math.random() * duree, src = bruit(0.02), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500 + Math.random() * 4000; src.connect(hp).connect(vers(env(d, 0.001, 0.002, 0.03, niveau * (0.4 + Math.random() * 0.6)), maitre, envoi)); src.start(d); } };
  /** Bourdonnement de tube néon (50 Hz et harmoniques), entre debut et fin. */
  const bourdon = (debut, duree, niveau = 0.02) => { const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 400; bp.Q.value = 1.5; bp.connect(vers(env(debut, 0.05, Math.max(0.05, duree - 0.15), 0.1, niveau), maitre)); osc('sawtooth', 100, debut, duree, bp); osc('square', 150, debut, duree, bp); };
  /** Basse slappée : attaque claquée, note brève. */
  const slap = (f, t, niveau = 0.2, duree = 0.22) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 6; filtre.frequency.setValueAtTime(2400, t); filtre.frequency.exponentialRampToValueAtTime(300, t + duree);
    filtre.connect(vers(env(t, 0.002, 0.02, duree, niveau), maitre)); osc('sawtooth', f, t, duree + 0.05, filtre); osc('square', f / 2, t, duree + 0.05, filtre);
  };
  /** Piano électrique (Rhodes) : synthèse FM douce, léger trémolo. */
  const rhodes = (notes, t, duree = 1.1, niveau = 0.04) => {
    for (const m of notes) {
      const f = HZ(m), p = ac.createOscillator(), mod = ac.createOscillator(), indice = ac.createGain();
      p.frequency.value = f; mod.frequency.value = f; indice.gain.setValueAtTime(f * 1.6, t); indice.gain.exponentialRampToValueAtTime(f * 0.2, t + 0.5);
      mod.connect(indice).connect(p.frequency); p.connect(vers(env(t, 0.004, 0.05, duree, niveau), maitre, envoi, echo));
      p.start(t); mod.start(t); p.stop(t + duree + 0.2); mod.stop(t + duree + 0.2);
    }
  };
  /** Cuivres synthétiques : dents de scie désaccordées, filtre qui s'ouvre puis se referme. */
  const cuivres = (notes, t, duree = 0.35, niveau = 0.06) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 2; filtre.frequency.setValueAtTime(600, t); filtre.frequency.exponentialRampToValueAtTime(3800, t + 0.06); filtre.frequency.exponentialRampToValueAtTime(900, t + duree);
    filtre.connect(vers(env(t, 0.02, duree * 0.5, duree * 0.6, niveau), maitre, envoi));
    for (const m of notes) { osc('sawtooth', HZ(m), t, duree + 0.3, filtre, -10); osc('sawtooth', HZ(m), t, duree + 0.3, filtre, 10); }
  };
  /** Tom qui descend (roulement). */
  const tom = (t, f = 180, niveau = 0.3) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.25); o.connect(vers(env(t, 0.003, 0.03, 0.25, niveau), maitre, envoi)); o.start(t); o.stop(t + 0.35); };
  /** Chœur : sinus désaccordés avec vibrato, attaque lente. */
  const choeur = (notes, debut, duree, niveau, tard) => {
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    lp.connect(vers(env(debut, tard ? 0.3 : 0.8, Math.max(0.1, duree - 1.4), 0.6, niveau), maitre, envoi));
    const vib = ac.createOscillator(), vibA = ac.createGain(); vib.frequency.value = 5; vibA.gain.value = 9; vib.connect(vibA); vib.start(debut); vib.stop(debut + duree + 0.1);
    for (const m of notes) for (const d of [-7, 0, 7]) { const o = osc(d ? 'sine' : 'triangle', HZ(m), debut, duree, lp, d); vibA.connect(o.detune); }
  };
  /** Souffle de vent : bruit filtré qui balaie lentement. */
  const vent = (debut, duree, niveau = 0.03) => { const src = bruit(duree), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(500, debut); bp.frequency.linearRampToValueAtTime(1400, debut + duree / 2); bp.frequency.linearRampToValueAtTime(600, debut + duree); src.connect(bp).connect(vers(env(debut, duree * 0.3, duree * 0.3, duree * 0.4, niveau), maitre, envoi)); src.start(debut); };
  /** Souffle bref (froissement, déroulé) : bruit passe-bande qui monte. */
  const souffle = (t, duree = 0.5, niveau = 0.05, de = 600, a = 5000) => { const src = bruit(duree + 0.1), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(de, t); bp.frequency.exponentialRampToValueAtTime(a, t + duree); src.connect(bp).connect(vers(env(t, duree * 0.4, duree * 0.2, duree * 0.4, niveau), maitre, envoi)); src.start(t); };

  const kit = { plein, ac, HZ, T, bref, nappe, osc, env, vers, bruit, maitre, echo, envoi, pince, grosseCaisse, caisseClaire, cymbale, balayage, cloche, accord,
    koto, boite, taiko, ka, shaker, crepite, bourdon, slap, rhodes, cuivres, tom, choeur, vent, souffle, maintenant };
  return kit;
}

function programmer(ac, depuis, reduit, saison, volume) {
  const kit = fabriquerKit(ac, depuis, reduit, volume);
  const { maitre } = kit;
  if (reduit) { RESUMES[saison]?.(kit); return maitre; }
  (PROGRAMMES[saison] ?? PROGRAMMES.hiver)(kit);
  return maitre;
}

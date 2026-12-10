// KOTONOHA · bande sonore de l'ouverture (« Le renard de 1984 »), synthétisée en direct (Web Audio, aucun fichier), dans l'esprit
// des génériques synthétiques des années 80, calée sur l'image (ouverture.js, 6,4 s) :
//  0,0 s  mise sous tension (balayage montant, déclic) ; 0,3 s le point rouge : coup de grosse caisse ;
//  0,55 s une note brève par bande du soleil, en montant ; arpège en doubles croches (gamme miyako-bushi : ré, mi♭, sol, la, si♭)
//         sur une basse dont le filtre s'ouvre ; 0,9 s souffle des anneaux ; 1,4 s nappe qui monte pendant le tracé du renard ;
//  2,72 s le renard s'allume : accord frappé, caisse claire ; 3,2 s une note pincée par lettre ; 3,85 s glissando des ombres ;
//  4,0 s  la frappe : grosse caisse, caisse claire, cymbale, accord tenu ; 4,35 s cloche FM (言の葉) ; 4,6 s scintillements ;
//  5,85 s extinction (balayage descendant).
// Peut démarrer en cours de route (après la porte, ou bouton « ♪ Activer le son ») : les évènements passés sont sautés, les nappes
// reprennent en fondu.
const HZ = (midi) => 440 * 2 ** ((midi - 69) / 12);
const GAMME = [0, 1, 5, 7, 8]; // ré, mi♭, sol, la, si♭
const note = (degre, octave) => 50 + 12 * (octave - 3) + GAMME[((degre % 5) + 5) % 5] + 12 * Math.floor(degre / 5);
export const FIN = 6.4;
const FONDU = 5.85;

function reverberation(ac, duree = 2.6, decroissance = 2.5) {
  const n = Math.floor(ac.sampleRate * duree), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decroissance; }
  const conv = ac.createConvolver(); conv.buffer = buf; return conv;
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

/** Prépare la bande (contexte audio, peut-être suspendu par le navigateur). */
export function creerBande({ reduit = false } = {}) {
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
      if (!programmee) { programmee = true; maitre = programmer(ac, reduit ? Math.max(0, depuis) : depuis, reduit); setTimeout(fermer, (FIN - depuis + 0.8) * 1000); }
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

function programmer(ac, depuis, reduit) {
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
  const wow = ac.createOscillator(), wowAmp = ac.createGain(); wow.frequency.value = 0.6; wowAmp.gain.value = 4; wow.connect(wowAmp); wow.start(maintenant); wow.stop(T(FIN) + 0.5);
  const fin = reduit ? maintenant + 1.6 : T(FIN);
  maitre.gain.setValueAtTime(0.0001, maintenant);
  maitre.gain.exponentialRampToValueAtTime(0.62, maintenant + (depuis > 0.3 ? 0.25 : 0.05));
  maitre.gain.setValueAtTime(0.62, reduit ? fin - 0.5 : T(FONDU));
  maitre.gain.exponentialRampToValueAtTime(0.0001, fin);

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

  if (reduit) {
    grosseCaisse(maintenant + 0.02, 0.4);
    accord(maintenant, 1.6, [50, 55, 57, 62], 0.08, 1400, false);
    cloche(maintenant + 0.2);
    return maitre;
  }

  // mise sous tension
  bref(0, (t) => { balayage(t, 70, 1800, 0.22, 0.05, 'sawtooth'); const src = bruit(0.05), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; src.connect(hp).connect(vers(env(t + 0.2, 0.001, 0.005, 0.04, 0.12), maitre)); src.start(t + 0.2); });
  // le point rouge
  bref(0.3, (t) => grosseCaisse(t, 0.5));
  // bandes du soleil : une note brève chacune, en montant
  for (let i = 0; i < 8; i++) bref(0.55 + 0.075 * i, (t) => pince(HZ(note(i, 5)), t, 0.035, 'square', 4000, 0.12));
  // basse et arpège : doubles croches à 150 noires/min (0,1 s), filtre qui s'ouvre jusqu'à l'allumage du renard
  nappe(0.5, 2.3, (d, duree, tard) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 5;
    filtre.frequency.setValueAtTime(180, d); filtre.frequency.exponentialRampToValueAtTime(1400, d + duree);
    filtre.connect(vers(env(d, tard ? 0.2 : 0.3, Math.max(0.1, duree - 0.5), 0.2, 0.12), maitre));
    osc('sawtooth', HZ(38), d, duree, filtre, -6); osc('sawtooth', HZ(38), d, duree, filtre, 6);
  });
  const ARPEGE = [0, 2, 3, 4, 5, 4, 3, 2];
  for (let k = 0; k < 22; k++) { const r = 0.6 + 0.1 * k; bref(r, (t) => pince(HZ(note(ARPEGE[k % 8], 4)), t, 0.03 + 0.0015 * k, 'sawtooth', 900 + 110 * k, 0.09)); }
  for (const r of [0.8, 1.2, 1.6, 2.0, 2.4]) bref(r, (t) => grosseCaisse(t, 0.28));
  // souffle des anneaux
  bref(0.9, (t) => { const src = bruit(0.9), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(5000, t + 0.8); src.connect(bp).connect(vers(env(t, 0.2, 0.3, 0.35, 0.05), maitre, envoi)); src.start(t); });
  // nappe montante pendant le tracé du renard
  nappe(1.4, 1.4, (d, duree, tard) => { const f = accord(d, duree, [62, 67, 69], 0.035, 500, tard); f.frequency.setValueAtTime(500, d); f.frequency.exponentialRampToValueAtTime(3500, d + duree); });
  // le renard s'allume
  bref(2.72, (t) => { grosseCaisse(t, 0.5); caisseClaire(t); cymbale(t, 0.9, 0.04); });
  nappe(2.72, 0.5, (d, duree, tard) => accord(d, duree, [50, 57, 62, 65], 0.08, 2400, tard));
  // une note par lettre
  for (let i = 0; i < 8; i++) bref(3.2 + 0.075 * i, (t) => pince(HZ(note(i + 2, 4)), t, 0.06, 'sawtooth', 3600, 0.25));
  // glissando des ombres
  bref(3.85, (t) => balayage(t, 300, 1200, 0.15, 0.03, 'triangle'));
  // la frappe
  bref(4.0, (t) => { grosseCaisse(t, 0.6); caisseClaire(t, 0.26); cymbale(t, 1.8, 0.07); balayage(t, 2400, 90, 0.4, 0.03, 'square'); });
  nappe(4.0, FIN - 4.0, (d, duree, tard) => {
    accord(d, duree, [50, 55, 57, 62, 69], 0.075, 1800, tard);
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 220;
    filtre.connect(vers(env(d, 0.02, Math.max(0.1, duree - 0.6), 0.5, 0.14), maitre));
    osc('sawtooth', HZ(26), d, duree, filtre); osc('square', HZ(38), d, duree, filtre, 5);
  });
  // 言の葉
  bref(4.35, (t) => cloche(t));
  // scintillements (étincelles)
  for (const r of [4.7, 5.0, 5.3]) bref(r, (t) => cloche(t, [[HZ(note(9, 5)), 0.025], [HZ(note(7, 6)), 0.015]]));
  bref(4.6, (t) => { const src = bruit(0.9), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; src.connect(hp).connect(vers(env(t, 0.3, 0.1, 0.45, 0.025), maitre, envoi)); src.start(t); });
  // extinction
  bref(FONDU, (t) => balayage(t, 1400, 45, 0.45, 0.05, 'sawtooth'));
  return maitre;
}

// KOTONOHA · présentation : registre des scènes du film (une par étape de tuto-logique.js). `fond` : calques de décor ; `plateau` :
// illustration de ce que le renard explique ; `renard` : pose de repos et position sur le plateau (x en pixels de la grille 192 × 144).
import * as A from './tuto-decors-a.js';

export const DECORS = {
  bonjour: { fond: A.fondBonjour, plateau: A.plateauBonjour, renard: { pose: 'reverence', x: 10 }, ciel: 'aube' },
  but: { fond: A.fondBut, plateau: A.plateauBut, renard: { pose: 'assis', x: 6 }, ciel: 'jour' },
  apprendre: { fond: A.fondApprendre, plateau: A.plateauApprendre, renard: { pose: 'montre', x: 4 }, ciel: 'jour' },
  pratiquer: { fond: A.fondPratiquer, plateau: A.plateauPratiquer, renard: { pose: 'debout', x: 2 }, ciel: 'soir' },
  explorer: { fond: A.fondExplorer, plateau: A.plateauExplorer, renard: { pose: 'montre', x: 0 }, ciel: 'jour' },
};
for (const id of ['secrets', 'conseils', 'session', 'depart', 'rythme', 'perso', 'compte', 'regles', 'createur', 'fin']) DECORS[id] ??= DECORS.bonjour;

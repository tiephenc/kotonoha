// KOTONOHA · présentation : registre des scènes du film (une par étape de tuto-logique.js). `fond` : calques de décor ; `plateau` :
// illustration de ce que le renard explique ; `renard` : pose de repos et position sur le plateau (x en unités de la grille 192 × 144) ;
// `sol` : couleur du sol, prolongée derrière la boîte de dialogue.
import * as A from './tuto-decors-a.js';
import * as B from './tuto-decors-b.js';

export const DECORS = {
  bonjour: { fond: A.fondBonjour, plateau: A.plateauBonjour, renard: { pose: 'reverence', x: 10 }, sol: '#3E7A42' },
  but: { fond: A.fondBut, plateau: A.plateauBut, renard: { pose: 'assis', x: 6 }, sol: '#4E8A44' },
  apprendre: { fond: A.fondApprendre, plateau: A.plateauApprendre, renard: { pose: 'montre', x: 4 }, sol: '#8F8B46' },
  pratiquer: { fond: A.fondPratiquer, plateau: A.plateauPratiquer, renard: { pose: 'debout', x: 2 }, sol: '#7C7638' },
  explorer: { fond: A.fondExplorer, plateau: A.plateauExplorer, renard: { pose: 'montre', x: 0 }, sol: '#4E8A44' },
  secrets: { fond: B.fondSecrets, plateau: B.plateauSecrets, renard: { pose: 'assis', x: 4 }, sol: '#0F3A30' },
  conseils: { fond: B.fondConseils, plateau: B.plateauConseils, renard: { pose: 'montre', x: 2 }, sol: '#3E7A38' },
  session: { fond: B.fondSession, plateau: B.plateauSession, renard: { pose: 'debout', x: 2 }, sol: '#9A9648' },
  depart: { fond: B.fondDepart, plateau: B.plateauDepart, renard: { pose: 'montre', x: 2 }, sol: '#3F7F3A' },
  rythme: { fond: B.fondRythme, plateau: B.plateauRythme, renard: { pose: 'assis', x: 4 }, sol: '#7A4E2E' },
  perso: { fond: B.fondPerso, plateau: B.plateauPerso, renard: { pose: 'debout', x: 2 }, sol: '#4A301C' },
  compte: { fond: B.fondCompte, plateau: B.plateauCompte, renard: { pose: 'assis', x: 6 }, sol: '#4E8A44' },
  regles: { fond: B.fondRegles, plateau: B.plateauRegles, renard: { pose: 'debout', x: 2 }, sol: '#7E7E40' },
  createur: { fond: B.fondCreateur, plateau: B.plateauCreateur, renard: { pose: 'assis', x: 4 }, sol: '#241A2C' },
  fin: { fond: B.fondFin, plateau: B.plateauFin, renard: { pose: 'retour', x: 56 }, sol: '#2A3F34' },
};

// KOTONOHA · présentation : registre des scènes du film (une par étape de tuto-logique.js). `fond` : calques de décor (toiles
// L × H, atténuées par le film) ; `plateau` : les accessoires de ce que le renard explique (tuto-accessoires.js, grille 192 × 144) ;
// `renard` : pose de repos et position (x en unités de la grille ; le renard est à gauche, les accessoires à droite).
import * as A from './tuto-decors-a.js';
import * as B from './tuto-decors-b.js';
import { ACCESSOIRES } from './tuto-accessoires.js';

export const DECORS = {
  bonjour: { fond: A.fondBonjour, plateau: ACCESSOIRES.bonjour, renard: { pose: 'reverence', x: 2 } },
  but: { fond: A.fondBut, plateau: ACCESSOIRES.but, renard: { pose: 'assis', x: 2 } },
  apprendre: { fond: A.fondApprendre, plateau: ACCESSOIRES.apprendre, renard: { pose: 'montre', x: 2 } },
  pratiquer: { fond: A.fondPratiquer, plateau: ACCESSOIRES.pratiquer, renard: { pose: 'debout', x: 2 } },
  explorer: { fond: A.fondExplorer, plateau: ACCESSOIRES.explorer, renard: { pose: 'montre', x: 2 } },
  secrets: { fond: B.fondSecrets, plateau: ACCESSOIRES.secrets, renard: { pose: 'assis', x: 2 } },
  conseils: { fond: B.fondConseils, plateau: ACCESSOIRES.conseils, renard: { pose: 'montre', x: 2 } },
  session: { fond: B.fondSession, plateau: ACCESSOIRES.session, renard: { pose: 'debout', x: 2 } },
  depart: { fond: B.fondDepart, plateau: ACCESSOIRES.depart, renard: { pose: 'montre', x: 2 } },
  rythme: { fond: B.fondRythme, plateau: ACCESSOIRES.rythme, renard: { pose: 'assis', x: 2 } },
  perso: { fond: B.fondPerso, plateau: ACCESSOIRES.perso, renard: { pose: 'debout', x: 2 } },
  compte: { fond: B.fondCompte, plateau: ACCESSOIRES.compte, renard: { pose: 'assis', x: 2 } },
  regles: { fond: B.fondRegles, plateau: ACCESSOIRES.regles, renard: { pose: 'debout', x: 2 } },
  createur: { fond: B.fondCreateur, plateau: ACCESSOIRES.createur, renard: { pose: 'assis', x: 2 } },
  fin: { fond: B.fondFin, plateau: ACCESSOIRES.fin, renard: { pose: 'retour', x: 4 } },
};

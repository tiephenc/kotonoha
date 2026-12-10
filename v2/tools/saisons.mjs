// KOTONOHA 2 · génère src/ui/app/saisons.css à partir des palettes des saisons : node v2/tools/saisons.mjs v2/src/ui/app/saisons.css
// Contrastes à vérifier après chaque changement (tests navigateur axe-core, jour et nuit, quatre saisons).
import { writeFileSync } from 'node:fs';
const P = {
 automne: { nom: 'automne (bordeaux, ocre, brun, cuivre, crème)',
  jour: { bg: '#F3E3C3', surface: '#FBF1DB', s2: '#EBD5A9', text: '#2B1A10', text2: '#4A3020', text3: '#6A4A30', action: '#6F1D1B', onAction: '#FFE6A7', link: '#6F1D1B', accent: '#7E2B1F', noren: '#432818', noren2: '#2E1B10', onDye: '#FFE6A7', matcha: '#99582A', matchaT: '#6B3E1C', lamp: '#BB9457', pan: '#6F1D1B', kaki: '#99582A', field: '#6F1D1B', fieldAcc: '#FFE6A7', ink: '34, 20, 12' },
  nuit: { bg: '#1C110B', surface: '#281910', s2: '#382316', text: '#FBECCB', text2: '#E7D2A8', text3: '#CDB287', action: '#E0B46F', onAction: '#1C110B', link: '#EDC489', accent: '#F09A86', noren: '#3E1412', noren2: '#2C0E0D', onDye: '#FFE6A7', matcha: '#C9874E', matchaT: '#D9A06A', lamp: '#BB9457', pan: '#6F1D1B', kaki: '#99582A', field: '#3E1412', fieldAcc: '#E0B46F', ink: '251, 236, 203' } },
 ete: { nom: 'été (olive, sable, orange, corail, rouille)',
  jour: { bg: '#FAEDCB', surface: '#FFF7E3', s2: '#F3D9A0', text: '#2A2410', text2: '#433A18', text3: '#5E5323', action: '#772F1A', onAction: '#FFF1D2', link: '#772F1A', accent: '#8F3A1E', noren: '#585123', noren2: '#433E1A', onDye: '#FFF1D2', matcha: '#585123', matchaT: '#585123', lamp: '#F2A65A', pan: '#772F1A', kaki: '#F58549', field: '#772F1A', fieldAcc: '#FFF1D2', ink: '42, 36, 16' },
  nuit: { bg: '#1B190B', surface: '#26230F', s2: '#363216', text: '#FFF2D3', text2: '#EEDDB0', text3: '#D6C48F', action: '#F2A65A', onAction: '#1B190B', link: '#F6B47C', accent: '#F8A07A', noren: '#4A1F10', noren2: '#36160B', onDye: '#FFF1D2', matcha: '#A89F52', matchaT: '#D6CB7A', lamp: '#EEC170', pan: '#772F1A', kaki: '#F58549', field: '#4A1F10', fieldAcc: '#F2A65A', ink: '255, 242, 211' } },
 printemps: { nom: 'printemps (rouge, vert profond, vert tendre, crème, brun)',
  jour: { bg: '#F1EECF', surface: '#FBF9E7', s2: '#E0E5BC', text: '#2B1A13', text2: '#43291F', text3: '#5E4436', action: '#B81F2B', onAction: '#FFFBEA', link: '#A51C27', accent: '#A51C27', noren: '#226F54', noren2: '#1A5641', onDye: '#F4F0BB', matcha: '#87C38F', matchaT: '#1D5E47', lamp: '#87C38F', pan: '#B81F2B', kaki: '#43291F', field: '#226F54', fieldAcc: '#F4F0BB', ink: '43, 26, 19' },
  nuit: { bg: '#101B15', surface: '#18271F', s2: '#22372C', text: '#F6F3D6', text2: '#E2E3C0', text3: '#C3C9A3', action: '#F07A83', onAction: '#101B15', link: '#F6A0A6', accent: '#F6A0A6', noren: '#43291F', noren2: '#311D15', onDye: '#F4F0BB', matcha: '#87C38F', matchaT: '#9FD3A6', lamp: '#87C38F', pan: '#8E1A24', kaki: '#43291F', field: '#1A5641', fieldAcc: '#F4F0BB', ink: '246, 243, 214' } },
 hiver: { nom: 'hiver (encre bleu nuit, ardoise, mauve, vieux rose, porcelaine : tons poudrés nostalgiques)',
  jour: { bg: '#F2E9E4', surface: '#FAF5F2', s2: '#E6D6D1', text: '#22223B', text2: '#33344F', text3: '#4A4E69', action: '#22223B', onAction: '#F2E9E4', link: '#4A4E69', accent: '#65536A', noren: '#4A4E69', noren2: '#22223B', onDye: '#F2E9E4', matcha: '#9A8C98', matchaT: '#5A4F5E', lamp: '#C9ADA7', pan: '#4A4E69', kaki: '#9A8C98', field: '#22223B', fieldAcc: '#F2E9E4', ink: '34, 34, 59' },
  nuit: { bg: '#16162A', surface: '#22223B', s2: '#2E2F4A', text: '#F2E9E4', text2: '#E3D6D2', text3: '#C9ADA7', action: '#C9ADA7', onAction: '#16162A', link: '#E6CFC9', accent: '#E8C4BC', noren: '#4A4E69', noren2: '#3A3D56', onDye: '#F2E9E4', matcha: '#9A8C98', matchaT: '#C9B8C6', lamp: '#C9ADA7', pan: '#4A4E69', kaki: '#9A8C98', field: '#3A3D56', fieldAcc: '#C9ADA7', ink: '242, 233, 228' } },
};
const bloc = (p, nuit) => `
  --color-bg: ${p.bg}; --color-surface: ${p.surface}; --color-surface-2: ${p.s2};
  --color-text: ${p.text}; --color-text-2: ${p.text2}; --color-text-3: ${p.text3};
  --color-action: ${p.action}; --color-on-action: ${p.onAction}; --color-link: ${p.link}; --color-error: ${p.link};
  --color-light: ${p.lamp}; --color-dye-noren: ${p.noren}; --color-on-dye: ${p.onDye};
  --color-border: rgba(${p.ink}, ${nuit ? '.14' : '.16'}); --color-border-strong: rgba(${p.ink}, ${nuit ? '.3' : '.32'}); --color-field-border: ${p.text3};
  --color-focus: ${p.text}; --color-focus-on-dye: ${p.onDye};
  --v1-noren: ${p.noren}; --v1-noren-2: ${p.noren2}; --v1-rsv: ${p.onDye}; --v1-rsv-2: ${p.onDye}CC;
  --v1-accent-text: ${p.accent}; --v1-matcha: ${p.matcha}; --v1-matcha-text: ${p.matchaT}; --v1-lamp: ${p.lamp}; --v1-kaki: ${p.kaki};
  --v1-line: rgba(${p.ink}, ${nuit ? '.14' : '.16'}); --v1-line-2: rgba(${p.ink}, ${nuit ? '.3' : '.32'}); --v1-paper-3: ${p.s2};
  --v1-field: ${p.field}; --v1-field-type: ${p.onDye}; --v1-field-acc: ${p.fieldAcc};
  --v1-pan-rev: ${p.noren}; --v1-pan-les: ${p.pan}; --v1-pan-def: ${nuit ? p.noren2 : p.noren};
  --garance-pan: ${p.pan}; --mousse: ${p.matcha}; --mousse-texte: ${p.matchaT}; --lanterne: ${p.lamp};
  --plaque: ${p.s2}; --plaque-texte: ${p.text}; --plaque-bord: rgba(${p.ink}, .3); --pierre: ${p.s2}; --pierre-bord: rgba(${p.ink}, .3);`;
let css = `/* KOTONOHA 2 · palettes des saisons (demande de l'utilisateur, décembre 2026) : le site change de couleurs avec la saison
   (automne, été, printemps, hiver) et avec le moment (jour, nuit). Chargée après visage-v1.css : elle ne redéfinit que des jetons
   (couleurs sémantiques de jetons.css et vocabulaire « V1 »), jamais une règle. Contrastes vérifiés (WCAG 2.2 AA, 4,5:1 au moins
   pour tout texte : texte, liens, actions, texte sur teinture). La saison vient de html[data-saison] (theme.js, theme-tot.js) ;
   « classique » (V1 : garance et écru) n'en pose aucune. Fichier généré : modifier les palettes, puis régénérer. */
`;
for (const [s, m] of Object.entries(P)) {
  css += `\n/* ——— ${m.nom} ——— */\n:root[data-saison="${s}"] {${bloc(m.jour, false)}\n}\n:root[data-saison="${s}"][data-theme="nuit"] {${bloc(m.nuit, true)}\n}\n`;
}
// Couleurs écrites en dur dans visage-v1.css (valeurs de la V1) : reprises par les jetons, en saison seulement.
css += `
/* ——— Règles de visage-v1.css aux couleurs fixes de la V1, rendues aux jetons quand une saison est active ——— */
:root[data-saison] .entete::after { background: linear-gradient(var(--v1-kaki), var(--v1-noren-2)); }
:root[data-saison] .entete nav:not(.sous-nav) { border-top-color: var(--v1-kaki); }
:root[data-saison] .accueil-tete::after { background: var(--color-surface); border-top-color: var(--color-text); }
:root[data-saison][data-theme="nuit"] .accueil-tete::after { border-top-color: var(--v1-lamp); }
:root[data-saison] .accueil-tete .tn-date, :root[data-saison] .tn-faits dt { color: var(--v1-accent-text); }
:root[data-saison] .accueil-tete .tete-noren .chapeau, :root[data-saison] .tn-faits { color: var(--color-text); }
:root[data-saison][data-theme="nuit"] .prog-barre, :root[data-saison][data-theme="nuit"] .pq-jauge,
:root[data-saison][data-theme="nuit"] .jeu-jauge, :root[data-saison][data-theme="nuit"] .jeu-quete-barre { background: var(--color-surface-2); }
:root[data-saison] .jour-etape .btn-principal, :root[data-saison] .jour-etape .btn-secondaire:hover:not([aria-disabled="true"]) { color: var(--v1-noren-2); }
:root[data-saison] .lieu:nth-child(4n+2) .lieu-k { --kj: var(--garance-pan); }
:root[data-saison] .lieu:nth-child(4n+3) .lieu-k { --kj: var(--v1-noren); }
:root[data-saison] .lieu:nth-child(4n+4) .lieu-k { --kj: var(--v1-kaki); }
:root[data-saison] .pq-k { color: var(--v1-rsv); }
:root[data-saison] .affiche-renard .kit .fk { fill: var(--v1-noren); }
/* degré « maîtrisé » : texte crème sur la teinture de la saison (le vert de saison est trop clair pour porter du texte) */
:root[data-saison] .vue-maitrise .degre-maitrise { background: var(--v1-noren); border-color: var(--v1-noren); color: var(--v1-rsv); }
`;
writeFileSync(process.argv[2], css);

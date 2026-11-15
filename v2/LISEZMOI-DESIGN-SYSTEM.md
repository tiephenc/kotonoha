# Design system KOTONOHA 2.0 — lot 1 : jetons

Hors projet, non intégré. Source : `docs/conception/06-DESIGN-SYSTEM.md` §1 et §2 (version en vigueur au 15/11/2026).

## Contenu

- `src/ui/jetons.css` : primitifs (06 §2.1, repris de `app/theme.css` à 0ff01aa), typographie, espacements, rayons, couches, mouvement, sémantiques jour et nuit (`:root[data-theme="nuit"]`), et mouvement réduit.
- `tests/unit/jetons.test.mjs` (9 tests), qui vérifie :
  - que chaque sémantique est déclarée pour le jour et pour la nuit, et que la nuit ne redéfinit aucun primitif ;
  - les contrastes WCAG 2.x exigés par 06 sur les trois surfaces ;
  - les valeurs documentées par 06 (15,34 ; 14,04 ; 6,32 ; 6,47 ; 5,84) ;
  - le mouvement réduit.

## Écarts et choix

1. **`--color-focus-on-action`, jeton nouveau [Proposition, complète D-84]**. La nuit, l'action est claire (#F0705F) : la réserve n'y atteint que 2,29:1, sous les 3:1 exigés. Le texte sur action donne 6,32 (jour) et 6,47 (nuit). 06 §5.2 ne documente pour la nuit que la teinture indigo (11,77:1).
2. `--dur-ceremony` vaut 800 ms, une valeur dans la plage « 700 à 900 ms » de 06 §2.7.
3. Les ombres de nuit sont des « valeurs noires » (06 §2.5) : les valeurs exactes sont une proposition.
4. Pas d'alias V1 (`--bg`, `--ink`…) : ils ne servent qu'à `app/*.css` de la V1. La V2 est séparée et n'en a pas besoin (06 §1).
5. Les points de rupture (06 §2.8) ne sont pas des propriétés CSS, car les requêtes de média ne lisent pas les `var()`. Ils seront écrits en clair dans les composants : 1080, 960, 760, 560 et 400 px.
6. **Palette** (corrigé au compte rendu n° 15).
   - Le lot suit 06 §2.1 (`#A3302A`, `#F7F0E0`, `#ECE2CB`), comme `app/theme.css` et `DESIGN.md`.
   - `CLAUDE.md`, ligne 19, est désormais aligné sur 06. La source de vérité et la raison y sont tracées (preuve : `claude-md/PREUVE.md`).
   - *Rectification* : `#D2233F` n'est pas entièrement recouvert par theme.css. Il reste rendu par V1 :
     - `--fire` (11 usages) et `--lacquer` (2) ;
     - la mascotte ;
     - `theme-color`, l'icône et le manifeste.

     Reste à traiter en lot 2 (PAL-RESTE), sur demande seulement, puisque `index.html` est hors périmètre.

## Lot 1, suite : C-BTN et C-FLD (06 §4.1, §4.3, §5.1, §5.2)

- **Fichiers** :
  - `src/ui/composants.css` : n'emploie que des jetons sémantiques ;
  - `src/ui/composants.js` : `KDS.action`, `KDS.saisieJaponaise`, `KDS.erreurChamp` ;
  - `demo/composants.html` (avec `demo.css` et `demo.js`) ;
  - `tests/e2e/composants.spec.mjs`.
- **Couvert** :
  - variantes principal, secondaire, discret, outil rond et sur teinture ;
  - désactivé : opacité, curseur, `aria-disabled` et raison en texte ;
  - chargement : libellé conservé, `aria-busy`, pas de double déclenchement ;
  - anneau de focus unique adapté à la surface (`--focus-color`) ;
  - champ : libellé, aide, erreur à trois signaux (bordure, icône masquée aux technologies d'assistance, message) liée par `aria-describedby` ;
  - saisie japonaise : `lang="ja"` ; Entrée pendant une composition IME (`isComposing`, `keyCode` 229) sans effet.
- **Tests** :
  - Chromium, Firefox et mobile : 33/33 (`ds-e2e-3.txt`) ;
  - WebKit : 11/11 (`ds-e2e-webkit-3.txt`) ;
  - axe-core WCAG 2.2 A/AA sans violation, jour et nuit ;
  - mutants : 5/5 détectés, témoin survivant (`ds-composants-mutants-1.txt`).
- **Défauts trouvés par les tests, puis corrigés** :
  1. l'icône « ✗ » en `::before` entrait dans la description accessible : elle est devenue un `span aria-hidden` ;
  2. dans la barre d'actions mobile, l'outil rond s'étirait en pleine largeur ;
  3. l'outil rond restait à 38 px au toucher.
- **Point tranché au lot 2** (décision du 15/11/2026) : l'outil rond a une zone interactive de 44 × 44 px partout et un cercle visible de 38 px (voir plus bas).

## Lot 2 : C-LNK, C-CHK, C-NOTE, C-SYNC, C-PROG (06 §4.2, §4.4, §4.14 à §4.16, §5, §8.2, §9)

### Fichiers

- `src/ui/composants-2.css` : jetons sémantiques seulement, ce que vérifie un test unitaire (aucun `--c-*`, aucune couleur littérale, aucun `--color-*` inconnu).
- `src/ui/composants-2.js` : se charge après `composants.js` et remplace `window.KDS` (figé) par une copie figée étendue. Il ajoute `lienExterne`, `interrupteur`, `note`, `toast`, `banniere`, `messageEnLigne`, `sync`, `syncIcone`, `progression`, `confiance`, ainsi que les tables `SYNC_ETATS`, `FORMES`, `TYPES` et `NIVEAUX`.
- `demo/composants-2.html`, avec `demo-2.css` et `demo-2.js`. L'indicateur de synchronisation est placé dans une bande d'en-tête teinte, pour éprouver l'anneau sur teinture.
- `tests/e2e/composants-2.spec.mjs` (20 tests par projet) et `tests/unit/composants.test.mjs` (5 tests).
- `tools/mutants-lot2.mjs` : campagne de mutants.
- Lot 1 modifié : `src/ui/composants.css` (outil rond) et `tests/e2e/composants.spec.mjs`.

### Outil rond (C-BTN), décision appliquée

- Le bouton est transparent et sans bordure : il forme la zone interactive, de 44 × 44 px à toutes les tailles d'écran. Jetons de composant : `--btn-outil-zone` et `--btn-outil-visuel`.
- Le cercle de 38 px est un `::after` centré, avec `pointer-events: none` : il ne compte ni dans la cible ni dans le nom accessible.
- L'anneau de focus entoure la zone (2 px, décalé de 2 px).
- Tests :
  - zone de 44 × 44 px ;
  - cercle `::after` de 38 px ;
  - un clic dans la couronne atteint le bouton ;
  - anneau d'au moins 3:1, jour et nuit.

### Couverture

- **C-LNK**
  - Soulignement de 1 px décalé de 0,18 em, jamais retiré ; 2 px au survol.
  - Lien externe : `rel="noopener noreferrer"`, icône masquée aux technologies d'assistance, mention visible « (nouvel onglet) » dans le nom.
  - Lien de source : 24 × 24 px, 44 au toucher.
- **C-CHK**
  - Case et bouton radio natifs : l'élément natif, transparent, est superposé à une boîte visible qui porte l'anneau.
  - Bordure `--color-field-border`.
  - État par la forme : coche, ou point central.
  - Interrupteur `<button role="switch" aria-checked>` : `KDS.interrupteur` refuse un interrupteur sans nom accessible. L'état se lit à la position du curseur et à un signe (coche, texte « Activé » ou « Désactivé », masqué aux technologies d'assistance pour que le nom reste stable).
- **C-NOTE**
  - Icône `role="img"` nommée (Succès, Attention, Erreur, Information), forme propre à chaque type ; texte ; filet de 3 px.
  - Toast : région `role="status"` présente dès le chargement ; durée de 5 s, 10 s s'il porte une action ; pause au survol et au focus ; Échap le ferme ; le focus est rendu ; trois toasts au plus.
  - Bannière : `role="alert"` à l'apparition, retiré après 1 s ; persistante (ET-25, ET-26) ou fermable (ET-27, et ET-23 la première fois).
  - Message en ligne : zone `role="status"` liée par `aria-describedby`.
- **C-SYNC**
  - Huit états ET-20 à ET-27, avec les libellés de 04 §12.2 et 08 §7.7, et huit formes d'icône (appareil, flèches circulaires, coche cerclée, nuage barré, horloge, cadenas, flèche dans un carré, triangle).
  - Le nom accessible vaut « Synchronisation : libellé ». Sous 400 px, le libellé est masqué à l'écran mais reste dans le nom et dans le panneau.
  - Panneau de détail, avec « Exporter maintenant » et « Réessayer » pour ET-27 ; Échap le ferme.
  - Région `aria-live="polite"` séparée. Un état n'est annoncé que s'il dure 2 s et diffère du dernier annoncé.
  - Aucune animation en boucle.
- **C-PROG**
  - Barre de séquence : `role="progressbar"`, avec `aria-valuenow`, `aria-valuemax` et `aria-valuetext` égal au texte visible.
  - Segments de leçon : état en texte, pastille de forme différente, `aria-current="step"`.
  - Frise horaire : libellés, pauses hachurées, total en Anton égal à la somme.
  - Niveau de confiance : trois points et un texte.
  - Aucune jauge de maîtrise.

### Tests

- e2e (lots 1 et 2) :
  - chromium, firefox et mobile : 96/96, soit 32 par projet (12 du lot 1 et 20 du lot 2) ;
  - WebKit : 32/32 ;
  - sorties : `ds-e2e-lot2.txt` et `ds-e2e-lot2-webkit.txt`.
- Unitaires : 14/14 (9 tests de jetons et 5 de composants).
- axe-core (étiquettes wcag2a, 2aa, 21a, 21aa, 22a, 22aa) : aucune violation, jour et nuit, au chargement puis tout ouvert (toasts, bannière, message, panneau).
- Focus : anneau de 2 px décalé de 2 px, au moins 3:1 contre le fond opaque réel. Éléments vérifiés :
  - indicateur sur teinture, avec la couleur de réserve exigée ;
  - fermeture de bannière ;
  - liens ;
  - case et bouton radio ;
  - interrupteur ;
  - action de toast ;
  - bouton du panneau.

  Contrôles complémentaires :
  - clavier : Tab, Espace, Entrée, flèches et Échap ;
  - cibles d'au moins 24 px (44 au toucher) ;
  - aucun défilement horizontal à 320 px, tout ouvert ;
  - mouvement réduit.

### Mutants (`ds-mutants-lot2.txt`)

`node tools/mutants-lot2.mjs` applique chaque altération seule, lance les tests e2e des lots 1 et 2 sur chromium et mobile, restaure le fichier et vérifie la restauration par empreinte sha256. Un argument optionnel filtre les mutants rejoués.

- **17 mutants sur 17 détectés** ; le témoin (remplacement identique) survit ; restauration vérifiée sur 4 fichiers.
- Altérations :
  - interrupteur : nom retiré, contrôle du nom supprimé, signe « Activé » figé ;
  - case : anneau de focus perdu ;
  - C-SYNC : forme dupliquée (ET-24 sur ET-22), `aria-live` retiré, annonce sous 2 s, libellé en `display:none`, panneau sans anneau réadapté ;
  - outil rond : zone ramenée à 38 px ;
  - C-NOTE : icône non insérée (couleur seule), toast sans pause au focus, `role="alert"` permanent, texte écrasé à 320 px, actions à 24 px au toucher ;
  - C-LNK : soulignement retiré au survol ;
  - C-PROG : `aria-valuenow` figé.
- Un premier passage a laissé survivre « texte écrasé à 320 px » (seuil de 120 px trop lâche) : le seuil passe à 150 px, et le mutant est détecté.

### Défauts trouvés par les tests, puis corrigés

1. Test du lot 1 : la vérification « largeur ≥ 24 px » était passée par erreur en commentaire, à la suite d'un commentaire en fin de ligne. Elle est rétablie.
2. Les tags axe ne comprenaient pas `wcag21a` (lot 1). Ils le comprennent maintenant, ainsi que `wcag22a` au lot 2.
3. La boîte visible de la case interceptait les clics destinés à la case native. Correctif : `pointer-events: none`.
4. À 320 px, le texte des bannières était écrasé à un caractère par ligne par les actions et le bouton de fermeture. Correctif : passage à la ligne, base de 10 em pour le texte.
5. Les actions des notes étaient forcées à 24 px, ce qui annulait les 44 px au toucher. La règle est retirée.
6. Sous WebKit, le clic ne donne pas le focus au bouton, si bien qu'Échap ne fermait pas le panneau de synchronisation. Échap est désormais écouté sur le document tant que le panneau est ouvert.
7. Le test « texte des notes à 320 px » laissait survivre un mutant ; seuil durci (voir mutants).
8. Page de démonstration : le titre de page prenait `--type-title` au lieu de `--type-headline` (06 §2.2). C'est corrigé dans `demo-2.css`, sans toucher aux jetons.

### Limites

- Aucune validation sur appareil réel ni au lecteur d'écran réel. Cela concerne :
  - l'annonce de la région `status` des toasts ;
  - le retrait de `role="alert"` après 1 s ;
  - la description du groupe d'exercice.
- WebKit sous Playwright (Windows) ne tabule jamais vers les liens, même avec Option+Tab. Le focus des liens y est donc donné par script juste après une frappe clavier. L'accès aux liens par Tab n'est vérifié que sous chromium et firefox.
- La forme « différente » de C-SYNC est vérifiée de deux façons : tracés distincts, et rendus distincts sur la teinture, où la couleur est unique. Une forme distincte n'est pas pour autant une forme reconnaissable : ce point reste à évaluer avec des utilisateurs.
- Polices de repli (aucun réseau) : Anton, Shippori et Zen Kaku ne sont pas chargées.
- Le constat « hiérarchie typographique plate » du crochet de design vient de l'échelle de 06 §2.2. Les paliers `--type-subtitle` (17 px, 700, Mincho) et `--type-body` (16,5 px, 400, Gothic) sont proches par construction ; la graisse et la famille les distinguent. Le titre de page est corrigé (`--type-headline`), et les jetons ne sont pas modifiés.

### Points restant à décider

1. Durées du toast (5 s, ou 10 s avec une action) et délai de 2 s avant une annonce : ce sont des [Hyp] de 06 et de 04.
2. Bannière : `role="alert"` est retiré après 1 s pour la rendre statique. C'est une interprétation de 06 §4.14, à confirmer au lecteur d'écran.
3. La pile de bannières persistantes (06 §13 : ordre de priorité, deux bannières visibles au plus) n'est pas faite : la démonstration n'en montre qu'une à la fois.
4. Le seuil « au-delà d'un court délai » d'ET-24 est laissé à l'appelant.
5. ET-28 (retour en ligne) est hors du lot.
6. Les formes des icônes C-SYNC sont des propositions, à faire valider par la direction artistique (05).
7. Les couleurs des pans de la frise (garance, teinture, indigo) sont choisies parmi les jetons sémantiques, en attendant C-PAN.

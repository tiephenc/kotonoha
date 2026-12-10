# Rapport d'accessibilité et de performance — PH-4 (lot L20-03)

Branche locale `m2/ph4-qa` (copie de `m2/ph4-ecrans`, 0638a37). Rapport de consolidation des intégrations : parcours réellement intégrés dans la coquille, pas seulement des composants isolés.

## 1. Périmètre

Neuf vues de la coquille `v2/index.html` (routeur par `location.hash`) :

| Vue | Adresse | Remarque |
|---|---|---|
| Accueil | `#/` | |
| Parcours | `#/parcours` | |
| Leçon | `#/lecon/1` | contenu V1 réel, sans exercice (aucun contenu `verifie`) |
| Exercices | `#/lecon/1`, série démarrée | jeu de démonstration fictif des tests (`ouvrir(page, { demo: true })`), jamais servi hors test |
| Révision | `#/revision` | état vide de l'application réelle |
| Positionnement | `#/positionnement` | test indisponible dans l'application réelle |
| Compte | `#/compte` | « Sur cet appareil » |
| Réglages | `#/reglages` | |
| Focus | `#/focus` | minuteur PH-7 monté dans la coquille |

Aussi couverts : page introuvable (adresse inconnue, leçon 0, 56, non numérique), états vides, catalogue indisponible (requête interceptée et refusée, HTTP 500, JSON invalide), C-SYNC dont ET-19, persistance après rechargement, CSP.

Hors périmètre : V1 (racine), données pédagogiques, `effacement*.js`, `sync.js` (aucune modification). Aucun fichier de `src/` n'a été modifié : aucun défaut d'interface évident et local n'a été trouvé (voir §5).

## 2. Méthode

- Deux nouvelles specs, sans modification des existantes ni de `tests/lib/` :
  - `v2/tests/e2e/app-consolidation.spec.mjs` : routeur, retour arrière et avance, lien direct, rechargement, introuvable, états vides, erreurs de chargement, ET-19, persistance, CSP, défilement horizontal à 375, 768 et 1280 px, cibles tactiles ;
  - `v2/tests/e2e/app-a11y-perf.spec.mjs` : axe-core, clavier, performance.
- Réseau : toute requête hors de l'origine locale est refusée par `ouvrir` (Firebase et Supabase inaccessibles). Aucune écriture distante.
- Serveur : `tools/serve.mjs` (lecture seule), port **8791**, via la configuration non suivie `v2/playwright.qa.config.mjs` (copie de `playwright.integration.config.mjs`, port changé) et `KX_ORIGINE=http://127.0.0.1:8791`.
- axe-core : balises `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`, thèmes jour et nuit. Le test échoue sur une violation sérieuse ou critique ; les autres sont relevées en console.
- Clavier : parcours à la touche Tab (jusqu'à 80 arrêts) : premier arrêt = lien d'évitement, navigation atteinte, indicateur de focus visible (contour de 2 px au moins ou ombre) à chaque arrêt, pas de piège. Panneau C-SYNC : ouverture à Entrée, Échap, retour du focus. Série d'exercices au clavier (Espace, flèche, Entrée).
- Cibles tactiles (WCAG 2.5.8) mesurées à 375 px, sur chaque lien, bouton, champ, interrupteur (en tenant compte du libellé associé). Exceptions appliquées comme le critère le prévoit : lien en ligne dans une phrase ; cible de moins de 24 px dont le cercle de 24 px centré ne touche aucune autre cible.
- Performance : Performance API (`navigation`, `resource`, `first-contentful-paint`, `longtask`) lors d'un chargement à froid par vue, service worker bloqué. « Prêt » = instant où `data-pret="1"` est posé (premier rendu utile de la coquille).
- ET-19 : voir §5, défaut D-1.

Outils et versions : Playwright 1.64.1, `@axe-core/playwright` 4.14.0, axe-core 4.14.0, Node 24.22.0, Windows 10. Navigateurs : projets `chromium` (Desktop Chrome), `firefox` (Desktop Firefox), `mobile` (Pixel 7, émulation Chromium). WebKit : **non lancé** (facultatif, instable sous Windows ; `WEBKIT=1` non utilisé). Chrome et Edge de la V1 n'existent pas dans cette configuration.

## 3. Résultats

### 3.1 Commandes et totaux

Depuis la racine du worktree, `KX_ORIGINE=http://127.0.0.1:8791` :

- `npx --no-install playwright test -c v2/playwright.qa.config.mjs --output=<hors projet> --project=chromium app-consolidation app-a11y-perf` : **54 réussis**, 0 échec, 0 ignoré (1,1 min). Les exécutions précédentes (mise au point des deux specs) avaient montré des échecs dus à mes tests, corrigés avant (voir §6).
- `npx --no-install playwright test -c v2/playwright.qa.config.mjs --output=<hors projet>` (toute la suite `app-*` et `focus*` de la configuration, nouvelles specs comprises) : **582 réussis, 0 échec, 0 ignoré** en 17,7 min.

| Projet | Réussis | Échecs | Ignorés |
|---|---|---|---|
| chromium | 194 | 0 | 0 |
| firefox | 194 | 0 | 0 |
| mobile | 194 | 0 | 0 |
| webkit | non lancé | | |

Les 54 tests nouveaux par projet (162 au total) sont inclus dans ces 194.

### 3.2 Par vue (identique sur les trois projets)

| Vue | axe-core (jour et nuit, toutes gravités) | Défilement horizontal 375 / 768 / 1280 px | Cibles ≥ 24 px (375 px) | Clavier | CSP et console |
|---|---|---|---|---|---|
| Accueil | 0 violation | aucun | conforme | 10 arrêts | aucune violation, aucune erreur |
| Parcours | 0 | aucun | conforme | 62 arrêts | idem |
| Leçon | 0 | aucun | conforme | 19 arrêts | idem |
| Exercices | 0 | aucun | conforme | 7 arrêts (depuis le dernier élément cliqué) | idem |
| Révision | 0 | aucun | conforme | 8 arrêts | idem |
| Positionnement | 0 | aucun | conforme | 9 arrêts | idem |
| Compte | 0 | aucun | conforme | 8 arrêts | idem |
| Réglages | 0 | aucun | conforme | 13 arrêts | idem |
| Focus | 0 | aucun | conforme | 25 arrêts | idem |

- axe-core : 27 combinaisons vue × projet, aucune violation, **y compris modérée ou mineure** (relevé complet en console, ligne `A11Y|`).
- Ordre clavier : lien d'évitement « Aller au contenu », puis Accueil, Parcours, Révisions, Focus, Réglages, indicateur de synchronisation, puis le contenu.
- Routeur : h1 focalisé à chaque changement de vue, titre de document distinct par vue, `aria-current` unique ; retour arrière et avance fonctionnent ; rechargement conserve la vue ; `lang="fr"` partout.
- Cibles : les liens `.lnk` isolés (hauteur 17 à 21 px) ne sont conformes **que grâce à l'exception d'espacement** de 2.5.8, pas par la taille. Voir observation O-2.

### 3.3 Persistance (chromium, firefox, mobile : réussi)

Après rechargement : deux réponses d'exercice présentes dans le journal (2 opérations `answer`), réglage « Réduire les animations » conservé (`data-mouvement="reduit"`, interrupteur coché), séance Focus en cours reprise (phase « Concentration », durée saisie 7 conservée).

### 3.4 États d'erreur et vides

- Catalogue refusé, HTTP 500 ou JSON invalide : « Contenu indisponible », bouton « Réessayer » ; les vues Révision, Positionnement, Compte, Réglages et Focus restent utilisables ; le nouvel essai réussit. axe-core : 0 violation sur ces écrans d'erreur.
- États vides : « Rien à réviser pour l'instant. », « Sur cet appareil uniquement », positionnement indisponible, journal à 0 opération.

### 3.5 Performance (local, ordre de grandeur)

Premier rendu utile / premier affichage de contenu (FCP) / `DOMContentLoaded`, en ms, un chargement à froid par vue et par projet (une seule mesure : pas de médiane, donc du bruit) :

| Vue | chromium | firefox | mobile |
|---|---|---|---|
| Accueil | 372 / 84 / 119 | 539 / 77 / 228 | 428 / 84 / 165 |
| Parcours | 396 / 88 / 135 | 516 / 86 / 230 | 416 / 72 / 166 |
| Leçon | 404 / 88 / 155 | 506 / 73 / 192 | 403 / 76 / 145 |
| Révision | 373 / 92 / 125 | 639 / 81 / 287 | 419 / 64 / 143 |
| Positionnement | 418 / 96 / 171 | 583 / 74 / 280 | 394 / 64 / 147 |
| Compte | 406 / 80 / 158 | 688 / 73 / 250 | 421 / 72 / 150 |
| Réglages | 474 / 84 / 175 | 934 / 110 / 244 | 402 / 80 / 141 |
| Focus | 408 / 72 / 150 | 626 / 124 / 261 | 509 / 84 / 220 |

- Poids : **4 067 082 octets et 69 requêtes (70 sous Firefox) pour chaque vue**, y compris Focus, Réglages et Compte. Les plus gros fichiers : `v1-exemples.json` (500 525 octets), `v1-ordonner.json` (449 888), `v1-lectures.json` (414 657).
- Tâches longues (> 50 ms) : 0 sous chromium et mobile. Firefox ne prend pas en charge `longtask` : le « 0 » de Firefox n'est **pas** une mesure.
- Seuils des tests (larges, régression grossière) : prêt < 6 000 ms, poids < 8 Mo.

## 4. Réserves

- Mesures **locales** (127.0.0.1, disque, aucun débit limité, aucune latence, service worker bloqué) : ce n'est pas une mesure terrain. Les poids sont ceux de `tools/serve.mjs` ; la compression d'un hébergeur réel les changerait. Une seule mesure par cas.
- **Aucun appareil réel** : `mobile` est une émulation de Pixel 7 par Chromium, pas un téléphone. Aucun essai tactile réel, aucun clavier virtuel.
- **Aucun lecteur d'écran réel** (T-A11Y-04 non fait) : axe-core et les contrôles de nom accessible ne prouvent pas l'accessibilité. Une partie des critères WCAG n'est pas détectable automatiquement.
- WebKit/Safari non lancé ; Chrome et Edge « installés » non lancés (non présents dans cette configuration).
- Le contenu d'exercice testé est le jeu de démonstration des tests (fictif, sans japonais) : le rendu du japonais (furigana) dans les exercices est couvert par les specs existantes (`app-etats-ecrans`), pas par ces nouvelles specs.
- Contrastes : seuls ceux qu'axe-core calcule (jour et nuit) sont vérifiés ; les états de survol, désactivé et focus ne le sont pas tous.
- Les tests de cibles utilisent l'exception d'espacement de 2.5.8 ; ils ne vérifient pas 2.5.5 (AAA, 44 px).

## 5. Défauts et observations

**D-1 (profond, non corrigé) — ET-19 n'est pas atteignable dans l'application intégrée.** `v2/src/ui/app/coquille.js`, l. 104 : `createSync({ journal, remote })` ne reçoit pas l'option `halt` que `v2/src/infra/sync.js` (l. 44 et 229) attend pour passer à l'état `suppression-compte`. Le rendu d'ET-19 existe (C-SYNC, bannière, panneau « Exporter maintenant ») et passe axe-core jour et nuit, mais il n'est jamais produit par l'application : la suppression du compte (`suppression-compte.js`) n'est pas reliée à l'indicateur. Reproduction : le test « C-SYNC ET-19 » doit **forcer** `sync.state` (`Object.defineProperty`) pour voir l'état ; il prouve le rendu, pas le câblage. À traiter hors de ce lot (`sync.js` et effacement exclus). Le critère PH-4 « états C-SYNC dont ET-19 » n'est donc satisfait que pour le rendu.

**D-2 (performance, profond, non corrigé) — chaque vue charge tout le catalogue.** 4,07 Mo et 69 requêtes pour Focus, Réglages, Compte, Révision, alors que ces vues n'en dépendent pas (`SANS_CATALOGUE` dans `routeur.js`). Le chargement a lieu dans la coquille (`chargerCatalogueEtModules`, `coquille.js`), au démarrage, quelle que soit la route. Sur réseau lent, le temps avant « prêt » est lié à ce poids même si l'écran affiché n'en a pas besoin. À arbitrer (chargement différé par vue), non corrigé.

**O-1 — pas de dialogue modal dans la coquille.** La confirmation de restauration (Réglages) est en ligne, non modale (focus placé sur son titre, Échap la ferme et rend le focus au bouton) ; le panneau de synchronisation est un panneau repliable. Aucun `dialog`, `aria-modal` ou `inert` n'existe : « le piège du dialogue » n'a donc pas lieu d'être testé ; le test vérifie qu'aucun piège ni élément inerte n'existe.

**O-2 — petites cibles tolérées par l'exception.** Liens `a.lnk` isolés : « Voir tout le parcours » 154×21, « Faire le point sur mon niveau » 221×21, « ← Parcours N4 » 94×17, « Compte et second appareil » 204×21 (à 375 px). Conformes à 2.5.8 par l'espacement, pas par la taille ; un `min-height: 24px` sur ces liens isolés renforcerait la marge (non appliqué : modification de la présentation non demandée, `.lnk` est partagé avec des liens en ligne).

**O-3 — Firefox sans `longtask`.** Pas de relevé des tâches longues sous Firefox.

Aucun défaut d'interface évident et local : aucune modification de `v2/src/ui/`.

## 6. Mise au point des tests (transparence)

La première exécution des nouvelles specs sur chromium a donné des échecs dus à mes tests, corrigés avant la version finale : l'observateur de mutation de `data-pret` attaché trop tôt (aucune mesure de « prêt »), `window.kxApp` absent du point d'entrée de production (le test passe désormais par `ouvrir(page, {})`), un lien cherché sur la mauvaise vue (« Faire le point sur mon niveau » est sur l'accueil), une série d'exercices dont le point de départ de Tab n'est pas la tête de page, et une mesure de cible sans l'exception d'espacement. Aucun de ces échecs ne révélait un défaut de l'application.

## 7. Ce qui reste à faire pour le critère PH-4

- Relier `halt` à la suppression de compte dans la coquille (D-1) puis remplacer le test à état forcé par un parcours réel (C-SYNC ET-19), avec le serveur factice.
- Décider du chargement différé du catalogue (D-2) et fixer un budget de poids et de temps.
- Essai avec un lecteur d'écran réel (T-A11Y-04) : NVDA/Firefox, VoiceOver/Safari, TalkBack, sur les neuf vues.
- Essai sur appareils réels (au moins un téléphone et une tablette), clavier virtuel et zoom 200 % / 400 %.
- Mesure terrain ou à tout le moins avec réseau et processeur bridés ; plusieurs mesures par vue, médiane.
- WebKit (`WEBKIT=1`), facultatif.
- Au choix : porter les cibles isolées à 24 px (O-2).

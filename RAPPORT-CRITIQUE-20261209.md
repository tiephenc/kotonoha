# KOTONOHA 2 : critique et plan de modifications (9 décembre 2026)

Question posée : KOTONOHA 2 suffit-il, **seul**, pour apprendre le japonais, du débutant complet au JLPT ? Ce rapport évalue la version publiée (commit `2dd0687`, identique à `m2/integ23`), en tire une liste de défauts classés et un plan de modifications. Les correctifs sûrs sont déjà appliqués sur la branche `m2/critique` (§ 9). Ils ne sont ni poussés ni publiés.

## 0. Verdict

**Non, pas encore.** La mécanique est d'un bon niveau : moteur de révision par facettes, leçons complètes, kana tracés, examens d'entraînement, sauvegardes sérieuses, aucune erreur console sur 36 routes, 0 violation axe-core. Le **contenu**, lui, s'arrête bien avant l'objectif :

1. Le N5 et le N1 sont des **squelettes** : 96 mots et 36 points de grammaire chacun.
2. Le volume lexical plafonne à environ 2 500 mots au N2, pour environ 6 000 attendus.
3. L'**oral** repose entièrement sur la voix de synthèse de l'appareil, et l'accent tonal est absent.
4. La **production** (écrire, parler) ne reçoit aucun retour.

Il faut donc encore d'autres ressources pour progresser au-delà du N3, et dès le N5 pour le vocabulaire. Deux défauts de logique faussaient en plus l'expérience du débutant (§ 9, corrigés).

## 1. Méthode

- **Parcours réel** de l'application (Playwright, Chromium, 1 280 px, 914 px et 390 px) : accueil, test de positionnement, parcours, leçon N5-1, vingt espaces. Tous les constats chiffrés ont été revérifiés dans le code ou les données.
- **Quatre analyses spécialisées**, en lecture seule :
  - pédagogie ;
  - langue japonaise : plus de 100 éléments échantillonnés sur tous les niveaux ;
  - QA, accessibilité et performance : axe-core WCAG 2.2 AA sur 36 routes, desktop et mobile, mesures de poids et de temps ;
  - sécurité et sûreté des données.
- Les affirmations non revérifiées sont signalées comme telles.

## 2. Ce qui est solide (à conserver)

- **Leçon complète.** Une leçon enchaîne introduction, grammaire (forme, sens, explication, exemples), production comparée à un modèle, exercices expliqués, vocabulaire, kanji avec tracés, lecture avec dictionnaire, écoute, révision espacée et test d'unité. La leçon n'est validée qu'après une réussite espacée de 21 jours.
- **Moteur de mémorisation.** Il distingue reconnaissance et production (V-FOR, K-ECR, G-PROD), tient compte du temps de réponse et déclenche une remédiation après 4 oublis. Il repose sur FSRS-4.5, avec une planification compatible Anki.
- **Kana.** Écriture tracée et corrigée trait par trait, y compris les yōon et les petits kana.
- **Qualité linguistique très bonne sur l'échantillon** : aucun contresens, aucune erreur de furigana sur environ 800 lectures, environ 4 % de QCM ambigus.
- **Données de l'apprenant.** Journal d'opérations, sauvegardes vérifiées par empreinte, restauration, compte et synchronisation Firestore facultatifs, règles Firestore isolées par utilisateur.
- **Sécurité du client.** CSP stricte, aucun `innerHTML` sur donnée, import Anki borné.
- **Accessibilité.** 0 violation axe-core (hors un cas intermittent), lien d'évitement, focus visible, 0 défilement horizontal, stockage refusé géré proprement.

## 3. Couverture du programme

| Niveau | Leçons | Points de grammaire | Mots (cumul) | Kanji (cumul) | Repère usuel (mots / kanji, cumul) |
|---|---|---|---|---|---|
| N5 | 15 (dont 3 bilans) | 36 | 96 | 95 | ≈ 800 / 100 |
| N4 | 55 | 172 | ≈ 740 | ≈ 310 | ≈ 1 500 / 300 |
| N3 | 74 | 216 | ≈ 1 550 | ≈ 580 | ≈ 3 750 / 650 |
| N2 | 81 | 240 | ≈ 2 450 | ≈ 880 | ≈ 6 000 / 1 000 |
| N1 | 15 (dont 3 bilans) | 36 | ≈ 2 550 | 952 | ≈ 10 000 / 2 000 |

Sources : `donnees/catalogue-n5/n5.json`, `catalogue-n1/n1.json` (comptés), `catalogue-v1/RAPPORT-EXTRACTION.json`. Les repères sont ceux de la communauté : le JLPT ne publie plus de listes officielles.

### P1

- **C-1. N5 trop mince : 96 mots.** Le débutant n'a pas de quoi atteindre le N5 dans le parcours. Il manque aussi des points de base : も, や, ね/よ finaux, forme ない, から de cause, 〜てもいい, V-ます + に行く. Ce dernier est absent de **tout** le parcours.
- **C-2. Vocabulaire insuffisant dès le N3**, environ 40 % du repère. Les 8 188 mots de fréquence JMdict ne compensent pas : ils sont glosés **en anglais**, sans niveau JLPT.
- **C-3. N1 symbolique** : 36 points de grammaire pour environ 100 attendus, 72 kanji propres. Il manque notamment 〜ならでは, 〜を余儀なくされる, 〜と相まって, 〜かたわら et 〜まじき.

### P2

- **C-4. Kanji : 952, pour environ 2 000 au N1.** Les tracés KanjiVG de 2 189 kanji sont déjà dans `v1-kvg.json` ; ce sont les fiches (sens, lectures, exemples) qui manquent.
- **C-5. Niveaux mal placés.**
  - Des points N1 figurent dans des unités N2 : 〜べく, 〜をもって, 〜をよそに, 〜ずくめ, 〜ときたら, 〜がてら, 〜きらいがある.
  - Des points N2 figurent dans des unités N3 : 〜ねばならない, 〜たきり.
  - Des doublons entre niveaux ne sont pas signalés comme rappels : 〜つつある, 〜際, 〜たとたん.
- **C-6. Compteurs et keigo.** Les compteurs ne sont traités qu'au N5. Il n'existe pas de table des verbes honorifiques et humbles.

## 4. Les quatre compétences

### P1

- **K-1. Écoute en synthèse vocale uniquement** (`src/ui/app/voix.js`). Aucun enregistrement n'existe. La qualité dépend de l'appareil, et sans voix japonaise installée, l'apprenant lit la transcription. Les 239 dialogues font 3 à 5 répliques : rien n'approche la longueur ni le débit d'une épreuve 聴解 de N3 ou N2.
- **K-2. Accent tonal absent de tout le projet** (code, données, kana). C'est une lacune pour l'oral et pour les homophones (橋/箸, 雨/飴).
- **K-3. Aucun retour sur la production.**
  - L'écrit est comparé à un modèle, sans correction (`atelier/correction.js`).
  - Le shadowing est auto-noté.
  - La reconnaissance vocale de la conversation n'est pas évaluée.
  - **Défaut confirmé :** la réécoute de sa propre prise de shadowing était **bloquée par la CSP**, faute de `media-src`. Erreur reproduite dans Chromium : « violates … default-src 'self' ». **Corrigé** (§ 9).
- **K-4. Exercices de grammaire en reconnaissance seulement**, par QCM et phrases à ordonner. Il n'y a aucune saisie : ni conjugaison, ni particule à compléter. Le rappel actif n'existe que pour le vocabulaire (saisie en kana) et les kanji (tracé).

### P2

- **K-5. « Ordonner » n'accepte qu'un seul ordre** (`src/core/exercices.js`, `estJuste`), alors que l'ordre des compléments est libre en japonais. Environ 35 à 40 % des items N5 admettent un autre ordre correct, par exemple 友達に先週手紙を書きました. Une bonne réponse est alors comptée fausse, et ce faux échec entre dans la révision.
- **K-6. Textes de lecture courts.** Un texte « N2 » fait environ 250 caractères. Il n'y a pas de texte long ni de mesure de vitesse de lecture. Des textes N5 emploient du vocabulaire N3 (家賃, 距離, 規則).

## 5. Mémorisation et parcours de l'apprenant

### P1 (corrigés, § 9)

- **M-1. Les nouveautés suivaient le numéro de leçon, pas le parcours.** Les leçons N5 portent les numéros 211 à 225, après le corpus N4-N2. Conséquences :
  - L'écritoire des kanji proposait **起** (N4) comme premier kanji à un débutant.
  - Les fiches natives introduisaient le N4 avant le N5.
- **M-2. Une séance « Apprendre des mots nouveaux » tirait au hasard** parmi les 2 514 mots des leçons, du N5 au N1 (`choisirMotsSeance`). Un débutant pouvait recevoir 把握 avant 学生.

### P2

- **M-3. Trois files de révision au lieu d'une.**
  - L'accueil empile « Révisions », « Leçons à réviser », « Fiches de révision » et la leçon suivante.
  - Trois moteurs cohabitent : `fsrs.js`, `core/planif/` et `consolidation.js`.
  - L'apprenant ne sait pas quoi faire en premier, et le même élément peut revenir par plusieurs chemins.
  - Il faudrait un seul bouton « Réviser », alimenté par une file unifiée.
- **M-4. Accueil surchargé.** Il fait 6 500 px à 929 px de large. Il contient bienvenue, bandeau, séance, quatre cartes, cadrage, quêtes, acquis, journal de la semaine, « pièces de la maison » et « autres activités » : six blocs répondent à « que faire ? ».
- **M-5. Le positionnement ne mesure ni la lecture ni l'écoute**, et commence au N4 même pour un débutant complet. Un bouton « Je débute : les kana » existe, mais rien ne sonde les kana.
- **M-6. Les paramètres FSRS sont ceux par défaut**, sans optimisation par apprenant. La rétention n'est réglable que dans l'espace Fiches.

### P3

- **M-7. Le temps d'étude du jour compte la navigation dans les pages-menus** (parcours, vocabulaire, kanji : `temps-etude.js`, `VUES_ETUDE`). On peut atteindre son objectif sans répondre à une seule question.
- **M-8. À arbitrer :** l'XP récompense l'effort, et une réponse fausse rapporte autant qu'une juste. C'est un choix documenté (`core/jeu.js`), qui récompense le volume de clics.
- **M-9. Bandeau de jeu répété** (XP, série, prochain trophée) en tête de chaque espace.
- **M-10. Étiquette « Niveau estimé, non certifié »** répétée sur chaque exercice. La placer une fois par niveau suffirait.

## 6. Évaluation

### P2

- **E-1. Examens d'entraînement éloignés du format JLPT.**
  - Ils comptent 30 questions et durent environ 45 minutes, contre environ 100 questions au JLPT.
  - 文字語彙 et 文法 sont fusionnés.
  - Aucun score par section ni minimum par section.
  - L'écoute ne compte que 4 questions, en voix de synthèse.
  - Le choix de ne jamais afficher de « score JLPT » est légitime, mais un repère par section est nécessaire.
- **E-2. Viviers d'examens N5 et N1 petits**, tirés de 12 leçons chacun.

### P3

- **E-3. Le texte de Réglages contredit les examens.** Il dit des exercices estimés qu'ils ne sont « jamais utilisés en examen blanc », alors que les examens N4-N2 sont « repris de la V1, niveau estimé ».

## 7. Qualité du contenu (échantillon de plus de 100 éléments)

### P1 (contenu : à corriger seulement sur demande explicite)

- **L-1. QCM à deux bonnes réponses.**
  - `v1:quiz:66#1` (わけではない / わけがない).
  - `v1:quiz:26#1` et `26#3` (そうだ / らしい sans indice de source).
  - `v2:quiz:231#0`.
- **L-2. Règle fausse** (`n5g5-2`, `v2:quiz:215#1`) : 来週 y est classé parmi les mots qui excluent に, alors que に y est facultatif.

### P2

- **L-3. Unités jamais relues** : 6-55, 71-129 et 135-210, soit environ 170 unités sur 210.
- **L-4. Dictionnaire de lecture en anglais** (`jmdict-commun.json`, 3 gloses).
- **L-5. Cohérence.** `ecoute:213` dit 何もしませんでした puis 音楽を聞きました. Des textes N5 dépassent le niveau.

### P3

- **L-6.** Distracteurs qui ne sont pas des mots (あたらきく, おははさん), anglicismes « a.m. » et « p.m. », apostrophes droites dans le corpus V1, liens de leçon manquants dans l'atelier, « majorité » pour 成人の日.

## 8. Interface, données, technique

### P1

- **D-1. Perte silencieuse de toute la progression possible, cas par défaut** (sans compte).
  - Si le navigateur efface le stockage du site, il efface aussi le « pointeur » de détection d'éviction, rangé dans le même stockage.
  - Cela arrive avec Safari/ITP au bout de 7 jours sans visite, avec « effacer les données » ou avec une éviction. L'application voit alors un apprenant neuf, sans alerte.
  - Seul rempart : un rappel d'export, visible uniquement dans Parcours, après 7 jours.
  - Pour un outil utilisé pendant des années, il faut :
    - inviter clairement à créer un compte ou un dossier de sauvegarde dès les premières réponses ;
    - proposer « Restaurer ou se connecter » sur un journal vide.
- **D-2. Stockage persistant demandé trop tard.** `navigator.storage.persist()` n'était demandé qu'au démarrage, et seulement si le journal contenait déjà des opérations : un nouvel apprenant n'était protégé qu'à sa deuxième visite. **Corrigé** (§ 9) : demande dès la première écriture. Reste à faire : afficher l'état (persistant ou non, quota) dans Réglages.

### P2

- **D-3. Même origine que la V1** (`tiephenc.github.io`). IndexedDB, localStorage et la session Firebase sont partagés avec la V1, qui n'a pas de CSP. Un domaine ou une organisation GitHub distincte isolerait la V2.
- **D-4. Fiches Anki hors synchronisation**, alors que Réglages annonce « Votre travail est synchronisé entre vos appareils ». La sauvegarde est limitée à 100 Mo : à tester avec un gros paquet.
- **T-1. Poids du premier chargement : 7,2 Mo, 228 requêtes** (non compressé), dont 4,7 Mo de JSON de catalogue dès l'accueil. Il y a aussi des tâches longues de 300 à 400 ms. À charger à la demande, ou via un index léger pour l'accueil.
- **U-1. Menu principal sur trois lignes à 914 px** (184 px de haut), sur deux lignes à 1 024 px (138 px). Sur un portable ou une tablette en paysage, l'en-tête mange l'écran.
- **U-2. Deux liens de l'accueil mobile font 21 px de haut** (« Compte et sauvegarde », « Réglages »), sous le minimum de 24 px de WCAG 2.2 (2.5.8).

### P3

- **T-2.** Ensembles lourds chargés d'un bloc : `v1-jmv.json` (2,8 Mo) pour Vocabulaire, `v1-kvg.json` (1,5 Mo) pour Kanji, `polices.css` (387 Ko) dès l'accueil.
- **T-3.** Le service worker supprime l'ancien cache à l'activation : un onglet resté ouvert peut mêler deux versions. Le schéma IndexedDB n'a aucun chemin de montée de version testé.
- **T-4.** Les tests e2e ne passent que si `KX_ORIGINE` correspond au port de la configuration. Sinon, toutes les navigations échouent en `ERR_FAILED` (`tests/lib/app-aide.mjs` : 8772 par défaut, alors que la configuration sert le port 8766). `node --test tests/unit` échoue sur un dossier : il faut passer `tests/unit/*.test.mjs`.
- **U-3.** Titre d'onglet doublé, par exemple « Lire · KOTONOHA · KOTONOHA ». **Corrigé** (§ 9).
- **U-4.** Violation axe intermittente `label-content-name-mismatch` sur `#/calendrier`.
- **Doc-1.** `ETUDIER.md` est obsolète : il annonce l'étude personnelle à activer, l'absence de N5, de N1, d'examen et de synchronisation. `PARITE-V1-V2.md` parle encore de « modules d'attente ».

## 9. Modifications déjà préparées (branche `m2/critique`, non poussée, non publiée)

| # | Défaut | Modification | Fichiers |
|---|---|---|---|
| 1 | M-1, M-2 | Comparateur `ordreParcours` (niveau N5 → N1, puis numéro). Il est appliqué à la liste des kanji, à l'ordre d'introduction des fiches natives et aux mots nouveaux d'une séance. Les identifiants ne changent pas : ceux des mots et des fiches restent dérivés de la première leçon par numéro, et un kanji reste identifié par son point de code. Aucun historique n'est touché. | `core/carte-parcours.js`, `espaces/kanji/logique.js`, `espaces/vocab/logique.js`, `core/fiches/cartes.js` |
| 1 bis | M-1 | « Parcourir les kanji » et « Vocabulaire par leçon » s'ouvrent sur le premier niveau du parcours (N5), et non plus sur N4 (reste d'avant l'arrivée du N5). Les tests e2e qui figeaient l'ancien ordre sont alignés. | `espaces/kanji/vue.js`, `espaces/vocab/vue.js`, `tests/e2e/app-esp-kanji.spec.mjs`, `tests/e2e/app-esp-vocab.spec.mjs` |
| 2 | K-3 | `media-src 'self' blob:` dans la CSP : la réécoute des prises de shadowing fonctionne. | `index.html`, `tests/unit/securite-client.test.mjs` |
| 3 | D-2 | `persist()` demandé dès la première écriture d'un nouvel apprenant. | `ui/app/coquille.js` |
| 4 | U-3 | Titres d'onglet sans doublon (Lire, Atelier, conversation). | `espaces/lire/vue.js`, `espaces/atelier/vue.js`, `espaces/atelier/conversation.js` |
| 5 | — | Tests de l'ordre du parcours et de la stabilité des identifiants. | `tests/unit/ordre-parcours.test.mjs` |
| 6 | U-2 | Liens du pied de l'accueil (« Compte et sauvegardes », « Réglages ») portés à 24 px de haut au moins. | `ui/app/cadre.css` |
| 7 | E-3 | Le texte de Réglages ne dit plus que les exercices estimés sont exclus des examens : il précise que les examens puisent aussi dans le corpus de la V1 et ne sont pas des épreuves officielles. | `ui/app/vue-reglages.js` |
| 8 | T-4 | Script `npm run test:unit` (tests unitaires sans erreur de dossier). | `package.json` |
| 9 | — | **Nouvel espace « Histoire du Japon »** (`#/histoire`, rubrique Voyager) : 32 chapitres courts en français, des origines à Reiwa, avec vocabulaire à furigana et écoute, points discutés signalés par ◇ (dates), ※ (interprétation), △ (légende ou source unique), sources recoupées (Siary, Calvet, Souyri, Vié, Wikipédia fr et en). Texte original ; faits vérifiés contre les ouvrages. | `espaces/histoire/*`, `registre.js`, `routeur.js`, `onglets.js`, `tests/unit/esp-histoire.test.mjs`, `tests/e2e/app-esp-histoire.spec.mjs` |
| 10 | U-1, U-2 | **Format application** : barre d'onglets en bas aussi pour les téléphones en paysage (barre basse de 47 px, libellé à côté de l'idéogramme), les tablettes tactiles et les fenêtres de moins de 1 024 px ; en-tête sur une seule ligne de 1 024 à 1 279 px (68 px au lieu de 138) ; clavier virtuel : la page se redimensionne (`interactive-widget=resizes-content`), la barre reste en place ; pas de surbrillance au toucher ni de délai de double toucher ; pas de rebond de page dans l'application installée ; cibles tactiles de 44 px (liens de niveau des kanji, corbeille de Lire). Manifeste : raccourcis (Séance, Réviser, Vocabulaire, Histoire), reprise de la fenêtre déjà ouverte. | `monde.css`, `visage-v1.css`, `app.css`, `cadre.css`, `kanji.css`, `lire.css`, `manifest.webmanifest`, `tests/e2e/app-format-application.spec.mjs` |
| 11 | — | **Nouvelle icône** : emblème « soleil 言の葉 » du logo d'ouverture (soleil garance, anneaux vermillon, ambre, or et crème, feuille rayée) sur fond noir chaud, sans police (l'ancienne dessinait 言 avec une police absente de la plupart des appareils). PNG régénérés par `tools/icones.mjs` ; variante pleine pour Apple et pour l'icône masquable ; fond de lancement de l'application installée en noir, raccord avec l'ouverture. | `icones/*`, `tools/icones.mjs`, `manifest.webmanifest` |
| 12 | — | **Ouverture animée « La feuille et le soleil levant »** (néon des années 70, d'après l'étude des animations demandée ; synthèse des maquettes A et D retenues) : l'horizon se trace, une feuille rayée tombe en tourbillonnant sur l'eau noire, les ondes s'ouvrent aux couleurs du logo, le soleil rayé se lève derrière elle avec ses rayons et l'emporte, les reflets s'étirent, KOTONOHA tombe lettre par lettre en lettrage à ombres décalées, éclat, filets et 言の葉, scintillement, effacement sur la page (6,4 s), jouée pendant le vrai chargement, une fois par session, mise en page propre au portrait. Passable (bouton, Échap, clic) ; mouvement réduit : scène fixe, 1,7 s ; désactivable dans Réglages › Affichage. Bande sonore synthétisée en direct (Web Audio : vent, nappe grave, goutte et notes en gamme miyako-bushi, accord du lever, une note par lettre, cloche FM), tentée d'office : elle joue dès que le navigateur l'autorise (application installée, site souvent ouvert) ; sinon le bouton « ♪ Activer le son » la lance, calée sur l'image en cours ; réglage « Son de l'ouverture ». SVG animé par l'API Web Animations, aucun fichier lourd, conforme à la politique de sécurité du contenu. | `ouverture.js`, `ouverture-logo.js`, `ouverture-son.js`, `ouverture.css`, `theme-tot.js`, `coquille.js`, `vue-reglages.js`, `index.html`, `tests/e2e/app-ouverture.spec.mjs` |

Preuves :
- Tests unitaires : 1 186 tests, 1 179 réussis, 0 échec, 7 ignorés.
- Tests e2e Chromium des espaces touchés : voir le message de remise.
- Vérification dans le navigateur sur la branche :
  - premier kanji proposé : 人 (au lieu de 起) ;
  - première séance de mots nouveaux : 日本人 (N5) ;
  - titre « Lire · KOTONOHA ».

## 10. Plan des modifications restantes

Dans l'ordre conseillé. Les lots marqués **contenu** touchent aux données pédagogiques : ils demandent votre accord explicite, une rédaction relue par le linguiste et un contrôle d'intégrité (règles du projet).

| Lot | Objet | Défauts | Nature | Effort |
|---|---|---|---|---|
| A | Sûreté de la progression : invitation au compte ou au dossier de sauvegarde après N réponses, écran « Restaurer ou se connecter » sur journal vide, état du stockage dans Réglages, texte de synchronisation précisé (hors fiches Anki) | D-1, D-2, D-4 | code | 1 à 2 j |
| B | Une seule file « Réviser » à l'accueil (facettes, leçons, fiches), accueil resserré autour d'une action principale, bandeau de jeu seulement dans Quêtes | M-3, M-4, M-9 | code | 3 à 5 j |
| C | « Ordonner » : variantes d'ordre acceptées (champ `variantes` par item, rédigé par le linguiste) | K-5 | code + **contenu** | 1 j + relecture |
| D | Corrections linguistiques ponctuelles (QCM ambigus, règle de に, ecoute:213, typographie). **Fait le 10/12/2026** : C-0116 à C-0127 (relues par le linguiste), apostrophe typographique à l'affichage, 7 liens de leçon ajoutés dans l'atelier, 成人の日 corrigé. Reste : textes N5 au-dessus du niveau (à repérer avec le lot E). | L-1, L-2, L-5, L-6 | **contenu** | 0,5 j |
| E | N5 complet : environ 700 mots, grammaire de base manquante, textes au niveau | C-1 | **contenu** | important |
| F | Vocabulaire N4-N2 par niveau, glosé en français ; dictionnaire de lecture en français | C-2, L-4 | **contenu** (source et licence à choisir) | important |
| G | Exercices de production : saisie de conjugaison et de particules, variantes acceptées | K-4 | code + **contenu** | 3 j + contenu |
| H | Audio : voix neuronale ou enregistrements sous licence pour les dialogues, mis en cache hors ligne ; accent tonal sur le vocabulaire (source libre à vérifier) | K-1, K-2 | décision + contenu | important |
| I | Examens : 文字語彙 / 文法 / 読解 / 聴解 séparés, repère par section, format long | E-1, E-2 | code + contenu | 2 j |
| J | Positionnement : départ kana/N5 pour un débutant, items de lecture et d'écoute | M-5 | code | 1 j |
| K | Performance : catalogue à la demande hors des vues qui l'exigent, découpage de `v1-jmv.json`, `v1-kvg.json` et `polices.css` | T-1, T-2 | code | 2 j |
| L | En-tête compact sous 1 100 px, cibles tactiles de 24 px, `#/calendrier` | U-1, U-2, U-4 | code | 0,5 j |
| M | N1 et kanji jusqu'à environ 2 000 ; niveaux replacés, doublons marqués « rappel » | C-3 à C-6 | **contenu** | important |
| N | Relecture linguistique des unités 6-55, 71-129 et 135-210 | L-3 | **contenu** | important |
| O | Temps d'étude hors pages-menus ; XP pondérée (à arbitrer) | M-7, M-8 | code + décision | 0,5 j |
| P | Documentation (`ETUDIER.md`, `PARITE-V1-V2.md`), `KX_ORIGINE` dans les configurations de test, script `test:unit` | Doc-1, T-4 | doc | 0,5 j |

## 11. Décisions qui vous reviennent

1. **Audio (lot H).** Rester en synthèse du navigateur, intégrer une voix neuronale générée et mise en cache, ou viser des enregistrements ? Licence et poids hors ligne en jeu.
2. **Sources lexicales (lots F et M).** Quelle liste par niveau, avec quelle licence ? Faut-il traduire en français les gloses JMdict, ou rédiger ces gloses ?
3. **Ludification (M-8, B).** Garder « une réponse fausse rapporte autant » ? Quelle place laisser à la maison sur l'accueil ?
4. **Origine (D-3).** Déplacer la V2 sur un domaine distinct (migration des données locales à prévoir) ?
5. **Publication des correctifs du § 9** : à valider.

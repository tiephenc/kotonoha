# KOTONOHA : recommandations pédagogiques (12 décembre 2026)

Point de départ : la critique du 9 décembre (`RAPPORT-CRITIQUE-20261209.md`). Depuis, seuls les lots C (variantes d'ordre dans « Ordonner ») et D (corrections linguistiques) sont faits. Les travaux des 10 au 12 décembre ont porté sur l'ouverture, la présentation, l'Histoire et la maison : ils ne changent pas la manière d'apprendre.

Constats revérifiés dans le code aujourd'hui :
- le temps d'étude compte encore les pages-menus (`VUES_ETUDE` contient `parcours`, `vocab`, `kanji`, `foret`) ;
- une réponse fausse rapporte autant d'XP qu'une juste (`core/jeu.js`) ;
- le positionnement démarre au N4 (`positionnement-adaptatif.js`, `DEPART = 'N4'`) ;
- les exercices de grammaire restent des QCM et des phrases à ordonner, sans saisie.

Légende :
- **code** : faisable sans toucher aux données pédagogiques ;
- **contenu** : demande votre accord explicite et la relecture du linguiste ;
- la référence entre crochets renvoie au défaut de la critique du 9 décembre.

## Priorité 1 : ce qui change le plus l'apprentissage

1. **Une seule file « Réviser »** [M-3, lot B] (code, 3 à 5 j).
   - Aujourd'hui, quatre étapes se suivent : Révisions, Leçons à réviser, Fiches, Leçon. Trois moteurs cohabitent : `fsrs.js`, `core/planif`, `consolidation.js`.
   - Il faut une file unique, triée par urgence (échéance dépassée d'abord), où les types d'éléments alternent : vocabulaire, kanji, grammaire, leçon.
   - Mesure de réussite : un seul bouton à l'accueil, et aucun élément servi deux fois le même jour.

2. **Produire la grammaire, pas seulement la reconnaître** [K-4, lot G] (code et contenu).
   - Ajouter des exercices à saisie :
     - conjugaison (« mettez 食べる à la forme て ») ;
     - particule à compléter ;
     - phrase à trous construite à partir d'un exemple de la leçon.
   - La forme correcte est déjà connue de chaque exemple : on peut commencer par des trous générés automatiquement à partir des exemples relus.
   - Mesure de réussite : part des réponses en production dans les révisions de grammaire, en visant au moins 30 %.

3. **Un N5 qui permet vraiment de débuter** [C-1, lot E] (contenu, important).
   - 96 mots pour environ 800 attendus.
   - Il manque des points de base : も, や, ね/よ, la forme ない, から de cause, 〜てもいい, V-ます + に行く.
   - Le format simplifié mène le débutant droit vers la leçon N5-1 : c'est là que le manque se voit le plus.

4. **Un positionnement qui part de zéro** [M-5, lot J] (code, 1 j).
   - Démarrer par trois questions sur les kana. En cas d'échec, orienter vers les kana ; sinon, partir du N5.
   - Ajouter un bloc de lecture et un bloc d'écoute.

5. **Ne compter que le temps d'étude réel ; récompenser la réussite** [M-7, M-8, lot O] (code, 0,5 j, décision vous revenant).
   - Une minute ne compte que si elle contient une réponse, une lecture faite jusqu'au bout ou un tracé.
   - Pour l'XP, proposer : réponse juste = 2, réponse fausse corrigée ensuite = 1, réponse fausse = 0,5. On garde l'encouragement à l'effort sans récompenser les clics.

## Priorité 2 : mieux corriger, mieux évaluer

6. **Des corrections qui expliquent chaque mauvaise réponse** (contenu).
   - Pour un QCM, expliquer pourquoi le distracteur choisi est faux (« に marque le lieu d'existence, pas celui de l'action »), et pas seulement pourquoi la bonne réponse est juste.
   - Commencer par les 50 questions les plus manquées, d'après le carnet d'erreurs.

7. **Remédiation directe depuis le carnet d'erreurs** (code, 1 j).
   - Les erreurs d'examen ouvrent déjà la section de la leçon concernée. Il faut étendre ce lien aux erreurs d'exercices et de révision.
   - Après 4 oublis, proposer la mini-leçon (explication, deux exemples, trois questions inédites) avant de remettre l'élément en file.

8. **Demander le degré de certitude avant la correction** (code, 1 j).
   - Un geste facultatif : « sûr » ou « je devine ».
   - Une erreur commise avec certitude est mieux retenue après correction (effet d'hypercorrection). Une bonne réponse devinée doit revenir plus tôt.
   - Le moteur FSRS sait déjà moduler l'intervalle selon la note donnée.

9. **Des examens au format du JLPT** [E-1, E-2, lot I] (code et contenu, 2 j).
   - Sections séparées : 文字・語彙, 文法, 読解, 聴解.
   - Un repère par section, en rappelant que le JLPT exige un minimum par section.
   - Une version longue proche de la durée réelle.
   - Toujours renvoyer à jlpt.jp pour les dates et le barème officiels.

10. **Écoute** [K-1, K-2, lot H] (décision et contenu).
    - Tant que la voix de synthèse reste la seule source : dictée avec transcription montrée seulement après l'essai, et réécoute ralentie.
    - Ensuite, des enregistrements, des dialogues plus longs pour le N3 et le N2, et l'accent tonal sur le vocabulaire (homophones 橋/箸, 雨/飴).

11. **Lecture plus longue et plus fréquente** [K-6] (contenu).
    - Textes de 600 à 1 200 caractères au N3 et au N2.
    - Une question de compréhension globale, puis des questions de détail.
    - Une mesure de vitesse facultative, en caractères par minute.

## Priorité 3 : mémorisation et motivation

12. **Le vocabulaire en contexte.**
    - Chaque fiche de mot affiche une phrase de leçon qui le contient (déjà relue), plutôt que le mot isolé.
    - Le recto en production (sens → japonais) reste la règle par défaut, comme aujourd'hui.

13. **Les kanji par composants.**
    - Les tracés KanjiVG (2 189 kanji) contiennent déjà la décomposition en éléments.
    - Afficher ces composants et les relier aux kanji déjà appris aiderait la mémoire et la reconnaissance des kanji inconnus.

14. **Un bilan de semaine qui fait réfléchir.**
    - Trois lignes : ce qui est acquis (validé à 21 jours), ce qui résiste (les oublis répétés), ce qui est prévu la semaine suivante.
    - Le journal de la semaine existe, mais il décrit l'activité plutôt que l'apprentissage.

15. **Moins de bruit autour de l'exercice** [M-9, M-10].
    - Le bandeau de jeu n'apparaît que dans les Quêtes.
    - L'étiquette « niveau estimé » est affichée une fois par niveau, et non sur chaque exercice.
    - Le format simplifié du téléphone applique déjà cette règle sur mobile.

## Comment mesurer

Indicateurs à suivre, calculables à partir du journal existant et sans rien envoyer :
- **Rétention réelle** : taux de réussite des révisions échues, à comparer à la rétention visée par FSRS.
- **Délai de validation** : jours entre la première étude d'une leçon et sa validation à 21 jours.
- **Part de production** : réponses saisies ou tracées, rapportées au total des réponses.
- **Séance accomplie** : jours où la séance visée est atteinte avec au moins N réponses.

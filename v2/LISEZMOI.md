# KOTONOHA 2 — fondations de persistance (PH-1)

Le code de la V2 est indépendant de la V1 : `index.html`, `sw.js` et `app/` ne sont ni lus ni modifiés.

- Il n'y a aucune dépendance et aucun outil de construction : modules ES natifs, JavaScript annoté en JSDoc (P-08).
- La décision Q-33, provisoire, reste à confirmer (§4).
- `v2/diagnostic.html` est un écran de **développement**. Il n'est pas destiné à l'apprenant.

## 1. Couches (07 §4.1, D-89)

| Couche | Fichiers | Règle |
|---|---|---|
| Domaine (pur) | `src/core/ids.js` (MOD-01), `hlc.js`, `canon.js`, `ops.js` (MOD-02), `derive.js` (MOD-03), `objects.js`, `alias.js` | aucun accès au DOM, au stockage ni au réseau |
| Application | `src/app/journal.js` (MOD-09), `src/app/open.js` | commandes ; une action produit une opération, écrite dans une transaction |
| Infrastructure | `src/infra/store-idb.js` (MOD-10), `store-memory.js` (tests), `backup.js` (MOD-15), `storage.js` | adaptateurs ; le magasin en mémoire et celui d'IndexedDB ont le même contrat |
| Interface | `diagnostic.html`, `src/ui/diagnostic.*` | écran de diagnostic seulement |

## 2. Stockage

- **Une base IndexedDB par compte.** Sans compte, la base s'appelle `kotonoha2-local` ; avec un compte, `kotonoha2-u-<compte>`.
- **Magasins.** `ops` (journal), `objs` (textes hors journal), `pending` (file d'envoi, utilisée en PH-2), `snaps` (instantanés), `backups`, `meta`, `alias`.
- **`localStorage`.** Il ne contient que la clé `kotonoha2.pointeur`.
- **Séparation d'avec la V1.** Aucune base, clé ni cache de la V1 n'est ouvert. Les caches de la V2 ne devront jamais commencer par `kotonoha-`, préfixe que le service worker de la V1 nettoie (correctif 0.8).

## 3. Garanties couvertes par les tests

- **Écriture.** Toute écriture est confirmée ou signalée : en cas d'échec, l'action passe dans un tampon et une nouvelle activité est bloquée tant que le tampon n'est ni enregistré ni exporté.
- **Dérivation.** Elle est déterministe : deux appareils qui détiennent les mêmes opérations obtiennent la même empreinte, sous Node comme dans les navigateurs. Elle est vérifiée sur des graines fixes, notées dans les tests.
- **Coupures (B2).** Une coupure ne neutralise que les opérations qu'elle liste. Une opération arrivée tard reste active et elle est signalée.
- **Textes (B1).** Les textes restent hors du journal. Un effacement les masque (état E2) ; l'appareil auteur peut l'annuler tant qu'il est en préparation (`cancelErase`), sans rien supprimer du journal. Leur destruction relève de PH-2.
- **Sauvegardes.** Une copie complète vérifiée est faite avant toute restauration, coupure ou effacement (objets à effacer exclus) ; si elle échoue, l’action n’a pas lieu. Les sauvegardes sont vérifiées par une dérivation à blanc. La restauration se fait par union, partielle ou par coupure, et elle est annulable. La chaîne de sauvegardes automatiques garde chaque point restaurable après rotation.

## 4. Lancer les tests (depuis la racine du dépôt)

```
node --test "v2/tests/unit/*.test.mjs"
npx --no-install playwright test -c v2/playwright.config.mjs --output=<dossier hors projet>
```

- Le second appel lance un serveur local sur 127.0.0.1:8766, avec `tools/serve.mjs` inchangé.
- `WEBKIT=1` ajoute WebKit, instable sous Windows.

**Q-33, proposition provisoire :** `node:test`, intégré à Node, pour le domaine, et Playwright, déjà installé, pour le navigateur. Aucune installation n'est autorisée dans ce prompt.

## 5. Ce que PH-1 ne fait pas

- La synchronisation, le fournisseur distant et les états E3 et E4 d'un effacement : ils relèvent de PH-2. En E3, l'annulation passe par `unerase/` sur le serveur ; `cancelErase` devra alors vérifier que le lot n'existe pas encore.
- FSRS, les facettes et la maîtrise : ils relèvent de PH-3. Le type `answer` et l'état `learn` sont des emplacements génériques et provisoires.
- La migration depuis la V1 (A2) et la lecture de ses données (MOD-20) : elles sont interdites dans ce prompt.

## 6. Synchronisation (PH-2) — état de préparation

PH-2 n'est **pas ouverte**. Le code ci-dessous est prêt et testé contre un serveur factice ; il n'est validé par aucun essai sur le fournisseur réel.

| Couche | Fichier | Rôle |
|---|---|---|
| Infrastructure | `src/infra/sync.js` (MOD-11) | lots figés avant envoi, création seule, réception après un curseur avec recouvrement, réconciliation complète, démarrage sûr, états et libellés de 08 §7.7 |
| Infrastructure | `src/infra/remote-firestore.js` (MOD-12) | port distant sur Firestore par l'API REST, sans SDK (D-13 par défaut) |
| Infrastructure | `src/infra/auth.js` (MOD-13) | compte par adresse et mot de passe ; 15 caractères au moins ; jetons dans IndexedDB, jamais dans une adresse |
| Serveur | `firebase/firestore.rules` | règles du projet dédié à la V2 : lots en création seule, objets, registre des effacements, suppression différée du compte. **Projet non vérifié** |
| Outils | `tools/verif-fournisseur.mjs` | V-REG et V-AUTH automatisables sur le projet de test réel, puis essai de synchronisation réelle |
| Outils | `tools/serve-v2-reseau.mjs` | serveur d'essai sur le réseau local pour un appareil réel (P-26, option b) ; ne sert que `v2/diagnostic.html` et `v2/src/` |

**Ce que prouvent les tests actuels.** La logique du protocole :
- idempotence d'un renvoi ;
- lot figé identique après une coupure et un vrai rechargement ;
- convergence de deux ou trois appareils après des pannes ;
- isolement des comptes côté client ;
- session expirée, schéma plus récent, lot altéré ;
- visibilité retardée et lot perdu par le serveur ;
- texte effacé jamais envoyé.

Ces tests utilisent `tests/lib/serveur-factice.mjs`, une **simulation**.

**Ce qu'il reste à faire pour PH-2.**
- Éprouver le fournisseur réel : V-REG-01 à 07, V-AUTH-01 à 03.
- Mener les essais multi-appareils réels.
- Réaliser le client du cycle de vie d'un effacement (états E3 et E4, 08 §19.16) et la suppression différée du compte (08 §19.11), dont les règles sont rédigées.
- Faire la revue de sécurité des règles, puis la porte de PH-2.

**Contexte sécurisé.** La V2 exige HTTPS ou localhost : WebCrypto, Web Locks et le stockage persistant n'existent pas ailleurs. L'écran de diagnostic s'arrête et le signale dans un autre contexte.

## 7. Consolidation par facettes (PH-3) — moteur local

- `src/core/consolidation.js` : moteur unique, déterministe, dérivé des opérations actives (02 §11). `src/core/fsrs.js` : FSRS-4.5, mêmes paramètres et mêmes résultats que la V1.
- Schéma 2 des opérations : une réponse peut porter ses preuves (`item`, `fmt`, `prv`, `aid`, `fresh`, `mob`) ; `expose` trace une présentation. Les champs sont facultatifs : une opération de schéma 1 se lit sans conversion.
- Facettes v4 (décision du 2026-11-15) : un genre par élément (I-1), compréhension distincte de V-SEN (I-2). Codes définitifs :

  | Ancien code provisoire | Code | Facette | Mode |
  |---|---|---|---|
  | Z-PRC | P-COMP | compréhension d'un usage pragmatique | continu |
  | Z-PRE | P-EMP | emploi en situation | continu |
  | Z-PHO | O-DIS | discrimination phonétique | jusqua-M4 |
  | Z-KLE | S-LEC | lecture d'un kana | retrait-M5 |
  | Z-KEC | S-ECR | écriture d'un kana | retrait-M5 |

  Un échec après M4 ou M5 ramène la facette en MF (jamais en M0, jamais de retrait définitif).
- Seuils **provisoires** (RT-5, Q-14) : 7, 21 et 60 jours, 4 oublis, temps rapides (mot et kanji 3 s, grammaire et pragmatique 6 s, kana 2 s). Il manque, pour les arrêter : des temps de réponse réels par genre et par appareil, et l'étalonnage des échéances sur des historiques réels.
- La V1 n'est pas reclassée. Non-régression : le journal de référence des 11 facettes donne les mêmes états et le même plan que le moteur PH-3 d'origine, figé dans `tests/unit/reference/`.

## 8. Niveaux et sélection des évaluations (Q-12, D-55-a)

- `src/core/statut-niveau.js` : statut de provenance (`verifie`, `estime-un-repere`, `estime-v1`, `estime-editorial-nouveau`, `non-disponible`) et niveau JLPT, deux champs distincts. Les sources dérivées de Waller forment une seule famille ; une origine inconnue n'est jamais une famille indépendante. En cas de doute, le niveau le plus facile est retenu. La surcouche est en ajout seul : le niveau V1 n'est jamais écrasé.
- `src/core/selection-evaluation.js` : `selectionner(items, { mode, n, graine })`. Examens notés et simulations fidèles : `verifie` seulement, examen raccourci avec motif affiché. Entraînement non noté : un seul plafond de 10 % (`PLAFOND`), arrondi vers le bas, pour tous les statuts estimés réunis (`PLAFONNES` : `estime-v1`, `estime-un-repere`, `estime-editorial-nouveau`) ; chaque item estimé est signalé ; `verifie` n'est pas compté ; `non-disponible` n'est jamais retenu. Aucune option ne règle le plafond ni les statuts plafonnés.
- D-55-a est adopté (registre 11 §9.2) : `D55A_ADOPTE` active le cinquième statut, sans jamais produire `verifie`. D-55 reste non satisfait ; aucun contenu N4, N3 ou N2 n'est validé.
- Décision du 2026-11-15 (registre 11 §9.5) : `estime-v1` entre dans le plafond. Conséquence : un corpus entièrement `estime-v1` ne fournit aucun item d'entraînement tant qu'aucun contenu n'est `verifie` (un seul item ferait 100 % d'estimés).

## 9. Identifiants d'exercices bloqués (1 890)

- Référence : `donnees/identifiants-bloques-1890.tsv` (SHA-256 `8190cfb8…18d0`), un identifiant par ligne avec l'empreinte de sa ligne source. Composition : les 1 888 identifiants du canon V200 (`V200_1888_REGISTRE_INCHANGE.csv`, SHA-256 `ddf0338d…2ab4`, conforme à `MANIFEST_SHA256_V200.csv`) et les deux questions TRY imprimées `TRY-N3-YATTE-G050-A-Q04` et `TRY-N3-YATTE-G059-A-Q04`, du registre étendu V230 (`V230_REGISTRE_ETENDU_1890_BASE.csv`, SHA-256 `622b13c5…79cb`, conforme à `MANIFEST_SHA256_V231.csv`). Les 1 890 portent le verrou `BLOQUEE` ; aucun autre ajout (les neuf faux ajouts SKM de V228 n'y figurent pas).
- `src/core/bloques.js` : `chargerBloques` vérifie l'empreinte et la composition et échoue au moindre écart ; `reserverBloques` les inscrit au registre des identifiants réservés ; `controlerCatalogue` signale verrou retiré, absence, réattribution, alias sans preuve, variante libre non attestée et graphique annoté non conforme.
- `tools/verifier-1890.mjs <V200.csv> <V230.csv> <sortie> [manifeste]` : compare les registres sources (hors dépôt) au manifeste, sans rien modifier.
- Ensemble distinct des 11 041 notes Anki : aucun contrôle de l'un ne vaut pour l'autre.
- **Pourquoi ces identifiants n'apparaissent pas dans le code applicatif.** Ils désignent des exercices du corpus historique C3 (versions V129 à V264, hors dépôt), qui n'ont jamais été intégrés à la V1 (`index.html`) ni à la V2. Le catalogue V2 actuel ne reprend que le corpus V1, dont les éléments portent des localisateurs `v1:` et des identifiants `g<u>-<n>` : aucun ne coïncide avec un identifiant bloqué (9 541 identifiants contrôlés).
- **Intégration effective (m2/catalogue).** `chargerCatalogueServi` (`src/infra/catalogue-fetch.js`) charge le manifeste à chaque ouverture (empreinte vérifiée, échec fatal), réserve les 1 890 auprès du générateur (`newId` ne peut pas les produire) et refuse l'ouverture si un identifiant ou un localisateur du catalogue coïncide avec l'un d'eux (`verifierCollisions`). L'import Anki ne crée aucun identifiant (GUID repris). Aucun mécanisme de publication V2 n'existe encore : `controlerCatalogue` devra y être appelé, sur le catalogue C3, le jour où ces exercices seront intégrés.
- Empreinte historique `08ca7189…48bf` : c'est le SHA-256 de l'archive `KOTONOHA_V200_C3_CUMUL_DEPUIS_V129.zip` entière (226 878 040 octets), vérifié le 2026-11-15, et non celui du registre CSV (`ddf0338d…2ab4`). Les deux empreintes ne désignent pas le même objet ; il n'y a pas d'écart.

## 10. Import d'un paquet Anki (PH-3, lot « import Anki »)

- `src/infra/import/import.js` : `importerPaquet(fichier, { signal, onProgress })`. Un Worker **neuf** par import, toujours terminé (réussite, échec, annulation, plantage). Rien n'est écrit (ni IndexedDB, ni cache, ni OPFS, ni stockage local) : seul un résumé revient (entrée choisie, tailles, notes, cartes, GUID distincts, empreinte des GUID).
- **Plafonds provisoires, en Mo décimaux** (1 Mo = 1 000 000 octets, jamais des Mio) : `P1` = 256 000 000 octets sur `file.size`, contrôlé avant toute lecture (dans la page, puis dans le Worker) ; `P2` = 150 000 000 octets décompressés de la base, comptés pendant la décompression sur la taille réelle. Les tailles annoncées (ZIP, en-tête zstd) ne servent qu'à dimensionner le tampon, jamais à accepter.
- `src/infra/import/zip-flux.js` (script classique, Worker) : extraction en flux, tampon unique borné par `P2`. Choix de la base par nom : `collection.anki21b` (zstd), sinon `collection.anki21`, sinon `collection.anki2`. Le `collection.anki2` factice des exports récents est ignoré et signalé (`factice: true`) ; une base choisie illisible fait échouer l'import, sans repli. Contrôles : CRC-32, en-têtes locaux, entrées en double, ZIP64 et chiffrement refusés, fenêtre et taille zstd annoncées au-delà de `P2` refusées avant toute allocation.
- `vendor/fzstd.js` : copie exacte du bloc fzstd 0.1.1 de la V1 (© 2020 Arjun Barrett, licence MIT, mention conservée), utilisée en flux (`Decompress`). sql.js : celui du site (`/vendor/`), inchangé (D-102) ; il copie la base dans son système de fichiers en mémoire (double exemplaire le temps de l'ouverture).
- Tests : `tests/unit/import-*.test.mjs` ; `tests/e2e/import.spec.mjs` (paquets synthétiques fabriqués par le test). Les paquets réels ne sont pas dans le dépôt : `KOTONOHA_APKG_COPIES=<dossier des copies vérifiées 01 à 12>` active les tests sur ces copies (références : `tests/unit/reference/import-anki-copies.json`).
- Non couvert : médias (limites propres, 08 §19.15), écriture du corpus (DC-7), mesures sur appareils réels (P-22).

## 11. Écrans intégrés de PREM-1 (PH-4, lot « écrans »)

`v2/index.html` est l'application : coquille, navigation, les vues Accueil, Parcours, Leçon, Révisions, Positionnement, Compte et Réglages. Elle charge le catalogue V1 réel (`chargerCatalogueServi`), ouvre le journal local (`openLocal`) et branche C-SYNC sur le module de synchronisation. Aucune dépendance, aucun outil de construction.

| Élément | Fichier | Rôle |
|---|---|---|
| Point d'entrée | `src/ui/app/amorce.js` | démarre l'application réelle, sans serveur distant ni jeu de test |
| Coquille | `src/ui/app/coquille.js` | journal, catalogue (chargement, erreur, nouvel essai), C-SYNC, bannières, routage, focus, titre de page |
| Routage | `src/ui/app/routeur.js` | `location.hash` : `#/`, `#/parcours`, `#/lecon/<1 à 55>`, `#/revision`, `#/positionnement`, `#/compte`, `#/reglages`, `#/focus` ; le reste est « introuvable » |
| Vues | `vue-parcours.js` (accueil, parcours), `vue-lecon.js`, `vue-exercices.js`, `vue-reglages.js` | DOM construit par nœuds, jamais `innerHTML` sur une donnée |
| Domaine | `src/core/parcours.js`, `src/core/exercices.js` | état des leçons dérivé du journal ; pool d'exercices et déroulement d'une série |
| Application | `src/app/etude.js` | `marquerEtude`, `reglerPref` : une action = une opération `pref` (DC-4), confirmée ou signalée |

**Marquer une section ou une leçon.** Sujets `etude.l<n>.<section>` et `etude.l<n>`, valeur booléenne : l'état du parcours (non commencée, en cours, terminée) s'en déduit. Une remise à zéro des réponses (coupure DC-2) ne les efface donc pas : à confirmer.

**Exercices.** Tout passe par `selectionner(..., { mode: 'entrainement' })`. Le corpus V1 étant entièrement `estime-v1`, la leçon affiche l'état vide : « Exercices indisponibles pour l'instant : aucun contenu de ce niveau n'a de niveau vérifié par deux repères indépendants. », suivi du motif rendu par `selectionner`. Les questions de quiz, de lecture et d'écoute ne sont lisibles nulle part ailleurs. Le flux complet (question, choix, retour expliqué, résumé) est prouvé par un jeu de démonstration `verifie`, fictif, qui n'existe que dans `tests/lib/app-aide.mjs` et que l'application ne fournit jamais (`demarrer({ itemsExercices })` est réservé aux tests).

**Niveau et validation (Q-12).** « Niveau estimé N4 » avec une explication courte ; chaque élément indique « extrait sans contrôle de contenu » ou « autocontrôle IA : conforme, incertain, erreur ». Le rapport AC-0 (`donnees/controles/AC0-N4.json`) est converti en surcouche par `validation.js` (erreur s'il y a un bloquant, incertain s'il y a un signalement, sinon conforme) : cette correspondance est de ce lot et reste à confirmer.

**C-SYNC.** L'indicateur suit `sync.state` : sans compte ET-20 « Sur cet appareil » ; avec un port distant, ET-21, ET-22, ET-23, ET-24, ET-25, ET-26, ET-27 selon le module, et les bannières de 04 §12.2. Le test avec le serveur factice est une simulation : il ne valide pas PH-2.

**Lancer les tests des écrans** (copie non suivie de la configuration, port 8772) :

```
node --test "v2/tests/unit/*.test.mjs"
npx --no-install playwright test -c v2/playwright.ecrans.config.mjs --output=<dossier hors projet>
```

**Réponses aux exercices (objectif 1).** Chaque réponse est UNE opération `answer` du journal (`src/app/reponses.js`) : le type existe déjà (catégorie DC-2), aucun type n'est créé. Preuves en jetons courts : `ctx` « pratique » (ou « evaluation » au positionnement), `fmt` (`qcm`, `qcm-texte`, `ordonner`), `prv` (2 pour un QCM, 3 pour une question sur un texte, un audio ou une phrase à ordonner : [Hyp], 02 §12.1), `ms`. Sujet : une facette `kf:<élément>#<FACETTE>` quand l'item déclare `element` et `facette` (le moteur de consolidation la fait alors évoluer) ; sinon `kc:<identifiant de l'item>` : la réponse est gardée et comptée dans `view.learn`, sans alimenter de facette. **Les items V1 n'ont aucune facette** (le rattachement quiz → élément → facette n'est pas décidé et n'est pas inventé) : l'entraînement sur le catalogue réel n'alimente donc toujours pas FSRS. Le retour visuel n'apparaît qu'après l'écriture ; si elle échoue, la réponse reste au tampon, la bannière ET-08 s'affiche, « Réessayer l'enregistrement » est proposé et toute nouvelle réponse est refusée (`canStartActivity`) tant que rien n'est enregistré ou exporté. « Je ne sais pas » (positionnement) n'est pas écrit.

**Mélange des options (objectif 2).** `src/core/melange.js` : permutation déterministe (FNV-1a, mulberry32, Fisher-Yates) par graine de session + identifiant d'item. Les 1 727 questions V1 (942 quiz, 471 lecture, 314 écoute) ont la clé en position 0 à 100 % : la V1 mélangeait à l'affichage (`qBlock`/`shuffle`), la V2 mélange dans le domaine. La graine est dans `sessionStorage` (`kotonoha2.graine-session`) : même session, même ordre après rechargement ; nouvelle série, autre ordre ; sans stockage, graine en mémoire. Test : 100 graines sur les 1 727 questions réelles, chaque position à 25 ± 5 points (rapport V5 §5.7) ; 2 à 6 options sur 30 000 items. Phrases à ordonner : jamais présentées dans l'ordre juste quand c'est possible.

**Révisions (PX-04).** `#/revision` : `core/revision.js` calcule la file depuis `consolidate` et `plan` (échéances FSRS, budget 15 min, 20 s par révision : [Hyp]), choisit l'item par `pickItem` (jamais deux fois le même de suite) parmi ceux que `selectionner` admet en entraînement (Q-12, sans contournement). États : chargement, vide avec prochaine échéance (ou « aucune révision n'est prévue »), séance proposée, question, retour, arrêt sans perte, fin, éléments dus sans contenu admis, erreur de calcul avec nouvel essai, actions en attente. Aucun compteur de retard. **L'application réelle n'a jamais rien à réviser** (aucun item à facette, aucun item vérifié) ; le flux complet n'est prouvé qu'avec le jeu de démonstration de `tests/lib/app-aide.mjs` (items `verifie` fictifs, horloge avancée par `maintenant`, banque `itemsRevision`) : ces trois options de `demarrer` sont réservées aux tests.

**Positionnement (PX-02) et compte (PX-05).** Réalisé : l'entrée « Cette version commence au niveau N4… » avec « Commencer quand même au N4 » et « Explorer le parcours N4 » (la « bibliothèque » n'existe pas dans cette version : aucun lien mort) ; le test par compétences, sans retour, avec « Je ne sais pas », résultat par compétence à confiance faible, première leçon proposée avec sa raison ; le test n'est proposé que si `selectionner` admet des items (jamais dans l'application réelle). **Non réalisé** : l'estimation d'un niveau (« Estimation : N4 · peu de preuves ») faute de seuils décidés, la reprise sous 24 h (ET-11), F-B05 (réévaluation depuis PX-08), l'adaptation du parcours au résultat. Compte : `#/compte` dit « Sur cet appareil uniquement », le message V1/V2 et « aucune donnée locale n'est effacée » ; aucun champ de mot de passe ; avec un module distant (serveur factice des tests), libellé de synchronisation de 08 §7.7 et « Synchroniser maintenant ». **Non réalisé** : formulaire de connexion et de création de compte, rattachement, base séparée d'un autre compte, second appareil réel (le fournisseur n'est pas configuré).

**Unités 6 à 55 (objectif 5).** Tout ce que le catalogue contient et rien de plus : phrases à ordonner (SORT, 1 795 entrées non nulles, mélangées, correction par l'ordre affiché, traduction en explication), textes d'entraînement de l'unité 52 (5 textes) et écoutes de l'unité 53 (8 dialogues, lecture seulement sur action), leurs 8 + 8 questions ; bilans de module (6, 12, 18, 24, 30, 36, 42, 51) : unités du module avec liens, motifs de grammaire, test de module sous Q-12 ; unité 54 : état explicite (examen chronométré non proposé, motif de `selectionner` en mode examen) ; unité 55 : compétences « non évaluées », critères de passage au N3 non calculés. Pas de chronomètre, pas de synthèse rédigée : absents du catalogue. Tous ces exercices restent indisponibles dans l'application réelle (tout le corpus est `estime-v1`). Un test par type (quiz, lecture, écoute, ordonner) retrouve la bonne réponse par son texte sur le contenu V1 réel marqué `verifie` DANS LE TEST SEULEMENT ; un test parcourt les 55 leçons (sections présentes, non vides, aucune valeur brute). Limite connue : quelques questions d'écoute (« 1, 2, 3 ») ont des énoncés et options identiques avec des clés différentes ; le test ne les exige pas justes.

**Politique de sécurité du contenu (objectif 6).** Balise meta de `index.html` : `default-src 'self'` ; `script-src 'self'` ; `style-src 'self'` ; `img-src 'self' data:` ; `font-src 'self'` ; `connect-src 'self'` plus `firestore.googleapis.com` (`remote-firestore.js`), `identitytoolkit.googleapis.com` et `securetoken.googleapis.com` (`auth.js`) ; `worker-src`, `manifest-src` `'self'` ; `object-src 'none'` ; `base-uri 'none'` ; `form-action 'self'`. Aucun script, style ni attribut inline (l'amorce de test est désormais un fichier servi par `page.route`). **`frame-ancestors` n'est pas posé** : il est ignoré dans une balise meta ; seul un en-tête HTTP du serveur d'hébergement le permettrait (GitHub Pages n'en offre pas ; `tools/serve.mjs` est hors de `v2/`). Tests : aucune `securitypolicyviolation` ni erreur de console sur toutes les vues, séries, révision, positionnement et compte ; contrôles négatifs (script inline, domaine non prévu, image externe bloqués ; domaines Firebase non bloqués). Le blocage de `eval` n'est pas testé (le code injecté par l'outil de test y échappe) : la politique n'a ni `unsafe-eval` ni `unsafe-inline`.

**Parcours et états couverts (numérotation de 04).** PX-01 (première visite : accueil, « Commencer la leçon 1 »), PX-02 en partie (voir plus haut), PX-03 (une séquence de leçon : sections, marque « étudiée », exercices), PX-04 (révision, avec le jeu de démonstration), PX-05 en partie, PX-07 (sauvegarde et restauration confirmée), PX-08 (reprise : « Reprendre la leçon n »), PX-06 pour les états de synchronisation (ET-23 à ET-27 ; ET-28 non réalisé). États : ET-01 (chargement), ET-03 (première fois), ET-05 (page introuvable), ET-06 (catalogue indisponible, nouvel essai), ET-07 (contexte non sécurisé, aussi sur les nouvelles adresses), ET-08 (échec d'écriture : tampon, export, réessai, y compris pendant une réponse et une séance), ET-09 (réussite : toasts), ET-12 (indisponible : exercices, révision, positionnement). Chaque nouvel état est mesuré par axe-core WCAG 2.2 A/AA, sans défilement horizontal à 390 et 320 px, en thème jour et en thème nuit (`app-etats-ecrans.spec.mjs`, 22 cas) : cela signale des violations détectables, ne prouve pas l'accessibilité. Non couverts : ET-02, ET-04 (hors ligne : pas de service worker V2), ET-10 (reprise d'une séquence), ET-11, ET-13 à ET-19.

**Vérification de ce lot.** `node --test "v2/tests/unit/*.test.mjs"` : 242 tests, 241 réussis, 0 échec, 1 ignoré (référence : 216 / 215 / 1). Navigateur (`playwright.ecrans.config.mjs`, copie non suivie, chromium + firefox + mobile) : 243 cas réussis, 0 échec (81 par moteur : chromium 81, firefox 81, mobile 81 ; référence : 87 au total). Mutants sur les gardes (enregistrement, mélange, Q-12 en révision, exercices et positionnement, phrases à ordonner, CSP) : 17 sur 17 tués, fichiers restaurés vérifiés par sha256.

**Ce qui reste.**
- Aucun exercice réel n'est servi tant qu'aucun contenu n'est `verifie` (décision du 2026-11-15) : exercices, révision, positionnement et tests de module restent indisponibles dans l'application réelle.
- Le rattachement des items V1 à des éléments et facettes n'est pas décidé : l'entraînement ne nourrit pas encore FSRS ni les facettes.
- Estimation de niveau du positionnement, ET-11, F-B05 ; compte réel (formulaire, mots de passe) ; examen blanc chronométré ; bilan N4 par compétence (exigent des items à niveau vérifié).
- Pas de thème nuit sélectionnable à l'écran (les jetons existent, `data-theme="nuit"` est testé), pas de service worker V2 (hors ligne), polices non embarquées, `frame-ancestors` impossible en meta.
- L'interface d'effacement (branche `m2/ph2-effacement`) et l'intégration du Focus (`m2/ph7-focus`) ne sont pas intégrées ici : aucune fusion.
- Les entrées hors périmètre (N3, N2, examens) sont absentes de la navigation, pas désactivées.
- WebKit non essayé (instable sous Windows).

## 12. Focus (PH-7, F-M09) — minuteur de concentration

Port du minuteur de la V1 (`app/focus.js` et logique de `index.html`, non modifiés) en module autonome.

| Couche | Fichier | Rôle |
|---|---|---|
| Domaine (pur) | `src/core/focus.js` | machine d'états (repos, bloc, bloc terminé, pause, pause terminée) ; heure toujours passée en argument ; calcul sur l'heure de fin, donc exact après une veille |
| Interface | `src/ui/focus.js`, `src/ui/focus.css` | composant accessible, `monterFocus(racine, options)` ; ambiances de `sons/`, carillon et notifications sur demande |
| Démonstration | `focus.html`, `demo/focus.js` | page de développement (modules ES : à servir en http, pas en `file://`) |

**Fait.**
- Durées 5 à 180 min (travail) et 1 à 60 min (pause), préréglages 50/10, 25/5 et 90/15 de la V1 ; réglage seulement entre deux blocs.
- Démarrer, pause, reprise, terminer le bloc, passer la pause, arrêter ; une seule fin par bloc, même après une longue veille ; reprise sur `visibilitychange`, `pageshow` et `focus`.
- Fin de bloc annoncée en `aria-live` poli ; le décompte lui-même n'est jamais annoncé (`role="timer"`, `aria-live="off"`).
- Neuf ambiances de la V1 avec leurs crédits ; jamais de lecture automatique ; volume réglable ; arrêt propre (à la fin d'un bloc, à l'arrêt, à la destruction).
- Carillon et notifications du navigateur désactivés par défaut, activés par un appui ; notification envoyée seulement si l'onglet est en arrière-plan et la permission accordée.
- Mouvement réduit : aucune animation ni transition ; en mouvement normal, aucune animation en boucle (D-85).
- Aucun compteur, série ni score (D-34), aucun message culpabilisant (PR-07).

**Écarts avec la V1.** Le total du jour et les lanternes de progression disparaissent (D-34). Le carillon est désactivé par défaut (il était activé). Les ambiances sont des boutons indépendants du chrono, sans mélange par curseurs individuels. La musique Spotify et YouTube n'est pas reprise. Une commande reçue juste après la fin d'un bloc n'est pas appliquée : le bloc est constaté terminé, puis l'apprenant choisit.

**Tests.** `tests/unit/focus.test.mjs`, `focus-ui.test.mjs`, `focus-persistance.test.mjs` (`node --test`), `tests/e2e/focus.spec.mjs` et `focus-reprise.spec.mjs` (Playwright ; copier `playwright.config.mjs` en `playwright.focus.config.mjs` avec un port libre et `testMatch: /focus.*.spec.mjs/`, copie non suivie).

**Non fait (hors lot).** (l'intégration dans la navigation est faite : voir « Accès depuis l'application » ci-dessous) ; synchronisation entre onglets (deux onglets ouverts écrasent l'un l'autre l'enregistrement, le dernier écrit l'emporte) ; mesure sur appareils réels ; essai avec un lecteur d'écran (seules les propriétés ARIA et axe-core sont vérifiées).

**Persistance et reprise (PH-7, lot 2).**
- Stockage : `localStorage`, clé unique `kotonoha2.focus.v1` (réglages locaux de l'appareil, hors journal d'opérations et hors sauvegarde ; le mécanisme de la V2 ne garde dans `localStorage` que le pointeur de base, et le journal n'a pas de notion de préférence). Contenu : l'état du minuteur (phase, heure de fin ou reste figé, durées) et quatre réglages (arrêt des ambiances en fin de bloc, carillon, notification, volume). Aucun historique, aucun total (D-34). Le préréglage se déduit des durées. Option `stockage` (ou `null`) et `cleStockage` de `monterFocus` pour injecter un autre stockage.
- Lecture stricte (`lire`, `src/core/focus.js`) : JSON illisible, version inconnue, phase inconnue, durées hors bornes ou non entières, champs de bloc incohérents, volume hors de 0 à 1, enregistrement de plus de 2 000 caractères → état de repos, réglages par défaut, enregistrement supprimé et message « Les réglages enregistrés étaient illisibles : le minuteur repart de zéro. » (une seule fois). Stockage absent, refusé ou plein : le minuteur fonctionne sans mémoire, sans exception.
- Reprise : un bloc en cours reprend avec le reste calculé sur l'heure de fin ; un bloc suspendu garde son reste. Un bloc dont l'heure de fin est passée est constaté terminé **une seule fois** (l'état « terminé » est enregistré aussitôt), annoncé en `aria-live` poli (« Bloc terminé il y a 12 min. ») ; le retard mesuré est lu par `focus.reprise()` (`{phase, retardMs}`, `null` sinon). Horloge reculée : l'heure de fin est ramenée à `maintenant + durée du bloc`, le reste ne dépasse jamais la durée du bloc.
- Rien ne sonne au rechargement : les ambiances ne sont pas restaurées ; le carillon l'est comme réglage (le contexte audio n'est créé qu'à la première fin de bloc, sans geste préalable il peut rester muet selon le navigateur) ; la notification n'est restaurée que si la permission est déjà accordée, jamais redemandée ; une fin constatée à la reprise ne déclenche ni carillon ni notification.

**Mode d'emploi d'intégration (appliqué dans la coquille, voir la sous-section suivante).** `import { monterFocus, VUE_FOCUS } from '../focus.js'` (`VUE_FOCUS = { route: '#/focus', titre: 'Focus' }`).
1. Route `#/focus` : au passage sur la route, vider la zone de contenu, puis `const vue = monterFocus(zoneDeContenu)`.
2. Titre : la coquille écrit son propre `<h1>` (« Focus ») avant ou au-dessus de la zone, met à jour `document.title` (ex. « Focus · KOTONOHA ») et déplace le focus clavier sur ce `h1` (`tabindex="-1"`, `.focus()`) après le montage. Le composant ne déplace jamais le focus de lui-même et son titre interne est un `h2`.
3. Démontage : avant de quitter la route (changement de hash, fermeture de la vue), appeler `vue.detruire()` : arrête les ambiances (audio mis en pause, source libérée), le contexte audio, le minuteur d'affichage et les écouteurs `visibilitychange`, `pageshow` et `focus` ; vide la racine ; n'écrit plus dans le stockage ; appel répété sans effet. L'état du bloc reste enregistré : remonter la vue le retrouve, y compris un bloc terminé entre-temps (constaté et annoncé à ce moment-là).
4. Plusieurs montages simultanés : passer des `prefixe` distincts (par défaut `foc`), sinon les identifiants du DOM se répètent.
5. Un bloc en cours continue de courir (heure de fin) pendant que la vue est démontée : sans sa vue montée, aucun carillon ni notification ne se déclenche, par conception ; le constat se fait au remontage.

**Accès depuis l'application (PH-4, lot « navigation Focus »).** Le lien « Focus » figure dans la navigation principale de `index.html` ; la route `#/focus` (`routeur.js`, indépendante du catalogue des leçons) monte le module existant par `src/ui/app/vue-focus.js` : `h1` « Focus » focalisé à l'arrivée, `document.title` « Focus · KOTONOHA », `aria-current="page"` sur le lien. La vue appelle `detruire()` à la sortie de la route : ni minuterie d'affichage, ni écouteur `visibilitychange`, `pageshow` ou `focus`, ni son ne subsiste. L'état enregistré (`kotonoha2.focus.v1`) est inchangé : une séance en cours survit à un aller-retour de route et à un rechargement, comme dans `focus.html`, qui reste inchangée. Le changement d'état du catalogue ne remonte pas la vue Focus. Tests : `tests/unit/routeur-focus.test.mjs`, `tests/e2e/app-focus.spec.mjs` (les tests d'écrans lisent le port du serveur dans `KX_ORIGINE`, 8772 par défaut).

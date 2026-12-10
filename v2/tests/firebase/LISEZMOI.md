# Tests Firebase (émulateur exécuté ; projet réel en attente de P-11)

**État (2026-11-19) : exécutés sur l'ÉMULATEUR Firestore local** (projet de démonstration `demo-kotonoha-v2`, firebase-tools 15.37.0, Temurin 21.0.13) : 19 tests, 12 réussis, 0 échec, 7 sautés avec motif (voir « Ce qui est sauté »). Preuves : `preuves/20261119-emulateur/`. Relance reproductible : `node v2/tools/emulateur-firebase.mjs --preuves=<dossier>` (outils attendus hors dépôt, dans `KOTONOHA/outils/`). **Un test sur émulateur n'est pas une validation en conditions réelles** : l'émulateur n'est pas le service ; **rien n'a été exécuté sur un projet réel** (P-11 inexistant), ni avec les délais de 72 h, ni pour l'authentification (V-AUTH-01, 02), ni pour la région, les sauvegardes ou les limites de `get()`. Ce n'est pas une revue de sécurité des règles.

**Défaut trouvé par la première exécution (adaptateur, pas les règles).** `remote-firestore.js` encodait l'identifiant (`encodeURIComponent`) dans le nom de ressource du corps des `commit` : le document était alors nommé `lot%3A…`, la règle `lotId.matches('^lot:…')` le refusait et un document créé ainsi n'aurait pas été relu par l'URL. Les 6 premiers échecs en découlaient (les tests de refus passaient pour une mauvaise raison). Correction : nom brut dans le corps, encodé seulement dans les URL (`resName`/`docName`) ; les assertions de la suite unitaire qui figeaient l'ancienne forme ont été alignées sur la bonne. Les règles n'ont pas été modifiées. Constaté sur l'émulateur ; à reconfirmer sur le projet réel.

Hypothèse du test confirmée : l'émulateur accepte les jetons d'identité non signés (`alg: none`).

Trois cas d'autorisation ont été ajoutés (accès sans jeton et contrôle positif, hors schéma, confidentialité entre comptes et `deletion/`).

## Ajouts du 2026-11-20 (preuves/20261120-emulateur-2/)

Suite émulateur : 36 tests, 29 réussis, 0 échec, 7 sautés (motifs ci-dessous). Unitaires : 680 tests, 679 réussis, 0 échec, 1 ignoré. Distinction : faux serveur (tests/lib, simulation) / émulateur (ici) / service réel (NON fait).

- `regles-schema.test.mjs` : confidentialité entre comptes sur les 5 collections et `deletion/`, collections et racines hors schéma, champs en trop ou manquants, types, formats d'identifiants, tailles (lot 900 000 caractères, objet 200 000, liste d'effacement 1 000). La règle compte des caractères ; la limite de 1 Mio d'un document est celle du service.
- `regles-delais-courts.test.mjs` : mêmes règles avec D = 5 s et M = 3 s (seules ces deux lignes changent, vérifié par un test). Couvre le cycle d'effacement complet (lot, marqueurs, refus avant T + M, annulation refusée après T, suppression à T + M, objet non recréable), l'annulation, « effacer à nouveau » (remplacement du marqueur), la suppression différée du compte (annulation, gel, purge, registre en dernier) et `createAccountDeletion.purger` du client réel. Ne prouve PAS les délais de 72 h / 1 h.
- `aide-emulateur.mjs` : aide commune ; un projet de démonstration par fichier.

**Défaut trouvé et corrigé (règles).** `users/{uid}/obj` n'autorisait que `get` : `purger` (suppression du compte) énumère les objets et était refusée. Ajout de `list` (propriétaire seulement).

**Revue de sécurité côté client** (`tests/unit/securite-client.test.mjs`, 7 tests) : aucun `innerHTML`/eval dans `v2/src` ; CSP sans unsafe-* ; pas de service worker en V2. Défauts corrigés : `verifyBackup` levait une exception sur un fichier fabriqué et n'avait pas de plafond de taille (100 Mo décimaux, contrôlé avant lecture dans Réglages et diagnostic) ; `diagnostic.html` et `focus.html` n'avaient pas de CSP (ajoutée). Import .apkg : plafonds P1/P2, ZIP64 et archives invalides déjà couverts par `import-zip-flux.test.mjs`.

## Prérequis

Aucun paquet n'est ajouté au dépôt. Node 20 ou plus (`fetch` intégré).

- **Mode `emulateur`.** L'émulateur Firestore de `firebase-tools` (installé hors du dépôt), lancé sans les règles : le test les charge lui-même par l'API de l'émulateur à partir de `v2/firebase/firestore.rules`. Variables : `FIRESTORE_EMULATOR_HOST` (défaut `127.0.0.1:8080`), `KX_FIREBASE_PROJET` (défaut `demo-kotonoha-v2`). Les jetons d'identité sont des jetons **non signés** (même principe que `@firebase/rules-unit-testing`) : confirmé à l'exécution du 2026-11-19.
- **Mode `projet`.** Un projet de test **dédié à la V2** (jamais celui de la V1, refusé par le test) et deux comptes de test. Mêmes variables d'environnement que `tools/verif-fournisseur.mjs` : `KOTONOHA_V2_PROJET`, `KOTONOHA_V2_CLE_API`, `KOTONOHA_V2_A_COURRIEL`, `KOTONOHA_V2_A_MDP`, `KOTONOHA_V2_B_COURRIEL`, `KOTONOHA_V2_B_MDP`. Les lots y sont en création seule : les documents de test ne se suppriment pas.

## Commande (depuis la racine du dépôt)

```
node --test "v2/tests/firebase/*.test.mjs"                       # sans variable : tout est SAUTÉ, avec le motif
KX_FIREBASE_TEST=emulateur node --test "v2/tests/firebase/*.test.mjs"
KX_FIREBASE_TEST=projet    node --test "v2/tests/firebase/*.test.mjs"
```

Sans `KX_FIREBASE_TEST`, la suite entière est sautée (« KX_FIREBASE_TEST non définie ») et aucun service n'est contacté. Elle n'est pas dans `node --test "v2/tests/unit/*.test.mjs"`.

## Ce que chaque test prouve (une fois exécuté)

| Test | Vérification de 08 §17 / §19.12 | Ce qu'il établit |
|---|---|---|
| V-REG-03 | horodatage serveur | `commit` + `REQUEST_TIME` accepté par la règle `receivedAt == request.time` |
| V-REG-01 | création seule | recréation, modification, suppression, horodatage client et champ en trop d'un lot sont refusés ; l'adaptateur traduit la recréation en « exists » |
| T-SEC-RULES | isolement des comptes | un autre compte ne lit, ne liste ni n'écrit chez A ; aucun accès sans jeton ; collections du registre comprises |
| V-REG-05 | suppression d'un objet | refusée sans marqueur, refusée avant T + M avec marqueur, refusée à un autre compte |
| V-REG-07 (marqueur) | opérateur `in`, `get()` dans les règles | marqueur accepté pour un objet listé, refusé pour un objet non listé ou un lot inconnu ; `createdAt` posé par le serveur |
| V-REG-07 (unerase) | annulation et remplacement | `unerase/` avant T interdit lot et marqueurs ; remplacement du marqueur permis seulement après annulation de l'ancien |
| V-REG-07 (liste) | bornes du lot | 0 objet, plus de 1 000, champ en trop, `createdAt` fourni par le client : refusés |
| V-REG-02a | suppression différée du compte | `deletion/{uid}` créé avec `requestedAt` serveur ; heure du client, modification et annulation par un autre compte refusées ; annulation avant le terme permise (émulateur seulement) |
| V-AUTH-01 | politique du mot de passe | 14 caractères refusés par le serveur (D-108) ; projet seulement |
| V-AUTH-02 | sessions et suppression du compte | un changement de mot de passe révoque la seconde session ; `supprimerCompteAuth` (REST `accounts:delete`) supprime le compte, un second appel est sans effet ; projet seulement |

## Ce qui est sauté, avec son motif

- **V-REG-02b à d** (gel, annulation refusée après T, suppressions à T + M) : l'heure ne s'avance pas ; il faut 73 h réelles, voir `tools/verif-fournisseur.mjs --phase=2`.
- **V-REG-05 (limites)** : nombre de `get()`/`exists()` par écriture groupée, 500 écritures par commit : une mesure, pas une assertion ; voir `tools/verif-fournisseur.mjs`.
- **V-REG-04** (ordre de visibilité) : sur le service réel seulement.
- **V-REG-06** et **V-AUTH-03** : se constatent dans la console du projet.
- **V-AUTH-01 et 02 en mode `emulateur`** : l'émulateur n'applique ni la politique de mot de passe ni la connexion récente.

## Limites à garder en tête

- La course entre `unerase/` et `delete obj` (V-REG-07, cohérence des lectures des règles avec une écriture concurrente) ne se provoque pas de façon fiable depuis un seul client : elle reste à mener avec deux clients simultanés sur le projet réel.
- L'adaptateur REST (`serverTime` par `readTime`, `createEraseLot`, `unerase`, `erased`, `deleteObj`, `deletion/{uid}`) n'est exercé ici que par les cas ci-dessus.
- Une exécution réussie ne vaut ni revue de sécurité des règles ni porte de PH-2.

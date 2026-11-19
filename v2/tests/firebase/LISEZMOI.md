# Tests Firebase réels (en attente de P-11)

**État : préparés, jamais exécutés.** Aucun émulateur n'est installé (Q-39) et le projet de test (P-11) n'existe pas. Rien ici ne valide les règles de `v2/firebase/firestore.rules` ni l'adaptateur `remote-firestore.js` tant qu'une exécution n'a pas eu lieu et n'a pas été relue. Les tests de `tests/unit/` utilisent un serveur factice : ils éprouvent la logique du client, jamais le fournisseur.

## Prérequis

Aucun paquet n'est ajouté au dépôt. Node 20 ou plus (`fetch` intégré).

- **Mode `emulateur`.** L'émulateur Firestore de `firebase-tools` (installé hors du dépôt), lancé sans les règles : le test les charge lui-même par l'API de l'émulateur à partir de `v2/firebase/firestore.rules`. Variables : `FIRESTORE_EMULATOR_HOST` (défaut `127.0.0.1:8080`), `KX_FIREBASE_PROJET` (défaut `demo-kotonoha-v2`). Les jetons d'identité sont des jetons **non signés** (même principe que `@firebase/rules-unit-testing`) : à confirmer à la première exécution.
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

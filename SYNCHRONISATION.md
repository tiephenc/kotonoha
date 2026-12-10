# KOTONOHA 2 — synchronisation entre appareils et sauvegardes indépendantes

Ce document décrit ce qui est **branché en production**, ce qui est **prouvé** et comment un humain le vérifie. Il ne contient
aucun secret : la clé d'API web de Firebase citée dans `src/infra/config-compte.js` est publique par conception (elle identifie le
projet, elle n'autorise rien) ; la sécurité repose sur les règles `firebase/firestore.rules` et sur l'authentification.

## 1. Deux mécanismes distincts

| | Synchronisation | Sauvegarde |
|---|---|---|
| But | Que vos appareils (ordinateur, iPhone…) aient le même état | Pouvoir revenir à un état daté si quelque chose se perd ou s'abîme |
| Contenu | Les opérations du journal, en lots, au fil de l'eau | Une copie vérifiée (SHA-256), complète puis incrémentale |
| Où | Firestore `users/{uid}/lots`, `obj` | Firestore `users/{uid}/sauv`, `sauv-m` ; dossier local choisi ; fichier téléchargé ; points automatiques de l'appareil |
| Suppression | Une mise à la corbeille se synchronise (elle est restaurable) | Rien ne se supprime ni ne se modifie depuis un appareil |
| Restauration | Sans objet (convergence automatique) | Par **union** : aperçu, copie préalable, confirmation ; rien n'est retiré |

Une erreur sur un appareil (mise à la corbeille, données du site effacées, base corrompue) ne peut pas effacer une sauvegarde : les
règles refusent toute modification et toute suppression de `sauv` et `sauv-m` par le client.

## 2. Ce qui est branché

- **Projet** : `kotonoha-v2-sync`, offre gratuite **Spark**, aucune facturation, Firestore `(default)` en `eur3`, fournisseur
  « Adresse e-mail/Mot de passe ». Le projet de la V1 (`kotonoha-8c959`) et `voltframe-app` sont refusés par le code
  (`config-compte.js`, `remote-firestore.js`) et jamais utilisés.
- **Démarrage** (`src/ui/app/amorce.js`, `src/infra/compte.js`) : sans compte actif, aucune requête réseau, « Sur cet appareil
  uniquement ». Avec un compte actif (identifiant dans `localStorage['kotonoha2.compte']`, session dans la base du compte), la coquille
  démarre avec le port Firestore REST et la politique d'économie des quotas `POLITIQUE_SPARK`.
- **Écran Compte** (`#/compte`) : création (mot de passe de 15 caractères au moins, contrôlé sur l'appareil), connexion,
  « Mot de passe oublié ? » (courriel de réinitialisation `accounts:sendOobCode`, disponible sur Spark ; la réponse ne révèle pas si un
  compte existe), reconnexion après expiration de session sur le **même** compte, déconnexion (les données restent sur l'appareil),
  « Synchroniser maintenant ». À la connexion, une case propose d'ajouter au compte le travail fait sans compte (union vérifiée,
  `src/app/sync-rattachement.js`) ; la base sans compte reste intacte.
- **Synchronisation en arrière-plan** (`src/infra/sync.js`) : après chaque enregistrement, au retour en ligne, au retour au premier
  plan, toutes les 5 minutes tant que la page est visible ; **tout ce qui attend part dès que la page est masquée ou quittée**.
  L'indicateur d'état (`KDS.sync`) dit : sur cet appareil, synchronisé, en attente, hors ligne, session expirée, erreur.
- **Sauvegarde en ligne quotidienne** (`src/infra/sauvegarde-distante.js`, `src/app/sauvegarde-distante.js`) : 30 s après le
  démarrage, toutes les heures et quand la page est masquée, au plus une par jour (plus « Sauvegarder en ligne maintenant »).
- **Dossier de sauvegarde local** (`src/app/sauvegarde-dossier.js`) : Chrome et Edge de bureau seulement (File System Access API) ;
  une sauvegarde complète vérifiée par jour d'étude, rotation 7 jours / 4 semaines / 6 mois des seuls fichiers qu'il a écrits.
- **Réglages** (`#/reglages`, rubrique « Sauvegarde et restauration ») : fichier téléchargé, points automatiques de l'appareil,
  sauvegardes du compte (liste, restauration), dossier local.

## 3. Ce qui est synchronisé

Tout ce qui passe par le journal :

| Donnée | Synchronisée | Remarque |
|---|---|---|
| Réponses d'exercices, révisions, consolidation, examens, positionnement | oui | opérations `answer`, etc. |
| Préférences (`pref`) | oui | thème, furigana, séance… |
| Documents personnels : notes, textes, productions, compositions, séances, objectifs | oui | texte salé dans `obj/`, révision dans le journal |
| Corbeille, restauration depuis la corbeille | oui | `trash` / `untrash` |
| Effacement définitif | oui | cycle §19.16 (72 h, annulable) |
| Progression des révisions de fiches Anki dans KOTONOHA | oui | réponses `fmt: 'anki'` du journal |
| Fiches Anki importées (notes, cartes, historique extrait du `.apkg`) | **non** par la synchronisation | elles vivent dans une base à part, potentiellement de plusieurs Mo ; elles sont **dans la sauvegarde en ligne** (corps `corpus`) : sur un second appareil, « Sauvegardes du compte » puis « Restaurer » les y ajoute |
| Fichier `.apkg` lui-même | non | jamais conservé (seules les données extraites le sont) ; Cloud Storage exigerait l'offre payante |

## 4. Garanties et comment elles sont tenues

- **Rien n'est envoyé avant la première réception** (démarrage sûr) ; une opération n'est jamais perdue : la file est durable
  (IndexedDB), un lot figé est renvoyé **à l'identique** après une coupure ou un rechargement.
- **Doublons** : chaque opération a un identifiant unique ; chaque lot aussi. Les lots sont en **création seule** (règles) : une
  réponse perdue puis un renvoi donnent « existe déjà », relu et reconnu par son empreinte. Un appareil qui reçoit deux fois la même
  opération ne la compte qu'une fois.
- **Conflits** : un document modifié hors ligne sur deux appareils garde **les deux versions** (`doc.conflits`) ; l'interface les
  montre et l'apprenant choisit (`resoudre`). Jamais d'écrasement silencieux.
- **Suppressions** : la corbeille se synchronise et reste restaurable depuis n'importe quel appareil ; l'effacement définitif suit son
  cycle (72 h, annulable) ; une sauvegarde en ligne ne garde que la *référence* d'un texte, si bien qu'un texte effacé définitivement
  n'y survit pas (il est signalé « non réintroduit » à la restauration).
- **Isolation des comptes** : un compte ne lit, ne liste ni n'écrit rien d'un autre ; sans jeton, aucun accès (règles, prouvé sur le
  projet réel, §7).
- **Intégrité des sauvegardes en ligne** : chaque morceau et chaque corps vérifiés par SHA-256, liens de chaîne et empreinte cumulée
  contrôlés, opérations revalidées, textes vérifiés par leur empreinte salée ; un point abîmé est **refusé sans rien écrire**.
- **Session expirée** : jamais de bascule silencieuse en local ; état « session expirée », les actions restent sur l'appareil,
  reconnexion sur le même compte depuis l'écran Compte.

## 5. Sauvegardes en ligne : format, conservation, restauration

- Une **chaîne par appareil** : le premier maillon contient tout ce que l'appareil connaît, chaque maillon suivant ce qui est nouveau
  (opérations, références de textes, alias, corpus Anki s'il a changé). Corps compressé (gzip + base64) quand le navigateur le
  permet, découpé en morceaux de 700 000 caractères au plus (sous la limite de 1 Mio d'un document Firestore). La tête est écrite
  **après** ses morceaux : une tête présente annonce un maillon complet ; un envoi interrompu est repris à l'identique.
- **Non chiffrées**, par choix : les mêmes données sont déjà en clair dans les lots de synchronisation (protégés par les règles) ; une
  phrase secrète oubliée rendrait la sauvegarde inutilisable alors que le risque traité ici est la **perte**. Le transport est HTTPS,
  le stockage Google est chiffré au repos.
- **Conservation** : rien n'est supprimé du serveur (création seule). La liste propose chaque point des dernières 48 h, puis le plus
  récent de chacun des 7 derniers jours, des 4 dernières semaines et des 6 derniers mois. Tout point reste reconstituable (chaîne
  incrémentale), sans copie supplémentaire.
- **Restaurer** (Réglages → « Afficher les sauvegardes en ligne » → « Restaurer ») : le point est reconstitué et vérifié, puis
  l'aperçu commun dit ce qui sera ajouté ; après confirmation, une copie de l'état actuel est faite, puis les données manquantes sont
  ajoutées par **union**. Revenir à une version précédente ne retire jamais ce qui a été fait depuis (le journal ne connaît que
  l'ajout) : c'est une récupération de ce qui manque, pas un retour en arrière destructeur.
- **Nouvel appareil** : se connecter suffit (la synchronisation apporte tout le journal) ; pour les fiches Anki importées, restaurer la
  dernière sauvegarde en ligne.

## 6. Quotas de l'offre gratuite (Spark) et politique d'économie

Quotas Firestore gratuits, **par projet** (donc partagés entre tous les apprenants), remis à zéro vers minuit heure du Pacifique :
1 Gio stocké, **50 000 lectures/jour**, **20 000 écritures/jour**, 20 000 suppressions/jour, 10 Gio sortants/mois. Une requête qui ne
renvoie rien coûte une lecture ; un comptage coûte une lecture par tranche de 1 000 entrées. Au-delà, les requêtes sont refusées
(aucune facturation n'est possible sans passer à l'offre Blaze) : l'application passe alors en « erreur », garde tout sur l'appareil et
réessaie plus tard.

`POLITIQUE_SPARK` (`src/infra/remote-firestore.js`) :

| Réglage | Valeur | Effet |
|---|---|---|
| `intervalleMs` | 60 s | au plus un cycle par minute (sauf envoi forcé, reprise après panne) |
| `regroupementMs` | 120 s | les opérations attendent jusqu'à 2 min pour partir en un seul lot (une écriture) ; tout part immédiatement quand la page est masquée, au retour en ligne ou avec « Synchroniser maintenant » |
| `reconciliationCompleteMs` | 7 jours | la réconciliation quotidienne est un **comptage** (1 lecture) ; la liste complète des lots n'est relue que si les comptes diffèrent ou chaque semaine |
| `effacementMs` | 10 min | le cycle de l'effacement définitif (≈ 5 lectures) ne tourne pas à chaque cycle, sauf travail en attente |
| `geleMs` | 10 min | la réponse « aucune suppression de compte demandée » est gardée 10 min (le gel reste garanti par les règles) |

Ordres de grandeur (estimations, à confirmer dans la console « Utilisation ») pour **une heure d'étude active** sur un appareil :
≈ 60 lectures (un cycle par minute) + ≈ 30 écritures (un lot toutes les 2 min) + 1 écriture par texte enregistré ; à l'arrêt (page
visible, sans étude) ≈ 12 lectures par heure ; une sauvegarde en ligne par jour ≈ 2 à 3 écritures (plus le premier maillon,
une écriture par 700 000 caractères compressés). Soit, pour tout le projet, une capacité de l'ordre de **plusieurs centaines d'heures
d'étude par jour** ; l'essai réel du §7 (12 scénarios, 4 appareils, 44 s) a fait environ 200 lectures-requêtes et 120 envois.
Stockage : une réponse pèse environ 300 octets dans un lot ; 1 Gio couvre plusieurs millions de réponses, mais **les sauvegardes en
ligne s'ajoutent sans jamais être purgées** et un corpus Anki est renvoyé en entier quand il change : à surveiller.

## 7. Ce qui est prouvé (et comment le refaire)

**Essai réel** contre `kotonoha-v2-sync` : `tools/essai-sync-reel.mjs` (application de production, connexion par l'écran Compte,
plusieurs contextes de navigateur = plusieurs appareils, même compte). Depuis la racine du dépôt, avec deux comptes d'essai
(adresses fictives `@example.com`, mots de passe aléatoires gardés hors du dépôt) dans les variables d'environnement
`KOTONOHA_V2_A_COURRIEL`, `KOTONOHA_V2_A_MDP`, `KOTONOHA_V2_B_COURRIEL`, `KOTONOHA_V2_B_MDP` :

```
node v2/tools/essai-sync-reel.mjs --sortie=<dossier hors du dépôt> [--port=8817]
```

Scénarios : S1 A→B ; S2 B→A ; S3 hors ligne ; S4 reconnexion (envoi automatique) ; S5 interruption (réponse perdue) ; S6
modifications simultanées ; S7 conflit de texte ; S8 changement de navigateur (Firefox) ; S9 changement d'appareil (profil vierge) ;
S10 restauration d'une ancienne sauvegarde en ligne par l'interface ; S11 suppression accidentelle (corbeille synchronisée, base locale
effacée puis retrouvée, sauvegardes en ligne non supprimables : HTTP 403) ; ISO isolation des comptes (HTTP 403).

**Règles** : `tools/verif-fournisseur.mjs` (V-REG-01 à 07, T-SEC-RULES, T-SYNC réel). Constats sur le projet réel : tout réussi sauf
V-AUTH-01 (le serveur accepte un mot de passe de 14 caractères : la politique de 15 caractères exige Identity Platform, non activé ;
elle est appliquée **par le client seulement**) et V-AUTH-02 (après un changement de mot de passe, les autres sessions gardent leur
jeton de renouvellement).

**Tests automatisés** (serveur factice, sans réseau) : `tests/unit/sync.test.mjs`, `sync-politique.test.mjs`,
`sauvegarde-distante.test.mjs`, `sauvegarde.test.mjs` ; `tests/e2e/app-sync-compte.spec.mjs`, `app-sync.spec.mjs`,
`app-reglages.spec.mjs`.

## 8. Limites connues

- Mot de passe de 15 caractères imposé par l'application seulement (voir V-AUTH-01).
- L'iPhone (Safari) n'a pas été éprouvé sur un vrai appareil : l'essai automatique utilise Chromium et Firefox de bureau.
- Safari peut effacer les données d'un site non ouvert depuis 7 jours (hors application installée sur l'écran d'accueil) : avec un
  compte, tout revient à la connexion suivante ; sans compte, seules les sauvegardes téléchargées protègent.
- Les quotas sont partagés par tous les apprenants du projet (§6).
- Les fiches Anki importées passent d'un appareil à l'autre par la sauvegarde en ligne (restauration manuelle), pas par la
  synchronisation automatique.
- Le dossier de sauvegarde local n'existe que sur Chrome et Edge de bureau.
- Un fichier déjà écrit dans le dossier local ou téléchargé garde un texte effacé définitivement ensuite.

## 9. Vérification par un humain (iPhone et ordinateur)

1. Sur l'ordinateur : ouvrir KOTONOHA 2, `Réglages` → `Compte` → « Créer un compte » (adresse réelle, mot de passe d'au moins
   15 caractères). Faire quelques exercices, écrire une note dans le carnet.
2. L'indicateur de synchronisation (en haut) doit passer à « Synchronisé » (au plus 2 min, ou tout de suite avec « Synchroniser
   maintenant » sur l'écran Compte).
3. Sur l'iPhone (Safari) : ouvrir KOTONOHA 2, `Compte` → « Se connecter » avec le même compte. Après le rechargement, la
   progression et la note doivent apparaître.
4. Mettre l'iPhone en mode avion, faire deux exercices, modifier la note ; sur l'ordinateur, modifier la même note. Rétablir le
   réseau : la note doit apparaître **en conflit** sur les deux appareils, avec les deux versions ; choisir une version.
5. `Réglages` → « Afficher les sauvegardes en ligne » : au moins une sauvegarde du jour. « Restaurer » doit montrer un aperçu
   (« 0 opérations à ajouter » si tout est déjà là) et ne rien retirer.
6. « Mot de passe oublié ? » : le courriel de réinitialisation doit arriver (regarder les indésirables).
7. Console Firebase → Firestore → Utilisation : vérifier les lectures et écritures du jour par rapport aux quotas du §6.

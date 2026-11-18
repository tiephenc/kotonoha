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
- **Textes (B1).** Les textes restent hors du journal. Un effacement les masque (état E2) ; l'appareil auteur peut l'annuler tant qu'il est en préparation (`cancelErase`), sans rien supprimer du journal. Leur destruction (E4) est faite par le client de PH-2 (§6), jamais par PH-1 seul : `cancelErase` refuse sans rien écrire dès que le lot peut exister sur le serveur.
- **Sauvegardes.** Une copie complète vérifiée est faite avant toute restauration, coupure ou effacement (objets à effacer exclus) ; si elle échoue, l’action n’a pas lieu. Les sauvegardes sont vérifiées par une dérivation à blanc. La restauration se fait par union, partielle ou par coupure, et elle est annulable. La chaîne de sauvegardes automatiques garde chaque point restaurable après rotation.

## 4. Lancer les tests (depuis la racine du dépôt)

```
node --test "v2/tests/unit/*.test.mjs"
npx --no-install playwright test -c v2/playwright.config.mjs --output=<dossier hors projet>
```

- Le second appel lance un serveur local sur 127.0.0.1:8766, avec `tools/serve.mjs` inchangé. Pour un lancement en parallèle, une copie non suivie de la configuration avec un autre port suffit : les specs lisent le port dans `KX_PORT` (8766 par défaut).
- `WEBKIT=1` ajoute WebKit, instable sous Windows.

**Q-33, proposition provisoire :** `node:test`, intégré à Node, pour le domaine, et Playwright, déjà installé, pour le navigateur. Aucune installation n'est autorisée dans ce prompt.

## 5. Ce que PH-1 ne fait pas

- Le fournisseur distant réel : les états E3 et E4 d'un effacement et la suppression du compte ont un client (§6), éprouvé seulement contre le serveur factice.
- FSRS, les facettes et la maîtrise : ils relèvent de PH-3. Le type `answer` et l'état `learn` sont des emplacements génériques et provisoires.
- La migration depuis la V1 (A2) et la lecture de ses données (MOD-20) : elles sont interdites dans ce prompt.

## 6. Synchronisation (PH-2) — état de préparation

PH-2 n'est **pas ouverte**. Le code ci-dessous est prêt et testé contre un serveur factice ; il n'est validé par aucun essai sur le fournisseur réel.

| Couche | Fichier | Rôle |
|---|---|---|
| Infrastructure | `src/infra/sync.js` (MOD-11) | lots figés avant envoi, création seule, réception après un curseur avec recouvrement, réconciliation complète, démarrage sûr, états et libellés de 08 §7.7 |
| Infrastructure | `src/infra/remote-firestore.js` (MOD-12) | port distant sur Firestore par l'API REST, sans SDK (D-13 par défaut) |
| Infrastructure | `src/infra/auth.js` (MOD-13) | compte par adresse et mot de passe ; 15 caractères au moins ; jetons dans IndexedDB, jamais dans une adresse |
| Infrastructure | `src/infra/effacement.js`, `effacement-etat.js`, `verrou.js` (MOD-11b) | cycle de vie d'un effacement, états E3 et E4 (08 §19.16) : lot figé puis envoyé, marqueurs, `unerase/`, E4 sur l'heure du serveur, destruction locale à T + M |
| Infrastructure | `src/infra/suppression-compte.js` (MOD-11c) | suppression différée du compte (08 §19.11) : demande, bannière, gel, suppression à T + M, registre en dernier ; `demarrerSuppression` (gel au démarrage), `terminer` (serveur, compte d'authentification, appareil), `supprimerDonneesLocales` |
| Serveur | `firebase/firestore.rules` | règles du projet dédié à la V2 : lots en création seule, objets, registre des effacements, suppression différée du compte. **Projet non vérifié** |
| Tests réels (préparés) | `tests/firebase/regles.test.mjs`, `tests/firebase/LISEZMOI.md` | V-REG et V-AUTH contre l'émulateur Firestore ou un projet de test ; **sautés sans `KX_FIREBASE_TEST`**, jamais exécutés à ce jour |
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

**Cycle de vie d'un effacement (E3, E4), ce qui est développé et testé contre le serveur factice.**
- *Enregistrement local.* Un enregistrement `eff:e:<eraseId>` dans la méta du magasin, écrit AVANT chaque étape qui quitte l'appareil : `fige` (lot figé), `fige` + `tentative` (envoi essayé, réponse inconnue), `lot` (accepté par le serveur, E3), `marques`, `definitif` (E4 : heure du serveur >= T), `detruit`, `annule` (`unerase/` accepté), `annule-local`, `refuse`.
- *Étapes.* Figer le lot (identifiant et liste enregistrés) ; `createEraseLot` (« existe déjà » relu et comparé : réponse perdue sans doublon) ; marqueurs `erased/` (tout appareil qui lit le lot les crée ; marqueur d'un effacement annulé remplacé) ; lecture du serveur : lots, `unerase/`, heure du serveur lue AVANT les annulations ; E4 seulement si heure du serveur >= T ; destruction seulement si heure du serveur >= T + M ET `unerase/` relu au dernier moment.
- *Destruction locale.* Objets et registre des identifiants détruits dans une seule transaction (`store.destroyObjs`) ; le magasin, le journal et la synchronisation refusent ensuite de les stocker, de les envoyer ou de les recevoir (INV-09) ; copies de sécurité et maillons automatiques purgés, empreintes recalculées (`purgeErasedBackups`) ; puis `deleteObj` sur le serveur (idempotent).
- *Annulation.* `cancelErase` (journal) refuse sans rien modifier, avec une erreur typée et un message en français : `erase-engage` (lot confirmé), `erase-incertain` (envoi essayé, réponse inconnue), `erase-definitif` (E4 et après destruction). Elle reste permise en E2 tant que le lot n'a pas été envoyé (le lot figé est alors abandonné). L'annulation en E3 est `createErasure().annuler(eraseId)` : `unerase/` ; après le terme, `erase-definitif` (« L'effacement est devenu définitif le … ») et la demande locale est supprimée. La décision est prise sous verrou (Web Locks entre onglets ; file en mémoire sous Node) après relecture du magasin.
- *Annulation depuis un autre appareil.* Tout appareil du compte peut annuler en E3 (`unerase/` est une création seule du propriétaire). Une fois `unerase/` accepté (ou constaté au cycle suivant), l'appareil auteur publie `erase.cancel` ; **tout autre appareil publie `erase.revoke`** (nouveau type, DC-6, sujet = l'effacement, contenu vide, validé par `validate` ; schéma et `RULES` inchangés, mais un client plus ancien refuse un lot qui en contient : « type inconnu »). La dérivation l'applique pour tout appareil, sans qu'une coupure puisse la neutraliser. Le journal n'est qu'un reflet : l'état d'un objet suit le serveur. Tant qu'un appareil n'a pas lui-même constaté `unerase/` (enregistrement `annule`), il tient les textes d'un effacement « révoqué par un autre » comme masqués pour l'envoi et la réception (`maskedFromStore(store, journal)`), et un effacement de CET appareil révoqué sans confirmation est quand même figé et envoyé (le serveur tranche). `rattraper()` rejoue la publication d'une annulation acceptée mais jamais écrite (coupure entre les deux) et inscrit un `unerase/` posé avant tout lot chez un appareil qui ne l'avait jamais vu.
- *État d'un objet.* `masque()` et `etatObjet()` lisent le journal ET le serveur : un lot qu'aucune opération n'annonce (appareil perdu, jeton volé) masque aussi, et une annulation faite par un autre appareil que l'auteur n'est pas une opération du journal (seul l'auteur annule par `erase.cancel`).
- *Suppression du compte.* `createAccountDeletion` : demande (`deletion/{uid}` en création seule), phases `differee` / `gel` / `purgeable`, annulation avant le terme seulement (sinon `suppression-definitive`), gel de la synchronisation et des effacements (`halt`), suppression reprenable des lots, objets, puis du registre des effacements en dernier ; `deletion/{uid}` n'est jamais supprimé.

Ces tests utilisent `tests/lib/serveur-factice.mjs`, une **simulation**.

**Ce qu'il reste à faire pour PH-2.**
- Éprouver le fournisseur réel : V-REG-01 à 07, V-AUTH-01 à 03 (spec préparée dans `tests/firebase/`, jamais exécutée ; émulateur et projet de test absents). **Tout ce qui précède sur E3, E4 et la suppression du compte est une SIMULATION** : les règles ont été imitées par le serveur factice, jamais exécutées ; l'adaptateur REST (`serverTime` par `readTime`, `createEraseLot`, `unerase`, `erased`, `deleteObj`, `deletion/{uid}`) n'a été vérifié que par la forme de ses requêtes (`fetch` factice).
- Mener les essais multi-appareils réels.
- Revue de sécurité des règles et du client, puis la porte de PH-2.
- **Non fait (écarts connus du cycle de vie).**
  - Aucune interface : bannière ET-16b, boutons « Annuler » et « Déconnecter partout ». L'application doit lire `masque()`/`etatObjet()` plutôt que la seule vue du journal, et brancher `cycle()` après la synchronisation.
  - L'opération `erase` part avec les lots ordinaires dès E2 (comportement de PH-1, couvert par ANO-014), et non après les marqueurs comme l'écrit 08 §19.16 (étape 4). Les autres appareils masquent donc plus tôt ; l'état fait foi côté serveur.
  - **Limite de la vue du journal.** Une opération `erase.cancel` portant l'identifiant d'appareil de l'auteur, ou une `erase.revoke`, forgée par un appareil du compte (jeton volé) trompe la vue du journal (`journal.view`, documents visibles) ; elle ne trompe ni `masque()`/`etatObjet()`, ni les envois et réceptions, ni la destruction, qui suivent le serveur. L'application doit donc lire `masque()`, pas la vue seule. **ANO-016 (correctifs n° 1 et n° 2 appliqués, en attente d’une nouvelle revue de sécurité ; preuves : `tests/unit/effacement-annulation-usurpee.test.mjs`, `tests/unit/effacement-ano016b.test.mjs`, `tests/e2e/effacement.spec.mjs`).** *Propriété visée :* un texte effacé sur l’appareil A ne part jamais vers le serveur à cause d’opérations écrites par un tiers du même compte. *Modèle de menace :* jeton volé ou client modifié du MÊME compte (un autre compte n’atteint rien) ; il peut écrire n’importe quel lot, avec n’importe quel `dev`, `hlc`, `objs` ou identifiant d’opération, car les règles (`firestore.rules`, lots) n’autorisent que le propriétaire (`uid`) et n’inspectent ni `dev` ni `body`. Le `dev` d’une opération reçue (ou restaurée) n’est donc qu’une déclaration. *Causes :* (1) sur 59f44e8, une `erase.cancel` au `dev` de l’auteur annulait l’effacement dans son journal ; (2) le correctif n° 1 (748e8d1 : rejet dans `journal.receive`) laissait deux voies : une `erase` concurrente forgée sur le même sujet (HLC antérieur) remplaçait celle de l’auteur dans `fold` (« la première gagne »), donc `pendingErases`, la vue et `maskedFromStore` ne voyaient plus l’objet ; la restauration d’une sauvegarde forgée appelait `journal.write` sans passer par `receive`. Dans les deux cas la décision d’envoi dépendait encore d’opérations reçues. *Correctif n° 2 :* la décision « cet objet peut-il partir ? » dépend, sur l’appareil auteur, de son seul état LOCAL : une **marque d’origine locale** durable `eff:l:<effacement>` (`{id, objs, cancelled}`), écrite par `journal.write` avant l’opération `erase` portant le `dev` de cet appareil (jamais par `receive`), masque ses objets à l’envoi (`maskedFromStore`, `masque()`, `etatObjet()`) et alimente `pendingErases()` (donc le figement du lot) sans lire aucune opération reçue. Elle ne se lève que par une annulation LOCALE (`cancelErase`) ou la confirmation du serveur (`unerase/`, enregistrement `annule`). Une base antérieure est rattrapée au chargement : toute `erase` à ce `dev` sans marque en reçoit une, annulée seulement si l’état local le prouve (`annule`, `annule-local`, ou annulation du même `dev` présente dans la file d’envoi ou un lot envoyé par cet appareil) ; en cas de doute, masquée. `fold` fait l’UNION des objets de deux `erase` de même sujet (et des auteurs), dans tous les ordres ; `RULES` passe à 3 (recalcul complet, instantanés et sauvegardes anciens rejoués sans erreur). `journal.receive`, `planRestore` et `applyRestore` écartent (`screenClaims`) toute annulation prétendant venir de cet appareil sans y être À L’IDENTIQUE (identifiant ET contenu canonique) ; `planRestore` la signale (`plan.isolated`), `applyRestore` la trace. Les rejets sont durables (`eff:rej:<opération>`, `status.usurped`, anomalie `operation-usurpee`) et ne servent plus à chercher des objets à récupérer. **Effacement suspendu :** si une annulation prétendant venir de l’auteur a été rejetée (usurpation, mais aussi annulation légitime absente d’une base restaurée plus ancienne, même `dev`), l’effacement en E2 n’est ni figé ni envoyé (`suspendedErases()`), les textes restent masqués ; l’apprenant tranche par `cancelErase` (annule, libère) ou `resumeErase` (reprend). *Chemins couverts :* synchronisation (réception et envoi), restauration de sauvegarde (aperçu et application), rechargement de la base. *Limites restantes :* (a) la vue du journal d’un AUTRE appareil reste trompée (aucun moyen de prouver l’auteur d’une opération reçue), et un tiers C de bonne foi qui reçoit un effacement de A peut être trompé sur ses propres envois ; (b) une opération forgée reste sur le serveur (lots en création seule) : chaque appareil la juge à sa première lecture, un lot déjà marqué `recu` n’est jamais relu (une réconciliation complète ne le rejuge donc pas) ; (c) un jeton volé lit ce qui est déjà sur le serveur (tout ce qui a été envoyé avant l’effacement) et peut poser un `unerase/` sur l’identifiant d’un effacement : le serveur fait foi, et un `unerase/` forgé avant le premier lot libère le texte de l’auteur ; seule une règle liant l’effacement à un appareil authentifié l’empêcherait, ce que le modèle de compte ne permet pas ; (d) la suspension est aussi un déni de service local possible (un tiers peut forger une annulation pour suspendre un effacement, jamais pour en libérer un) ; (e) le transfert de tampon entre onglets (`handOff`, canal `BroadcastChannel`) écrit par `journal.write` des opérations non screenées : il suppose un script dans la page (XSS), hors du modèle de menace ; (f) aucune correction côté serveur n’est proposée : elle exigerait un identifiant d’appareil authentifié.
  - Destruction locale : objets, registre, copies de sécurité et maillons ; il n'existe encore aucun index local contenant du texte (recherche, glose, journal de diagnostic), donc rien à y purger ; l'archive V1 n'est pas touchée (08 §19.16). La clé de source V1 au registre et le réimport V1 relèvent de la migration, non faite.
  - Suppression du compte, ce qui est fait côté client (simulé) : `demarrerSuppression({remote})` rend `halt` (à passer à `createSync` et `createErasure`) et la phase lue sur l'heure du serveur ; `supprimerDonneesLocales({account, closeJournal})` supprime la base `kotonoha2-u-<compte>` (journal, objets, file, instantanés, sauvegardes, registre, session) et l'entrée du pointeur, jamais `kotonoha2-local` ni une clé de la V1 ; `terminer(...)` enchaîne purge du serveur, `remote.supprimerCompteAuth()` puis données locales, et s'arrête (rien de local supprimé) si le compte d'authentification résiste (`reauth` : connexion récente requise). Le port REST `accounts:delete` de `firestoreRemote({apiKey})` n'est vérifié que par un `fetch` factice.
  - Suppression du compte, ce qui reste : instantanés et métadonnées du serveur (aucun n'existe encore) ; l'interface (bannière, confirmation, relance) ; la décision de l'application d'appeler `terminer` ou `supprimerDonneesLocales` ; après un compte supprimé dont la réponse a été perdue, `terminer` échoue en `auth` (jetons morts) et seule `supprimerDonneesLocales` peut conclure ; V-AUTH-02 sur le service réel ; les autres onglets ferment leur connexion au changement de version mais ne sont pas prévenus par un message.
  - Un objet masqué par un lot du serveur n'est pas récupéré par un appareil qui ne l'a pas encore ; il est redemandé, et envoyé s'il avait été retenu, si l'effacement est annulé.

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
- Ensemble distinct des 11 041 notes Anki : aucun contrôle de l'un ne vaut pour l'autre. Aucun de ces exercices n'est encore dans un catalogue V2 : leur préservation dans le produit reste à démontrer à l'intégration du catalogue.

## 10. Import d'un paquet Anki (PH-3, lot « import Anki »)

- `src/infra/import/import.js` : `importerPaquet(fichier, { signal, onProgress })`. Un Worker **neuf** par import, toujours terminé (réussite, échec, annulation, plantage). Rien n'est écrit (ni IndexedDB, ni cache, ni OPFS, ni stockage local) : seul un résumé revient (entrée choisie, tailles, notes, cartes, GUID distincts, empreinte des GUID).
- **Plafonds provisoires, en Mo décimaux** (1 Mo = 1 000 000 octets, jamais des Mio) : `P1` = 256 000 000 octets sur `file.size`, contrôlé avant toute lecture (dans la page, puis dans le Worker) ; `P2` = 150 000 000 octets décompressés de la base, comptés pendant la décompression sur la taille réelle. Les tailles annoncées (ZIP, en-tête zstd) ne servent qu'à dimensionner le tampon, jamais à accepter.
- `src/infra/import/zip-flux.js` (script classique, Worker) : extraction en flux, tampon unique borné par `P2`. Choix de la base par nom : `collection.anki21b` (zstd), sinon `collection.anki21`, sinon `collection.anki2`. Le `collection.anki2` factice des exports récents est ignoré et signalé (`factice: true`) ; une base choisie illisible fait échouer l'import, sans repli. Contrôles : CRC-32, en-têtes locaux, entrées en double, ZIP64 et chiffrement refusés, fenêtre et taille zstd annoncées au-delà de `P2` refusées avant toute allocation.
- `vendor/fzstd.js` : copie exacte du bloc fzstd 0.1.1 de la V1 (© 2020 Arjun Barrett, licence MIT, mention conservée), utilisée en flux (`Decompress`). sql.js : celui du site (`/vendor/`), inchangé (D-102) ; il copie la base dans son système de fichiers en mémoire (double exemplaire le temps de l'ouverture).
- Tests : `tests/unit/import-*.test.mjs` ; `tests/e2e/import.spec.mjs` (paquets synthétiques fabriqués par le test). Les paquets réels ne sont pas dans le dépôt : `KOTONOHA_APKG_COPIES=<dossier des copies vérifiées 01 à 12>` active les tests sur ces copies (références : `tests/unit/reference/import-anki-copies.json`).
- Non couvert : médias (limites propres, 08 §19.15), écriture du corpus (DC-7), mesures sur appareils réels (P-22).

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

## 11. NIV-0 (kana) : données de travail et banque d'items (PH-6, enrichissement)

**Statut du contenu : préparé / développé / testé automatiquement. Non relu, non livré.** Rien ici n'est validé ni certifié.

- Origine : **nouveau**. Aucun module kana n'existe dans la V1 (`index.html` ne cite « hiragana » que dans des explications de kanji) : il n'y a rien à reprendre.
- `donnees/niv0/kana.json` : 235 entrées (117 hiragana, 118 katakana). Par écriture : 46 gojūon, 20 dakuten, 5 handakuten, 36 yōon (dont ぢゃ, ぢゅ, ぢょ), 10 petits caractères (ぁぃぅぇぉ っ ゃゅょ ゎ) ; en katakana, ー en plus. Identifiants stables `niv0:hira:<clé>` et `niv0:kata:<clé>` (clé = romanisation, sauf ぢ, づ et leurs yōon : `di`, `du`, `dya`… ; petits : `xa`, `xtsu`… ; `niv0:kata:choon`). Champs : caractère, romanisation Hepburn modifiée, variantes (Kunrei), lecture française approximative, rangée, type, `secondaire`, paire hiragana ↔ katakana.
- **Statut de niveau.** Les kana sont un prérequis hors échelle JLPT (02 §7.5) : `niveau: null`, aucun N5 à N1. Aucun des cinq statuts de Q-12 ne convient (`non-disponible` signifie « niveau non établi »). **Proposition, non ajoutée au registre** : un statut `hors-niveau`, porté par le champ `statutNiveau` ; `STATUSES` de `statut-niveau.js` n'est pas modifié et `statusOf` n'est pas appelé sur ces entrées.
- **Points de romanisation laissés à décision** (13, dans `points` du fichier) : し shi/si, ち chi/ti, つ tsu/tu, ふ fu/hu, を o/wo (même romanisation que お : `secondaire`), ん (n’ devant voyelle, m devant b/m/p : relève des mots), ぢ/づ (ji/zu ou di/du : `secondaire`), yōon de じ (ja ou zya), ー (macron ou voyelle doublée ; pas de lecture propre), っ, petits caractères (pas de lecture propre), rangée r, う et わ. Le choix de l'entrée est **provisoire** ; les variantes sont conservées.
- `tools/niv0/controle.mjs` → `donnees/controles/AC0-NIV0.json` : contrôle **automatique** (AC-0) : blocs Unicode (U+3040-309F, U+30A0-30FF, NFC), correspondance hiragana ↔ katakana (décalage 0x60), exhaustivité contre des tables écrites dans le contrôle, unicité des identifiants, aucune collision avec les 1 890 (`chargerBloques`, `verifierCollisions`), champs et absence de niveau, points discutables documentés. Il mesure aussi la banque d'items.
- `src/core/banque-items.js` (pur, réutilisable par les autres niveaux) : `generateur` (graine), `melanger`, `genererBanque` (distracteurs par paliers de proximité, positions de la clé équilibrées à une unité près), `controlerBanque` (rapport V5 §5.7 : chaque position de la clé à 100/n ± 5 points, aucun doublon d'options, clé unique, énoncés distincts, nombre d'options). Les seuils sont ceux **proposés** au §5.7 : P-30 n'est pas décidée, le contrôle mesure et rapporte.
- `src/core/niv0-items.js` : cibles de reconnaissance kana → lecture et lecture → kana, avec confusions déclarées (シ/ツ, ソ/ン, ぬ/め, わ/ね/れ…). Les kana sans lecture propre (petits, ー) sont exclus ; les cibles ambiguës (を, ぢ, づ…) ne sont pas clés de lecture → kana ; un distracteur de même lecture que la clé est exclu.
- Tests : `tests/unit/niv0.test.mjs`, `tests/unit/banque-items.test.mjs` (dont des mutants des contrôles).
- **Ce qui manque pour « livré et relu »** : relecture AC-2 par la linguiste (romanisations, lectures françaises, points ci-dessus, décision éditoriale sur Hepburn/Kunrei) ; relecture AC-3 par le pédagogue (ordre des groupes, discrimination, seuil de temps de réponse à calibrer, critère de sortie 02 §7.5) ; audio (aucun objet audio : lecture française = approximation) ; mots d'exemple par groupe de sons (absents) ; écriture manuscrite et tracés (K-ECR, hors périmètre) ; écrans (autre branche) ; décision sur le statut `hors-niveau` ; items « mots en kana », longueurs de voyelles et katakana étendus (ファ, ティ) non produits ; P-30 pour rendre les seuils opposables.

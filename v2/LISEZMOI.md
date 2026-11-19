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
- `donnees/niv0/kana.json` : 235 entrées (117 hiragana, 118 katakana). Par écriture : 46 gojūon, 20 dakuten, 5 handakuten, 36 yōon (dont ぢゃ, ぢゅ, ぢょ), 10 petits caractères (ぁぃぅぇぉ っ ゃゅょ ゎ) ; en katakana, ー en plus. Identifiants stables `niv0:hira:<clé>` et `niv0:kata:<clé>` : **aucun identifiant n’a changé** (clé = romanisation, sauf ぢ, づ et leurs yōon : `di`, `du`, `dya`… ; petits : `xa`, `xtsu`… ; `niv0:kata:choon`). Champs : caractère, romanisation Hepburn, variantes (avec leur système, `variantesSystemes`), lecture française approximative, rangée, type (déclaré dans `types`), `secondaire`, paire hiragana ↔ katakana, `ordre`, `groupe`, `parcours`, `transformeDe` (dakuten, handakuten).
- **Statut de niveau (D2, 18/11/2026).** Les kana sont un prérequis hors échelle JLPT (02 §7.5) : `niveau: null`, aucun N5 à N1. Le statut **`hors-niveau` est adopté et inscrit** dans `STATUSES` de `statut-niveau.js` (`HORS_NIVEAU`). Règles testées (`tests/unit/hors-niveau.test.mjs`) : (a) en examen noté ou simulation JLPT, un item `hors-niveau` est **toujours refusé** (raison `examen-hors-niveau`) ; (b) en entraînement il est admis et **n’est pas compté comme estimé** : le plafond de 10 % de Q-12 (statuts `estime-*`) est inchangé ; (c) un item `hors-niveau` porteur d’un niveau ou d’une mention certifiée est écarté dans tous les modes (`hors-niveau-incoherent`), `statusOf` ne produit ce statut que sur `horsNiveau: true` sans niveau ni repère, et son libellé (« Hors échelle JLPT, sans niveau attribué ») ne cite aucun niveau. Le comportement des cinq statuts existants est inchangé (tests). Tous les items de la banque kana et des mots portent `statut: "hors-niveau"` et `niveau: null`.
- **Convention de romanisation : Hepburn modifiée (révisée), décisions D1 du 18/11/2026 et D1 bis (registre `PROJET-ADDENDUM-11.md` §9.8)**, une seule convention d’affichage. (1) Sons : shi, chi, tsu, fu ; じ/ぢ = ji ; ず/づ = zu ; ぢゃ ぢゅ ぢょ = ja ju jo. (2) Voyelles longues dans un même morphème : ああ = ā, うう = ū, ええ = ē, おお = ō, おう = ō ; **いい = ii (jamais ī)** ; **えい = ei (jamais ē)**. (3) ー = macron sur la voyelle précédente (ā ī ū ē ō) ; c’est le **seul cas de ī** (ビール = bīru) ; ミイラ = miira. (4) À la frontière de morphème les voyelles restent séparées (omou, kuu, iu, haiiro, mizuumi). (5) っ double la consonne suivante ; devant sh ou ts seule la première lettre est doublée (zasshi, mittsu) ; devant ch : tch (matcha). (6) ん = n ; n’ devant une voyelle ou y (kon’ya) ; n devant b, m, p (shinbun). (7) Particules : は = wa, へ = e, を = o quand ce sont des particules (y compris では, には, とは) ; は reste wa dans les salutations figées こんにちは (konnichiwa) et こんばんは (konbanwa) ; ailleurs : は ha, へ he (champ `lectureParticule` sur は et へ dans `kana.json`, `conventionRomanisation.particules`). (8) Variantes (Kunrei-shiki : ô pour おう ; Nihon-shiki ; saisie au clavier : « ou ») : information seulement, nommées dans `variantesSystemes`, **jamais affichées comme forme apprise**. Correction d’AC-2 : `di` et `du` ne sont **pas** du Kunrei-shiki (qui écrit zi, zu) ; ils sont du Nihon-shiki et de la saisie au clavier (un contrôle le garantit). Le point « ii ou ī » à confirmer en AC-2 est **tranché** : ii.
- **Application aux mots d’exemple (L20-10).** `kanaVersHepburn` écrit une voyelle doublée au macron sauf i + i. Il accepte une information de morphème optionnelle (`frontieres`, indices de début de morphème) pour garder les voyelles séparées ; **limite connue** : sans cette information, おう devient ō (aucun mot du lot n’en porte, donc aucun n’est concerné), et le contrôle de forme refuse toujours « ou » dans une romanisation (omou serait refusé). `graphiesEquivalentes(romanisation, kana)` ne propose « ou » que pour un ō écrit o + う (とうり) ; ī n’a aucune autre graphie. **Décision de conception** : `biiru` n’est plus une graphie équivalente de ビール (bīru), car biiru se lit ビイル, un autre kana ; de même `touri` / `touru` ne sont plus des `equivalentes` de とおり / とおる (homophones kana portés par `kanaEquivalents`). `equivalentes` = « autre graphie romanisée du même kana ». Le contrôle refuse aussi un distracteur kana homophone de la clé (ねい pour ねえ : え+い et o+う se disent ē et ō) et un distracteur de lecture en ī sans kana en ー.
- **Cas à couvrir par des mots nouveaux (non faits, relecture AC-2 séparée requise)** : おう sans mot (ō par o + う, ex. とうり) ; えい (ei, jamais ē) ; yōon びょういん / びよういん ; っ + ch (いち / いっち) ; っ + sh / ts (zasshi, mittsu) ; ん devant voyelle ou y (n’) et devant b / m / p (shinbun) ; ー après a, u, o (ā, ū, ō) ; particules は, へ en contexte.
- `tools/niv0/controle.mjs` → `donnees/controles/AC0-NIV0.json` : contrôle **automatique** (AC-0), 15 contrôles : blocs Unicode (U+3040-309F, U+30A0-30FF, NFC), correspondance hiragana ↔ katakana (décalage 0x60), exhaustivité contre des tables écrites dans le contrôle, unicité des identifiants, aucune collision avec les 1 890, champs et statut `hors-niveau`, points discutables, **types déclarés, lectures des incertains d’AC-2, variantes par système, ordre et groupes**, puis, sur les mots d’exemple, **structure des paires, paires minimales, romanisation Hepburn recalculée indépendamment depuis le kana, kana déjà introduits**. Il mesure aussi les banques d’items. Le rapport consigne l’empreinte SHA-256 du **fichier** `kana.json` (`sha256`, `empreintes`) et, sous un nom distinct, celle du fichier `mots-longueurs.json` (`mots.sha256DonneesMots`) ; l’outil affiche à part, et nomme comme telle, l’empreinte de sa propre sortie.
- **Ordre et groupes d’apprentissage [Hyp].** Hypothèse issue d’AC-3, non validée : voyelles ; rangées par blocs de 3 signes au plus ; dakuten et handakuten présentés comme la transformation d’un signe déjà acquis (`transformeDe`) ; yōon (petit ya, yu, yo d’abord) ; っ ; voyelles longues ; puis les katakana, chacun après sa paire hiragana, avec ー après ッ. 227 signes ordonnés (`ordre` 1 à 227) en 86 séquences de 5 signes au plus (`groupe`, `parcours.groupes`, `parcours.etapes`). Deux signes confondables (シ/ツ, ソ/ン, あ/お, ぬ/め…) ne figurent jamais dans la même séquence ; `jusquA` borne une banque aux signes déjà introduits. Marqués **hors parcours** (`parcours: false`, ni ordre ni groupe, jamais cibles d’item) : ぢゃ, ぢゅ, ぢょ, ヂャ, ヂュ, ヂョ (presque inemployés), ゎ et ヮ (très rares). Les voyelles longues n’ajoutent aucun signe : l’étape « voyelles longues » s’appuie sur les paires minimales. Le placement des petites voyelles (ぁ…ォ) en fin de parcours est aussi une hypothèse. Aucun critère de sortie (95 %, 90 %, 2 s) n’est outillé : P-30.
- **Les 15 incertains d’AC-2, résolus par la proposition d’AC-2** : ー (type `allongement` déclaré dans `types` ; lecture « allonge la voyelle précédente (durée double) ») ; っ et ッ (« tient la consonne suivante pendant une mora entière : きって = kit-té », sans le mot « pause ») ; ぢ, づ, ヂ, ヅ (variantes nommées par système) ; ぢゃ, ぢゅ, ぢょ et leurs 3 katakana (hors parcours) ; ゎ et ヮ (hors parcours). Une nouvelle passe AC-2 sur les entrées modifiées reste nécessaire.
- **Paires minimales sur っ, ー et voyelles longues** (`donnees/niv0/mots-longueurs.json`) : 15 paires (30 mots) : きて/きって, おと/おっと, さか/さっか, きた/きった, かた/かった, おばさん/おばあさん, おじさん/おじいさん, とり/とおり, とる/とおる, ゆき/ゆうき, すじ/すうじ, ね/ねえ, ビル/ビール, ベル/ベール, バグ/バッグ. **Contenu nouveau (origine « nouveau », statut `hors-niveau`), chaque paire marquée « à relire (AC-2) »** : mots, sens français et romanisations n’ont pas été relus par la linguiste. Items (`banqueMots`) : mot en kana → romanisation à macron, et romanisation → mot en kana (60 items). Distracteurs : la paire minimale puis des voisins plausibles ; toute autre graphie correcte de la clé (aa, とうり…) est soit la clé, soit absente des options (garde dans `ciblesMots`, mesure dans `mesurerBanqueMots`).
- `src/core/banque-items.js` (pur, réutilisable par les autres niveaux) : `generateur` (graine), `melanger`, `genererBanque` (distracteurs par paliers de proximité, positions de la clé équilibrées à une unité près), `controlerBanque` (rapport V5 §5.7 : chaque position de la clé à 100/n ± 5 points, aucun doublon d'options, clé unique, énoncés distincts, nombre d'options). Les seuils sont ceux **proposés** au §5.7 : P-30 n'est pas décidée, le contrôle mesure et rapporte.
- `src/core/niv0-items.js` : cibles de reconnaissance kana → lecture et lecture → kana, avec confusions déclarées (シ/ツ, ソ/ン, ぬ/め, わ/ね/れ…). Les kana sans lecture propre (petits, ー) sont exclus ; les cibles ambiguës (を, ぢ, づ…) ne sont pas clés de lecture → kana ; un distracteur de même lecture que la clé est exclu.
- Tests : `tests/unit/niv0.test.mjs`, `tests/unit/niv0-parcours.test.mjs` (ordre, groupes, incertains, paires, items), `tests/unit/hors-niveau.test.mjs` (statut), `tests/unit/banque-items.test.mjs` (dont des mutants des contrôles).
- **Ce qui manque pour « livré et relu »** : **audio** (aucun objet audio : la lecture française reste une approximation et le seul canal) ; **écran** (aucune interface : autre branche) ; **relecture AC-2 des mots d’exemple nouveaux** (15 paires, sens, romanisations ; « ii » pour いい tranché par D1 bis) et nouvelle passe AC-2 sur les entrées modifiées ; relecture AC-3 de l’ordre [Hyp] et des groupes ; mots d’exemple par groupe de sons (hors longueurs : absents) ; rappel, production et écoute (la banque ne couvre que la reconnaissance) ; écriture manuscrite et tracés (K-ECR, hors périmètre) ; katakana étendus (ファ, ティ, ヴ) non produits ; P-30 pour rendre les seuils opposables. Rien ici n’est validé.

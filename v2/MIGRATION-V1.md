# Migration V1 → V2 (MOD-20) — état de préparation PH-5

**Statut : développé et testé sur données SYNTHÉTIQUES. Aucune migration réelle n'a eu lieu ; aucune donnée réelle d'un navigateur ou d'un appareil n'a été lue.** Rien ici n'est « validé » : les règles ci-dessous sont celles de 08 §12 (propositions) telles qu'elles ont pu être appliquées, avec les écarts signalés.

| Couche | Fichier | Rôle |
|---|---|---|
| Domaine (pur) | `src/core/migration-v1.js` | lecture d'un export V1, normalisation sur copie, conversion en opérations, alias et inventaire, plafond M3, règle « par carte complète », rapport |
| Infrastructure | `src/infra/migration-v1.js` | mode à blanc (défaut), mode écriture vers un magasin **de test**, archive brute, sauvegarde préalable, retour arrière |
| Domaine (pur) | `src/core/migration-v1-etat.js` | conversion de l'état de révision d'une carte (SM-2, FSRS V1) en réponses V2 et projection de l'état dérivé (§7) |
| Tests | `tests/unit/migration-v1.test.mjs`, `tests/unit/migration-v1-etat.test.mjs`, `tests/lib/v1-synthetique.mjs` | 41 + 15 tests ; générateur d'exports V1 synthétiques et de cas limites |

Ni `index.html`, ni `app/`, ni `sw.js` ne sont lus à l'exécution ni modifiés : le format a été établi par lecture ciblée du code V1 (§1), puis reproduit.

## 1. Format V1 établi (lignes de `index.html`)

**Export « Exporter ma progression »** (l. 10552) : texte `JSON.stringify({app:'kotonoha', format:2, exported:<ISO>, state:S, plus:KX.exportLocal()}, null, 1)`, nom `kotonoha-sauvegarde-<jour>.json`. `plus` est l'objet des textes longs (`app/plus.js` l. 73, clé `kotonoha.plus.v1`). L'import V1 (l. 10553-10560) accepte aussi l'état nu et exige `units`, `srs` et `v ≥ 1`. L'export **ne contient pas** les copies `kotonoha.sauvegarde.*` ni l'IndexedDB `kotonoha-core-media` (08 §12.1).

**Clés `localStorage`** : `kotonoha.progress.v1` (l. 9143 : `S`), `kotonoha.plus.v1` (`app/plus.js` l. 9), `kotonoha.sauvegarde.<étiquette>` (l. 9177 : `{at, state}`, une copie avant migration).

**État `S`** (l. 9137, 9155) :

| Champ | Forme | Lignes |
|---|---|---|
| `v` | 6 (versions 1 à 6 ; `migrate` l. 9157, `mig3` l. 9166, `mig4` l. 9169) | 9137, 9157-9171 |
| `units` | `{<unité>: {done:{<section>:true}, best, at, sc:{<section>:%}}}` ; sections de `STD_SECS` (l. 9250) ; `at` = date du test | 9267-9270 |
| `srs` | cartes SM-2 : `{e, i, r, d, l, seen, hz, t}` (facilité, intervalle j, répétitions, échéance ms, oublis, vue, hésitations, temps) ; clés `v<u>-<i>`, `g<u>-<i>`, `k…`, `@<nid>`, `g<hex>` (`kjId` l. 11471), `m:<mot>` | 9905-9936, 10337 |
| `core.c` | vocabulaire FSRS-4.5 : `{s, due, st, df, iv, r, l, lr, ok, ko, h, la, fl, lg, step}` ; `s` : 0 nouveau, 1 apprentissage, 2 révision, 3 réapprentissage ; clé = nid Anki en chaîne | 10632-10690 |
| `core.sess/days/set/nd/cur` | séances, jours, réglages, quota du jour, séance courante | 10632 |
| `err` | carnet : `{q, o, a, w, u, sk, lead, n, t}`, 200 au plus | 9332-9333 |
| `log` | `[horodatage s, unité, compétence (g/v/k/l/e), 1\|0, début d'énoncé]`, 2 000 au plus | 9670, 9677-9681 |
| `mots` | « Mes mots » : `{'m:<mot>': {w, r, g, src}}` ; l'état est dans `srs['m:<mot>']` | 10337-10346 |
| `furi`, `theme`, `hes`, `rate` | réglages | 9137, 9401, 9921 |
| `g`, `rh`, `decks`, `prof`, `x`, `kw`, `labo`, `exh`, `reports`, `updated` | XP et série, révisions par jour, paquets, profil, espaces `S.x`, tracés, laboratoire, examens blancs, signalements, date | 9137, 9155, 9627, 9967 |

Normalisation V1 reproduite sur **copie** : `migrate` (renommages d'unités 1→7, 2→8, 3→11, 4→13, 11→`n3-cause`, 23→`n2-concession`, puis `n3-cause`→63 et `n2-concession`→137 pour les unités et les cartes) et `normTypes` (non-nombre → nombre fini ou 0). Écart : la V1 écrase en silence une clé qui rencontre une autre après renommage ; l'outil place la première (clés triées) et **inventorie l'autre** en non rattaché (`collision-de-renommage`).

**Ce que la V1 n'a pas** : aucune notion de carte *suspendue*. Le cas limite « cartes suspendues » du générateur est une simulation (champ inconnu `susp` et cartes jamais commencées à échéance lointaine).

**Non établi (lecture non faite)** : l'inventaire exhaustif des champs de `S.x`, `S.kw`, `S.labo`, `S.g` ; la structure des entrées de `kotonoha.plus.v1`, au-delà de leur forme générale (tableaux d'objets à `id`, ou chaînes) ; le contenu réel de `kotonoha.sauvegarde.*`. Ces champs sont archivés et listés, pas interprétés.

## 2. Règles appliquées

1. **Non destructif, sur copie.** `structuredClone` avant toute normalisation ; test sur objet gelé. Le code n'importe aucun accès au stockage navigateur, au réseau, à l'horloge ni à l'aléa (test de source).
2. **Archive brute permanente.** Le texte de l'export est enregistré tel quel (clé méta `v1:archive:<SHA-256 des octets>`), jamais réécrit ; une archive altérée arrête la migration. Un export non lisible ou refusé n'est pas archivé : rien n'est écrit.
3. **Identifiants déterministes** (08 §12.2, C-7) : `op:` + forme UUIDv7 remplie par SHA-256 de `(norm:v1, famille, identifiant V1 normalisé, type de donnée, contenu normalisé, rang)`. L'appareil, la source et l'heure n'y entrent pas : un seul appareil d'import réservé, HLC réservé `[0, c]` (`c` = jour × 4096 + rang : ordre chronologique, voir §7), donc antérieur à toute opération V2. Même entrée, mêmes opérations ; une seconde migration n'ajoute rien. La traçabilité (appareil, source, règle) vit dans l'**alias**, car une opération n'accepte aucun champ informatif (`validate`).
4. **Conversion prudente (plafond M3).** Une opération d'import ne porte jamais `fresh`, `mob` ni `prv ≥ 7` ; `prv` vaut 2 (preuve faible). Le nombre de réponses et leurs dates viennent de la formule de §7 (échelle de 1 à 4 réponses « correct », bornée par `r` et par la stabilité cible) ; réapprentissage ou dernière réponse ratée : une réponse échouée (la facette reste à réenseigner). `verifierPlafondM3` fait tourner le moteur de consolidation sur les opérations produites et **refuse** toute facette au-delà de M3. Les temps de V1 sont estimés (la V1 ne garde pas la date de dernière révision SM-2 : échéance moins intervalle) : `tu: true`.
5. **Règle par carte complète.** Une carte est convertie comme un tout, à partir d'une seule source ; `choisirEtatCarte` (08 §12.4) départage plusieurs appareils : le plus récent, sinon le plus prudent, signalé ; les autres états sont gardés. Elle n'est **pas encore appliquée** dans le flux de migration (une migration = un appareil).
6. **Rattachement.** Aucune cible n'est inventée : elles viennent d'une table de correspondance fournie (`catalogue`), qui n'existe pas encore. Famille inconnue, unité absente du catalogue, valeur illisible : « non rattaché », listé dans le rapport et dans l'inventaire durable (`v1:inventaire:<SHA-256>`), alias à `cible: null` quand `makeAlias` l'admet (les unités et les familles inconnues n'ont pas de famille d'alias). Les mots personnels reçoivent `ku:mot:<empreinte du mot>`.
7. **Rien n'est supprimé.** Chaque élément a une ligne d'inventaire : `converti`, `sans-etat`, `non-rattache` ou `archive-seule` (carnet d'erreurs, textes, sections sans équivalent V2, champs inconnus). Le rapport contrôle `éléments attendus = éléments inventoriés`.
8. **Réglages** : `furi`, `theme`, `hes`, `rate` deviennent des `pref` sous l'espace `v1.…` ; le reste de `S` reste archive seule.
9. **Réimport tardif** : un autre export que l'archive déjà enregistrée est refusé sans accord (08 §19.10, C-7) ; l'accord carte par carte n'est pas réalisé.
10. **Garde de base** : l'écriture n'a lieu que vers la mémoire ou une base `kotonoha2-test-…` ; `kotonoha2-local` et `kotonoha2-u-…` sont refusées avant toute lecture.

## 3. Mode à blanc, rapport, retour arrière

- `migrerV1({entree, catalogue})` : mode à blanc par défaut, sans accès au magasin. Le **rapport** (déterministe, sans date, empreinte `sha256` propre) donne : volumes avant et après par type, non rattachés avec raison, archive seule par raison, avertissements (champs inconnus agrégés, valeurs corrigées, hors bornes), plafond M3 (répartition des états), empreintes (archive, opérations, alias, inventaire) et écritures (toutes à 0 à blanc).
- `migrerV1({…, mode:'ecriture', store})` : sauvegarde préalable **vérifiée, enregistrée, relue, revérifiée** (sinon rien n'est écrit), archive, opérations, alias, inventaire, relecture complète, contrôle du plafond sur les seules opérations d'import.
- `retourArriere({sauvegarde, creerMagasin, magasinMigre})` (07 §17.11) : le journal étant en ajout seul, on ne retire rien de la base migrée ; on **reconstruit une base de test neuve** à partir de la sauvegarde vérifiée et on compare journal, objets, alias, file d'envoi, appareil et vue dérivée à l'état d'avant (`etatDuMagasin`). Refus sans écriture : sauvegarde altérée ou différente de la poignée, cible non vide ou non test. L'archive V1 (permanente) est recopiée dans la base restaurée. Le retour *à la V1* reste celui de 07 §17.11 (abandonner la V2 ; la V1 n'est jamais modifiée).

## 4. Tests : correspondance avec T-MIG-01 à T-MIG-04

08 §17 ne donne que des intitulés. Correspondance « au plus près » :

| Test de 08 | Couvert par | Écart |
|---|---|---|
| T-MIG-01 données V1 intactes | entrée gelée, empreinte stable, mode à blanc sans accès, source sans API navigateur | « aucune clé V1 écrite » (T-MIG-07) : prouvé par l'absence de tout accès au stockage, pas par un navigateur |
| T-MIG-02 couverture des champs, conversions, relecture FSRS | champs inconnus listés, volumes, SM-2 et FSRS, hors bornes, versions anciennes ; **relecture : le moteur de consolidation V2 redonne l'état produit** (`migration-v1-etat.test.mjs`) | l'état V1 lui-même n'est pas exprimable (§7) : la relecture redonne l'état PRODUIT, pas la facilité, la difficulté ni l'échéance V1 ; les cibles `anki:` n'ont pas de facette (non relues par le moteur) |
| T-MIG-03 rapport des non-rattachés | partition exacte, raisons, alias à cible nulle, inventaire durable | — |
| T-MIG-04 corpus inchangé, `nid` et GUID identiques | `nid` inchangés dans les alias, aucune cible Anki fabriquée | **le corpus lui-même n'existe pas en V2** : seule l'identité des clés est testée |
| (T-MIG-05 divergence de deux appareils) | mêmes opérations sur deux appareils, états différents → opérations distinctes, `choisirEtatCarte` | dérivation de l'état retenu non réalisée |

Plus : idempotence, archive octet pour octet, plafond M3 (et sa garde), rapport déterministe, retour arrière exact et refusals, magasins qui mentent. Mutants : voir le compte rendu.

## 5. Ce qui est simulé

Les exports (générateur graine fixe, format §1), le catalogue (`catalogueDe` : `kc:mot:v3-2`… et `anki:l1-n<nid>` fabriqués pour l'essai), le magasin (mémoire), l'appareil. Les facettes par famille de carte (`FACETTE_PAR_DEFAUT` : v → V-SEN, k → K-SEN, g → G-COMP, Anki → V-SEN) sont **provisoires**.

## 6. Ce qui manque pour une migration réelle

- **Accord A2** de l'utilisateur et la liste des conditions de 08 §12.1 (copie de toutes les clés `localStorage`, de `kotonoha-core-media`, empreintes d'`index.html` et de `app/*`, `.apkg` d'origine).
- **Lecture de vrais exports**, appareil par appareil (P-22) : champs réels de `S.x`, `S.kw`, `S.labo`, `S.g`, structure de `plus`, `kotonoha.sauvegarde.*`, bornes réelles des valeurs.
- **Catalogue V2** (`kc:`, facettes par élément) : **fait pour le vocabulaire et les kanji des 210 unités** (§8, `src/core/correspondance-v1.js`) ; reste « non rattaché » : grammaire (`g…`), nids Anki `@…`, kanji importés, JMdict. Corpus Anki (DC-7), clé d'état (§6.3.3, lignée et identité de carte), alias `@nid` réels.
- **Types d'opérations manquants** : carnet d'erreurs ; textes (objets de contenu) et mots personnels — `makeObject` est aléatoire, une version déterministe est à concevoir (sel dérivé du contenu affaiblit l'empreinte salée) ; états initiaux avec leurs paramètres (`e`, `st`, `df`…) au lieu d'un résumé en réponses.
- **Validation de la formule de conversion** (§7) sur des états réels, et seuils M3 définitifs : tous les paramètres de §7 sont provisoires (RT-5, Q-14).
- **Réimport tardif avec accord** carte par carte ; **règle par carte complète** appliquée à la dérivation (§12.4) ; rapport proposé à l'apprenant, choix par carte.
- **Interface** (rapport lisible, validation), jamais écrite ici ; **IndexedDB de test** (le même contrat que `store-memory` est supposé, non essayé).
- **Revue d'intégrité avant et après** (agent `kotonoha-integrite-donnees`) sur des données réelles, avec sauvegarde conservatoire V1 (08 RD-12) et document distant `progress/{uid}` en lecture seule.

## 7. Conversion de l'état de révision (SM-2, FSRS V1) — formule provisoire (RT-5, Q-14)

**Contrainte.** La V2 ne stocke aucun état de facette : l'état (stabilité, difficulté, dernière révision, échéance, palier M0 à M5) est dérivé des réponses du journal (`core/consolidation`, `core/fsrs`). L'état V1 (facilité `e`, intervalle `i`, stabilité `st`, difficulté `df`, échéance) n'est donc pas importable tel quel. La migration produit une courte suite de réponses de preuve faible (`prv` 2, jamais `fresh`, `mob`, `prv` ≥ 7) dont le moteur dérive un état. Aucune preuve n'est inventée au-delà de ce que V1 a observé : le nombre de réponses ne dépasse jamais `r` (réussites consécutives).

**Formule** (`src/core/migration-v1-etat.js`, fonctions pures `planSm2`, `planFsrs`, `projeterEtat`) :

1. Stabilité cible S* : SM-2, l'intervalle `i` (jours) ; FSRS V1, la stabilité `st`, à défaut l'intervalle `iv`. Avec la rétention visée de 0,9, l'intervalle FSRS égale la stabilité : c'est la seule équivalence utilisée (la facilité SM-2 `e` n'est pas convertie).
2. Échelle de réponses « correct » (note 3) espacées de **1, 2 et 4 jours** : après k réponses, la stabilité V2 est **3,715 / 6,751 / 12,365 / 22,734 j** (calculée par `core/fsrs` au chargement, pas saisie).
3. Nombre de réponses n = le plus grand k ≤ min(`r`, 4) tel que ECHELLE[k] ≤ S*, au moins 1. La stabilité produite ne dépasse donc jamais S* (sauf le plancher de 3,715 j d'une première réponse) ni 22,7 j. M3 n'est atteint que par n ≥ 3 (stabilité ≥ 7 j, deux formats, deux jours) ; jamais M4 ni M5.
4. Dates : la dernière réponse est datée de la dernière révision estimée (SM-2 : échéance − intervalle ; FSRS : `lr`, à défaut `la`), ramenée à la date de l'export (champ `exported`, à défaut `updated`) si elle la dépasse ; les précédentes la précèdent de 1, 2, 4 j. Aucune horloge n'est lue.
5. Ordre de rejeu : le HLC réservé d'une opération d'import est `[0, jour × 4096 + rang]` (ordre chronologique). L'ancien compteur, dérivé d'une empreinte, faisait rejouer les réponses d'une même carte dans un ordre quelconque : défaut corrigé ici. Les HLC (donc l'empreinte des opérations) produits avant ce commit sont caducs ; aucune migration réelle n'a eu lieu.

**Hypothèses conservatrices, inscrites dans chaque trace** (`hypotheses`) : carte jamais vue → aucune réponse ; dernière réponse ratée (SM-2 `r` = 0, FSRS `s` = 3) → une réponse échouée, facette à réenseigner (M0) ; date absente ou illisible → une seule réponse datée 0, donc échéance immédiate ; date future → ramenée à l'export ; valeur corrigée hors bornes (hors simple type) sur un champ de la carte → une seule réponse ; valeur non finie → borne **basse** (moins de maîtrise ; avant ce commit : borne haute) ; FSRS en apprentissage (`s` = 1) → une seule réponse ; stabilité V1 sous 3,715 j → portée à ce plancher (`plancher-fsrs-3.715j`).

**Règle par carte complète, doublons.** Une même cible V2 atteinte par plusieurs états V1 (même carte dans `srs` « @nid » et `core.c`, ou deux identifiants que le catalogue rattache à la même cible) : `choisirEtatCarte` retient la source la plus récente, sinon la plus prudente (stabilité produite la plus basse) ; l'autre est inventoriée (`archive-seule`, raison `doublon-ecarte`), signalée (avertissement `doublon-carte`) et reste dans l'archive brute. Les états ne sont jamais mélangés.

**Traçabilité.** Le rapport contient `conversionCartes` (par carte : source, règle, état source normalisé, hypothèses, nombre de réponses, nombre de sources écartées, état produit `{state, s, d, last, due, reps, lapses}`, `relisibleParMoteur`) et `conversionParRegle`. Il reste déterministe et reproductible (empreinte `sha256`). Les identifiants V1 sont conservés dans les alias (`idLu`, `idOrigine`, clé `v1:<famille>:<id>@<appareil>`) ; l'archive brute garde toutes les valeurs d'origine (y compris `1e999`, négatifs, champs inconnus).

**T-MIG-02, relecture.** `projeterEtat` calcule l'état par un repli direct de `core/fsrs`, indépendant du moteur. Le test vérifie, pour toutes les cartes de dix exports synthétiques (graines, hors bornes, doublons, cas limites, version ancienne), qu'un `consolidate(derive(ops))` redonne exactement cet état (palier, stabilité, difficulté, dernière révision, échéance, répétitions, oublis), puis après écriture dans un magasin de test et second import. Il vérifie aussi que la stabilité produite **diffère** de celle de V1 dès qu'elle dépasse 22,7 j : l'état V1 n'est pas rejoué.

**Retour arrière.** Vérifié avec les états convertis : journal, objets, alias, file d'envoi, appareil et vue dérivée identiques à ceux d'avant ; aucune facette convertie ne subsiste ; archive brute conservée octet pour octet.

**Limites.** (a) La difficulté V2 dérive de l'échelle, non de `df` ; facilité, oublis (`l`), hésitations (`hz`) et temps (`t`) ne sont pas représentés (archive brute seulement). (b) L'échéance V2 (dernière révision + intervalle FSRS) diffère de l'échéance V1 ; la date de dernière révision est estimée (`tu`). (c) Une stabilité V1 supérieure à 22,7 j est ramenée à 22,7 j au plus : le premier rappel V2 la fera remonter (prudence voulue). (d) Les cibles `anki:` ne forment pas de facette `kf:` : le moteur ne les relit pas tant que le catalogue `kc:` n'existe pas ; leur état produit est calculé et tracé. (e) Facettes par famille provisoires (§5) ; une facette productive ne dépasserait pas M2 (aucun rappel `prv` ≥ 4). (f) Aucun état V1 réel n'a été lu : bornes et comportements réels (valeurs de `r`, dates, fréquence des doublons) inconnus (P-22).

**Paramètres provisoires (RT-5, Q-14)** : écarts 1, 2, 4 j ; nombre maximal de réponses 4 ; équivalence intervalle = stabilité à rétention 0,9 ; seuils M3 hérités de `consolidation` (stabilité 7 j) ; règle du plus récent à une heure près, sinon le plus prudent (08 §12.4) ; facettes par défaut.

## 8. Table de correspondance réelle (2026-11-29)

`src/core/correspondance-v1.js` (`catalogueMigration(lecons)`) dérive la table du catalogue servi, au format de `normaliserCatalogue` :

| Carte V1 | Cible V2 | Facette | Volume |
|---|---|---|---|
| `v<unité>-<rang>` (vocabulaire, `index.html` l. 9242) | `kc:v1:vocab:<unité>~<rang>` | V-SEN | 2 355 |
| `k<unité>-<rang>` (kanji, l. 9244) | `kc:v1:kanji:<unité>~<rang>` | K-SEN | 785 |
| `g<unité>-<rang>` (grammaire), `@<nid>`, kanji importés, `j…` | aucune : « non rattaché », état archivé | — | — |

**Preuve de l'identité des cibles.** Lecture seule de `index.html` de la V1 (`tools/catalogue/charger.mjs`) : pour chaque carte, le mot (écriture et lecture) ou le kanji de la V1 au rang donné est identique à celui de l'élément V2 (2 355 sur 2 355, 785 sur 785). Les cibles sont exactement les éléments servis par le rappel du vocabulaire et des kanji (`core/lexique.js`) : un état SM-2 migré se poursuit dans les révisions de la V2 sans double planification.

**Tests (données fictives seulement).** `tests/unit/correspondance-v1.test.mjs` : volumes et cibles servies ; migration à blanc d'exports synthétiques (mots et kanji rattachés, grammaire non rattachée) ; écriture en magasin mémoire puis retour arrière ; base réelle refusée.

## 9. Procédure d'une migration réelle (prérequis ; à n'exécuter qu'avec l'accord explicite de l'apprenant)

Rien de ce qui suit n'a été exécuté sur des données réelles. L'écriture dans une base réelle est **refusée par le code** (`base-reelle-refusee`) : l'ouvrir demande une modification relue, décidée avec l'apprenant.

1. **Sauvegardes vérifiées, avant tout.** Export V1 depuis la V1 (« Sauvegarder », fichier `kotonoha-sauvegarde-<date>.json`), gardé intact hors du navigateur ; sauvegarde complète V2 (Réglages, « Créer une sauvegarde », vérifiée à la création) ; empreintes SHA-256 des deux fichiers notées.
2. **Rapport à blanc sur l'export réel**, lu avec l'apprenant : volumes par famille, éléments convertis, non rattachés (et pourquoi), avertissements, contrôle des 1 890 identifiants bloqués. Rien n'est écrit (`mode: 'blanc'`).
3. **Essai en base de test** (`kotonoha2-test-…`) sur une copie de l'export, puis comparaison des états projetés avec la V1 sur un échantillon de cartes choisi par l'apprenant.
4. **Accord explicite**, carte par famille ; puis écriture (modification du garde-fou, revue `kotonoha-integrite-donnees` avant et après).
5. **Retour arrière** : `retourArriere({ sauvegarde, creerMagasin })` restaure exactement l'état d'avant (sauvegarde prise par `migrerV1` avant écriture, vérifiée par son empreinte) ; à défaut, restauration de la sauvegarde V2 de l'étape 1 dans un profil vierge. La V1 et son export ne sont jamais modifiés.


## 10. Analyse dans l'application (2026-11-29)

Réglages, section « Venir de KOTONOHA V1 » (`src/ui/app/migration-v1-apercu.js`) : **mode à blanc seulement**.

- **Deux sources.**
  - Un fichier exporté depuis la V1.
  - La progression V1 **du même navigateur** : V1 (`tiephenc.github.io/kotonoha/`) et V2 (`tiephenc.github.io/kotonoha-v2/`) partagent l'origine. La clé `kotonoha.progress.v1` est lue par `localStorage.getItem` seulement, jamais écrite ni supprimée. Le bouton n'apparaît que si la clé existe.
  - Les textes longs (`kotonoha.plus.v1`) ne sont pas lus dans ce second cas : ils ne figurent que dans un export.
- **Contrôles.**
  - Compatibilité et conversion par `migrerV1` (table réelle `catalogueMigration`).
  - Intégrité par `bilanIntegrite`, avec le manifeste des 1 890 identifiants bloqués, chargé et vérifié par empreinte (`chargerBloques`).
- **Rapport.** Contenu lu, cartes retrouvées en V2, devenir de chaque famille d'éléments et résultat des contrôles, téléchargeable en JSON (`ecritures` toutes à 0).
- **Rien n'est écrit ni envoyé.** Le transfert réel reste fermé (`base-reelle-refusee`) jusqu'à la validation du rapport par l'apprenant (§9).
- **Tests** : `tests/e2e/app-migration-v1.spec.mjs`, données synthétiques, sur trois projets.
  - Export fictif : rapport, intégrité, téléchargement, journal inchangé, axe-core.
  - Fichier illisible : refusé.
  - Progression du même navigateur : clé V1 inchangée après l'analyse.
  - Sans progression V1 : pas de bouton.

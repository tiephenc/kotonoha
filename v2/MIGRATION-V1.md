# Migration V1 → V2 (MOD-20) — état de préparation PH-5

**Statut : développé et testé sur données SYNTHÉTIQUES. Aucune migration réelle n'a eu lieu ; aucune donnée réelle d'un navigateur ou d'un appareil n'a été lue.** Rien ici n'est « validé » : les règles ci-dessous sont celles de 08 §12 (propositions) telles qu'elles ont pu être appliquées, avec les écarts signalés.

| Couche | Fichier | Rôle |
|---|---|---|
| Domaine (pur) | `src/core/migration-v1.js` | lecture d'un export V1, normalisation sur copie, conversion en opérations, alias et inventaire, plafond M3, règle « par carte complète », rapport |
| Infrastructure | `src/infra/migration-v1.js` | mode à blanc (défaut), mode écriture vers un magasin **de test**, archive brute, sauvegarde préalable, retour arrière |
| Tests | `tests/unit/migration-v1.test.mjs`, `tests/lib/v1-synthetique.mjs` | 41 tests ; générateur d'exports V1 synthétiques et de cas limites |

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
3. **Identifiants déterministes** (08 §12.2, C-7) : `op:` + forme UUIDv7 remplie par SHA-256 de `(norm:v1, famille, identifiant V1 normalisé, type de donnée, contenu normalisé, rang)`. L'appareil, la source et l'heure n'y entrent pas : un seul appareil d'import réservé, HLC réservé `[0, c]` (`c` dérive du contenu), donc antérieur à toute opération V2. Même entrée, mêmes opérations ; une seconde migration n'ajoute rien. La traçabilité (appareil, source, règle) vit dans l'**alias**, car une opération n'accepte aucun champ informatif (`validate`).
4. **Conversion prudente (plafond M3).** Une opération d'import ne porte jamais `fresh`, `mob` ni `prv ≥ 7` ; `prv` vaut 2 (preuve faible). Une carte solide (SM-2 : r ≥ 3 et i ≥ 7 ; FSRS : s = 2, iv ≥ 7, r ≥ 3) produit trois réponses sur trois jours, sinon une ; réapprentissage ou dernière réponse ratée : une réponse échouée (la facette reste à réenseigner). `verifierPlafondM3` fait tourner le moteur de consolidation sur les opérations produites et **refuse** toute facette au-delà de M3. Les temps de V1 sont estimés (la V1 ne garde pas la date de dernière révision SM-2 : échéance moins intervalle) : `tu: true`.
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
| T-MIG-02 couverture des champs, conversions | champs inconnus listés, volumes, SM-2 et FSRS, hors bornes, versions anciennes | **« relecture FSRS redonne l'état stocké » non démontrée** : l'état V1 n'est pas rejoué, il est résumé en 1 à 3 réponses ; la formule SM-2 → FSRS reste à définir |
| T-MIG-03 rapport des non-rattachés | partition exacte, raisons, alias à cible nulle, inventaire durable | — |
| T-MIG-04 corpus inchangé, `nid` et GUID identiques | `nid` inchangés dans les alias, aucune cible Anki fabriquée | **le corpus lui-même n'existe pas en V2** : seule l'identité des clés est testée |
| (T-MIG-05 divergence de deux appareils) | mêmes opérations sur deux appareils, états différents → opérations distinctes, `choisirEtatCarte` | dérivation de l'état retenu non réalisée |

Plus : idempotence, archive octet pour octet, plafond M3 (et sa garde), rapport déterministe, retour arrière exact et refusals, magasins qui mentent. Mutants : voir le compte rendu.

## 5. Ce qui est simulé

Les exports (générateur graine fixe, format §1), le catalogue (`catalogueDe` : `kc:mot:v3-2`… et `anki:l1-n<nid>` fabriqués pour l'essai), le magasin (mémoire), l'appareil. Les facettes par famille de carte (`FACETTE_PAR_DEFAUT` : v → V-SEN, k → K-SEN, g → G-COMP, Anki → V-SEN) sont **provisoires**.

## 6. Ce qui manque pour une migration réelle

- **Accord A2** de l'utilisateur et la liste des conditions de 08 §12.1 (copie de toutes les clés `localStorage`, de `kotonoha-core-media`, empreintes d'`index.html` et de `app/*`, `.apkg` d'origine).
- **Lecture de vrais exports**, appareil par appareil (P-22) : champs réels de `S.x`, `S.kw`, `S.labo`, `S.g`, structure de `plus`, `kotonoha.sauvegarde.*`, bornes réelles des valeurs.
- **Catalogue V2** (`kc:`, facettes par élément) : sans lui, tout est « non rattaché ». Corpus Anki (DC-7), clé d'état (§6.3.3, lignée et identité de carte), alias `@nid` réels.
- **Types d'opérations manquants** : carnet d'erreurs ; textes (objets de contenu) et mots personnels — `makeObject` est aléatoire, une version déterministe est à concevoir (sel dérivé du contenu affaiblit l'empreinte salée) ; états initiaux avec leurs paramètres (`e`, `st`, `df`…) au lieu d'un résumé en réponses.
- **Formule de conversion SM-2 → FSRS** et sa validation (T-MIG-02), seuils M3 définitifs (RT-5, Q-14).
- **Réimport tardif avec accord** carte par carte ; **règle par carte complète** appliquée à la dérivation (§12.4) ; rapport proposé à l'apprenant, choix par carte.
- **Interface** (rapport lisible, validation), jamais écrite ici ; **IndexedDB de test** (le même contrat que `store-memory` est supposé, non essayé).
- **Revue d'intégrité avant et après** (agent `kotonoha-integrite-donnees`) sur des données réelles, avec sauvegarde conservatoire V1 (08 RD-12) et document distant `progress/{uid}` en lecture seule.

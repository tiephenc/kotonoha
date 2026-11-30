# Format de sauvegarde de KOTONOHA 2 — version 1

Ce document décrit le fichier produit par « Créer une sauvegarde ». Un fichier de ce format peut être lu sans KOTONOHA, avec n'importe quel lecteur JSON (01 F-N02, PR-13). Les règles viennent de 08 §10.2, §10.3 et §19.1, et de 07 §17.6.

## 1. Fichier

- Texte JSON en UTF-8, extension `.json`.
- Nom proposé : `kotonoha2-sauvegarde-AAAA-MM-JJ.json`.

```json
{
  "header":  { "format": "kotonoha2-sauvegarde", "version": 1, "createdAt": 1794000000000,
               "account": null, "dev": "dev:…", "schema": 1, "rules": 1, "catalog": null,
               "kind": "complete" },
  "parts":   { "ops":     { "count": 26, "sha256": "…" },
               "objs":    { "count": 2,  "sha256": "…" },
               "aliases": { "count": 0,  "sha256": "…" },
               "derived": { "n": 26, "stateHash": "…" },
               "corpus": null, "v1": null },
  "sha256":  "…",
  "ops":     [ … ],
  "objs":    [ … ],
  "aliases": [ … ]
}
```

## 2. En-tête (`header`)

| Champ | Contenu |
|---|---|
| `format` | toujours `kotonoha2-sauvegarde` |
| `version` | version de ce format (1). Un fichier de version supérieure est refusé, avec une invitation à mettre KOTONOHA à jour |
| `createdAt` | date de création, en millisecondes depuis le 01/01/1970 (UTC) |
| `account` | compte d'origine, ou `null` pour l'usage sans compte. Un fichier d'un autre compte est refusé. L'ajout « comme données d'un autre compte » (08 §10.5) suppose un espace séparé, qui n'existe pas en PH-1 |
| `dev` | appareil qui a créé le fichier |
| `schema` | version de schéma des opérations (08 §11) écrite par l'application qui a créé le fichier : 1, 2 ou 3 (voir §4.1) |
| `rules` | version des règles de dérivation |
| `catalog` | version du catalogue, `null` tant qu'il n'existe pas (PH-3) |
| `kind` | `complete` ; `avant-restauration`, `avant-coupure` ou `avant-effacement` pour la copie faite automatiquement avant une action risquée (08 §10.1, conservée 90 jours ; avant un effacement, les objets à effacer en sont exclus) ; `point-de-chaine` pour un point de la chaîne automatique (§9) ; `sauvegarde-distante` pour un point reconstitué depuis les sauvegardes en ligne du compte (§10) |

## 3. Parties et empreintes

- Chaque partie porte son nombre d'éléments et l'empreinte SHA-256 de sa **forme canonique** :
  - JSON sans espaces ;
  - clés triées ;
  - nombres non entiers arrondis à six décimales.
- `sha256` est l'empreinte de la forme canonique de `{ header, parts }`. Elle couvre donc indirectement tout le contenu.
- `derived.stateHash` est l'empreinte de l'état dérivé recalculé à partir des opérations. Il sert à la « dérivation à blanc » de la vérification (08 §10.3).
- `corpus` (corpus Anki, DC-7) et `v1` (archive de migration, DC-11) valent `null` dans la version 1 : ces données n'existent pas encore en V2. L'en-tête le déclare au lieu de les omettre en silence.

## 4. Opérations (`ops`)

Le tableau est trié dans l'ordre total : HLC, puis appareil, puis identifiant. Chaque opération est immuable.

| Champ | Contenu |
|---|---|
| `op` | `op:` suivi d'un UUIDv7 (RFC 9562) |
| `type` | `answer`, `expose`, `session`, `pref`, `plan`, `doc.rev`, `trash`, `untrash`, `erase`, `erase.cancel`, `erase.revoke`, `cut`, `uncut`, `restore` ; depuis le schéma 3 : `card.suspend`, `card.bury`, `card.flag`, `card.forget`, `fiches.opt` |
| `s` | version de schéma |
| `hlc` | horloge logique hybride `[millisecondes, compteur]`, qui sert à ordonner |
| `t` | instant réel de l'action selon l'appareil, en millisecondes. Il sert aux intervalles, jamais à l'ordre |
| `tu` | `true` si `t` est incertain (horloge de l'appareil jugée décalée) |
| `dev` | appareil auteur |
| `subject`, `payload` | sujet et contenu, propres à chaque type (`src/core/ops.js`, `TYPES`) |
| `origin` | `v2`, `v1-import`, `anki-import` ou `restauration` |

**Aucun texte libre n'entre dans une opération** (08 §19.1). Une chaîne de caractères y compte au plus 200 caractères. Les textes de l'apprenant sont dans `objs`.

### 4.1 Versions de schéma

Chaque version n'**ajoute** que des champs facultatifs ou des types : une opération d'un schéma antérieur est lue telle quelle, sans conversion. Une opération ou un fichier d'un schéma **plus récent** que l'application est refusé (« mettez KOTONOHA à jour »), sans rien écrire.

| Schéma | Ajouts |
|---|---|
| 1 | opérations d'origine |
| 2 | preuves d'une réponse (`answer` : `item`, `fmt`, `prv`, `aid`, `fresh`, `mob`) ; présentation d'une facette (`expose`) |
| 3 | fiches de révision « comme Anki » : note à quatre niveaux d'une réponse, gestion des fiches, options des fiches (ci-dessous) |

Schéma 3 :
- `answer` peut porter `g` ∈ {1, 2, 3, 4} (À revoir, Difficile, Correct, Facile : Again, Hard, Good, Easy d'Anki). Quand `g` est présent, `ok` vaut obligatoirement `g > 1` : un lecteur qui ne lit que `ok` n'est jamais trompé. Une réponse sans `g` se lit ok → Correct (3), ko → À revoir (1).
- `card.suspend` `{on}` : suspendre (`true`) ou réactiver (`false`) une fiche ; `card.bury` `{j, on}` : enfouir (ou désenfouir) pour le jour Anki `j` (jour absolu, l'heure de début du jour comprise), la fiche revient le jour suivant ; `card.flag` `{f}` : drapeau 0 à 7 (couleurs d'Anki, 0 = aucun) ; `card.forget` `{}` : « Oublier » (remise à neuf de la planification ; l'historique reste). Sujet : une carte Anki importée (`anki:…`) ou une fiche native (`kf:…`). Catégorie DC-2. L'état qui en résulte est dérivé (la dernière opération de l'ordre total l'emporte), jamais stocké.
- `fiches.opt` `{k, v}` : réglage des fiches. Sujet (portée) : `fiches` (fiches natives et réglages généraux), `fiches.vocabulaire`, `fiches.kanji`, `fiches.grammaire`, ou un paquet Anki `anki:<lignée>#<did>`. Clés : `nouvellesJour` (0–9999), `revisionsJour` (0–99 999), `retention` (70–99, en %), `etapes` et `etapesReapprentissage` (au plus 10 durées en minutes), `intervalleMax` (1–36 500 j), `heureDebut` (0–23 h), `apprendreEnAvance` (0–1440 min), `enfouirSoeurs` (booléen), `melange` (`apres`, `avant`, `mele`). `v: null` retire le réglage. Catégorie DC-4.

Les opérations de la migration V1 gardent le schéma 2 (`SCHEMA_IMPORT_V1`) : leur identifiant ne dépend que de leur contenu, et deux versions de l'application doivent produire des opérations identiques pour le même import.

## 5. Objets de contenu (`objs`)

| Champ | Contenu |
|---|---|
| `id` | `ku:obj:` suivi d'un UUIDv7 aléatoire, et non d'une empreinte du texte |
| `salt` | sel aléatoire de 16 octets, en hexadécimal |
| `content` | le texte |
| `h` | `SHA-256(salt ‖ content)`, l'empreinte salée que portent les opérations |

Un objet désigné par une opération `erase` en vigueur n'est jamais réintroduit par une restauration (registre d'effacement, INV-09). Une opération `erase.cancel` de l'appareil auteur lève l'effacement qu'elle vise tant qu'il est en préparation (E2, 08 §19.16) ; une annulation venue d'un autre appareil est sans effet. Les deux opérations restent dans le journal et dans les sauvegardes.

## 6. Alias V1 (`aliases`)

Ces entrées rattachent un identifiant V1, tel qu'il est lu, à une cible V2 (08 §5.4). Le tableau est trié par clé `k = v1:<famille>:<identifiant lu>@<appareil>`.

Champs : `famille`, `idLu`, `idOrigine`, `cible` (`null` si l'identifiant n'est pas rattaché), `statut`, `appareil`, `source`, `regle`.

Les alias sont ajoutés seulement : ils ne sont jamais modifiés ni supprimés.

## 7. Vérification avant toute restauration

Toutes les étapes ont lieu sans aucune écriture :
1. lecture du JSON ;
2. contrôle du format, de la version et du schéma ;
3. contrôle de l'empreinte générale et de chaque partie ;
4. contrôle de l'ordre, de l'absence de doublon et de la validité de chaque opération ;
5. contrôle de l'empreinte salée de chaque objet ;
6. dérivation à blanc comparée à `derived`.

Une sauvegarde d'un schéma antérieur (`header.schema` inférieur à celui de l'application), sous les mêmes règles de dérivation, est vérifiée à blanc comme les autres : l'état dérivé ne dépend du schéma que par sa mention dans la vue, et la comparaison se fait avec le schéma déclaré par le fichier. Elle n'est jamais refusée pour ce seul motif (test : `tests/unit/schema3-compatibilite.test.mjs`).

Une sauvegarde faite sous des règles de dérivation plus anciennes (`header.rules` inférieur à celles de l'application) reste acceptée : son état dérivé dépend des règles et n'est donc pas comparable. L'étape 6 est alors remplacée par une note, et l'intégrité repose sur les étapes 3 à 5. Une sauvegarde faite sous des règles plus récentes est refusée, comme un schéma plus récent.

Un fichier qui échoue à l'une de ces étapes est refusé, et rien n'est modifié. L'aperçu de restauration refait lui-même ces contrôles : il ne se fie pas à une vérification antérieure.

À la création, la sauvegarde est refusée si la base contient des opérations que cette version ne sait pas lire (schéma plus récent ou opération invalide) : une sauvegarde dite complète n'omet rien en silence.

## 8. Restauration

Elle se fait par **union** (défaut) ou de façon **partielle** (une ou plusieurs catégories). Elle ne retire jamais rien et suit quatre étapes :
1. aperçu chiffré ;
2. copie préalable de l'état courant, vérifiée, enregistrée, puis relue et vérifiée de nouveau (sinon la restauration est abandonnée) ;
3. confirmation ;
4. ajout, puis opération `restore` qui trace l'opération.

Une restauration s'annule par une coupure `undo-restore`, qui liste les opérations ajoutées. Cette coupure est elle-même annulable par `uncut`.

## 9. Chaîne de sauvegardes automatiques

Elle est conservée dans la base, pas dans un fichier. Chaque maillon contient les opérations et les objets nouveaux depuis le précédent, le lien `prev` vers ce précédent et une empreinte cumulée `cum` : nombre et empreinte des identifiants d'opérations, nombre et empreinte des identifiants d'objets, objets purgés compris (`purgedIds`).

- **Rotation.** On garde le plus récent des 7 derniers jours, des 4 dernières semaines et des 12 derniers mois, et toujours le dernier. Un maillon retiré est fusionné dans son successeur, dans la même transaction.
- **Vérification.** Après chaque ajout et chaque rotation, toute la chaîne est vérifiée. Chaque point conservé se reconstitue en une sauvegarde `point-de-chaine` de ce format, restaurable par union.
- **Concurrence.** L'ajout et la rotation se font sous un verrou partagé entre onglets (Web Locks) quand le navigateur le permet.
- **Purge.** Un objet dont l'effacement est définitif (E4, PH-2) est retiré des maillons ; son identifiant reste dans `purgedIds` et n'est jamais réintroduit.

## 10. Sauvegardes en ligne du compte

Distinctes de la synchronisation (voir `SYNCHRONISATION.md`). Firestore, collections `users/{uid}/sauv` (têtes) et `users/{uid}/sauv-m` (morceaux), **création seule** (ni modification ni suppression par un appareil ; seule la procédure de suppression du compte les retire). Code : `src/infra/sauvegarde-distante.js`.

- **Chaîne par appareil** (`dev`) : maillon `seq` 0 = tout ce que l'appareil connaît ; maillon `seq` n = ce qui est nouveau depuis `prev`. Corps : `{ops, refs, aliases, corpus}` en JSON canonique ; `refs` = `{id, h}` des textes (le texte reste dans `obj/`, soumis à l'effacement définitif) ; `corpus` = fiches Anki, seulement si elles ont changé.
- **Tête** : `dev, seq, prev, at, enc, sha256, taille, ops, objs, aliases, corpusSha, schema, format, cumOps, cumOpsSha, cumObjs, cumObjsSha, n, receivedAt` (horodatage serveur). `enc` : `gzip-b64` (gzip puis base64) ou `json` (navigateur sans compression). `sha256` : empreinte du corps décodé ; `cum*` : nombre et empreinte (`hashOf` de la liste triée) de toutes les opérations et références jusqu'à ce point.
- **Morceaux** : identifiant `<tête>~<i>`, champs `i, data, sha256, receivedAt` ; `data` ≤ 700 000 caractères (300 000 pour `json`), sous la limite de 1 Mio d'un document. Les morceaux sont écrits avant la tête : une tête présente annonce un maillon complet.
- **Reconstitution** d'un point : chaîne de son appareil jusqu'à son rang (liens vérifiés), chaque morceau et chaque corps vérifiés par SHA-256, empreintes cumulées comparées, opérations revalidées, textes retrouvés (appareil, sinon `obj/` du serveur, empreinte salée vérifiée ; un texte effacé définitivement est signalé « non réintroduit »). Le résultat est une sauvegarde complète de ce format (`kind` = `sauvegarde-distante`), vérifiée par §7 puis restaurée par §8 (union).
- **Conservation proposée** : chaque point des dernières 48 h, puis le plus récent de chacun des 7 derniers jours, 4 dernières semaines, 6 derniers mois. Rien n'est supprimé du serveur.
- **Dossier local** (`src/app/sauvegarde-dossier.js`, Chrome et Edge de bureau) : fichiers `kotonoha2-sauvegarde-[<8 premiers caractères du compte>-]AAAA-MM-JJ.json` de ce format, relus après écriture ; rotation 7 jours / 4 semaines / 6 mois des seuls fichiers de ce nom.

## 11. Évolution

Une version 2 du format sera lisible par les versions suivantes de KOTONOHA. Les conversions se feront à la lecture, par des fonctions pures et testées (08 §11). Un fichier n'est jamais réécrit.

Synchronisation (même règle que les fichiers) : un appareil encore au schéma 2 qui reçoit un lot de schéma 3 ne l'applique pas, passe à l'état « mise à jour requise », garde ses propres actions en file sans les envoyer, et tout est reçu puis envoyé après la mise à jour ; rien n'est perdu (`tests/unit/schema3-compatibilite.test.mjs`).

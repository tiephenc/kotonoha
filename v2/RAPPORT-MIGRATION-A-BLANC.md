# Rapport de migration V1 → V2 — à blanc, données synthétiques, non valant migration réelle

**Ce document ne rend compte d'aucune migration réelle.** Aucune donnée d'utilisateur n'a été lue ni écrite : toutes les entrées sont des exports V1 **synthétiques**, produits par graine (`v2/tests/lib/v1-synthetique.mjs`). Les écritures sont faites dans un magasin **en mémoire**, jamais dans une base `kotonoha2-local` ou `kotonoha2-u-…`. Il prépare le livrable « rapport de migration » de PH-5 (10 §3.6) ; il ne le remplace pas : la migration réelle exige les prérequis de la section 4.

- Date de l'exécution : 19/11/2026 ; Node v24.22.0, win32 x64. Les durées sont **indicatives** (une machine, un passage) ; tout le reste est déterministe.
- Outil exécuté : `migrerV1` (mode `blanc`, puis mode `ecriture` vers un magasin de test) et `retourArriere` (`v2/src/infra/migration-v1.js`, `v2/src/core/migration-v1.js`, `v2/src/core/migration-v1-etat.js`).
- Générateur du rapport : `v2/tools/migration/rapport-a-blanc.mjs` (les tableaux ci-dessous en sont la sortie, non retouchée).

## 1. Procédure

Pour chacun des 23 jeux, dans l'ordre :

1. **Entrée.** Sérialisation à la façon de la V1 (`JSON.stringify(export, null, 1)`) ; empreinte SHA-256 du texte exact.
2. **À blanc.** `migrerV1({ entree, catalogue })` : aucune écriture, aucun accès au magasin. Le rapport est relancé une seconde fois et doit être identique octet pour octet.
3. **Base V2 préexistante.** Un magasin en mémoire reçoit d'abord des données V2 (6 réponses, une préférence, une révision de document : 8 opérations, 1 objet, 0 alias, file d'envoi non vide), pour prouver qu'elles survivent.
4. **Écriture** dans ce magasin de test : sauvegarde préalable vérifiée (relue depuis le magasin, revérifiée, comparée à l'état), archive brute V1, opérations, alias, inventaire, relecture complète après écriture, plafond M3.
5. **Idempotence.** Seconde écriture du même export : zéro ajout.
6. **Retour arrière** vers une base neuve à partir de la sauvegarde préalable, puis comparaison de l'état (empreintes du journal, des objets et des alias, nombres, file d'envoi, appareil, vue dérivée) à l'état d'avant la migration.
7. **Refus.** Trois entrées invalides (version V1 future, fichier non Kotonoha, JSON illisible) : refus à blanc **et** en écriture, état du magasin inchangé.

Contrôles par jeu (18 pour un export accepté, 2 pour un refus) : migration à blanc réussie ; aucune écriture à blanc ; inventaire complet (éléments attendus = éléments inventoriés) ; opérations valides ; plafond M3 de l'import ; rapport reproductible ; **aucun identifiant V1 perdu** ; **aucun GUID de kanji importé perdu** ; alias sans doublon ; écriture réussie ; comptes après = avant + conversion ; opérations V2 préexistantes intactes ; opérations importées présentes à l'identique ; archive brute identique octet pour octet ; idempotence ; retour arrière réussi ; état restauré identique ; aucune opération d'import après retour arrière.

« Identifiant V1 perdu » = un identifiant lu dans l'export (clé d'unité, de carte SM-2, de carte Core préfixée `@`, de mot) qui n'apparaît ni dans l'inventaire (identifiant, ou identifiant d'origine avant renommage) ni parmi les alias (identifiant lu ou d'origine). Les 2 000 kanji importés du jeu le plus gros portent chacun un identifiant `g<hex du GUID>` : ils sont compris dans ce contrôle et comptés à part (`aucun-guid-kanji-perdu`).

## 2. Entrées synthétiques

Jeux ajoutés par ce lot (en plus de ceux du lot précédent) : `doublons-massifs`, `sm2-extremes`, `tres-grosse-base` (`CAS.doublonsMassifs`, `CAS.sm2Extremes`, `CAS.grosseBase` dans `v2/tests/lib/v1-synthetique.mjs`). La base vide (`vide`) et les doublons de petite taille existaient déjà.

- `sm2-extremes` : grille de 400 cartes, facilité {0 ; 1,3 ; 2,5 ; 1000} × intervalle {0 ; 1 ; 6 ; 365 ; 100 000} × répétitions {0 ; 1 ; 2 ; 3 ; 50} × échéance {0 ; il y a 400 jours ; aujourd'hui ; dans 10 000 jours}.
- `doublons-massifs` : 300 cartes Anki présentes à la fois dans `srs` (SM-2) et dans `core.c` (FSRS V1).
- `tres-grosse-base` : 210 unités, 40 498 cartes SM-2 (30 000 de cours + 8 000 Anki + 2 000 kanji + 498 mots), 10 000 cartes Core, 500 erreurs, 50 000 lignes de journal : 11 503 318 octets.

Empreintes SHA-256 de chaque entrée, résultats chiffrés et contrôles d'intégrité (sortie de l'outil) :

| Jeu | Octets | SHA-256 de l’entrée |
|---|---:|---|
| `graine-1` | 19 137 | `a988e7a5dc3c875b4a03ef268b529a65f4e4d098b040f26246ef36b720424726` |
| `graine-2` | 19 809 | `fb48860393b2dc4805576fd354b80a54161bf2f214b57727366a5bf3616d682f` |
| `graine-3` | 18 321 | `a7f9bbf8af0e44a0a8d6d3a2af798b20a9608d8f3aa477b3c19c1c111a0d52bd` |
| `graine-4` | 19 215 | `e72f3387175b745df4f2435dab996165fc7c1ecade847fb6c6fb44113ea0e892` |
| `graine-5` | 20 186 | `5be8f88aed6698850a7f590b124b532ed9ea3e0cf917ad034b091d1fce245077` |
| `vide` | 490 | `f758d77bf15f1387f9012ed04b0833f827b081c9db88b240397555531a20ed1c` |
| `etat-nu` | 5 556 | `5f3bcf0f513ad3aa97232eda94776df5ee4358fc96a5d11d05d2e5217a924a65` |
| `champs-inconnus` | 19 890 | `eb9f66cc3a587ee444f148a3247a2c13f21740112cf3dec5c65fbc09d929bff7` |
| `version-1` | 5 250 | `02873b54660eb3e5e79d0473266ec2898c4c970f2f0cfe93e3ad463531ea6365` |
| `version-2` | 5 086 | `497bdca7c0ff9e0aa73d4a362792709c7fd872d721fbd29304c3dae84288325c` |
| `version-3` | 4 989 | `8f51c723501f81c3ecfce9269412f7ffdb33ef28ad8d35fb9acf7693576f819a` |
| `hors-bornes` | 4 858 | `011e0e8f5be5b99dd2dd9576942a81c284419082d19fcba235d8ef9087af072d` |
| `doublons` | 3 778 | `f8206d994e8d25bebfe38104962caa2381037fffab756d12ec75e44a3740cabc` |
| `doublon-core-srs` | 3 885 | `06e4058d780404a49efe8d63fb6019aff9501682105ced34f7622861dad3950c` |
| `doublons-massifs` | 102 442 | `518688530f221c08efb1f6573e8e030a4b958452eac64ae7f2e8ebec1570a4c6` |
| `unite-inexistante` | 5 456 | `f49941162d11f9935ebfba5d00bf561726384beb88d4bf74b7873908fcd2a2cb` |
| `cartes-suspendues` | 5 234 | `9856a9302a3c96baf196b9bc557c106143361668d03461a880e2866c7fb87113` |
| `etats-limites` | 3 997 | `bd846584e7c88a4bcd53a29aa3922e771df01c3a0ed2b3eb2ad4c3819041a38a` |
| `sm2-extremes` | 45 271 | `192dc85eaff73fa3bc11a2e871c205236bfe5c67179845f6727fd7cfca03b06c` |
| `tres-grosse-base` | 11 503 318 | `7897fa94dc89a53ea1baac051cfa097c8eab9c185c62777309ca8473717f172d` |
| `refus-version-future` | 18 434 | `98aae6a6b4d61dbcf062b484297e2e50bf29c1f0f6cee443bc6f1df207b3f5dc` |
| `refus-non-kotonoha` | 44 | `e8b411a82497423c21d471f315e4034495b73a8d15f902ac7c33141b3eac0881` |
| `refus-illisible` | 26 | `8f5d086c99e918062cdc3a0f93854244ce9b753c87b6781e8a25d52476f88954` |

### Résultats chiffrés (conversion)

| Jeu | Cartes lues (srs + Core) | Opérations | Alias | Inventaire | Non rattachés | Avertissements | À blanc (ms) | Écriture (ms) | Retour arrière (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `graine-1` | 71 | 202 | 71 | 143 | 0 | 0 | 35.6 | 33.8 | 2.1 |
| `graine-2` | 71 | 217 | 71 | 143 | 0 | 0 | 23.6 | 35.8 | 1.8 |
| `graine-3` | 70 | 193 | 70 | 141 | 0 | 0 | 19 | 26 | 1.4 |
| `graine-4` | 70 | 222 | 70 | 141 | 0 | 0 | 22.1 | 27.2 | 1.5 |
| `graine-5` | 70 | 235 | 70 | 141 | 0 | 0 | 20.6 | 30.7 | 1.6 |
| `vide` | 0 | 2 | 0 | 13 | 0 | 0 | 1 | 2.6 | 0.9 |
| `etat-nu` | 12 | 56 | 12 | 45 | 0 | 0 | 5.8 | 9.8 | 1.1 |
| `champs-inconnus` | 71 | 217 | 71 | 144 | 0 | 4 | 21.2 | 28.6 | 1.8 |
| `version-1` | 3 | 38 | 3 | 63 | 3 | 0 | 4.1 | 11.7 | 1.1 |
| `version-2` | 1 | 38 | 1 | 61 | 1 | 0 | 3.5 | 6.4 | 1.1 |
| `version-3` | 1 | 37 | 1 | 60 | 1 | 0 | 3.8 | 6.1 | 1.1 |
| `hors-bornes` | 7 | 27 | 5 | 43 | 9 | 6 | 3.5 | 5.7 | 1 |
| `doublons` | 5 | 14 | 5 | 42 | 4 | 0 | 2.1 | 4.4 | 1.1 |
| `doublon-core-srs` | 11 | 34 | 7 | 35 | 0 | 4 | 4 | 7 | 1.1 |
| `doublons-massifs` | 600 | 895 | 300 | 624 | 0 | 300 | 103.1 | 110.7 | 2.9 |
| `unite-inexistante` | 11 | 46 | 10 | 50 | 4 | 0 | 4.9 | 8 | 1.1 |
| `cartes-suspendues` | 12 | 33 | 12 | 42 | 0 | 1 | 4 | 6.4 | 1 |
| `etats-limites` | 14 | 39 | 14 | 38 | 0 | 9 | 4 | 7.4 | 1 |
| `sm2-extremes` | 400 | 455 | 400 | 424 | 0 | 240 | 49.5 | 68.9 | 7.2 |
| `tres-grosse-base` | 50 498 | 149 035 | 50 498 | 101 727 | 0 | 0 | 17988.8 | 22326.3 | 373 |

### Contrôles d’intégrité avant et après

| Jeu | Base V2 avant (ops / objets / alias) | Après écriture | Après retour arrière | Identifiants V1 lus / retrouvés / perdus | Contrôles |
|---|---|---|---|---|---|
| `graine-1` | 8 / 1 / 0 | 210 / 1 / 71 | 8 / 1 / 0 | 87 / 87 / 0 | 18/18 OK |
| `graine-2` | 8 / 1 / 0 | 225 / 1 / 71 | 8 / 1 / 0 | 87 / 87 / 0 | 18/18 OK |
| `graine-3` | 8 / 1 / 0 | 201 / 1 / 70 | 8 / 1 / 0 | 85 / 85 / 0 | 18/18 OK |
| `graine-4` | 8 / 1 / 0 | 230 / 1 / 70 | 8 / 1 / 0 | 85 / 85 / 0 | 18/18 OK |
| `graine-5` | 8 / 1 / 0 | 243 / 1 / 70 | 8 / 1 / 0 | 85 / 85 / 0 | 18/18 OK |
| `vide` | 8 / 1 / 0 | 10 / 1 / 0 | 8 / 1 / 0 | 0 / 0 / 0 | 18/18 OK |
| `etat-nu` | 8 / 1 / 0 | 64 / 1 / 12 | 8 / 1 / 0 | 18 / 18 / 0 | 18/18 OK |
| `champs-inconnus` | 8 / 1 / 0 | 225 / 1 / 71 | 8 / 1 / 0 | 87 / 87 / 0 | 18/18 OK |
| `version-1` | 8 / 1 / 0 | 46 / 1 / 3 | 8 / 1 / 0 | 7 / 7 / 0 | 18/18 OK |
| `version-2` | 8 / 1 / 0 | 46 / 1 / 1 | 8 / 1 / 0 | 5 / 5 / 0 | 18/18 OK |
| `version-3` | 8 / 1 / 0 | 45 / 1 / 1 | 8 / 1 / 0 | 4 / 4 / 0 | 18/18 OK |
| `hors-bornes` | 8 / 1 / 0 | 35 / 1 / 5 | 8 / 1 / 0 | 13 / 13 / 0 | 18/18 OK |
| `doublons` | 8 / 1 / 0 | 22 / 1 / 5 | 8 / 1 / 0 | 12 / 12 / 0 | 18/18 OK |
| `doublon-core-srs` | 8 / 1 / 0 | 42 / 1 / 7 | 8 / 1 / 0 | 14 / 14 / 0 | 18/18 OK |
| `doublons-massifs` | 8 / 1 / 0 | 903 / 1 / 300 | 8 / 1 / 0 | 603 / 603 / 0 | 18/18 OK |
| `unite-inexistante` | 8 / 1 / 0 | 54 / 1 / 10 | 8 / 1 / 0 | 18 / 18 / 0 | 18/18 OK |
| `cartes-suspendues` | 8 / 1 / 0 | 41 / 1 / 12 | 8 / 1 / 0 | 16 / 16 / 0 | 18/18 OK |
| `etats-limites` | 8 / 1 / 0 | 47 / 1 / 14 | 8 / 1 / 0 | 17 / 17 / 0 | 18/18 OK |
| `sm2-extremes` | 8 / 1 / 0 | 463 / 1 / 400 | 8 / 1 / 0 | 403 / 403 / 0 | 18/18 OK |
| `tres-grosse-base` | 8 / 1 / 0 | 149043 / 1 / 50498 | 8 / 1 / 0 | 51 206 / 51 206 / 0 | 18/18 OK |

### Refus attendus

| Jeu | Code obtenu | Attendu | Écriture sans effet |
|---|---|---|---|
| `refus-version-future` | version-future | version-future | oui |
| `refus-non-kotonoha` | non-reconnu | non-reconnu | oui |
| `refus-illisible` | illisible | illisible | oui |

## 3. Lecture des résultats

- **Tous les contrôles passent sur les 23 jeux** (20 exports acceptés × 18 contrôles, 3 refus × 2 contrôles). Aucun identifiant V1 ni GUID de kanji perdu : 51 206 identifiants lus, 51 206 retrouvés pour la très grosse base.
- **Retour arrière exact** pour les 20 exports acceptés : la base revient à 8 opérations, 1 objet, 0 alias, avec la même file d'envoi, le même appareil et la même vue dérivée ; l'archive brute V1 (permanente) est conservée.
- **Très grosse base** : 149 035 opérations produites (149 031 réponses, 4 préférences), 50 498 alias tous rattachés, 101 727 entrées d'inventaire (88 142 converties, 12 570 sans état, 1 015 en archive seule). La sauvegarde préalable de la base V2 d'essai ne pèse que 3 743 octets : le coût d'un retour arrière dépend de la base V2 d'arrivée, pas de la taille de l'export V1. La conversion dure 18 s à blanc et 22 s en écriture, soit 0,12 à 0,15 ms par opération ; mesurée sous Node avec un magasin en mémoire, **elle ne dit rien** du temps sur un téléphone ni de l'écriture dans IndexedDB.
- **Grille SM-2 extrême** : 400 cartes, 455 opérations, 240 avertissements, aucune opération invalide, plafond M3 respecté. Les valeurs hors plage sont corrigées et signalées, jamais perdues (l'archive brute garde l'original).
- **Doublons massifs** : une seule source est convertie par carte (300 alias pour 600 entrées lues), les 300 doublons sont signalés, l'autre source reste dans l'archive.
- **Base vide** : 2 opérations (réglages par défaut `furi` et `rate`), aucune carte, retour arrière exact.
- Non-rattachés (`version-1` 3, `version-2` 1, `version-3` 1, `hors-bornes` 9, `doublons` 4, `unite-inexistante` 4) : attendus, ces jeux contiennent à dessein des unités ou cartes absentes du catalogue synthétique ; ils sont inventoriés, non supprimés. Le **catalogue réel n'existe pas encore** (PH-3) : la facette par défaut (`FACETTE_PAR_DEFAUT`) et les cibles `kc:` du catalogue synthétique sont provisoires.
- Premier passage du contrôle d'identifiants : 3 jeux (`version-2`, `version-3`, `doublons`) signalaient des identifiants « perdus ». Cause : le contrôle ignorait l'identifiant d'origine avant renommage (`idOrigine`), que l'outil conserve bien dans l'inventaire. Le défaut était dans le contrôle, pas dans la migration ; il est corrigé et ces trois jeux passent.

Tests : `node --test "v2/tests/unit/*.test.mjs"` depuis le worktree. Avant ce lot (commit 870ea47) : 252 tests, 251 réussis, 0 échec, 1 ignoré. Après le relevé des indicateurs : 264. Après ce lot : **288 tests, 287 réussis, 0 échec, 1 ignoré**. Les jeux, sauf la très grosse base, sont exécutés par `v2/tests/unit/migration-v1-a-blanc.test.mjs` ; la très grosse base (environ 19 s par passe) ne l'est que par l'outil.

Reproduire : `node v2/tools/migration/rapport-a-blanc.mjs --json rapport.json --md tableaux.md` (environ 90 s ; code de sortie 1 si un contrôle échoue).

## 4. Ce que ce rapport ne prouve pas : ce qui manque pour une migration réelle

Rien de ce qui suit n'est fait. Le critère d'acceptation de PH-5 (« aucune perte de données constatée ; retour arrière vérifié », 10 §3.6) ne peut pas être déclaré atteint sur la foi de ce rapport.

1. **Accord explicite de l'utilisateur** pour la migration réelle (prérequis et condition de sortie de PH-5). Non obtenu ; aucune migration réelle n'a été tentée.
2. **Données réelles.** Aucun export V1 réel n'a été lu : les formes réelles (champs non prévus, volumes, versions 1 à 6 en circulation, valeurs aberrantes) ne sont connues que par la lecture de `index.html` (`v2/MIGRATION-V1.md`). Les sauvegardes V1 vérifiées (prérequis) restent à produire sur chaque appareil.
3. **Appareils réels (Q-41).** Safari iOS et iPadOS, Chrome Android, Safari macOS, lecteurs d'écran : non essayés. La conversion a tourné sous Node avec un magasin en mémoire ; le comportement d'IndexedDB réel (quotas, transactions interrompues, éviction, plusieurs onglets) et les durées sur téléphone ne sont pas mesurés.
4. **Publication de la V2 sous `/kotonoha/v2/`** (extension du manifeste de publication, D-14) : non autorisée, non faite. Sans elle, il n'y a pas de V2 réelle vers laquelle migrer.
5. **T-PWA-03 avec une vraie V2** (cohabitation des service workers V1 et V2) : non réalisé.
6. **AR-08-1 (suppression physique d'un contenu du corpus, 08 §19.6) et AR-08-3 (identité des cartes, lignées, réimport, 08 §19.4)** : références à faire accepter. Le réimport tardif d'un export V1 différent est refusé sans accord (`reimport-tardif-sans-accord`) ; l'accord n'est pas conçu.
7. **Correctif V1 d'AR-08-2 (b)** « en place » et **décision de portée de K-D1** : prérequis de PH-5, non vérifiés ici.
8. **Catalogue réel (PH-3).** Cibles de rattachement, facettes par défaut et niveaux sont synthétiques ou provisoires ; un rattachement réel peut produire des non-rattachés que ce rapport ne prévoit pas.
9. **Revue d'intégrité avant et après la migration réelle, revue de sécurité indépendante, T-A11Y-04, T-PWA-01 et T-PWA-02** : prévues par 10 §3.6, non faites.
10. **Effacement par la V1 pendant la transition** (08 RD-12) : non simulé.

## 5. Lot PH-5 « contrôles » (20/11/2026) : compatibilité, intégrité, panne, indicateurs

Toujours **aucune migration réelle** : jeux synthétiques, magasin en mémoire, accord A2 non accordé. Ce lot ajoute :

- `v2/src/core/migration-v1-controle.js` : **contrôle de compatibilité préalable** (`controleCompatibilite` : compatible / réserves / refus, avec constats ; refus pour illisible, non reconnu, version future, trop gros, trop profond) et **bilan d'intégrité avant/après** (`bilanIntegrite` : aucun identifiant V1 perdu, aucun nid ni GUID Anki perdu ou inventé, inventaire sans doublon, comptes attendus = inventoriés, aucun identifiant bloqué produit, manifeste des 1 890 intact, empreinte de l'archive).
- `migrerV1` appelle le contrôle avant toute lecture utile, le bilan avant écriture (échec : rien n'est écrit, code `integrite-avant`) et après écriture (échec : erreur portant la sauvegarde préalable). Nouveau `migrerSecurise` : en cas de panne après la sauvegarde préalable, **retour arrière automatique** vers une base neuve de test (testé avec pannes injectées sur `addAliases` et `setMeta`, état partiel constaté puis état de départ rendu exactement). Paramètre optionnel `bloques`.
- Refus d'écrire hors base de test : inchangé (déjà en place), test étendu (`kotonoha2-local`, `kotonoha2-u-…`, `kotonoha-core-media`, nom vide ou absent refusés avant lecture).
- Jeux ajoutés (`v2/tests/lib/v1-synthetique-ph5.mjs`) : sauvegarde partielle, BOM, clés spéciales, éléments mal formés, 25 identifiants bloqués présents dans cinq sections, **11 041 identifiants Anki** (9 041 nid + 2 000 GUID de kanji), fichier tronqué, `srs` en tableau, imbrication de 5 000 niveaux. Total de l'outil : **32 jeux, 0 en échec** (contrôles : 20 à 23 par export accepté).
- Idempotence : deux migrations donnent le même état complet (journal, objets, alias, file, vue) et la remigration après retour arrière redonne le même état.

Résultats bruts (sortie de l'outil, durées indicatives) : `guid-anki-11041` 12 421 opérations, 11 041 alias, 11 051/11 051 identifiants retrouvés, 20 à 22 contrôles OK, écriture 1 954 ms ; `identifiants-bloques` : 25 identifiants posés, tous détectés, aucun produit (10 clés bloquées inventoriées « non rattaché », 17 cartes converties) ; `cles-speciales` 14 non rattachés, 0 perte ; `tres-grosse-base` toujours 149 035 opérations, 0 identifiant perdu, 21 à 32 s à blanc.

### Défauts trouvés et corrigés (livrable « défauts corrigés »)

- **D-1** : un fichier précédé d'un BOM (U+FEFF, fréquent après un enregistrement sous Windows) était refusé comme illisible. Corrigé : BOM toléré à la lecture (avertissement `bom-ignore`), archive conservée octet pour octet marque comprise. Test avec mutant (le correctif retiré fait échouer 3 tests).
- **D-2** : une clé V1 nommée `toString`, `constructor` ou `hasOwnProperty` (table `srs` ou `units`) faisait **lever une exception** (`valeur non sérialisable : function`) dans la conversion ; `__proto__` était perdue en silence. Corrigé (tables à prototype nul dans `renommer`). Test avec mutant (2 tests échouent sans correctif).
- **D-3** : une structure imbriquée à l'excès provoquait un débordement de pile signalé comme `conversion` ; désormais refus explicite `trop-profond` (plafond 64 niveaux, provisoire) avant conversion, et `RangeError` rattrapée.
- **D-4** : le premier bilan d'intégrité était quadratique (tableaux `includes`) : plus de 10 min sur la très grosse base. Corrigé par des ensembles ; la base passe en 32 s.

### Relevé des indicateurs (livrable « relevé des indicateurs »)

Script reproductible : `node v2/tools/indicateurs/releve-synthetique.mjs [--json f] [--md f]` (6 profils de journaux V2 synthétiques + sauvegarde corrompue ; chaque relevé calculé deux fois, empreinte identique). Période du 01/11 au 30/11/2026, fuseau Europe/Paris. Sortie non retouchée :

Période déclarée : du 2026-11-01 au 2026-11-30 (fuseau Europe/Paris). Journaux **synthétiques** ; aucun envoi, aucune télémétrie.

| Profil | Opérations | dont importées | Mesurantes | Dans la période | Calculables | Partiels | Non calculables | Reproductible | SHA-256 du relevé |
|---|---:|---:|---:|---:|---|---|---|---|---|
| `vide` | 0 | 0 | 0 | 0 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `a46633b3f24bdeca…` |
| `usage-regulier` | 530 | 0 | 530 | 410 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `abcf0c534e60d38c…` |
| `usage-irregulier` | 70 | 0 | 70 | 70 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `ba828ee9c0d7b626…` |
| `horloge-incertaine` | 24 | 0 | 0 | 0 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `391ac4e1c8e85f1b…` |
| `apres-migration` | 202 | 202 | 0 | 0 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `36e8a8acbe914358…` |
| `migration-puis-usage` | 307 | 217 | 90 | 90 | IND-03 | IND-01, IND-02, IND-05, IND-06, IND-07, IND-09 | IND-04, IND-08, IND-10, IND-11, IND-12, IND-13 | oui | `813d50624bd7a31d…` |

Sauvegarde corrompue : refusée (altere) comme attendu.

Valeurs des indicateurs calculés ou partiels :

| Profil | IND-01 | IND-02 | IND-03 | IND-05 | IND-06 | IND-07 | IND-09 |
|---|---|---|---|---|---|---|---|
| `vide` | 0 facettes M4+ | 0 rép. (n/a) | 0 rép. (n/a) | n/a (0 fac.) | 0 rép. (n/a) | 0 jours actifs / 0 planifiés | 0 min, 0 j actifs |
| `usage-regulier` | 0 facettes M4+ | 10 rép. (60,0 %) | 40 rép. (97,5 %) | n/a (0 fac.) | 10 rép. (60,0 %) | 28 jours actifs / 0 planifiés | 450 min, 30 j actifs |
| `usage-irregulier` | 0 facettes M4+ | 0 rép. (n/a) | 0 rép. (n/a) | n/a (0 fac.) | 0 rép. (n/a) | 8 jours actifs / 0 planifiés | 60 min, 10 j actifs |
| `horloge-incertaine` | 0 facettes M4+ | 0 rép. (n/a) | 0 rép. (n/a) | n/a (0 fac.) | 0 rép. (n/a) | 0 jours actifs / 0 planifiés | 0 min, 0 j actifs |
| `apres-migration` | 0 facettes M4+ | 0 rép. (n/a) | 0 rép. (n/a) | n/a (0 fac.) | 0 rép. (n/a) | 0 jours actifs / 0 planifiés | 0 min, 0 j actifs |
| `migration-puis-usage` | 0 facettes M4+ | 0 rép. (n/a) | 0 rép. (n/a) | n/a (0 fac.) | 0 rép. (n/a) | 10 jours actifs / 0 planifiés | 100 min, 10 j actifs |


Vérifications : tous-reproductibles OK ; importation-non-mesurante OK ; apres-migration-aucune-mesure OK ; horloge-incertaine-exclue OK ; sauvegarde-corrompue-refusee OK ; treize-indicateurs-partout OK ; non-calculables-stables OK.

Lecture : seul IND-03 est « calculable » ; 6 indicateurs sont partiels ; **6 sont non calculables** (IND-04, 08, 10, 11, 12, 13), avec la raison dans le relevé. Une migration ne produit aucune mesure (0 mesurante après import) et les opérations à horloge incertaine sont exclues. Ces valeurs proviennent de journaux fabriqués : elles montrent ce que l'outil calcule, **jamais** l'usage réel (IND-07 : 0 jour planifié car aucun plan n'est écrit dans ces journaux).

### Seuils provisoires (décisions techniques de ce lot)

Taille maximale 64 Mio (le plus gros jeu éprouvé : 11,5 Mio) et profondeur maximale 64 (un export V1 réel en a moins de 6) : `SEUILS` dans `migration-v1-controle.js`. À réviser sur un export réel.

### Tests et limites

Avant ce lot : 673 tests, 672 réussis, 1 ignoré. Après : **700 tests, 699 réussis, 0 échec, 1 ignoré** (+17 `migration-v1-ph5.test.mjs`, +1 `indicateurs-synthetiques.test.mjs`, +9 jeux de l’outil, exécutés aussi par migration-v1-a-blanc.test.mjs ; la très grosse base reste hors tests). Les 11 041 GUID Anki et les 1 890 identifiants bloqués sont lus, jamais modifiés (`donnees/identifiants-bloques-1890.tsv`, `catalogue-v1/` et `tools/data-baseline.json` non touchés). Les limites de la section 4 restent entières : **aucune migration réelle, accord A2 non accordé**, pas d'IndexedDB réel ni d'appareil réel, catalogue réel absent ; le critère d'acceptation de PH-5 n'est pas atteint.

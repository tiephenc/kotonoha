# Relevé des corrections de fiches — 30/11/2026

Branche `m2/integ23`. Rien n’est commité.

Ce relevé couvre les corrections faites après la relecture linguistique d’un échantillon de fiches natives (`src/core/fiches`).

**Mécanisme.** Les corrections passent par la surcouche `v2/donnees/corrections/CORRECTIONS.json`, en ajout seul : C-0108 à C-0111, à la suite de C-0107. Elle est appliquée par `appliquerCorrections` (`src/core/catalogue.js`) après la vérification des empreintes. Aucun fichier du corpus (`donnees/catalogue-*/*.json`) n’est modifié, pas plus que `tools/data-baseline.json` ni les données Anki.

**Autorisation** (30/11/2026, citée dans chaque correction) :

> « J'autorise la correction des erreurs linguistiques et structurelles réellement confirmées dans les fiches. Pour chaque correction : Vérifie la source originale et le contexte. Corrige le sens, les lectures, les exemples et les rattachements concernés. Fais vérifier les corrections par le contrôle linguistique. Produis un relevé des fiches modifiées avant/après. Ne lance pas de réécriture massive du corpus et ne modifie pas les données Anki personnelles. »

**Vérification.**
- Pour chaque point, j’ai vérifié le texte d’origine dans le catalogue extrait et dans la V1 (`index.html`, recherche ciblée). Le texte est identique aux deux endroits.
- J’ai relu le contexte : la leçon, la grammaire de rattachement et les exemples voisins.
- Le contrôle linguistique a été fait par l’agent `kotonoha-linguiste` (contrôle IA, valeur `autocontrole-ia` : aucune validation humaine). Ses sources sont KANJIDIC et JMdict, de mémoire, sans consultation en ligne.
- Les éléments corrigés deviennent « adapté ». Ils sont à recontrôler par un lot AC.

## 1. Corrections appliquées

Les fiches de chaque correction sont listées sous son tableau. Ce sont exactement les 15 fiches dont le recto ou le verso change entre C-0107 et C-0111, calculées par `chargerFiches`. Le test `tests/unit/corrections-20261130.test.mjs` le vérifie.

### C-0108 · `v1:kanji:149#3` · champ `sens` (kanji 抱, leçon 149)

| | |
|---|---|
| Avant | embrasser, porter |
| Après | serrer dans ses bras, porter dans les bras |
| Justification | Aujourd’hui, « embrasser » se comprend « donner un baiser ». C’est un faux ami pour 抱く (étreindre) et 抱える (porter dans les bras). Sur la fiche K-ECR, l’élève doit écrire le kanji à partir de ce sens. |
| Linguiste | **Validé.** KANJIDIC donne « embrace, hug, hold in arms ». Le linguiste préfère « porter dans les bras » à « porter » seul, trop proche de 持つ. Remarque non retenue : le sens « nourrir (un espoir) » (抱負) n’est pas couvert ; il est secondaire à ce stade. |

Fiches concernées (5) :
- `fiche:K-SEN:v1:kanji:149#3`
- `fiche:K-ECR:v1:kanji:149#3`
- `fiche:K-LCT:v1:kanji:149#3@0`
- `fiche:K-REC:v1:kanji:149#3@0`
- `fiche:K-LCT:v1:kanji:149#3@1`

### C-0109 · `v1:vocab:166#4` · champ `sens` (身につく みにつく, leçon 166)

| | |
|---|---|
| Avant | s'acquérir |
| Après | être acquis, être assimilé (savoir, compétence) |
| Justification | Comme glose isolée, sans sujet, « s’acquérir » est peu idiomatique. Sur la fiche V-FOR, il se confond avec 身につける (acquérir). La traduction de la phrase de la leçon (« Une langue étrangère ne s’acquiert pas en un mois ») est idiomatique et reste inchangée. |
| Linguiste | **Validé avec modification.** J’avais proposé « être acquis (savoir, compétence) ». Le linguiste ajoute « être assimilé », parce que « être acquis » seul est ambigu (« c’est acquis »). JMdict : « to become one’s own, to be learned, to be acquired ». La glose ne contient aucun « ; », donc la fiche de contexte est conservée. |

Fiches concernées (4) :
- `fiche:V-SEN:v1:vocab:166#4`
- `fiche:V-LEC:v1:vocab:166#4`
- `fiche:V-FOR:v1:vocab:166#4`
- `fiche:ctx:V-SEN:v1:vocab:166#4@v1:exemple:g166-3#0`

### C-0110 · `v1:exemple:g87-4#2` · champ `fr` (exemple de 〜以上(は), leçon 87)

| | |
|---|---|
| Phrase | 試験{しけん}を受{う}ける以上{いじょう}は、合格{ごうかく}したい。 |
| Avant | Tant qu'à passer l'examen, je veux le réussir. |
| Après | Du moment que je passe l’examen, je veux le réussir. |
| Justification | « Tant qu’à » rend どうせ〜なら, qui exprime la résignation. Or la grammaire affiche « du moment que, puisque » et explique qu’« un fait accompli engage une obligation ou une volonté ». La nouvelle formulation suit l’exemple voisin g87-4#0 (« Du moment qu’on a accepté… »). |
| Linguiste | **Validé.** La phrase japonaise est naturelle. Variante facultative non retenue : « Du moment que je me présente à l’examen ». |

Fiches concernées (3) :
- `fiche:G-COMP:v1:grammaire:g87-4`
- `fiche:G-PROD:v1:grammaire:g87-4`
- `fiche:ctx:G-COMP:v1:grammaire:g87-4@v1:exemple:g87-4#2`

### C-0111 · `v1:exemple:g145-1#2` · champ `fr` (exemple de 〜ばかりに, leçon 145)

| | |
|---|---|
| Phrase | 会{あ}いたいばかりに、三時間{さんじかん}もかけて来{き}た。 |
| Avant | Il est venu en mettant trois heures, juste pour me voir. |
| Après | Rien que parce que j’avais envie de te voir, j’ai mis trois heures entières à venir. |
| Justification | « En mettant trois heures » est un calque de 三時間もかけて, et も (insistance sur la durée) n’est pas rendu. « Juste pour » ne rend pas ばかりに, dont le sens affiché est « rien que parce que ». |
| Linguiste | **Validé avec modification.** J’avais proposé « Rien que parce qu’il voulait me voir, il a mis trois heures à venir ». Le linguiste corrige le sujet : 会いたい exprime le désir du locuteur, donc « je » ; « il … me voir » était incohérent. « Entières » rend も. Réserve : ばかりに appelle d’ordinaire un résultat fâcheux, absent ici. L’exemple reste recevable pour le cas « たい ＋ ばかりに » que l’explication décrit. |

Fiches concernées (3) :
- `fiche:G-COMP:v1:grammaire:g145-1`
- `fiche:G-PROD:v1:grammaire:g145-1`
- `fiche:ctx:G-COMP:v1:grammaire:g145-1@v1:exemple:g145-1#2`

## 2. Points confirmés mais non corrigés : la surcouche ne peut pas les exprimer

**Limite commune aux points 6, 9 et au point voisin 擁.** `tableCorrections` (`src/core/corrections.js`, ligne 20) refuse tout localisateur qui ne commence pas par `v1:`. Les éléments des suppléments N5 et N1 (`v2:…`, origine « produit ») ne sont donc pas corrigeables.

Pour les corriger, il faudrait une décision de conception, que je n’ai pas prise : je n’ai pas inventé de contournement. Elle porte sur trois points :
1. admettre `v2:` dans `tableCorrections` ;
2. décider de l’origine affichée d’un élément « produit » corrigé, aujourd’hui forcée à « adapté » par `corrigerElement` ;
3. compléter le test d’inventaire.

`appliquerCorrections` parcourt déjà les leçons des suppléments : le reste fonctionnerait sans autre changement.

**Point 6 · `v2:grammaire:n5g2-2` · champ `explication`**
- Diagnostic : confirmé (linguiste d’accord).
- Avant : « この, その, あの, どの ne s’emploient jamais seuls : ils sont toujours suivis d’un nom. On dit この本 (ce livre-ci), mais pas この seul. Pour demander le prix : いくらですか. »
- Problème : 「あの…」 et 「その…」 d’hésitation sont des interjections, donc des mots distincts.
- Texte proposé par le linguiste : « この, その, あの, どの sont toujours suivis d’un nom : on dit この本{ほん} (ce livre), jamais この seul. Pour un objet seul, on emploie これ, それ, あれ, どれ. (「あの…」 d’hésitation, « euh… », est un autre mot.) »
- Fiches qui seraient touchées :
  - `fiche:G-COMP:v2:grammaire:n5g2-2`
  - `fiche:G-PROD:v2:grammaire:n5g2-2` (son verso affiche l’explication et une restriction qui en est extraite)

**Point 9 · `v2:kanji:234#5` · kanji 緩 · champ `kun`**
- Diagnostic : confirmé. La liste des kun se limite à « ゆる-い », alors que les mots associés citent 緩{ゆる}やか.
- Kun du Jōyō 2010 (KANJIDIC) : ゆる-い, ゆる-やか, ゆる-む, ゆる-める.
- Texte attendu : `ゆる-い・ゆる-やか・ゆる-む・ゆる-める`
- Fiches qui seraient touchées :
  - `fiche:K-SEN:v2:kanji:234#5`
  - `fiche:K-ECR:v2:kanji:234#5`

**Point voisin, hors échantillon · `v2:kanji:223#5` · kanji 擁 · champ `sens`**
- Avant : « embrasser, défendre ». C’est le même faux ami qu’au point C-0108.
- Texte proposé par le linguiste : « étreindre, protéger, défendre ». Il évite aussi de doubler le sens de 抱 sur la fiche K-ECR.

**Point 7 · rattachement de `v1:exemple:g31-2#2`**
- Phrase : 駅{えき}で知{し}らない人{ひと}に道{みち}を聞{き}かれた。 (« Un inconnu m'a demandé son chemin à la gare. »)
- Diagnostic : confirmé. La phrase est rangée sous g31-2, « Le passif « de possession » », dont le sens et l’explication supposent une partie du corps ou un objet du sujet. Or 道 n’appartient pas au sujet.
- Analyse retenue par le linguiste : c’est un passif direct, celui d’un verbe à deux compléments (人が私に道を聞く → 私は人に道を聞かれる, avec 道 gardé comme objet). Le rattachement correct est donc g31-1, « Le passif direct ».
- Le terme « passif indirect » du relecteur se trouve dans certains manuels (« indirect à objet conservé ») ; le classement « possession » est faux dans tous les cas.
- La traduction est juste. Seule l’apostrophe serait à rendre courbe.
- Pourquoi la surcouche ne suffit pas : elle remplace un texte à un chemin donné. Elle ne déplace pas un exemple d’une grammaire à une autre, car l’appartenance vient de `exemple.grammaire` dans `v1-exemples.json`, regroupé par `leconsDe`.
- Il faudrait une nouvelle opération de surcouche, par exemple `{ id, loc: 'v1:exemple:g31-2#2', rattacher: 'g31-1', autorisation }`, appliquée dans `appliquerCorrections` (retrait de `g31-2.exemples`, ajout à `g31-1.exemples`). Il faudrait aussi décider de la conséquence sur les identifiants de fiche : `fiche:ctx:G-COMP:v1:grammaire:g31-2@v1:exemple:g31-2#2` deviendrait `…g31-1@…`, et le sujet de consolidation changerait.
- Je ne l’ai pas faite. Remplacer la phrase par un vrai passif de possession serait une réécriture de contenu, pas un rattachement.
- Fiches concernées :
  - `fiche:ctx:G-COMP:v1:grammaire:g31-2@v1:exemple:g31-2#2`
  - `fiche:G-COMP:v1:grammaire:g31-2`
  - `fiche:G-PROD:v1:grammaire:g31-2`
  - `fiche:G-COMP:v1:grammaire:g31-1`
  - `fiche:G-PROD:v1:grammaire:g31-1`

## 3. Points non confirmés : aucune correction

**Point 5 · `v1:grammaire:g4-2`, explication, « Pièges : 「きれい」 et 「有名」 sont des adjectifs en な, malgré leur forme. »**
- Non confirmé, linguiste d’accord.
- En kana, ゆうめい se termine par い, comme きれい. C’est un piège classique des listes N5 (きれい, きらい, ゆうめい, ていねい), et le furigana affiche ゆうめい.
- Nuance du linguiste : ce い est la voyelle longue de 名.

**Point 8 · champs « Construction » dits corrompus**
- Non confirmé, linguiste d’accord.
- `v1:grammaire:g103-1`, « adj. い-くあるべき » : notation du corpus, « adj. い → く ＋ あるべき », qui donne 高くあるべき, forme exacte. C’est la même notation que « adj. い-くても » ou « adj. い-くて ».
- `v1:grammaire:g85-1`, `g85-2`, `g145-1` et `g147-1`, « adj. な な・である » : adjectif en な ＋ な ou である. Les formes 便利な一方, 便利である一方, 便利なばかりに et 便利であることから sont exactes.
- Cette notation est présente dans une vingtaine de grammaires V1 (« N の / adj. な な ＋ はずだ », etc.). Elle est cryptique mais cohérente. La changer dans quelques fiches créerait une incohérence ; la changer partout serait une réécriture massive, que l’autorisation exclut.
- Suggestion du linguiste, pour plus tard et hors de ce lot : clarifier cette notation partout.
- `v2:grammaire:n5g2-2`, « この 本は いくらですか。 » : le supplément N5 met une phrase modèle dans le champ forme de toutes ses grammaires (n5g1-1 « わたしは 学生です。 », etc.). C’est une convention, pas une corruption. Ce champ ne serait de toute façon pas corrigeable (`v2:`).

## 4. Point 10 · apostrophes

Je n’ai fait aucun remplacement massif. Les quatre textes modifiés (C-0108 à C-0111) emploient l’apostrophe courbe ’, comme C-0106 et C-0107.

Le reste est signalé, non corrigé. Sur les 8 149 éléments contrôlables du catalogue (V1 et suppléments, surcouche C-0001 à C-0107 appliquée) :
- 2 086 éléments V1 contiennent l’apostrophe droite `'` ;
- 249 contiennent l’apostrophe courbe : 247 éléments `v2:` et 2 éléments V1 corrigés ;
- aucun élément ne mélange les deux.

Le mélange se voit donc seulement entre éléments d’une même fiche. Par exemple, la fiche G-COMP de g87-4 montre maintenant l’exemple #2 en ’ et les exemples #0 et #1 en `'`. Une harmonisation demanderait une décision explicite, car elle toucherait plus de 2 000 éléments.

## 5. Défaut de branchement corrigé

`chargerFiches` (`src/core/fiches/fiches.js`) appelait `chargerCatalogue` puis `construireFiches` sans jamais appliquer la surcouche. Les fiches produites par cette voie portaient donc le texte d’origine, non corrigé.

La voie de l’interface n’était pas touchée : `construireFiches(ctx.cat)`, dans `ui/app/espaces/fiches/donnees.js`, reçoit le catalogue de `chargerCatalogueServi`, qui est déjà corrigé.

Correction :
- `chargerFiches` exige désormais l’option `corrections`, c’est-à-dire la surcouche, et l’applique par `appliquerCorrections` ;
- un appel sans cette option échoue ;
- `corrections: null` demande explicitement le texte d’origine. `tests/unit/fiches-corpus.test.mjs`, qui compare les fiches au corpus brut, le passe maintenant explicitement.

## 6. Tests

- Nouveau fichier `tests/unit/corrections-20261130.test.mjs`. Pour chaque correction, il vérifie :
  - que l’avant est différent de l’après ;
  - le texte du catalogue brut et celui du catalogue corrigé ;
  - le marquage « adapté » ;
  - chaque fiche concernée, avec la surcouche et sans elle ;
  - qu’exactement 15 fiches changent et qu’aucune n’est créée ni supprimée ;
  - le branchement : surcouche exigée, résultat identique à `construireFiches` sur le catalogue corrigé, échec si le texte « avant » ne correspond pas.
- Mise à jour de l’inventaire dans `tests/unit/corrections.test.mjs` : C-0001 à C-0111, dates du 19, du 20 et du 30/11, 84 éléments visés.
- `node --test tests/unit/*.test.mjs` (dans v2) : 1 049 tests, 1 046 réussis, 0 échec, 3 ignorés. Les trois ignorés le sont parce que `KOTONOHA_APKG_COPIES` n’est pas défini ; ils étaient déjà ignorés avant ce lot.
- `npm run check` (racine du worktree) : code de sortie 0, données intactes.

## 7. Complément du 01/12/2026 : surcouche étendue, C-0112 à C-0115

Le coordinateur a décidé d’étendre la surcouche pour traiter les points de la section 2. L’autorisation est la même (30/11/2026) : elle couvre « le sens, les lectures, les exemples et les rattachements concernés ». Les formulations sont celles du linguiste, déjà consulté (section 2) ; il n’y a pas eu de nouvelle consultation. Les points de la section 2 sont donc maintenant corrigés.

### Conception retenue

`src/core/corrections.js` et `appliquerCorrections` de `src/core/catalogue.js` :

- **Localisateurs `v2:` admis.** La surcouche accepte maintenant `v1:` et `v2:` ; tout autre préfixe reste refusé.
  - Un élément V1 corrigé devient « adapté », ce qui veut dire « adapté de la V1 ».
  - Un élément `v2:` corrigé garde l’origine « produit » et porte la liste `corrections`.
  - L’interface ne lit pas le champ d’origine d’un élément. Elle affiche la validation à partir de `corrections.de(loc)` : « à recontrôler après correction · corrigé (C-0112) » (`etiquetteValidation`, `vue-lecon.js`). Cet affichage reste vrai pour l’apprenant.
  - Sur un catalogue chargé sans les suppléments (V1 seule), les corrections `v2:` sont ignorées, car elles ne le concernent pas. Dès que les suppléments sont chargés, elles sont vérifiées, orphelines comprises.
- **Rattachement.** La forme est `{ id, loc: <exemple>, rattacher: { avant: <id de grammaire>, apres: <id de grammaire> }, justification, source, autorisation }`, sans `chemin`, `avant` ni `apres`. Dans le corpus, le champ de rattachement est `grammaire` de `v1-exemples.json`. Dans le catalogue construit, l’exemple est imbriqué dans `grammaire[].exemples` de sa leçon.
  - L’application place l’exemple à la fin des exemples de la grammaire cible, dans la même leçon. Son texte, son localisateur, son fondement et sa phrase à ordonner ne changent pas.
  - L’exemple porte la correction ; comme il vient de la V1, il devient « adapté ».
  - Refus dans quatre cas : la grammaire actuelle n’est pas `avant` ; `apres` n’est pas dans la leçon ; la cible n’est pas un exemple ; un texte est mêlé au rattachement, ou `avant` = `apres`.

### Corrections appliquées

| Id | Loc · champ | Avant | Après | Fiches concernées |
|---|---|---|---|---|
| C-0112 | `v2:grammaire:n5g2-2` · explication | この, その, あの, どの ne s’emploient jamais seuls : ils sont toujours suivis d’un nom. On dit この本 (ce livre-ci), mais pas この seul. Pour demander le prix : いくらですか. | この, その, あの, どの sont toujours suivis d’un nom : on dit この本{ほん} (ce livre), jamais この seul. Pour un objet seul, on emploie これ, それ, あれ, どれ. (「あの…」 d’hésitation, « euh… », est un autre mot.) | `fiche:G-COMP:v2:grammaire:n5g2-2`, `fiche:G-PROD:v2:grammaire:n5g2-2` |
| C-0113 | `v2:kanji:234#5` · kun (緩) | ゆる-い | ゆる-い・ゆる-やか・ゆる-む・ゆる-める | `fiche:K-SEN:v2:kanji:234#5`, `fiche:K-ECR:v2:kanji:234#5` |
| C-0114 | `v2:kanji:223#5` · sens (擁) | embrasser, défendre | étreindre, protéger, défendre | `fiche:K-SEN:v2:kanji:223#5`, `fiche:K-ECR:…`, `fiche:K-LCT:…@0`, `fiche:K-REC:…@0`, `fiche:K-LCT:…@1` |
| C-0115 | `v1:exemple:g31-2#2` · rattachement | sous g31-2 « Le passif « de possession » » | sous g31-1 « Le passif direct » (4ᵉ exemple) | voir ci-dessous |

Verdicts du linguiste (section 2) :
- C-0112 : diagnostic confirmé ; sa formulation est reprise telle quelle, avec la phrase sur いくらですか retirée.
- C-0113 : confirmé, d’après le Jōyō 2010 et KANJIDIC.
- C-0114 : sa proposition est reprise.
- C-0115 : il retient l’analyse en passif direct ; le rattachement correct est g31-1.

Fiches concernées par C-0115 :
- `fiche:ctx:G-COMP:v1:grammaire:g31-2@v1:exemple:g31-2#2` disparaît.
- `fiche:ctx:G-COMP:v1:grammaire:g31-1@v1:exemple:g31-2#2` apparaît. C’est la même phrase ; son motif est maintenant « Le passif direct ».
- Sont modifiées : `fiche:G-COMP:v1:grammaire:g31-1`, `fiche:G-PROD:v1:grammaire:g31-1` (un exemple de plus), `fiche:G-COMP:v1:grammaire:g31-2` et `fiche:G-PROD:v1:grammaire:g31-2` (un exemple de moins).

Entre C-0111 et C-0115, 15 fiches changent : 13 sont modifiées, 1 disparaît, 1 apparaît. Aucune autre fiche ne change.

Les espaces insécables avant « : » et à l’intérieur de « » sont conservés. Les apostrophes sont courbes, comme dans le reste du supplément N5.

### Effet sur la progression de C-0115

Une réponse sur une fiche s’écrit comme une opération `answer` sur le **sujet** de la fiche (`ecrire('answer', c.sujet, …)`, `espaces/fiches/seance.js`). Elle ne s’écrit jamais sur l’identifiant de la fiche. La gestion (`card.*` : suspendre, enfouir, oublier, drapeau) et la consolidation sont aussi rangées par sujet.

L’ancienne fiche de contexte avait pour sujet `kf:v1:grammaire:g31-2#G-COMP`. Les réponses déjà données sur cette fiche restent donc dans le journal, sur ce sujet :
- elles comptent toujours pour la facette G-COMP de g31-2, que l’apprenant continue de réviser par ses autres fiches ;
- rien n’est perdu ;
- rien n’est transféré à g31-1.

La nouvelle fiche de contexte appartient au sujet `kf:v1:grammaire:g31-1#G-COMP` et suit la planification de g31-1. Les exercices « ordonner » sont rangés par le localisateur de la phrase, pas par la grammaire, et ne changent pas.

Le test `C-0115 : aucune progression perdue` (`tests/unit/corrections-v2-rattachement.test.mjs`) le prouve :
- on donne une réponse sur l’ancienne fiche et une sur une fiche de g31-1 ;
- avec ou sans C-0115, l’historique et l’état de planification des deux sujets sont identiques ;
- le nombre total de réponses comptées est le même, soit 2 ;
- l’ancienne fiche n’est plus dans le groupe g31-2 ; la nouvelle est dans le groupe g31-1.

### Défaut voisin signalé, non corrigé

L’atelier d’écriture (`src/ui/app/espaces/atelier/modeles.js` et `logique.js`, `modeleDuPoint`) lit directement les fichiers bruts `catalogue-v1/v1-grammaire.json` et `v1-exemples.json`. Ses « modèles » d’exemples ne passent donc par aucune correction : ni C-0001 à C-0115, ni le rattachement de C-0115. Je ne l’ai pas corrigé : c’est une vue de `src/ui/app`, modifiée en parallèle par un autre agent.

### Tests du complément

- Nouveau `tests/unit/corrections-v2-rattachement.test.mjs`, 8 tests :
  - texte des éléments `v2:`, origine « produit » conservée, fiches modifiées ;
  - leçon 31 : l’exemple est sous g31-1, texte et phrase à ordonner inchangés ;
  - identifiant et sujet de la fiche de contexte ;
  - progression ;
  - refus des rattachements invalides ;
  - localisateurs `v2:` ignorés sur la V1 seule, vérifiés avec les suppléments.
- `tests/unit/corrections.test.mjs` : inventaire C-0001 à C-0115, 88 éléments visés. Le test sur la V1 seule applique les corrections `v1:` : 85 éléments marqués, dont l’exemple rattaché.
- `tests/unit/corrections-20261130.test.mjs` : la comparaison des 15 fiches de C-0108 à C-0111 porte maintenant sur la surcouche arrêtée à C-0111.
- `tests/e2e/app-lecon.spec.mjs` : nouveau test.
  - Leçon 31 : l’exemple est affiché sous « Le passif direct » (4 exemples, mention « corrigé (C-0115) ») et n’est plus sous « de possession » (2 exemples).
  - Leçon 212 : l’explication est corrigée, avec la mention « corrigé (C-0112) ».
- `node --test tests/unit/*.test.mjs` : 1 057 tests, 1 054 réussis, 0 échec, 3 ignorés (`KOTONOHA_APKG_COPIES` non défini).
- `npm run check` : code de sortie 0, données intactes.
- e2e `app-lecon` sur Chromium, port 8812 : 10 réussis sur 10.

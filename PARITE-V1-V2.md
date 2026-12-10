# KOTONOHA : matrice de parité fonctionnelle V1 → V2

Liste de contrôle d'acceptation. Établie le 29/11/2026 par lecture seule de la V1 (`kotonoha/` : `index.html`, `app/*.js`, documents racine) et de la V2 (`kotonoha-wt-integ23/v2/`). Aucun fichier de code n'a été modifié.

## 0. Lecture de la matrice

**État de la V2 constaté** : la coquille (`src/ui/app/coquille.js`, `onglets.js`, `routeur.js`) et les vues suivantes existent : accueil, parcours N5 à N1, leçon, révisions, carnet d'erreurs, fiches Anki, positionnement, examen d'entraînement par niveau (`#/examen/<niveau>`), kana (liste, leçon, écriture), Focus, Pause, Réglages, Compte, Effacement définitif, migration V1 à blanc. **Les 17 espaces chargés à la demande de `src/ui/app/espaces/registre.js` sont tous des modules d'attente de 5 lignes** (« Cet espace est en cours d'installation ») : défi, vocab, kanji, lire, ecoute, atelier, examens, progres, maitrise, calendrier, carnet, profil, voyage, kamon, culture, detente, jeux. Lorsque cette matrice écrit « stub », elle désigne ce module d'attente. La V2 n'a ni manifeste PWA ni `sw.js` dans le dépôt : `tools/publication.mjs` les génère (`src/app/hors-ligne-config.js` : `HORS_LIGNE_ACTIF = false` en développement).

**Colonnes** :
- **V1** : emplacement (`index.html:ligne` = fonction ; `app/x.js:ligne`).
- **V2** : équivalent existant (chemin relatif à `v2/`), ou `stub` (module d'attente présent, rien d'implémenté), ou `absent`. « partiel » = une partie seulement.
- **Agent** : A = vocab/kanji ; B = lire/atelier ; C = écoute/défi/examens ; D = profil ; E = voyage ; F = détente ; G = données/synchro ; H = design/accueil.
- **P** : P1 indispensable ; P2 utile ; P3 accessoire ou à abandonner (justification dans la ligne).

**Décisions de conception qui conditionnent la parité** (`docs/conception/` de la V1 : `11-REGISTRE-DECISIONS.md`, `01-SPECIFICATIONS-FONCTIONNELLES.md` F-M11) : XP sans plafond, série de jours, jokers et badges de la V1 sont à « fusionner » ou abandonner (D-31, D-80, PR-07 : aucune série punitive, récompense liée à une preuve de maîtrise) ; les kamon deviennent le sceau d'une preuve de maîtrise (D-80) ; kitsune à usages limités (D-81) ; espaces non scolaires conservés sans récompense d'activité (D-34, provisoire). Les lignes concernées sont marquées P3 avec cette justification ; le propriétaire du produit doit confirmer.

---

## 1. Aujourd'hui

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| AJ-01 | Accueil « affiche » : salutation en kana selon l'heure (おはよう / こんにちは / こんばんは), titre KOTONOHA, renard | `index.html:10224` viewTodayAffiche | `src/ui/app/vue-parcours.js` (accueil, titre noren 言の葉 KOTONOHA, l. 32) ; salutation et renard absents | H | P1 |
| AJ-02 | Mission du jour en 3 étapes (Réviser, Avancer, Défi), état fait/en cours, durée estimée par étape, bascule « Retour à l'accueil » | `index.html:10009` missionSteps ; `10226-10262` | partiel : séance du jour (révisions puis leçon suivante) `src/core/seance.js`, `src/ui/app/vue-parcours.js` ; pas d'étape Défi | H | P1 |
| AJ-03 | Message du renard contextuel (« N cartes vous attendent », « Prochaine étape : unité n », mission accomplie) et bouton d'action principal | `index.html:10232-10240` | partiel : bloc « reprise » `vue-parcours.js:53` ; pas de message contextuel | H | P2 |
| AJ-04 | Reprise de séance : dernière activité d'apprentissage mémorisée (`S.x.last`) avec titre et « il y a n min » | `app/shell.js:remember` (l. ~75), `K.ago` ; `app/home.js:132` resumeLink | partiel : leçon suivante (`vue-parcours.js:53`) ; mémoire de la dernière vue d'étude `ctx.retourEtude` (`vue-pause.js`) ; pas de « dernière activité » générale | H | P1 |
| AJ-05 | Séance de 4 h réglable (2 à 6 h) en 3 étapes avec emblèmes, durées estimées, avancement réel | `app/home.js:71-128` sess, chainFrom, plan, stepsState | partiel : séance quotidienne 10 à 60 min, part des révisions, jours de repos (`core/seance.js`, réglages `vue-reglages.js`) ; format différent (voulu) | H | P2 |
| AJ-06 | Pauses de 10 min toutes les 50 min et frise totalisant la séance | `app/home.js:98` timeline | partiel : Focus 50/10 réglables (`ui/focus.js`) ; pas de frise | H | P3 (la frise est un décor ; le Focus couvre l'usage) |
| AJ-07 | Fiche de chiffres : série, XP du jour / objectif, rang, J-n avant le JLPT, cartes à revoir, unités validées / 210 | `index.html:10239-10248` | absent (volontaire pour série, XP, rang) ; progression et cartes dues : `vue-parcours.js`, `vue-revision.js` | H | P2 (compte à rebours JLPT : voir PF-09) |
| AJ-08 | Blason du niveau (kamon généré) | `index.html:10211` kamon(), `10243` | absent | H | P3 (décoratif) |
| AJ-09 | Recommandations « Pour vous » (3 au plus, d'après erreurs, cartes dues, rythme) | `index.html:10508` recos, `10522` recoCards ; accueil `10257` | absent (F-A04) ; la séance du jour en tient lieu en partie | H | P2 |
| AJ-10 | « Où j'en suis » : barres N4/N3/N2 (unités validées / total) | `index.html:10235` lvRows | partiel : barres du parcours `vue-parcours.js` (barre, N5 à N1) | H | P1 |
| AJ-11 | « Mes jours d'étude » : carte de chaleur des 17 dernières semaines | `index.html:10004` heat | absent (voir PF-05 Calendrier) | D | P2 |
| AJ-12 | Kamon X / 24 sur l'accueil et lien vers la collection | `index.html:10258` | absent | E | P3 (voir VY-13) |
| AJ-13 | Journal de la semaine (états terminée, en cours, repos, reportée, libre, non réalisée ; navigation par semaine) | `app/home.js:31-70` week, wire | absent (calendrier = stub) | D | P2 |
| AJ-14 | Jardin parallaxe, ciel jour/nuit de l'ouverture (`.xopen`, `.xgarden`) et parallaxe au défilement | `app/home.js:143,158` garden, hero ; `app/shell.js` (scroll) | absent | H | P3 (décor ; à reprendre seulement si la DA de la V2 le prévoit) |
| AJ-15 | Annonce discrète de la prochaine fête ou coutume sur l'accueil | `app/culture.js` (K.on aujourdhui) | absent | E | P3 |
| AJ-16 | Mission accomplie : +30 XP, toast, éclat (burst) | `index.html:10228` | absent (pas d'XP, voir PF-07) | H | P3 (récompense d'activité, contraire à D-31/PR-07) |
| AJ-17 | Jokers (gel de série) | `index.html:9954` useJokers, `S.g.jok`, `S.g.frz` | absent | D | P3 (série abandonnée) |
| AJ-18 | Carte « Bon retour » après 7 jours d'absence (aucun vocabulaire culpabilisant) | `app/temps.js:96` comebackCard | absent ; principe « arriéré jamais imposé » respecté dans `vue-revision.js` | D | P2 |
| AJ-19 | Défi du jour : test chrono court sur la compétence la plus faible du niveau (10 questions, 6 en lecture/écoute), questions sans réponse comptées fausses, +20 XP | `index.html:10017` viewDefi ; `9997` weakSkill ; `9774` countdown ; `9757` poolGroups | stub `src/ui/app/espaces/defi/vue.js` ; route `#/defi` déclarée | C | P1 |
| AJ-20 | Onboarding « Bienvenue » : session visée, niveau de départ, rythme (20/40/80 XP) ; redirigé tant que `S.prof.ok` absent | `index.html:11378` viewBienvenue, `11377` needWelcome | partiel : `vue-positionnement.js` (« Cette version commence au niveau N4 »), réglages de séance ; pas de choix de session JLPT | H | P1 |
| AJ-21 | Minuteur Focus : travail/pause réglables (50/10 par défaut), démarrer, pause/reprise, arrêt, phases work/wdone/brk/bdone | `index.html:11552-11680` ; `app/focus.js` | `src/ui/focus.js`, `src/core/focus.js`, `src/ui/app/vue-focus.js` (`#/focus`) | G/H | P1 (présent) |
| AJ-22 | Focus : bouton d'en-tête avec compte à rebours et pastille flottante (`#focpill`) visible hors du panneau | `index.html:11601,11652` focBtnHtml, focPill | absent : Focus est une vue (`#/focus`), pas de pastille flottante (à vérifier dans `coquille.js`) | H | P2 |
| AJ-23 | Focus : 9 ambiances sonores (pluie, orage, rivière, vagues, vent, oiseaux, nuit d'été, feu, café), mixage par ambiance, volume général, « garder l'ambiance pendant les pauses », jamais automatique | `index.html:11575-11595` AMB, ambStart ; `sons/*.mp3` | `src/ui/focus.js` AMBIANCES (mêmes 9 fichiers, `v2/sons/`) | F | P1 (présent) |
| AJ-24 | Focus : carillon de fin et notification du navigateur (désactivés par défaut) | `index.html:11571,11573` focChime, focNotify | `src/ui/carillon.js`, `ui/focus.js` (carillon, notification) | F | P1 (présent) |
| AJ-25 | Focus : lecteur Spotify (lien externe) et YouTube (`youtube-nocookie`, après clic « Charger ») | `index.html:11596-11598,11633-11641` spotLink, ytEmbed | absent ; CSP V2 `default-src 'self'` (`v2/index.html`) interdit l'iframe YouTube | F | P3 (CSP V2 ; le lien Spotify seul pourrait revenir sans iframe) |
| AJ-26 | Focus : journal des minutes travaillées par jour et statistiques sur Progrès | `index.html:11558,11679` focLog, focStats | absent (volontaire : « aucune série, aucun total », `core/focus.js` l. 4) ; temps actif : voir PF-06 | D | P3 |
| AJ-27 | Focus : lanternes de progression du jour, renard animé, transitions d'entrée/sortie, « Retour à la séance », accès à la détente | `app/focus.js` | partiel : « Masquer le temps » (`ui/pause-prefs.js`), `vue-pause.js` « Reprendre l'étude » | H | P2 |
| AJ-28 | Écran de pause du Focus (plein écran) avec micro-activités (sable, lucioles, ensō, gouttes d'encre) sans score ni son | `app/detente.js` (via Focus) | `src/ui/pause.js`, `ui/pause-jeux.js`, `core/pause-jeux.js`, `vue-pause.js` (`#/pause`) | F | P1 (présent) |

---

## 2. Apprendre

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| AP-01 | Parcours : liste des unités par module et niveau, état (consultée, en cours, validée), progression | `index.html:10103` viewParcours ; `9276` uState, `9277` unitPct | `src/ui/app/vue-parcours.js` (`#/parcours[/niveau]`), `core/parcours.js` ; N5 et N1 en plus | H | P1 (présent) |
| AP-02 | 210 unités (N4 1-55, N3 56-129, N2 130-210), 32 modules, bilans de module, examens (unités 54, 128, 209), diagnostics, pratiques lecture/écoute | `index.html:939` LEVELS, `9548` EXCFG, `9595` renderExam, `9651` renderDiag, `renderSpecial` | catalogue `donnees/catalogue-v1/` (210 unités + 3 bilans N5 et N1 en plus), `src/core/catalogue.js` ; bilans et unités spéciales : à vérifier dans `vue-lecon.js` | H | P1 |
| AP-03 | Leçon : sections Grammaire, Entraînement, Vocabulaire, Kanji, Lecture, Écoute, Test (onglets avec coche de réussite) | `index.html:9350` viewUnit, `9379` renderStd | `src/ui/app/vue-lecon.js` (`#/lecon/<n>`, sections de `core/parcours.js`) | H | P1 (présent) |
| AP-04 | Grammaire : motif, forme, sens, explication, exemples (japonais/français), « structures proches » (nuance), exercice « choisir la forme » | `index.html:9380-9386` | `vue-lecon.js` (`ordreChamps`), `vue-exercices.js` | H | P1 (présent, à valider en acceptation) |
| AP-05 | Entraînement : « Remettre dans l'ordre » (SORT, 1 884 exercices), production écrite, rappel actif avec modèle | `index.html:9438` renderTraining ; `const SORT` l. 9130 | `vue-exercices.js` (phrase à remettre dans l'ordre), `donnees/catalogue-v1/v1-ordonner.json` ; production et rappel actif : absent | H | P1 |
| AP-06 | Vocabulaire d'unité : tableau mot/lecture/sens + mini-entraînement 10 questions | `index.html:9393-9400` | `vue-lecon.js` (tableau), `core/lexique.js` (questions de rappel) | H | P1 |
| AP-07 | Kanji d'unité : fiche (sens, on, kun, mot), lien « Tracer », lecture des mots (quiz) | `index.html:9401-9410` | `vue-lecon.js`, `core/lexique.js` ; lien vers tracé kanji : absent (kanji = stub) | A | P1 |
| AP-08 | Lecture d'unité : texte avec mots cliquables, questions | `index.html:9411-9416` | `vue-lecon.js`, `ui/app/support.js`, `lecture-dico.js` (dictionnaire JMdict) | B | P1 (présent) |
| AP-09 | Écoute d'unité : synthèse vocale, transcription masquable, vitesse, « mode examen » (une écoute) | `index.html:9418-9432`, `10369` playLines | `ui/app/support.js` (lecture vocale, voix lente), `voix.js` ; mode examen : absent | C | P1 |
| AP-10 | Test de fin d'unité : 12 questions, chrono, seuil 70 %, meilleur score, tableau par compétence, « Nouveau tirage » | `index.html:9421-9436`, `9491` startChrono | partiel : séries `vue-exercices.js` ; test chrono avec seuil : à vérifier | C | P1 |
| AP-11 | Test de module (≈ 30 questions panachées, validation des unités ≥ 80 %, erreurs regroupées par unité) et synthèse du module | `index.html:9460` renderBilan | `vue-exercices.js` / `vue-lecon.js` (bilans 235-240) ; règle 80 % : à vérifier | C | P1 |
| AP-12 | Furigana : tous / selon mon niveau / aucun (survol) | `index.html:9245` applyFuri, `9355` | `vue-reglages.js` (interrupteur furigana, binaire) ; mode « selon mon niveau » absent | H | P2 |
| AP-13 | Plan de l'unité (minutes par section) | `index.html:9275` planOf, `9357` | absent | H | P3 |
| AP-14 | Prolonger la leçon : panneau vers écoute, écriture ciblée, conversation du niveau, lecture, carte de l'unité, tracé des kanji | `app/lecons.js` | absent (les espaces cibles sont des stubs) | H | P2 |
| AP-15 | Le chemin : carte nocturne en pixel art, une étape par module (32), voyageur, XP de parcours, historique, zoom/déplacement, brume, lucioles | `app/chemin.js` ; `KOTONOHA_CHEMIN.md` | absent (la rubrique n'existe pas dans `onglets.js`) | E/H | P3 (double usage avec Voyage ; XP de parcours abandonnés ; `parcours` + `voyage` couvrent le besoin) |
| AP-16 | Carte du parcours : vue d'ensemble par niveau/module, fil des prérequis, fiche d'unité (kanji partagés, contrastes), version texte | `app/carte.js:59,103` | absent | H | P2 |
| AP-17 | Kana : hiragana/katakana, groupes, reconnaissance, bilan, longueurs et petit っ (hors V1) | absent de la V1 | `vue-kana.js`, `donnees/niv0/`, `core/niv0-*.js` | A | P1 (présent, nouveauté V2) |
| AP-18 | Écriture des kana (tracé corrigé, KanjiVG) | absent de la V1 | `vue-kana-ecriture.js`, `zone-trace.js`, `core/kana-trace.js` | A | P1 (présent) |
| AP-19 | Écriture des kanji : zone de tracé SVG 109×109, modes Guidé / De mémoire, vérification ordre/sens/forme, « Regarder l'ordre », indice, recommencer, ensembles (unité, validées, N4, N3, N2, à reprendre), meilleur score `S.kw` | `index.html:10383-10460` viewEcrire, setupPad, judge, `const KVG` (2 189 kanji) | stub `espaces/kanji/vue.js` ; briques réutilisables : `zone-trace.js`, `core/kana-trace.js`, `donnees/catalogue-v1/v1-kvg.json` | A | P1 |
| AP-20 | Index et fiche kanji (par niveau, lectures, mots associés, sens) | `index.html:9141` knownKanji, `10402` renderKwSide, fiches d'unité | stub `kanji` | A | P1 |
| AP-21 | Vocabulaire Core/JMdict : hub, corpus 2K / 6K / fréquence JMdict (24 tranches nf01-nf24) / kanji Anki, étapes de 200 mots, statistiques, tableau de bord | `index.html:10800` vHub, `10837` vCorpus, `10855` vList, `11089` vStats | stub `espaces/vocab/vue.js` | A | P1 |
| AP-22 | Vocabulaire : 6 modes de séance (Apprendre, Réviser, Flashcards, QCM, Écoute, Sens → japonais, Saisie), 6 sens de carte (fr→jp, en→jp, jp→fr, jp→en, kanji→lecture, mélangé), sources (à réviser + nouveaux, nouveaux, déjà étudiés, difficiles, tout) | `index.html:10610-10618` CMODES, CDIR, CSRC ; `10725` startSession, `10948` vSession | stub `vocab` | A | P1 |
| AP-23 | Vocabulaire : réglages (nouveaux par jour 5/10/15/20/30/50, ordre Core ou optimisé, sens, écrire la réponse, lecture auto, romaji → kana) | `index.html:10815-10826` | stub `vocab` | A | P1 |
| AP-24 | Vocabulaire : session interrompue reprenable (« Reprendre / Clore ») | `index.html:10796` resumeBar, `S.core.cur` | stub `vocab` | A | P1 |
| AP-25 | Vocabulaire : navigation « Tous les mots » (filtre, page), fiche mot (sens, doublons, références croisées), constructeur de séance personnalisée | `index.html:10892` vBrowse, `10928` wordCard, `10870` builder | stub `vocab` | A | P2 |
| AP-26 | Vocabulaire : FSRS-4.5 (rétention 90 %, « maîtrisé » à 21 j), états importés d'Anki conservés, fatigue/oublis, boutons 1-4 avec aperçu d'intervalle | `index.html:10664-10704` fsrsNext, coreAnswer | `src/core/fsrs.js` (mêmes formules), `core/consolidation.js` ; interface : stub | A | P1 |
| AP-27 | Vocabulaire : médias (enregistrements, images) chargés depuis le paquet de l'utilisateur (IndexedDB `kotonoha-core-media`) | `index.html:11118-11160` midb, mediaCard | absent | A | P2 (n'existe que si le paquet Core est importé) |
| AP-28 | Import du paquet Core `.apkg` par l'utilisateur (sql.js, IndexedDB) | `index.html:11430-11550` loadSql, applyCore, coreImportCard | partiel : `src/infra/import/*`, `vue-anki.js` (import générique de paquets Anki) ; correspondance avec les notes « Core » : à vérifier | G | P2 |
| AP-29 | Lire : hub (157 textes du parcours classés N4/N3/N2, lus ou non), lecteur, mots cliquables | `app/lecture.js:49,90` | stub `espaces/lire/vue.js` ; briques : `lecture-dico.js`, `support.js` | B | P1 |
| AP-30 | Lectures personnelles : titre, source, date, adresse, texte collé, niveau estimé, vocabulaire et kanji repérés, questions-guides, résumé, notes, historique | `app/lecture.js:16-47` analyse, `K.local` (`kotonoha.plus.v1`) | stub ; stockage cible `src/app/documents.js` (docs typés hors journal) | B | P1 |
| AP-31 | Actualités : liens NHK NEWS WEB EASY, NHK NEWS WEB, MATCHA ; extrait collé traité en lecture « Actualité » ; aucune récupération réseau | `app/lecture.js` (renderHub) | stub | B | P2 |
| AP-32 | Dictionnaire contextuel : plus longue correspondance (vocabulaire des unités, paquets, Core, JMdict 8 188 mots), déflexion, segmentation ICU, popup (lecture, sens, source, catégorie, kanji, écoute, tracé, ajout aux révisions ou « Mes mots ») | `index.html:10276-10355` dic, deinflect, tokens, wordPop | partiel : `src/core/dictionnaire.js`, `ui/app/lecture-dico.js`, `donnees/dictionnaire/jmdict-commun.json` (JMdict commun, 2,1 Mo) ; déflexion, segmentation, ajout aux révisions : à vérifier | B | P1 |
| AP-33 | « Mes mots » : mots personnels ajoutés depuis une lecture, cartes `m:<mot>` | `index.html:10355` customCards ; `S.mots` | absent | A | P2 |
| AP-34 | Recherche globale Ctrl+K ou « / » : mot, lecture, sens, grammaire, unité (palette) | `index.html:10574-10587` openPal, palSearch | absent (F-A08 prévoit de la conserver) | H | P1 |
| AP-35 | Voix de synthèse : sélection de la meilleure voix japonaise, vitesse, liste | `index.html:10360-10375` bestVoices, utter ; `10463` renderVoiceSel | `ui/app/voix.js` (voix japonaise, « lente ») ; choix de voix : absent | C | P2 |
| AP-36 | Paquets Anki personnels (décks N5-N1 « Japonais : La grande épopée », ordre des cartes, sens fr→jp/jp→fr) | `index.html:10081` viewPaquets, `9911-9936` | `vue-anki.js`, `core/anki.js`, `infra/anki-store.js`, `infra/import/` (nid, GUID, versions) | G | P1 (présent) |

---

## 3. Pratiquer

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| PR-01 | Révisions unifiées SM-2 : cartes d'unités (vocabulaire, grammaire, kanji), paquets Anki, « Mes mots » ; mélange des à réviser et nouvelles | `index.html:10036` viewRevision, `9917-9945` dueCards, nextIv, grade | `vue-revision.js`, `core/revision.js`, `core/consolidation.js`, `core/fsrs.js` (FSRS par facettes, pas SM-2) | G/H | P1 (présent) |
| PR-02 | Carte recto/verso retournable, 4 boutons À revoir / Difficile / Bien / Facile avec intervalle prévu | `index.html:10044-10066` drawCard | `vue-revision.js` ; formes d'interaction différentes (séries de questions) : à valider | H | P1 |
| PR-03 | Raccourcis clavier de révision : Espace/Entrée = retourner, 1-4 = noter | `index.html:10074-10078` | absent (à vérifier dans `vue-revision.js`) | H | P1 |
| PR-04 | Nouvelles cartes par jour (unités 20, paquets Anki 15), réglables | `index.html:9926` newWaiting, `S.newMax`, `S.akNew` | partiel : « plafond de nouveautés » prévu (F-K06) ; réglage d'interface : à vérifier | G | P2 |
| PR-05 | Hésitation en révision : au-delà de 12 s (20 s grammaire) « Bien » devient « Difficile », « Facile » devient « Bien » ; désactivable | `index.html:9932` hesitated ; `app/temps.js` | `core/consolidation.js` (« temps rapides, 20 s », seuils provisoires) ; réglage utilisateur : absent | G | P2 |
| PR-06 | Combo, bilan de séance (cartes, % de réussite, XP, meilleur combo), tampon hanko 再/難/良/優 | `index.html:10036-10068` | absent (volontaire : pas d'XP ni de combo) ; bilan de fin de série : `vue-exercices.js` | H | P3 (récompenses d'activité) |
| PR-07 | « Rien à réviser » : prochaine révision, demain, cartes nouvelles en attente | `index.html:10046-10052` | `vue-revision.js` (message sans arriéré) | H | P1 (présent) |
| PR-08 | Cartes difficiles (oubliées ≥ 4 fois) : file dédiée `#revision-difficiles` | `index.html:10507` leeches | `core/consolidation.js` (seuil 4 oublis) ; vue dédiée : absent | G | P2 |
| PR-09 | Carnet d'erreurs : questions manquées à reprendre (200 max), clé d'erreur, retraitement immédiat, sortie après réussite, signalement | `index.html:9497` viewErrors, `9340-9344` errKey, logErr, clearErr | `vue-erreurs.js`, `core/suivi.js` | G | P1 (présent) |
| PR-10 | Signalement d'une question (liste exportée dans la sauvegarde, envoi par courriel) | `index.html:10553` dataCard (S.reports) | absent (F-O03) | G | P2 |
| PR-11 | S'entraîner : hub (défi, écrire kanji, labo d'écoute, cartes difficiles, carnet d'erreurs) | `index.html:10131` viewEntrainer | absent (navigation par rubriques de `onglets.js`) | H | P3 |
| PR-12 | Examens blancs : 3 parties chronométrées, deux formats (court ≈ 70 min, complet durées réelles), mode strict, furigana désactivés, une seule écoute, 12 essais conservés, courbe | `index.html:9595` renderExam, `9581` EXPARTS, `9729` examCard, `9724` spark | partiel : `vue-examen.js`, `core/examen-entrainement.js` (4 parties, une question à la fois, corrigé, « étude personnelle ») ; deux formats, mode strict, historique, courbe : absents ; rubrique `examens` = stub | C | P1 |
| PR-13 | Barème JLPT affiché (N4 : 120/60, seuil 90/180 ; N3 et N2 : 3 sections, 95/90, minimum 19) | `index.html:9548` EXCFG, `9600` | absent ; la V2 ne certifie aucun score (Q-12) | C | P2 (affichage informatif seulement) |
| PR-14 | Estimation du niveau (/180 par section, pondération récente demi-vie 30 j × 0,9, confiance, seuil officiel) | `index.html:9697` estimate, `9711` estCard | absent ; la V2 refuse un niveau certifié (`core/statut-niveau.js`) | C | P2 (reformuler en « orientation », non certifiée) |
| PR-15 | Test de positionnement / diagnostic (V1 : unités `diag`) | `index.html:9651` renderDiag | `vue-positionnement.js`, `core/positionnement*.js` (adaptatif, nouveauté V2) | C | P1 (présent) |
| PR-16 | Sprint chronométré par compétence | `index.html:9793` sprintCard, `9804` runSprint | absent | C | P2 |
| PR-17 | Séances ciblées sur les points faibles (compétence ou unités) | `index.html:9857-9893` weakSpots, targetCard, runTarget | absent | C | P2 |
| PR-18 | Analyse des erreurs par compétence et par type | `index.html:9831` analysisCard | absent | C | P2 |
| PR-19 | Laboratoire d'écoute : liste de dialogues par niveau, lecture ligne par ligne, boucle, shadowing (pause pour répéter), vitesse 0,6 à 1,3, voix, transcription masquable, compréhension, dictée à trous | `index.html:10465` viewLabo, `10369` playLines, `10497` dictee, `S.labo` | stub `espaces/ecoute/vue.js` ; `ui/app/voix.js`, `support.js` | C | P1 |
| PR-20 | Dialogues d'écoute avec locuteurs (男, 女, 男2, 女2) et voix grave/aiguë | `index.html:9423`, `speak` 11701 | `support.js` (hauteur par locuteur, `voix.js` pitch) | C | P1 (présent) |
| PR-21 | Atelier : hub (expression écrite, conversation guidée, conversation libre) | `app/atelier.js:76` renderHub | stub `espaces/atelier/vue.js` | B | P1 |
| PR-22 | Expression écrite : 12 sujets N4 à N2 (consigne, longueur, points visés reliés aux unités, aide), brouillon automatique, historique | `app/atelier-data.js:8-19`, `app/atelier.js:103` renderRedaction | stub ; stockage cible `src/app/documents.js` | B | P1 |
| PR-23 | Vérifications de forme du texte écrit : longueur, registre (です/ます vs だ), ponctuation, espaces, particule doublée, points visés, mots hors dictionnaire | `app/atelier.js:28-60` endings, checks | absent | B | P1 |
| PR-24 | Correction détaillée par un service externe : seulement dans un environnement d’hébergement particulier ; sinon consigne à copier + correction recollée et conservée | `app/atelier.js:9,61` correctionPrompt | absent | B | P3 (dépend de ce service, inexistant ailleurs ; garder la consigne copiable en P2) |
| PR-25 | Conversation guidée : 6 scénarios (restaurant, notes de cours, retard, médecin, entretien, débat), 4 tours, réponses proposées ou libres, statut ok/mid/no avec explication, bilan, lecture à voix haute, dictée vocale | `app/atelier-data.js:23-160`, `app/atelier.js:164` | stub | B | P1 |
| PR-26 | Conversation libre (consigne de jeu de rôle à copier ; service externe seulement dans cet environnement) | `app/atelier.js:238` renderLibre | absent | B | P3 (idem PR-24) |
| PR-27 | Dictée vocale : reconnaissance du navigateur, audio envoyé à Google pour Chrome (signalé) | `app/atelier.js` | absent | B | P3 (confidentialité ; reconnaissance vocale « à évaluer », F-J05) |
| PR-28 | Dictée à trous (QCM de mot manquant, appelée « dictée » par la V1) | `index.html:10497` dictee | absent | C | P2 |

---

## 4. Voyager

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| VY-01 | Voyage au Japon : itinéraire unique aéré (serpentin ordinateur / colonne téléphone), jour et nuit | `app/voyage.js:96-157` layout, render | stub `espaces/voyage/voyage.js` | E | P1 |
| VY-02 | 14 étapes Tokyo → Sapporo dans l'ordre, déblocage par points + étape précédente visitée | `app/voyage-data.js` (places, 14), `app/voyage.js:27` state | stub | E | P1 |
| VY-03 | 3 points d'intérêt réels par ville (arrêt mémorisé, « En savoir plus ») | `app/voyage.js:158` info | stub | E | P2 |
| VY-04 | Trajets animés (train, bateau, marche, route) | `app/voyage.js:94,103,192` legMode, seg, move | stub | E | P3 (animation d'ambiance) |
| VY-05 | Récit, souvenir et sources par étape | `app/voyage-data.js` (story, culture, souvenir, src) | stub ; texte à conserver tel quel | E | P1 |
| VY-06 | Points de voyage calculés sur l'activité réelle (maîtrise plus lourde), jamais perdus | `app/voyage.js:27-46` state, `S.x` | stub ; la V2 n'a pas de XP : recalculer sur la maîtrise (`core/suivi.js`, `consolidation.js`) | E | P1 |
| VY-07 | Contours et régions du Japon (coordonnées réelles, projection), 8 régions avec notices | `app/voyage-data.js:9-30` islands, regions | stub ; données à reprendre | E | P2 |
| VY-08 | Renard sur la carte du voyage (tête, déplacements) | `app/voyage.js:58` foxHead | absent | E | P3 |
| VY-09 | Carte du Japon 2D stylisée aux couleurs du site | `KOTONOHA_REFONTE.md` | stub | E | P2 |
| VY-10 | Culture : éphéméride à pages détachables (himekuri), jours fériés calculés selon la loi (lundis mobiles, reports, jour intercalé), équinoxes jusqu'en 2028, 8 coutumes sourcées, liste annuelle | `app/culture.js:20-86` holidays, customs, events, render | stub `espaces/voyage/culture.js` | E | P1 |
| VY-11 | Annonce d'un événement culturel proche sur l'accueil | `app/culture.js` | absent | E | P3 |
| VY-12 | Collection de kamon : 24 blasons (nom japonais, représentation, signification, contexte historique, récit, sources ; faits / traditions / interprétations distingués), apparition en sceau | `app/kamon-data.js` (24), `app/kamon.js:96,105`, `app/kamon-art.js`, `LICENCES-KAMON.md` | stub `espaces/voyage/kamon.js` | E | P1 |
| VY-13 | Kamon débloqués par jalons (premier pas, séries 3/7/30/100, révisions ×100/1000/5000, modules, examen, niveaux, paquets, vocabulaire) | `index.html:9969-9985` badgeList ; `app/kamon.js:21,41` ok, sync | stub ; D-80 : le kamon devient sceau d'une preuve de maîtrise (à redéfinir) | E | P2 (séries et compteurs d'activité : P3) |
| VY-14 | Migration des anciens badges vers les kamon (date d'origine conservée, `S.g.badges` intact) | `app/kamon.js:34-54` | absent ; à traiter dans la migration V1 (`core/migration-v1.js`, famille `badges`/`g` : à vérifier) | G | P1 (ne rien perdre) |
| VY-15 | Fiche d'un kamon (`#kamon-<id>`) | `app/kamon.js:105` renderFiche | stub (route `#/kamon/<id>` possible) | E | P2 |
| VY-16 | Carte du parcours (relations entre unités) classée dans Apprendre | voir AP-16 | absent | H | P2 |

---

## 5. Détente

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| DE-01 | Salle lofi : scène pixel art d'izakaya de campagne jour/nuit | `app/lofi.js:109,163` scene, render | stub `espaces/detente/lofi.js` | F | P1 |
| DE-02 | Séquenceur de 16 pas (composer sa musique), instruments synthétisés (touches, basse, kick, hits), pluie et vinyle facultatifs | `app/lofi.js:44-98` | stub | F | P1 |
| DE-03 | 3 sauvegardes de compositions (stockage local, inclus dans l'export) | `app/lofi.js:34-40` persist (`K.local 'lofi'`) | stub ; cible `src/app/documents.js` (compositions) | F | P2 |
| DE-04 | Jeux : hub de 8 expériences sans japonais, score ni chrono | `app/detente.js:47` renderHub, GAMES | stub `espaces/detente/jeux.js` | F | P1 |
| DE-05 | Étang aux koi | `app/jeux.js` (gameEtang) | absent | F | P2 |
| DE-06 | Jardin de sable (râteau 5 dents, pierres, lisser) | `app/detente.js:105` gameSable | partiel : sable de la pause `ui/pause-jeux.js` | F | P2 |
| DE-07 | Atelier musical (boucle de cloches pentatoniques + taiko) | `app/detente.js:190` gameCarillon, `jeux.js` | absent | F | P2 |
| DE-08 | Pinceau (encres, lavis, ensō, sceau, export PNG) | `app/jeux.js` | partiel : encre et ensō dans `ui/pause-jeux.js` ; export PNG absent | F | P2 |
| DE-09 | Ricochets | `app/jeux.js` | absent | F | P3 |
| DE-10 | Rizières (grilles 4×4 à 6×6 toujours solubles, « coup de pouce ») | `app/detente.js:218` gameRizieres | absent | F | P3 |
| DE-11 | Lucioles (lanterne qui attire) | `app/detente.js:277` gameLucioles | partiel : `ui/pause-jeux.js` | F | P2 |
| DE-12 | Souffle (cercle 4·4, 4·6, 5·5, carré) | `app/detente.js:324` gameSouffle | absent | F | P2 |
| DE-13 | Durée de pause choisie (30 s-1 min, 2-3, 4-6, 7-9), anneau indicatif non bloquant, mémorisée | `KOTONOHA_PAUSES_ET_MINIJEUX.md` §3 ; `app/detente.js` | partiel : `ui/pause.js` propose « Prolonger de N minutes » (`core/pause.js` PROLONGATION_MIN) ; durée initiale au choix : absente | F | P2 |
| DE-14 | Sortie à tout moment (Échap), « Retour à la séance », « Prolonger la pause », ressenti facultatif non mesuré | `app/detente.js:66,375` backTo ; sessionStorage `kotonoha.detente.from` | partiel : `ui/pause.js` (Échap ferme l'activité, « Reprendre l'étude ») ; ressenti : à vérifier | F | P1 |
| DE-15 | Aucun son automatique ; contexte audio au premier geste (vérifié par test) | `app/detente.js:22` audio ; `tests/detente.spec.js` | respecté dans `ui/focus.js`, `ui/pause-jeux.js` (sans son) | F | P1 (critère d'acceptation) |
| DE-16 | Aucune donnée pédagogique dans la détente ; renard endormi discret | `KOTONOHA_PAUSES_ET_MINIJEUX.md` §3 | cohérent (`core/pause.js` : aucune note ni historique) | F | P1 (critère d'acceptation) |
| DE-17 | Entrée « Détente » dans l'en-tête et passage aller-retour avec la séance | `app/detente.js:365` headerBtn | route `#/pause` et `#/detente` dans `onglets.js` | F | P2 |

---

## 6. Profil

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| PF-01 | Profil : réglages, compte, installation, données, paquets, soutien, liens | `index.html:10163` viewProfil | `vue-reglages.js` (`#/reglages`), `vue-compte.js` ; l'espace `profil` = stub | D | P1 |
| PF-02 | Ambiance jour/nuit : Auto (19 h-7 h) / Jour / Nuit ; lanterne dans l'en-tête avec transition de vue | `index.html:10161` applyTheme ; `app/shell.js` (themeOf, xlamp) | `ui/app/theme.js`, `theme-tot.js` (jour/nuit/auto selon l'appareil, pas l'heure) ; lanterne : absente | H | P1 |
| PF-03 | Furigana : tous / selon mon niveau / aucun | `index.html:10176` st-furi | `vue-reglages.js` (binaire) | H | P2 |
| PF-04 | Vitesse de l'écoute (lente / normale / examen) | `index.html:10178` st-rate | `voix.lente` (`support.js`) | C | P2 |
| PF-05 | Calendrier adaptatif : jours habituels, séance prévue/faite/en plus/non faite/reportée, repos, pauses, rythme jusqu'à l'examen, 8 états | `app/temps.js:44-165` plan, status, renderCal ; `LABEL` l. 74 | stub `profil/calendrier.js` ; réglages de séance (`core/seance.js`) | D | P1 |
| PF-06 | Temps actif : tranches de 5 s si page visible, écran d'apprentissage, action dans la minute ; présence comptée à part | `app/temps.js:18-43` tick, flush ; `S.x.t` | absent ; `core/indicateurs.js` (relevé local) : à vérifier | D | P2 |
| PF-07 | XP, niveaux et rangs (barre, XP par action : carte +1/+2, bonne réponse +2, étape +10, unité +40, module +100, examen +150, défi +20, mission +30) | `index.html:9950-9965` lvl, gainXP ; `app/chemin.js:21-41` | absent | D | P3 (D-31/F-M11 : monnaie unique liée à la maîtrise, à décider) |
| PF-08 | Série de jours et objectif quotidien (20/40/80/120 XP) | `index.html:9953` streak ; `10175` st-goal | absent | D | P3 (série abandonnée, PR-07) |
| PF-09 | Session JLPT visée (juillet/décembre, dates, « à confirmer ») et niveau de départ ; compte à rebours J-n | `index.html:11375,11396` examDate, profSettings ; `app/temps.js:75-100` paceCard | absent (F-A06 « objectifs et échéances ») | D | P2 |
| PF-10 | Progrès : niveau estimé, compétences, série, révisions et temps sur 30 jours, révisions prévues sur 14 jours, maîtrise par niveau, réussite par compétence | `index.html:10145` viewProgres ; `app/visu.js:12` card | stub `profil/progres.js` ; données : `core/suivi.js`, `core/indicateurs.js` | D | P1 |
| PF-11 | Maîtrise par unité : consultée, terminée, comprise (test ≥ 70 %), maîtrisée (80 % des cartes ≥ 21 j, sans oublis répétés) | `app/temps.js:188-222` unitMastery, renderMastery | stub `profil/maitrise.js` ; seuils proches : `core/consolidation.js` (1/7/21/60 j) | D | P1 |
| PF-12 | Carnet : notes libres datées, étiquettes, recherche, modification, suppression confirmée (1 000 max) | `app/carnet.js:10` | stub `profil/carnet.js` ; cible `src/app/documents.js` | D | P1 |
| PF-13 | Recommandations d'étude sur Progrès | `index.html:10508` | absent | D | P2 |
| PF-14 | Heatmap des 17 semaines | `index.html:10004` heat | absent | D | P2 |
| PF-15 | Collection de kamon dans Progrès | `index.html:10155` | voir VY-12 | E | P3 |
| PF-16 | Mascotte renard (`KX.fox`, 6 poses : accueil, étude, focus, repos, sommeil, célébration ; `prefers-reduced-motion`) | `app/fox.js:52` ; `index.html:10193` kitsune | absent ; D-81 : usages limités (à décider avec H) | H | P2 |
| PF-17 | Soutenir le projet (Ko-fi, lien) et mini-bloc dans Profil | `index.html:11175-11190` supportSection, supportMini ; `CONFIG.supportUrl` | absent | D | P2 |
| PF-18 | Réglages d'étude personnelle (niveaux estimés autorisés) | absent de la V1 | `vue-reglages.js` (`etude.personnel`, défaut vrai) | D | P1 (présent) |
| PF-19 | Section « Séance quotidienne » (durée, charge, repos) | absent de la V1 | `vue-reglages.js` | D | P1 (présent) |
| PF-20 | Mouvement réduit (en plus de `prefers-reduced-motion`) | `prefers-reduced-motion` dans les modules | `vue-reglages.js` (`mouvement.reduit`) | H | P1 (présent) |

---

## 7. Compte et données

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| CD-01 | Stockage local `kotonoha.progress.v1` (état `S` v6) + `kotonoha.plus.v1` (textes longs) | `index.html:9183-9202` lsGet, save, packDocs, shardOf | IndexedDB par compte (`src/infra/store-idb.js`, journal d'opérations, `core/ops.js`) | G | P1 (présent) |
| CD-02 | Compte Firebase (Auth + Firestore REST) ou Supabase en option ; synchronisation de la progression | `index.html:11220-11370` sb*, accountCard, wireAccount ; `firebase/firestore.rules`, `supabase/schema.sql` | `src/infra/auth.js`, `remote-firestore.js`, `sync.js`, `vue-compte.js` ; projet Firebase V2 distinct, « non vérifié » (`v2/firebase/firestore.rules`) ; Supabase : absent | G | P1 |
| CD-03 | Indicateur d'état de sauvegarde (`#sync`) | `index.html:9187` setSync | `ui/app/synchro.js` (états ET-20 à ET-27) | G | P1 (présent) |
| CD-04 | Export de la progression JSON (`kotonoha-sauvegarde-<jour>.json`, format 2, `plus` inclus) | `index.html:10552-10560` dataCard, wireData | `ui/app/sauvegarde.js` (journal + corpus Anki), `infra/backup.js` ; `FORMAT-SAUVEGARDE.md` | G | P1 (présent) |
| CD-05 | Import / restauration avec aperçu et confirmation (V1 : remplace tout) | `index.html:10563-10567` | `vue-reglages.js` (aperçu, restauration par union/partielle), `infra/backup.js`, copie préalable | G | P1 (présent, mieux que la V1) |
| CD-06 | Tout effacer (confirmation) | `index.html:10568` drst | `vue-effacement.js`, `infra/effacement*.js` (états E2 à E4, délais) ; suppression de compte `infra/suppression-compte.js` | G | P1 (présent) |
| CD-07 | Copie automatique avant ajout du Core (`kotonoha.sauvegarde.avant-core`) et téléchargement | `index.html:10553,10559` | `app/sauvegarde-auto.js` (points de restauration automatiques, rappel d'export) | G | P1 (présent) |
| CD-08 | Migration des données V1 (aperçu à blanc) | n.a. | `ui/app/migration-v1-apercu.js`, `core/migration-v1*.js`, `infra/migration-v1.js` (écriture réelle fermée par garde `base-reelle-refusee`), `MIGRATION-V1.md` | G | P1 (réalisation à terminer) |
| CD-09 | Gel de la migration : alias d'identifiants, archives brutes, retour arrière | n.a. | `core/alias.js`, `infra/migration-v1.js` | G | P1 |
| CD-10 | Synchronisation des petites données `S.x` (plan, cal, pauses, kamon, `last`, temps) avec le compte | `app/plus.js` (K.st, K.local, exportLocal/importLocal) | absent : à répartir entre journal (`pref`) et `documents.js` | G | P1 |
| CD-11 | Suppression des données distantes à la demande | `firebase/firestore.rules` | `infra/suppression-compte.js` | G | P1 (présent) |
| CD-12 | Fonctionnement sans compte | oui | oui (`kotonoha2-local`) | G | P1 (présent) |

---

## 8. Divers : à propos, légal, PWA, hors ligne, raccourcis, thèmes, accessibilité

| ID | Fonctionnalité | V1 | V2 | Agent | P |
|---|---|---|---|---|---|
| DV-01 | À propos : sens de 言の葉, parcours, nombres (unités, mots, kanji), développeur, contact | `index.html:10525` viewApropos (route `#apropos`) | absent | H | P1 |
| DV-02 | Crédits et licences affichés : JMdict/KANJIDIC CC BY-SA 4.0, KanjiVG CC BY-SA 3.0, polices OFL, fzstd MIT, sql.js MIT, ambiances CC BY / CC0 / domaine public, paquets Anki personnels | `index.html:10537-10547` ; `LICENCES-KAMON.md` | partiel : crédits des ambiances dans `ui/focus.js` ; JMdict `donnees/dictionnaire/LISEZMOI.md` ; aucun écran de crédits | H | P1 (obligation de licence) |
| DV-03 | Mentions légales et confidentialité (hébergeur GitHub Pages, etc.) | `index.html:11191` mentionsSection (route `#mentions`) ; `KOTONOHA_SECURITE.md` | absent | H | P1 |
| DV-04 | Soutenir (Ko-fi) | `index.html:11175` supportSection (route `#soutenir`) | absent | H | P2 |
| DV-05 | Export (route `#export`, redirigée vers profil) | `index.html:11715` viewExport | voir CD-04 | G | P3 |
| DV-06 | Installation PWA : bouton « Installer » (`beforeinstallprompt`), instructions iOS, état « application ouverte » | `index.html:11410-11428` installCard | absent | H | P1 |
| DV-07 | Service worker : cache hors ligne (coque + modules), `VERSION` à changer à chaque publication | `sw.js` | `tools/publication.mjs` génère `sw.js` ; `src/app/hors-ligne.js` (mise à jour jamais imposée pendant une activité) ; modèle `tools/sw-modele.js` | G | P1 (présent) |
| DV-08 | Manifeste (`manifest.webmanifest`), icônes 192/512/maskable | racine V1 | absent du dépôt V2 (généré à la publication ; icônes : à vérifier dans `tools/publication.mjs`) | H | P1 |
| DV-09 | Hors ligne : pages visitées disponibles ; sauvegarde en ligne reprend au retour | `KOTONOHA_FONCTIONNALITES.md` | `app/hors-ligne.js`, `infra/sync.js` | G | P1 (présent) |
| DV-10 | Raccourcis clavier : Ctrl/Cmd+K et « / » (palette), Échap (ferme popup, palette, détente), Espace/1-4 (révision), 1-4 (vocabulaire), flèches (carte du chemin, jeux) | `index.html:10074,10353,10586,10997,11106` ; `app/chemin.js:207` | partiel : Échap dans plusieurs composants ; reste absent | H | P1 (voir PR-03, AP-34) |
| DV-11 | Thème jour/nuit : jetons de couleurs, variantes d'ambiance | `app/theme.css`, `DESIGN.md` | `ui/jetons.css`, `ui/app/theme*.js` | H | P1 (présent) |
| DV-12 | Polices Shippori Mincho B1, Zen Kaku Gothic New (+ Anton, Dela Gothic One, Yuji Syuku en V1) | V1 `<link>` / OFL | `v2/polices/` (Shippori, Zen Kaku ; Anton, Dela Gothic, Yuji Syuku absentes) | H | P2 (selon la DA de la V2) |
| DV-13 | Accessibilité : clavier partout, focus visible, `prefers-reduced-motion`, version texte de la carte, axe-core sans violation | `KOTONOHA_TESTS.md`, `tests/pwa-a11y.spec.js` | `RAPPORT-A11Y-PERF-PH4.md`, `tests/` V2 | H | P1 |
| DV-14 | Toasts (messages brefs) | `index.html` toast() | `ui/app/coquille.js` (confirmer, notifier, echec) | H | P1 (présent) |
| DV-15 | Transitions de vue (View Transitions API) entre onglets | `app/shell.js:vt` | absent | H | P3 |
| DV-16 | Éclat de confettis (burst), flottement d'XP (`floatXP`) | `index.html:9962-9963` | absent | H | P3 (récompenses d'activité) |
| DV-17 | Navigation à six onglets avec sous-rubriques, grand kanji de l'onglet, anciennes adresses conservées | `app/shell.js:8-50` | `ui/app/onglets.js`, `routeur.js` (adresses `#/...`) ; redirection des anciennes adresses V1 (`#unite-12/grammaire`, `#vocab-session`, ...) : absente | H | P1 |
| DV-18 | Annonce de KOTONOHA 2 dans la V1 (bandeau) | `sw.js` VERSION `…-annonce-v2` ; commit 959178c | n.a. (côté V1) | H | P3 |

---

## 9. Données V1 réutilisables

Volumes tirés de `v2/donnees/catalogue-v1/RAPPORT-EXTRACTION.json` (extraction de `index.html`, empreinte source `8c4b7d26…743f2`, référence `tools/data-baseline.json` du 04/11/2026). Les fichiers sont déjà extraits dans `v2/donnees/catalogue-v1/` ; ne pas ré-extraire sans accord.

| Donnée V1 | Constante / emplacement V1 | Volume | Fichier V2 (déjà extrait) | Licence / statut |
|---|---|---|---|---|
| Unités du parcours | `UNITS` / `SYL` (`index.html`) | 210 unités, 32 modules | `v1-unites.json` (411 Ko) | Contenu original de KOTONOHA ; niveaux JLPT **estimés** (`estime-v1`, non certifiés) |
| Grammaire | `UNITS[n].grammar` | 628 points, 1 884 exemples | `v1-grammaire.json`, `v1-exemples.json` | idem |
| Vocabulaire d'unités | `UNITS[n].vocab` | 2 355 entrées | `v1-vocabulaire.json` | idem |
| Kanji d'unités | `UNITS[n].kanji` | 785 | `v1-kanji.json` | idem |
| Quiz, lectures, écoutes | `UNITS[n].gq/rq/lq…` | 942 quiz, 471 lecture, 314 écoute (bonne réponse toujours à l'index 0, à mélanger) | `v1-quiz.json`, `v1-lectures.json`, `v1-ecoutes.json` | idem ; contrôlés par `donnees/controles/` (AC0) |
| Exercices d'ordonnancement | `const SORT` (~200 Ko, l. 9130) | 1 884 | `v1-ordonner.json` | idem |
| Tables | — | — | `v1-tables.json` | idem |
| JMV (fréquence JMdict) | `window.JMV` (~1,7 Mo, l. ~9513) | 8 188 mots, 24 listes (nf01-nf24), 3 513 exclus car dans le Core | `v1-jmv.json` (2,9 Mo) | **CC BY-SA 4.0** (EDRDG, jamdict-data 1.5 / JMdict 2020) : mention obligatoire |
| KVG (KanjiVG) | `const KVG` (~1,6 Mo, l. ~9523) | 2 189 kanji | `v1-kvg.json` (1,6 Mo) | **CC BY-SA 3.0** (© Ulrich Apel) : mention obligatoire |
| Dictionnaire de lecture | extrait de JMV | JMdict commun, 3 premiers sens | `donnees/dictionnaire/jmdict-commun.json` (2,1 Mo, JMdict 2026-11-23, jmdict-simplified 3.6.2) | **CC BY-SA 4.0** ; sens anglais, non traduits |
| Paquets Anki | `ANKID` | **0** paquet dans la version publique (`publicBuild: true`) | `v1-ankid.json` (55 octets, vide) | Contenu personnel de l'utilisateur, jamais publié |
| Core 2k/6k (iKnow!) | `CORE` (`HASCORE` faux en public) | 0 note en public ; 2 000 + 6 000 mots chez l'utilisateur | n.a. | **Non redistribuable** ; seulement importé par l'utilisateur (`.apkg`) |
| Sons d'ambiance | `sons/*.mp3` (9) | 9 fichiers | `v2/sons/` (copiés) | CC BY (pluie, orage, vagues, vent : Freesound, éditions Porrumentzio), CC0 (rivière, oiseaux, vent), domaine public (nuit d'été, feu, café : SoundBible) : crédits repris dans `ui/focus.js` AMBIANCES |
| Kamon | `app/kamon-data.js`, `kamon-art.js` | 24 | à reprendre | Dessins Wikimedia Commons CC BY-SA 3.0/4.0 et domaine public : voir `LICENCES-KAMON.md` ; dessins schématiques |
| Voyage | `app/voyage-data.js` | 14 étapes, 8 régions, contours | à reprendre | Contenu original, faits sourcés (Wikipédia ja, etc.) ; « faits historiques non vérifiés » (F-M05) |
| Culture | `app/culture.js` | jours fériés calculés + 8 coutumes, équinoxes jusqu'en 2028 | à reprendre | Contenu original, sources citées |
| Atelier | `app/atelier-data.js` | 12 sujets, 6 scénarios (4 tours) | à reprendre | Relu par l'agent linguiste, pas validé humainement |
| Polices | `<link>` / OFL | Anton, Dela Gothic One, Shippori Mincho B1, Zen Kaku Gothic New, Yuji Syuku | `v2/polices/` (Shippori, Zen Kaku + OFL) | SIL OFL 1.1 : conserver `OFL-*.txt` |
| sql.js / fzstd | `vendor/sql-wasm.*`, fzstd dans `index.html` | — | `v2/vendor/` | MIT |
| Identifiants V1 de questions | `S.log`, `S.err`, clés `srs` | — | `v2/donnees/identifiants-bloques-1890.tsv` (176 Ko) | 1 890 identifiants réservés (voir §10) |

Autres emplacements utiles côté V2 : `donnees/catalogue-n5/n5.json` (12 leçons + bilans, produits pour la V2, niveau estimé), `donnees/catalogue-n1/n1.json` (idem), `donnees/niv0/` (kana, tracés, longueurs), `donnees/corrections/CORRECTIONS.json`, `donnees/controles/` (contrôles AC0 et lots).

---

## 10. Pièges (ce qu'une réintégration naïve casserait)

1. **Identifiants bloqués (1 890).** `v2/donnees/identifiants-bloques-1890.tsv` : le générateur d'identifiants (`newId`) ne doit pas les produire et l'ouverture est refusée si un identifiant ou un localisateur du catalogue les recoupe (`infra/catalogue-fetch.js`, `core/bloques.js`, `verifierCollisions`). Certains ne respectent pas la forme normale (`LEGACY-…-1課-…`) : le contrôle des bloqués précède celui de la forme. Toute banque d'items importée (`core/banque-items.js` `validerBanque`) exige cet ensemble (fail-closed).
2. **GUID, nid et identifiants Anki.** Les notes importées gardent `nid`, GUID, `cards.id`, `did`, `mid` (`core/anki.js`) ; la V1 indexe les cartes `@<nid>` et les notes Core par nid en chaîne (`S.core.c`). Ne jamais renuméroter, fusionner ni normaliser. Un import est une VERSION en lecture seule identifiée par SHA-256 de la collection. L'import n'écrit jamais dans le journal d'étude (base distincte `infra/anki-store.js`), après copie de sécurité vérifiée.
3. **Clés d'état V1 et renommages.** `migrate` renomme les unités 1→7, 2→8, 3→11, 4→13, 11→`n3-cause`, 23→`n2-concession`, puis `n3-cause`→63, `n2-concession`→137, dans `units` et dans les cartes `v<u>-<i>`, `g<u>-<i>`, `k…`. Une collision de clé après renommage est silencieuse en V1 ; la V2 l'inventorie (`collision-de-renommage`). Ne pas lire `S` brut sans passer par `core/migration-v1.js`.
4. **Format d'export V1.** `{app:'kotonoha', format:2, exported, state:S, plus}` (v ≥ 1, `units` et `srs` exigés). L'export ne contient pas `kotonoha.sauvegarde.*` ni l'IndexedDB `kotonoha-core-media` : les médias du Core sont perdus à la migration si l'utilisateur ne les ré-importe pas.
5. **Niveaux JLPT estimés, non certifiés (Q-12).** Tout le corpus V1 est « estime-v1 » ; la V2 interdit un examen noté ou une simulation fidèle avec des items estimés (`core/selection-evaluation.js`, plafond de 10 %). Les examens/Défi/Positionnement doivent passer par `selectionner` / `selectionnerExamen` et porter l'étiquette « Niveau estimé, non certifié ». Les scores V1 (« estimation /180 », « seuils atteints ») ne doivent pas revenir tels quels.
6. **Positions des bonnes réponses.** 1 727 questions de la V1 ont la bonne réponse à l'index 0 : mélanger côté domaine (`core/melange.js`), jamais à l'affichage seulement ; l'accès à la réponse par index est interdit.
7. **Licences à conserver.** JMV et jmdict-commun : CC BY-SA 4.0 ; KVG : CC BY-SA 3.0 ; kamon : Wikimedia (CC BY-SA 3.0/4.0, domaine public) ; ambiances : CC BY / CC0 / domaine public avec mention d'auteur ; polices : OFL. Un écran de crédits est requis (DV-02). Les contenus dérivés de JMdict restent sous CC BY-SA 4.0.
8. **Contenu non redistribuable.** Core 2k/6k (iKnow!) et paquets « La grande épopée » ne sont **pas** dans la version publique (`publicBuild: true`, `ANKID.decks = []`, `CORE.notes = []`). L'espace Vocabulaire de la V1 publique est vide sans import par l'utilisateur ; ne rien embarquer.
9. **Textes personnels hors journal.** Notes du carnet, lectures, rédactions, compositions lofi (V1 : `kotonoha.plus.v1`) doivent aller dans `src/app/documents.js` (objets salés, effaçables, états E2 à E4) et non dans le journal ; ils sont soumis à l'effacement définitif (INV-09 : jamais renvoyés après destruction).
10. **Préfixe de cache `kotonoha-`.** Le service worker de la V1 supprime tout cache `kotonoha-…` hors de sa version (`sw.js` activate). Les caches et bases de la V2 ne doivent jamais commencer par `kotonoha-` (le service worker V2 est généré par `tools/publication.mjs`) ; ne jamais ouvrir la base `kotonoha-core-media` ni les clés `kotonoha.*` de la V1.
11. **CSP stricte de la V2** (`v2/index.html` : `script-src 'self'; style-src 'self'; connect-src` Firebase uniquement). Interdits : styles en ligne, iframes YouTube/Spotify, scripts en ligne, `eval`. Les modules de la V1 (`app/*.js` en IIFE avec `innerHTML` et styles en ligne) ne se copient pas tels quels : réécriture par `h()` (`dom.js`) sans `innerHTML` sur donnée.
12. **Sécurité des imports.** XSS stocké par import de sauvegarde en V1 (corrigé) : les champs numériques de `S` doivent être normalisés (`normTypes`), les URL de lecture passées par `safeUrl` (pas de `javascript:`), les identifiants SQLite échappés.
13. **XP, série, jokers, badges.** L'état `S.g` (XP, `rv`, `days`, `jok`, `frz`, `badges`) doit être **conservé à la migration** (archive brute et alias) même si la V2 ne l'affiche pas : les kamon dépendent de `S.g.badges` pour leurs dates d'origine.
14. **Dépendance à un service externe.** Correction détaillée et conversation libre n'existent que dans un environnement d’hébergement particulier ; en V2 (site statique) elles se réduisent à une consigne à copier. Ne pas appeler un tel service sans test de présence.
15. **Dictée vocale.** L'API du navigateur envoie l'audio à Google sous Chrome (signalé en V1) ; reconnaissance vocale « à évaluer » (F-J05). Ne pas l'activer par défaut.
16. **Données sans autorité de contenu.** Ne rien modifier dans UNITS, SORT, JMV, KVG, vocabulaire (règle projet) ; corrections de contenu uniquement par surcouche en ajout seul (`donnees/corrections/CORRECTIONS.json`, `donnees/controles/`).
17. **Mélange de langues du sens.** JMdict affiche des sens anglais : les signaler comme tels, gloses françaises du catalogue prioritaires (F-G05) ; 書く, 見る sont sans définition en V1 publique (vocabulaire N5 vient du Core).
18. **Arriéré de révisions.** Aucun compteur de retard, aucun jour de retard affichés (CU-14) ; les échéances ne sont ni avancées ni pénalisées (`core/seance.js`). Ne pas reprendre le badge de cartes dues (`#dueBadge`) dans un format qui culpabilise.
19. **Détente.** Aucun score, série, historique, récompense ni son automatique ; aucune donnée pédagogique dans les mini-jeux (vérifié par `tests/detente.spec.js` en V1) ; ne pas conditionner l'accès à un jeu à une séance (D-34).
20. **Fuseau et dates.** `dayKey` en heure locale (V1) ; la V2 utilise `jourLocal` (`core/revision.js`) : ne pas mélanger UTC et local (jour d'examen, équinoxes, jours fériés).
21. **Éléments à vérifier avant l'acceptation** (non confirmés par lecture) : modes « selon mon niveau » des furigana ; raccourcis clavier de `vue-revision.js` ; pastille flottante du Focus dans `coquille.js` ; durée de pause choisie dans `ui/pause.js` ; icônes/manifest dans `tools/publication.mjs` ; règle 80 % des tests de module dans `vue-exercices.js` ; correspondance des notes Core dans l'import Anki V2.

---

## 11. Totaux

175 fonctionnalités recensées (lignes « présent » comprises : elles servent d'items d'acceptation).

| Espace | Total | P1 | P2 | P3 |
|---|---|---|---|---|
| 1. Aujourd'hui | 28 | 10 | 9 | 9 |
| 2. Apprendre | 36 | 25 | 9 | 2 |
| 3. Pratiquer | 28 | 13 | 10 | 5 |
| 4. Voyager | 16 | 7 | 6 | 3 |
| 5. Détente | 17 | 6 | 9 | 2 |
| 6. Profil | 20 | 9 | 8 | 3 |
| 7. Compte et données | 12 | 12 | 0 | 0 |
| 8. Divers | 18 | 12 | 2 | 4 |
| **Total** | **175** | **94** | **53** | **28** |

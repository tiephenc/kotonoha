---
name: KOTONOHA · 言の葉
description: Une vieille maison de campagne où l'on étudie le japonais, charpente de bois et de noren teint au kakishibu, lecture sur washi uni.
colors:
  washi-bg: "#ECE2CB"
  washi-sheet: "#F7F0E0"
  washi-sheet-2: "#E8DBC0"
  washi-sheet-3: "#D8C6A3"
  ink: "#22180F"
  ink-2: "#47372A"
  ink-3: "#66523D"
  garance: "#A3302A"
  garance-text: "#92271F"
  garance-ink: "#FBF3E4"
  kakishibu: "#5E331C"
  kakishibu-deep: "#4B2814"
  kaki-rim: "#7A4220"
  reserve: "#F4EAD6"
  indigo-ai: "#2A3E63"
  mousse: "#4F6B2F"
  mousse-text: "#3F5726"
  mousse-pale: "#DCE3C8"
  lanterne: "#E59A2E"
  ambre-warning: "#7E5409"
  bois-clair: "#B8895A"
  bois-moyen: "#7A5230"
  bois-sombre: "#5A3A20"
  plaque: "#D2B48A"
  plaque-bord: "#8A6440"
  pierre: "#D9CCB0"
  pierre-bord: "#A8977A"
  bg-nuit: "#15100C"
  sheet-nuit: "#201811"
  sheet-2-nuit: "#2A2018"
  ink-nuit: "#F2E5CB"
  ink-2-nuit: "#DCCBA9"
  ink-3-nuit: "#B9A684"
  garance-nuit: "#F0705F"
  garance-text-nuit: "#F28B78"
  garance-ink-nuit: "#1A0E0A"
  indigo-noren-nuit: "#1B2640"
  indigo-noren-deep-nuit: "#141C31"
  reserve-nuit: "#F3E2C0"
  garance-pan-nuit: "#7E2620"
  mousse-nuit: "#2F421D"
  mousse-text-nuit: "#B3CC8B"
  lanterne-nuit: "#F6B451"
  bois-clair-nuit: "#5C4128"
  bois-moyen-nuit: "#3A2817"
  bois-sombre-nuit: "#26190D"
  plaque-nuit: "#3A2817"
typography:
  tete-noren-kanji:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "clamp(64px, 10vw, 128px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  tete-noren-latin:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "clamp(12px, 1.2vw, 14px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.42em"
  headline:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "clamp(32px, 4.6vw, 54px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.01em"
  title:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "clamp(20px, 2.1vw, 25px)"
    fontWeight: 800
    lineHeight: 1.3
  subtitle:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.4
  daiji:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
  kanji-card:
    fontFamily: "Shippori Mincho B1, Hiragino Mincho ProN, Yu Mincho, serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: 1.1
  body:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.7
  body-ja:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.9
  meta:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.4
  nav:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
  label:
    fontFamily: "Zen Kaku Gothic New, Hiragino Sans, Yu Gothic, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  tissu: "2px"
  pli: "3px"
  sm: "4px"
  r: "6px"
  rond: "50%"
spacing:
  hair: "2px"
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "22px"
  xl: "26px"
  section: "44px"
  page: "72px"
  wrap: "1180px"
  reading-ja: "880px"
  measure-fr: "68ch"
components:
  button-primary:
    backgroundColor: "{colors.garance}"
    textColor: "{colors.garance-ink}"
    rounded: "{rounded.pli}"
    padding: "0 22px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pli}"
    padding: "0 22px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.washi-bg}"
  button-tool:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.rond}"
    size: "44px"
  plaque-niveau:
    backgroundColor: "{colors.plaque}"
    textColor: "{colors.ink}"
    typography: "{typography.subtitle}"
    rounded: "{rounded.tissu}"
    padding: "0 14px"
    height: "44px"
  poutre:
    backgroundColor: "{colors.kakishibu}"
    textColor: "{colors.reserve}"
    height: "64px"
  onglet-courant:
    backgroundColor: "{colors.garance}"
    textColor: "{colors.reserve}"
    typography: "{typography.nav}"
    rounded: "{rounded.pli}"
    height: "64px"
  tete-noren:
    backgroundColor: "{colors.kakishibu}"
    textColor: "{colors.reserve}"
    typography: "{typography.tete-noren-kanji}"
    rounded: "{rounded.pli}"
    padding: "44px 48px 104px"
  etape-numero:
    backgroundColor: "{colors.kakishibu}"
    textColor: "{colors.reserve}"
    typography: "{typography.daiji}"
    rounded: "{rounded.pli}"
    size: "46px"
  feuille-washi:
    backgroundColor: "{colors.washi-sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "26px 34px"
  note:
    backgroundColor: "{colors.washi-sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "10px 14px"
  champ:
    backgroundColor: "{colors.washi-sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "44px"
  pierre-lecon:
    backgroundColor: "{colors.pierre}"
    rounded: "{rounded.rond}"
    size: "26px"
  rainure-progression:
    backgroundColor: "{colors.washi-sheet-2}"
    rounded: "{rounded.rond}"
    height: "10px"
---

# Design System: KOTONOHA · 言の葉

Ce document décrit le système **tel que livré dans KOTONOHA 2.0** (`v2/index.html`). Il prolonge le monde de la V1, « Le noren teint au pochoir », sans le remplacer : la teinture, la réserve, le grain et la règle des deux heures restent. Ce qui change est dit dans la section « Différences V1 / V2 » en fin de fichier.

## Overview

**Creative North Star: "Le noren teint au pochoir, sous le toit d'une maison de campagne"**

On entre dans un kominka pour étudier. La charpente est de bois et de tissu teint : une poutre en kakishibu porte la marque et les onglets, un pan de noren pend sous la poutre à l'onglet courant, l'accueil est une enseigne de noren. La lecture, elle, se fait sur du washi uni, feuilles à bord net et à ombre basse. Le décor vit sur le bois et le tissu ; il n'y en a jamais sous un texte de lecture.

Le même lieu existe à deux heures. Le jour : washi fibreux, bois clair, kakishibu brun, mousse, garance pour l'action. La nuit (forcée par la lanterne de la marque, ou selon l'heure) : bois sombre à veines verticales, noren indigo, lanterne ambrée, garance éclaircie. Chaque jeton a sa valeur de nuit ; aucun composant ne code une seule ambiance.

La hiérarchie vient de la mincho (Shippori Mincho B1) pour les titres, les kanji et les chiffres de cérémonie, et du gothique (Zen Kaku Gothic New) pour le corps et l'interface. Pas d'icônes décoratives : les glyphes sont des kanji de texte, les formes sont dessinées en CSS ou en SVG. Mobile et ordinateur sont deux dispositions du même objet.

**Key Characteristics:**
- Poutre kakishibu (indigo la nuit) à bord inférieur en bois veiné, portant marque, onglets et état de synchronisation.
- Onglet courant = pan de noren garance qui se déroule sous la poutre (scaleY), coupé sous mouvement réduit.
- Accueil en « tête de noren » : 言の葉 monumental, KOTONOHA espacé, date, lisière de réserve, deux fentes, perche de bois.
- Feuilles de washi unies, sans barre ni filet décoratif sous le titre ; plaques de bois (nafuda) pour les niveaux ; pierres de gué (tobi-ishi) pour les leçons.
- Une seule lumière : la lanterne ambrée, réservée à ce qui est allumé (marque la nuit).
- Deux polices auto-hébergées seulement ; coins nets de 2 à 6 px.

## Colors

Une palette de teinturier et de charpentier : un kakishibu profond, un rouge garance pour agir, de la mousse pour ce qui est acquis, sur un washi chaud.

### Primary
- **Rouge garance** (garance ; garance-nuit) : action (bouton principal, case cochée, interrupteur, carte « Aujourd'hui »), pan de l'onglet courant (`--garance-pan`, #7E2620 la nuit : le pan change de teinture, il ne s'éclaircit pas), curseur de saisie. Le texte rouge (liens, erreurs) passe par `garance-text`.
- **Kakishibu** (kakishibu, kakishibu-deep ; la nuit **indigo noren**) : la teinture du lieu. Poutre d'en-tête, tête de noren, carrés numérotés des étapes, barre d'onglets mobile (kakishibu-deep). Valeurs de nuit : indigo-noren-nuit, indigo-noren-deep-nuit.

### Secondary
- **Vert mousse** (mousse, mousse-text, mousse-pale) : remplissage des rainures de progression (`--color-success`), mousse des pierres de gué, état « terminée ». Texte en mousse-text ; la nuit mousse-text-nuit.
- **Bois** (bois-clair, bois-moyen, bois-sombre ; nuit plus sombres) : dégradé de la poutre et de la perche, filet du pied de page (3 px bois-moyen), barre d'onglets mobile, barre de défilement.

### Tertiary
- **Lanterne** (lanterne, lanterne-nuit) : seule lumière. Corps de la lanterne de la marque la nuit (avec halo), glyphe kanji de l'onglet courant. Jamais en texte sur washi.
- **Indigo ai** (indigo-ai ; `--color-info`) : étiquettes, informations, trait n°2 des tracés. **Ambre foncé** (ambre-warning) : avertissements.

### Neutral
- **Washi** (washi-bg, washi-sheet, washi-sheet-2, washi-sheet-3) : fond de page (texture de fibres `--washi`, jour seulement), feuilles de lecture, fonds secondaires. La nuit : bois sombre (bg-nuit, sheet-nuit, sheet-2-nuit).
- **Encre de suie** (ink, ink-2, ink-3 ; nuit lin) : texte, texte secondaire, métadonnées. Filets : `rgba(34,24,15,.14)` (`--filet-encre`), `.16` et `.32` (`--color-border`, `--color-border-strong`) ; la nuit, lin à .12 à .28.
- **Réserve** (reserve, reserve-nuit, et sa variante à 78 %) : tout ce qui est écrit sur une teinture, jamais du blanc pur.
- **Plaque et pierre** (plaque, plaque-bord, pierre, pierre-bord) : bois de nafuda et pierres de gué, avec leurs bords.

### Named Rules
**La règle de la réserve.** Sur une teinture ou sur le bois, le texte est en `reserve` / `reserve-2`, jamais en blanc pur. La lanterne et son halo sont l'unique exception.

**La règle des deux heures.** Toute couleur se déclare deux fois, dans `:root` et dans `:root[data-theme="nuit"]` ; une teinte de pan change de teinture la nuit, elle ne s'éclaircit pas.

**La règle du texte rouge.** Le rouge en texte passe par `garance-text` ; `garance` reste pour les fonds d'action.

**La règle de ce qui est allumé.** Un halo ne marque que ce qui est allumé : la lanterne de la marque la nuit. Rien d'éteint ni de décoratif ne rayonne.

## Typography

**Titres, kanji, chiffres de cérémonie :** Shippori Mincho B1 (700 et 800), repli Hiragino Mincho ProN, Yu Mincho, serif
**Corps et interface :** Zen Kaku Gothic New (400 et 700), repli Hiragino Sans, Yu Gothic, system-ui
**Auto-hébergement :** ces deux familles seulement, en tranches Unicode WOFF2 (`v2/polices/polices.css`, licence OFL).

**Character :** une écriture de maison, mincho gravée pour ce qui nomme, gothique net pour ce qui se lit longtemps. La monumentalité vient de la taille et du poids 800, pas d'une police d'enseigne.

### Hierarchy
- **Tête de noren, kanji** (mincho 800, clamp(64px, 10vw, 128px), 0.95, -0.02em ; 58 à 84 px sur mobile) : 言の葉 sur la tête de noren, en réserve.
- **Tête de noren, latin** (gothique 700, clamp(12px, 1.2vw, 14px), 0.42em) : KOTONOHA espacé, partie du mot-marque. La marque d'en-tête a la même logique (mincho 800 21 px, latin 11.5 px à 0.3em).
- **Headline** (mincho 800, clamp(32px, 4.6vw, 54px), 1.1) : h1 de page, sans filet ni surtitre.
- **Title** (mincho 800, clamp(20px, 2.1vw, 25px), 1.3) : h2.
- **Subtitle** (mincho 700, 18 px, 1.4) : h3 ; titres d'étape en 19 px.
- **Daiji** (mincho 800, 26 px ; 22 px sur mobile) : 壱 弐 参 dans les carrés d'étape.
- **Body** (gothique 400, 16.5 px, 1.7) : texte courant, limité à 68ch ; chapeau 17.5 px.
- **Body ja** (gothique 400, 18 px, 1.9 ; 2.1 avec furigana) : exemples, lectures, dialogues ; mesure 38em.
- **Meta** (gothique 700, 13 px, 1.4, casse de phrase) : métadonnées, états, en-têtes de progression.
- **Onglets** (gothique 700, 14 px, 0.02em ; 10,5 px sous 720 px) précédés d'un kanji mincho 800 de 15 px (19 px sur mobile).
- **Label** (gothique 700, 11,5 px) : étiquettes non essentielles seulement ; l'étiquette porteuse d'information est à 13 px.

### Named Rules
**La règle des deux familles.** Aucune troisième police : mincho pour nommer, gothique pour lire. Les petits kanji (onglets, carrés d'étape, carte de kanji) sont en mincho 800.

**La règle du glyphe de texte.** Les glyphes d'interface sont des kanji posés en CSS (`content: attr(data-k) / ""`, texte alternatif vide) ; pas de police d'icônes.

## Layout

Colonne centrale de 1180 px (`--wrap`), rythme 2, 6, 10, 14, 22, 26, 44, 72 px. L'en-tête est une poutre de 64 px de haut (56 px sur mobile), son bord inférieur est une latte de bois de 8 px qui déborde de l'en-tête. L'accueil empile la tête de noren (perche débordant de 10 px, rembourrage bas de 104 px pour que les fentes partagent le tissu en trois pans), puis une grille 7fr / 5fr dès 960 px : « Aujourd'hui » à gauche, acquis et activités à droite. Le texte courant est borné à 68ch.

Le parcours passe à deux colonnes dès 1080 px : sentier des leçons (720 px) à gauche, bilan et examen à droite (le dernier collant). Les écrans d'étude (leçon, révision, réglages, examen, positionnement, erreurs, compte, Anki, kana) tiennent dans une colonne de lecture de 880 px. La liste des groupes de kana passe en deux colonnes dès 1080 px, avec lecture colonne par colonne.

Mobile (jusqu'à 720 px) : poutre compacte en haut ; les six onglets deviennent une barre de bois fixe en bas (6 colonnes égales, 58 px, kakishibu-deep, lisière de 3 px en bois-moyen), qui respecte les zones sûres (`viewport-fit=cover`, `env(safe-area-inset-*)`) ; le corps réserve 61 px + zone sûre ; la tête de noren occupe toute la largeur, sans arrondi. Sous 480 px, les pierres de gué passent en grille deux colonnes (26 px, texte). Cibles tactiles de 44 px, 24 px minimum (WCAG 2.5.8).

## Elevation & Depth

Hybride, avec des plans de matière : le bois et le tissu pendent avec des ombres longues, chaudes et sobres, le washi repose avec une ombre basse. Pas de flou de verre ; la profondeur vient de la superposition poutre, tissu, washi.

### Shadow Vocabulary
- **Washi** (`0 1px 0 rgba(34,24,15,.07), 0 12px 24px -16px rgba(60,35,15,.45)` ; nuit `0 1px 0 rgba(0,0,0,.25), 0 12px 24px -16px rgba(0,0,0,.7)`) : feuilles, cartes, panneaux.
- **Soulevé** (`0 2px 0 rgba(34,24,15,.07), 0 22px 36px -18px rgba(60,35,15,.55)`) : toasts, panneau de synchronisation.
- **Tissu** (`0 16px 26px -18px rgba(30,15,5,.8)` ; nuit `.9`) : tête de noren, pan de l'onglet courant, carrés d'étape.
- **Poutre** (`0 6px 10px -6px rgba(40,20,5,.7)`) : poutre d'en-tête, perche de la tête de noren, latte.
- **Ourlet** (`inset 0 -3px 0 rgba(0,0,0,.18)`) : bas du pan d'onglet.
- **Rainure** (`inset 0 1px 2px rgba(40,20,5,.35), 0 1px 0 rgba(255,255,255,.35)`) : creux des barres de progression, noir profond la nuit.
- **Halo de lanterne** (`drop-shadow(0 0 7px rgba(246,180,81,.75))`, pulsation 3,2 s) : la lanterne de la marque, la nuit seulement.

### Named Rules
**La règle de la matière.** Le bois et le tissu portent le grain et les veines (`--veine`, `--grain`) ; le washi de lecture est uni. Un grain ou une texture sous un texte de lecture est une faute.

## Shapes

Coins nets, matière taillée. Rayons : 2 px (plaques, pierres plates, étiquettes, bandes), 3 px (boutons, carrés d'étape, bas des pans, champs de tissu), 4 px (feuilles de washi, notes, champs, cases), 6 px (cartes héritées, tracés, panneaux flottants). Le cercle est réservé aux outils ronds (zone de 44 px, cercle de 38 px), pastilles de statut, cases radio et curseur d'interrupteur. Les pans pendent : haut droit, bas adouci (`0 0 3px 3px`). La perche est un cylindre (rayon 7 px sur 14 px de haut). La pierre de gué est un galet irrégulier (`46% 54% 50% 50% / 55% 48% 52% 45%`, 26 px) avec de la mousse en bas ; les niveaux sont des plaques rectangulaires de bois à bord 1 px et liseré intérieur clair. Les rainures de progression sont arrondies à 5 px (10 px de haut). Les marqueurs de liste sont des chevrons dessinés en bordure (rotation de 45°).

## Components

### Poutre et onglets
Latte de bois veiné sous une bande kakishibu (grain) de 64 px ; marque à gauche (lanterne SVG chōchin de 22 × 30 px : rouge garance le jour, ambre allumé avec halo la nuit ; 言の葉 mincho 800 21 px ; KOTONOHA 11,5 px à 0.3em), onglets au centre, état de synchronisation à droite. Onglet : texte gothique 700 14 px en réserve à 78 %, kanji de repère en mincho (`data-k`, opacité .55, 1 et lanterne quand courant). **Onglet courant** : pan de noren garance (`--garance-pan`, grain, ombre de tissu, ourlet) qui pend de 8 px sous le haut jusqu'à 16 px sous la poutre et se déroule en 0,5 s (`scaleY` .15 à 1, origine haut). Sous mouvement réduit (appareil ou réglage), le pan apparaît figé. Sous 720 px : barre fixe en bas sur kakishibu-deep, le pan couvre la case, glyphe de 19 px au-dessus du libellé.

### Tête de noren (accueil)
Bande kakishibu (grain), coin bas 3 px, perche de bois veinée au-dessus qui déborde. Contient 言の葉 (h1) et KOTONOHA espacé à gauche sur deux rangées, la date (gothique 700 14 px, majuscule initiale) et le chapeau (limité à 46ch, réserve à 78 %). En bas : lisière de réserve (feuilles de « kotonoha » en réserve, motif de 34 × 14 px, répétée), puis **deux fentes** (5 px de large, 88 px de haut, 80 sur mobile, à 33,33 % et 66,66 %) qui laissent voir le fond de page et séparent le tissu en trois pans. Les fentes sont décoratives (`aria-hidden`).

### Étapes « Aujourd'hui »
Feuille de washi à filet haut garance de 4 px ; liste ordonnée d'étapes séparées par des filets pointillés. Chaque étape est précédée d'un carré kakishibu de 46 px (40 px sur mobile) portant un chiffre daiji (壱 弐 参, style de compteur `daiji` défini en CSS, repli `cjk-decimal`) en mincho 800, réserve sur teinture, ombre de tissu. Titre d'étape en mincho 700 19 px, casse de phrase. L'action principale de l'accueil est un bouton garance ; les autres passent en secondaire.

### Feuilles de washi (cartes, sections, modules)
Fond `washi-sheet`, bord 1 px `--filet-encre`, rayon 4 px, ombre washi, rembourrage 26 × 34 px (22 × 14 px sur mobile). Aucune barre ni filet de couleur sous le titre ; la hiérarchie est celle de la mincho seule. Les encadrés « limites » sont des `details` avec chevron dessiné en CSS.

### Boutons
- **Principal :** garance avec grain, texte garance-ink, rayon 3 px, 44 px de haut, gothique 700 14,5 px, ombre teintée `0 10px 18px -12px` de l'action ; survol +8 % de luminosité et -1 px ; appui +1 px et .985.
- **Secondaire :** transparent, bord encre 1,5 px ; survol en encre pleine.
- **Outil rond :** zone de 44 px, cercle visible de 38 px.
- **Plaque de niveau (nafuda) :** bouton secondaire des niveaux, fond `plaque` (#D2B48A, nuit bois), veines de bois adoucies sous l'encre, bord 1 px plaque-bord, liseré intérieur clair, rayon 2 px, mincho 800 16 px ; le niveau courant est un bouton principal.
- **Désactivé :** opacité .55, curseur interdit, `aria-disabled`, raison en texte.

### Sentier des leçons (tobi-ishi)
Liste de leçons reliées par un filet pointillé vertical (2 px, pierre-bord) ; chaque ligne commence par une pierre de gué de 26 px (galet clair, reflet, mousse en bas). États : en cours = moitié mousse, terminée = pierre pleine de mousse avec coche de réserve. Le texte de la leçon est un lien gothique 700 15,5 px ; l'état est écrit sous ou à côté du titre, jamais par la couleur seule.

### Rainures de progression
Barre de 10 px creusée dans le bois (fond bois-clair à 26 % sur la feuille, noir profond la nuit), remplissage en mousse avec grain, extrémités arrondies à 5 px. L'état se lit aussi en texte.

### Notes et encadrés
Cadre fin de 1 px dans la couleur fonctionnelle (45 %), fond de cette couleur à 7 % sur la feuille, rayon 4 px ; l'icône et le texte portent le sens. Les encadrés de l'écran (fiche de mot, modèle de production, demande d'effacement) reprennent ce traitement : bord 1 px encre, fond surface-2. Pas de filet coloré épais à gauche.

### Champs et contrôles
Champ : fond washi-sheet, bord 1,5 px (`--color-field-border`), rayon 4 px, 44 px de haut. Cases et radios : 20 px, état par forme (coche, point) et couleur. Interrupteur : curseur avec coche, « Activé » / « Désactivé » en texte. Anneau de focus unique de 2 px, décalé de 2 px, de couleur adaptée à la surface (encre sur washi, réserve sur teinture).

### Barre d'état de synchronisation
Bouton compact de 3 px de rayon, bord 1 px de la couleur courante ; sur la poutre tout est en réserve (la forme et le texte distinguent les états) ; panneau de détail de 340 px sur washi, ombre soulevée.

### Mouvement
Courbe unique `cubic-bezier(.16, 1, .3, 1)`. Durées : 100, 180, 280, 500, 600 (bascule jour et nuit), 800 ms (cérémonie). Mouvements du système : déroulé du pan d'onglet, lueur de la lanterne la nuit, progression, entrée des toasts, tracé des traits des kana. Sous `prefers-reduced-motion: reduce` ou `data-mouvement="reduit"`, les durées passent à zéro et les animations sont coupées.

## Do's and Don'ts

### Do:
- **Do** poser le texte d'un tissu ou d'un bois en réserve (`reserve`, `reserve-2`), jamais en blanc pur.
- **Do** déclarer chaque couleur pour le jour et pour la nuit ; une teinte de pan change de teinture la nuit.
- **Do** garder les rayons entre 2 et 6 px ; le cercle pour les outils ronds, les pastilles, les radios et le curseur d'interrupteur.
- **Do** laisser la feuille de lecture unie : grain et veines seulement sur le bois et le tissu.
- **Do** poser les glyphes d'interface en kanji mincho via `content: attr(data-k) / ""`, avec texte alternatif vide.
- **Do** écrire l'état avec une forme ou un texte en plus de la couleur (pierre, coche, point, libellé).
- **Do** couper toute animation décorative sous mouvement réduit.

### Don't:
- **Don't** mettre de motif, de grain ou de fibre sous un texte de lecture.
- **Don't** écrire en `garance` ou en `lanterne` sur washi clair ; passer par `garance-text`.
- **Don't** ajouter de surtitre en capitales espacées au-dessus d'un titre ; les métadonnées d'un h1 s'écrivent en casse de phrase.
- **Don't** doubler un titre de feuille d'une barre, d'un trait ou d'un filet de couleur décoratif.
- **Don't** utiliser un filet coloré épais sur le bord d'une note ou d'un encadré.
- **Don't** arrondir un panneau au-delà de 6 px.
- **Don't** donner de halo à un élément éteint ou décoratif.
- **Don't** introduire une troisième police ni de glyphe d'icône.

## Différences V1 / V2 (état au 29 novembre 2026)

Le monde est le même ; l'enveloppe change. Ce que la V1 décrivait et que la V2 **n'embarque pas** est retiré du système courant.

- **Polices.** La V1 déclarait Dela Gothic One (kanji monumental) et Anton (latin et durées). La V2 n'héberge que Shippori Mincho B1 (700, 800) et Zen Kaku Gothic New (400, 700). Le kanji monumental de la V2 est en mincho 800 ; les durées ne sont pas en Anton. Les jetons `--font-monumental`, `--font-latin-display`, `--type-monumental` et `--type-latin-display` subsistent dans `jetons.css` mais ne correspondent à aucune police chargée (dérive signalée, non reprise comme règle).
- **Structure.** La V1 avait une tête de noren à renard (kitsune, six poses), trois pans de séance en grille, une frise horaire et une lisière de jardin à parallaxe. La V2 a une tête de noren sans renard (kanji, date, lisière, fentes), une feuille « Aujourd'hui » à étapes numérotées, un sentier de pierres de gué pour le parcours et plus de jardin ni de renard.
- **Navigation.** La poutre de V1 était en dégradé de bois ; en V2 l'en-tête est une bande kakishibu avec une latte de bois veiné en bord inférieur ; le pan de l'onglet courant est garance (kakishibu en V1), son glyphe est un kanji de texte, sa barre mobile est en bois et respecte les zones sûres.
- **Numérotation.** Les étapes de la V1 étaient en Anton ; en V2 elles sont en daiji (壱 弐 参) dans des carrés kakishibu.
- **Palette.** Valeurs conservées de la V1 : garance #A3302A, washi #F7F0E0, fond #ECE2CB, kakishibu #5E331C, nuit #15100C. Les anciennes valeurs #D2233F et #F2E8D8 ne sont pas la référence (voir CLAUDE.md).
- **Éléments conservés de la V1.** Réserve en blanc de pochoir, grain de tissu, règle des deux heures, ombres papier et tissu, courbe de mouvement unique, anneau de focus adapté à la surface, tailles de cibles, lanterne allumée seule lumière.

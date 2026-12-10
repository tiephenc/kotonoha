# KOTONOHA · 言の葉

Site gratuit pour préparer le JLPT du N5 au N1, en français : <https://tiephenc.github.io/kotonoha/>

Il comprend :

- un parcours de leçons du N5 au N1, avec exercices, tests d'unité et bilans de module ;
- des fiches à répétition espacée (FSRS) et l'import de paquets Anki ;
- l'écriture des kana et des kanji, l'écoute, la lecture et un atelier d'expression ;
- des examens d'entraînement, un défi, des quêtes et un profil de compétences ;
- un voyage au Japon, des kamon documentés, un calendrier culturel et un espace Histoire du Japon (32 chapitres, fiches de personnages, de lieux et de récits, carte interactive époque par époque) ;
- un minuteur Focus et une salle de détente.

Le site s'installe comme une application et fonctionne hors connexion. La progression reste dans le navigateur ; un compte facultatif la synchronise entre appareils. Une progression de la première version de KOTONOHA se reprend dans « Réglages », « Venir de la première version de KOTONOHA ».

Auteur : Titi (Tiéphen Chauvin), étudiant en LCSA à Aix-Marseille Université. Contact : tiephen.chauvin@etu.univ-amu.fr

Soutenir le projet : https://ko-fi.com/tiephenchauvin

## Contenu du dépôt

- `index.html`, `focus.html`, `src/` : l'application (modules ES natifs, aucune dépendance, aucune construction).
- `donnees/` : contenus pédagogiques, vérifiés par empreinte au chargement ; les corrections passent par `donnees/corrections/CORRECTIONS.json`.
- `tests/unit` (Node), `tests/e2e` (Playwright), `tests/firebase` (règles, émulateur).
- `tools/` : serveur local, publication, outils de contenu.
- `firebase/` : règles Firestore du compte facultatif.
- La première version (site monofichier) reste dans l'historique : étiquettes `v1-finale` (site publié) et `v1-finale-sources`.

## Développement

```
npm run serve          # http://127.0.0.1:8766/
npm run test:unit
npm test               # Playwright (chromium, firefox, mobile ; WEBKIT=1 pour WebKit)
```

## Publication

`npm run publier` construit le site dans `../kotonoha-pub`, copie de travail de la branche `publication`, que GitHub Pages sert. Commit et push de cette branche, puis vérifier `VERSION.json` en ligne.

## Licences

- **Textes, exercices, illustrations et code** : © Tiéphen Chauvin, tous droits réservés, sauf mention contraire ci-dessous.
- **Sens anglais du dictionnaire** : JMdict, © Electronic Dictionary Research and Development Group, licence CC BY-SA 4.0. Ils restent sous cette licence.
- **Tracés des kana et des kanji** : KanjiVG, © Ulrich Apel, licence CC BY-SA 3.0. Ils restent sous cette licence.
- **Kamon** : fichiers de Wikimedia Commons (CC BY-SA 3.0 et 4.0, domaine public), auteurs crédités ; détail dans `src/ui/app/espaces/voyage/LICENCES-KAMON.md`.
- **Polices** : Shippori Mincho B1, Zen Kaku Gothic New, Dela Gothic One et Anton, SIL Open Font License 1.1.
- **Décompression zstd** : fzstd, © Arjun Barrett, licence MIT.
- **Lecture des paquets Anki** (`vendor/sql-wasm.*`) : sql.js, licence MIT.
- **Ambiances sonores** : Freesound et SoundBible, licences CC BY, CC0 ou domaine public, crédits dans le minuteur Focus.

Kotonoha n'est affilié ni à la Japan Foundation ni au JEES, qui organisent le JLPT.

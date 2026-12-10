# KOTONOHA · 言の葉 — consignes pour Claude Code

Site gratuit de préparation au JLPT (N5 → N1) en français. PWA hors connexion, publiée sur GitHub Pages : <https://tiephenc.github.io/kotonoha/> (branche `publication`, construite par `tools/publication.mjs`).
Documents de référence : [LISEZMOI.md](LISEZMOI.md) (persistance), [SYNCHRONISATION.md](SYNCHRONISATION.md), [FORMAT-SAUVEGARDE.md](FORMAT-SAUVEGARDE.md), [LISEZMOI-DESIGN-SYSTEM.md](LISEZMOI-DESIGN-SYSTEM.md), [MIGRATION-V1.md](MIGRATION-V1.md).

## Architecture

- Modules ES natifs, JavaScript annoté en JSDoc, aucune dépendance d'exécution, aucune construction. `package.json` ne sert qu'aux outils de développement (Playwright, axe-core).
- Couches : `src/core` (domaine pur, sans DOM ni réseau), `src/app` (commandes, journal d'opérations), `src/infra` (IndexedDB, Firebase, import Anki, catalogue), `src/ui` (interface ; `src/ui/app/espaces/*` pour chaque espace).
- Données : `donnees/` ; les fichiers du corpus ont des empreintes SHA-256 figées, vérifiées au chargement. Ne jamais les réécrire : les corrections passent par `donnees/corrections/CORRECTIONS.json` (surcouche, autorisation datée et citée), les ordres alternatifs des phrases à ordonner par `donnees/ordonner/VARIANTES.json`.
- Stockage : IndexedDB `kotonoha2-*`, clés `localStorage` `kotonoha2.*`, caches `k2v2-*`. **Ne jamais renommer ces préfixes** : la progression des utilisateurs en dépend. La progression de la première version (`kotonoha.progress.v1`) n'est que lue, par « Venir de la première version de KOTONOHA ».
- Politique de sécurité du contenu stricte : aucun style ni script en ligne (animations par l'API Web Animations).
- La première version (site monofichier) reste dans l'historique : étiquettes `v1-finale` et `v1-finale-sources`.

## Règles

- **Données pédagogiques** : ne rien modifier sans demande explicite ; tout contenu japonais passe par la relecture de l'agent `kotonoha-linguiste`. Voir la skill `kotonoha-contenu-japonais`.
- Direction artistique : garance `#A3302A`, papier `#F7F0E0`, fond `#ECE2CB`, Shippori Mincho B1 / Zen Kaku Gothic New ; renard comme mascotte. Pas de refonte non demandée.
- Interface en français : typographie française (espace insécable avant `: ; ? !`, guillemets « »), ton sobre.
- Licences : JMdict CC BY-SA 4.0, KanjiVG CC BY-SA 3.0, kamon de Wikimedia Commons ; conserver les mentions.
- Pas de commit, push ni déploiement sans accord explicite.
- Aucun secret dans le dépôt (la configuration Firebase côté client est publique par conception ; la sécurité repose sur `firebase/firestore.rules`).

## Vérifier

- `npm run test:unit` : tests Node (dont intégrité du catalogue, corrections, migration).
- `npm test` : Playwright (chromium, firefox, mobile ; `WEBKIT=1` pour WebKit, instable sous Windows). Serveur lancé par la configuration (`tools/serve.mjs`, port 8766). Pour un autre port, une copie non suivie de la configuration et `KX_ORIGINE`.
- Servir localement : `npm run serve`. Ne pas utiliser `python -m http.server`, qui expose `.git`.
- Publication : `npm run publier`, commit et push de `../kotonoha-publication` (branche `publication`), puis vérifier `https://tiephenc.github.io/kotonoha/VERSION.json`.

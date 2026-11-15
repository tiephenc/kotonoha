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

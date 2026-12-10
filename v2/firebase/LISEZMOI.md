# Projet Firebase de la V2

## 0. Projet réel en service (état au 30 novembre 2026)

- **Projet** : `kotonoha-v2-sync` (dédié à la V2 ; jamais `kotonoha-8c959`, celui de la V1, ni aucun autre projet). Offre gratuite
  **Spark**, aucune facturation, aucun service payant (pas de Cloud Storage, pas de base nommée, pas de récupération à un instant
  donné, pas de sauvegarde planifiée Firestore).
- **Firestore** : base `(default)`, `eur3`, mode production. Règles : `firebase/firestore.rules` (lots, objets, effacement,
  suppression du compte, sauvegardes en ligne `sauv` / `sauv-m` en création seule), déployées.
- **Authentification** : fournisseur « Adresse e-mail/Mot de passe » (Firebase Authentication de base, **pas** Identity Platform).
  La politique de mot de passe de 15 caractères n'est donc **pas imposée par le serveur** (V-AUTH-01 échoue) : elle l'est par
  l'application (`src/infra/auth.js`, `checkPassword`). Courriel de réinitialisation (`accounts:sendOobCode`) disponible.
- **Configuration web publique** : `src/infra/config-compte.js` (`projectId`, `apiKey`, `authDomain`). La clé est publique par
  conception ; la sécurité repose sur les règles. Pour la relire : `firebase apps:sdkconfig WEB <identifiant d'application> --project kotonoha-v2-sync`.
- **Redéployer les règles** (après modification de `firebase/firestore.rules`), depuis un dossier hors du dépôt contenant
  `firebase.json` (`{"firestore":{"rules":"firestore.rules"}}`) et une copie des règles :
  `firebase deploy --only firestore:rules --project kotonoha-v2-sync`.
- **Vérifier** : `tools/verif-fournisseur.mjs` (règles) et `tools/essai-sync-reel.mjs` (synchronisation et sauvegardes, deux
  appareils) ; mode d'emploi et résultats dans `SYNCHRONISATION.md`. Les comptes d'essai utilisent des adresses fictives
  `@example.com` ; leurs mots de passe ne sont jamais écrits dans le dépôt.
- **Quotas Spark** (par projet, partagés par tous les apprenants) : 50 000 lectures, 20 000 écritures, 20 000 suppressions par jour,
  1 Gio stocké. Politique d'économie et estimations : `SYNCHRONISATION.md` §6. À surveiller dans la console (Firestore → Utilisation).

La procédure ci-dessous est celle qui a servi à préparer un projet de test ; elle reste valable pour en recréer un.

## Procédure de création d’un projet de test (P-11)

Ce projet sert **uniquement aux essais** de la V2. Il ne doit jamais être celui de la V1 (`kotonoha-8c959`, Q-36). Le script de vérification refuse ce dernier.

Les intitulés de la console Firebase peuvent varier légèrement selon sa version.

## 1. Créer le projet

1. Ouvrir la console Firebase, puis choisir « Ajouter un projet ». Nom proposé : `kotonoha-v2-essais`.
2. Google Analytics : **désactivé**.
3. Offre gratuite (Spark), sauf si une étape exige une offre payante. Dans ce cas, s'arrêter et le signaler : c'est une décision de D-13.

## 2. Authentification (V-AUTH-01 à 03)

1. Aller dans « Authentication », puis « Commencer ».
2. Dans « Mode de connexion », activer **Adresse e-mail/Mot de passe**, sans le lien de connexion par e-mail.
3. Dans « Paramètres », ouvrir la politique de mot de passe et choisir :
   - longueur minimale **15** ;
   - mode « Exiger ».

   Si cette politique demande une mise à niveau (Identity Platform) ou une facturation, s'arrêter et le signaler.
4. Dans « Utilisateurs », choisir « Ajouter un utilisateur » deux fois :
   - comptes **A** et **B** ;
   - une adresse dédiée aux essais pour chacun ;
   - des mots de passe différents, de 15 caractères ou plus.

## 3. Firestore

1. Choisir « Firestore Database », puis « Créer une base de données ».
2. Choisir le **mode production**.
3. Choisir l'emplacement **`eur3` (Europe, multirégion)**. Ce choix est définitif.
4. Dans l'onglet « Règles » :
   - remplacer tout le contenu par celui de `firebase/firestore.rules` ;
   - cliquer sur « Publier ».

   Si l'éditeur signale une erreur, copier le message exact et me le transmettre : ces règles n'ont jamais été compilées.
5. Ne pas activer la récupération à un instant donné et ne créer aucune sauvegarde planifiée. Noter ce que la console indique (V-REG-06).

## 4. Application web (clé publique)

1. Ouvrir « Paramètres du projet », puis « Général ».
2. Choisir « Ajouter une application », puis « Web ». Nom : `kotonoha-v2-essais`. Ne pas activer l'hébergement.
3. Relever `apiKey` et `projectId`. La clé est publique par conception : la sécurité repose sur les règles.
4. Relever aussi la région des données d'authentification (V-AUTH-03).

## 5. Lancer les vérifications (dans votre terminal PowerShell, sans écrire les secrets dans un fichier)

```powershell
$env:KOTONOHA_V2_PROJET = '<projectId>'
$env:KOTONOHA_V2_CLE_API = '<apiKey>'
$env:KOTONOHA_V2_A_COURRIEL = '<adresse A>'
$env:KOTONOHA_V2_A_MDP = '<mot de passe A>'
$env:KOTONOHA_V2_B_COURRIEL = '<adresse B>'
$env:KOTONOHA_V2_B_MDP = '<mot de passe B>'
node v2/tools/verif-fournisseur.mjs --sortie=<dossier hors du projet> --sync
```

- La commande se lance depuis le dossier qui contient `v2/`.
- Le rapport est un fichier JSON écrit dans le dossier de sortie. Il ne contient ni mot de passe ni jeton.
- **Phase 2.** Plus de 73 h après la phase 1, relancer avec `--phase=2` et le même dossier de sortie (V-REG-02).

**Effets sur le projet de test :**
- des lots, des objets et des documents d'effacement d'essai y restent, car les lots ne peuvent pas être supprimés par construction ;
- deux comptes temporaires sont créés, puis supprimés.

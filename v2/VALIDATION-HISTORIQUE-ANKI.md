# Validation sur l'historique Anki personnel — protocole (non exécuté)

État au 30/11/2026 : **aucun rejeu n'a été lancé sur les collections personnelles.** Ce document décrit la méthode proposée et
les résultats attendus, pour décision. Rien ici n'écrit dans Anki, dans les collections ni dans les données KOTONOHA.

## 1. Ce que l'on veut prouver

1. **Import** : une copie réelle s'importe sans perte ni doublon (11 041 GUID distincts, identifiants, champs, étiquettes,
   historique et état de planification gardés bruts), comme le fixe `tests/unit/reference/import-anki-copies.json`.
2. **Planification** : le moteur (`src/core/planif/`, conforme à Anki 26.09.4 sur 2 700 réponses de référence) reproduit les
   intervalles qu'Anki a réellement donnés à vos cartes (`revlog.ivl`), et retrouve l'état final des cartes (`cards.ivl`,
   `cards.type`, et `cards.data` s/d si FSRS a été activé).
3. **Continuité** : une carte importée garde exactement son échéance Anki tant qu'elle n'est pas révisée dans KOTONOHA
   (déjà prouvé sur paquets synthétiques ; à confirmer sur les vôtres).

## 2. Méthode proposée (la plus sûre d'abord)

**Option A — exports depuis Anki (recommandée).** Dans Anki : Fichier → Exporter → « Paquet de cartes Anki (.apkg) » ou
« Collection Anki (.colpkg) », **avec la planification**, sans les médias. Un fichier par paquet, rangés en `01/paquet.apkg` …
`12/paquet.apkg` dans un dossier hors dépôt (par exemple `Documents\KOTONOHA-copies\`). Avantages : Anki produit lui-même
une copie cohérente ; l'original n'est jamais ouvert par un autre programme.

**Option B — copie du fichier de collection.** Anki **fermé**, copier `collection.anki2` (et rien d'autre) dans le dossier
hors dépôt. À n'utiliser que si l'option A n'est pas possible : un fichier copié pendant qu'Anki tourne peut être incohérent.

Dans les deux cas :
- on ne travaille QUE sur les copies ; on note l'empreinte SHA-256 de chaque copie avant et après le rejeu (elle ne doit
  pas changer : les tests ouvrent la base en lecture) ;
- tout s'exécute en local, sans réseau (aucun envoi vers Firebase ni ailleurs) ;
- le rapport détaillé (`KOTONOHA_PLANIF_RAPPORT`) contient des identifiants de cartes et des intervalles, pas le texte des
  cartes ; il reste dans le dossier hors dépôt et n'est jamais commité ;
- vous lancez les commandes, ou vous autorisez explicitement leur lancement pour un dossier précis.

## 3. Commandes (depuis `v2/`, après décision)

```
set KOTONOHA_APKG_COPIES=<dossier des copies>
set KOTONOHA_FUSEAU=Europe/Paris
node --test tests/unit/anki-import-reel.test.mjs
set KOTONOHA_PLANIF_RAPPORT=<dossier des copies>\rapport-planif.json
node --test tests/unit/planif-rejeu-copies.test.mjs
```
Variante stricte, une fois les écarts expliqués : `KOTONOHA_PLANIF_STRICT=1` (zéro écart hors plage de fuzz exigé).
Puis, dans le site local (`npm run serve`), un profil de navigateur vierge : import de chaque copie dans « Paquets Anki »,
contrôle du résumé, réimport (« déjà importé »), une révision, sauvegarde, restauration dans un second profil.

## 4. Résultats attendus et critères d'acceptation

| Contrôle | Attendu |
|---|---|
| Import (anki-import-reel) | volumes, GUID (11 041 distincts au total) et empreintes égaux à la référence ; 0 doublon ; réimport sans effet |
| Empreinte des copies | identique avant et après |
| Étapes d'apprentissage (revlog type 0, 2) | type et intervalle identiques à Anki, sauf options d'étapes modifiées depuis |
| Révisions (revlog type 1) | intervalle **exact ou dans la plage de fuzz** d'Anki pour 100 % des révisions non exclues |
| État final | `cards.type` identique ; `cards.ivl` égal au dernier intervalle rejoué |
| FSRS (si activé un jour) | s et d de `cards.data` retrouvés à 6·10⁻⁴ près |

**Pourquoi « dans la plage de fuzz » et non « exact »** : le répartiteur de charge d'Anki (Load balancer) choisit le jour
dans la plage de fuzz selon la charge des autres cartes ; il n'est pas reproduit. Une indication obtenue lors de l'incident
du 30/11 (lecture non autorisée, voir le rapport) suggère que FSRS est désactivé et le répartiteur activé dans la
collection principale : à reconfirmer pendant la validation, sans s'y fier d'ici là. Si c'est le cas, le critère attendu est
« 100 % dans la plage », le taux d'égalité exacte étant seulement informatif.

## 5. Écarts prévisibles, à expliquer et non à masquer

- options d'un préréglage modifiées au fil du temps (seules les options actuelles sont dans la copie) ;
- entrées manuelles : « Oublier », « Fixer l'échéance », replanification (revlog type 4 et 5) : la comparaison de la carte
  s'arrête ou repart à neuf ;
- révisions faites sous d'anciens planificateurs d'Anki (v1, v2) ou d'anciennes versions du fuzz ;
- paquets filtrés et révisions anticipées ;
- changement d'heure de début du jour ou de fuseau (voyage).
Chaque écart hors plage doit être rattaché à l'une de ces causes dans le rapport ; un écart inexpliqué bloque la
validation et donne lieu à une correction du moteur, puis à un nouveau rejeu.

## 6. Décisions qui vous reviennent

1. Option A ou B, et le dossier hors dépôt utilisé.
2. Qui lance les commandes (vous, ou moi avec une autorisation explicite limitée à ce dossier).
3. Ce que vous acceptez de me communiquer du rapport (chiffres agrégés seulement, ou détail par carte).

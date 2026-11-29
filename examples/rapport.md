# Rapport de relecture : user-story-faible.md

**Verdict : BLOQUÉ : au moins un point empêche de commencer le développement.**

Sources : lint, developpeur, testeur, utilisateur.

| Gravité | Constats |
|---|---|
| bloquant | 2 |
| majeur | 10 |
| mineur | 4 |

## Bloquants (2)

- **[manque]** Export des commandes : Le format du fichier n'est pas défini (CSV, Excel, PDF) ni le séparateur, l'encodage ou les colonnes exportées.
  - Signalé par : developpeur
  - Piste : Choisir le format et lister les colonnes avec leur ordre.
- **[non-testable]** ligne 12 (scénario « export vide ») : Le scénario n'a aucune étape « Alors » : rien n'est vérifié, il ne peut pas être testé.
  - Signalé par : lint
  - Piste : Ajouter un résultat observable (message, valeur, état) dans une étape « Alors ».

## Majeurs (10)

- **[manque]** Durée de conservation des exports : La durée de conservation est « à définir » : on ne sait pas si les exports sont stockés côté serveur ni combien de temps.
  - Signalé par : developpeur
  - Piste : Décider si l'export est généré à la volée ou conservé, et fixer la durée.
- **[manque]** Export des commandes : Je ne sais pas à quoi sert l'export : la partie « Je veux » et le bénéfice sont absents, je ne peux pas dire s'il couvre mon besoin de comptabilité.
  - Signalé par : utilisateur
  - Piste : Compléter la story avec l'action voulue et le but.
- **[ambiguite]** Le format doit convenir à la comptabilité : « convenir à la comptabilité » ne me dit pas ce que ma comptable pourra ouvrir et utiliser sans retraitement.
  - Signalé par : utilisateur
  - Piste : Nommer le logiciel ou le format attendu par la comptabilité.
- **[non-testable]** ligne 10 : Résultat attendu invérifiable : « rapidement » ne se mesure pas.
  - Signalé par : lint
  - Piste : Remplacer par un critère mesurable (durée, seuil, nombre, valeur exacte).
- **[non-testable]** ligne 10 : Résultat attendu invérifiable : « intuitive » ne se mesure pas.
  - Signalé par : lint
  - Piste : Remplacer par un critère mesurable (durée, seuil, nombre, valeur exacte).
- **[manque]** ligne 16 : Marqueur d'inachèvement « à définir » : la spécification n'est pas finie sur ce point.
  - Signalé par : lint
  - Piste : Trancher la décision ou la sortir de la spécification avant le développement.
- **[manque]** ligne 3 (user story) : La story n'a pas de partie « Je veux » : l'action attendue n'est pas décrite.
  - Signalé par : lint
  - Piste : Compléter au format « En tant que… Je veux… Afin de… ».
- **[ambiguite]** Scénario « export des commandes » : « des commandes existantes » ne dit pas quelle période ou quel statut est exporté : toutes les commandes ou seulement certaines ?
  - Signalé par : developpeur
  - Piste : Préciser les filtres (période, statut) et la valeur par défaut.
- **[non-testable]** Scénario « export des commandes » : « rapidement » et « intuitive » ne donnent aucun seuil : impossible d'écrire un test qui échoue.
  - Signalé par : testeur
  - Piste : Fixer une durée maximale (par exemple 5 secondes pour 1 000 commandes) et retirer le critère d'ergonomie du scénario.
- **[cas-limite]** Scénario « export vide » : Le scénario n'indique pas ce qui est obtenu quand il n'y a aucune commande : fichier vide, fichier avec en-têtes, ou message ?
  - Signalé par : testeur
  - Piste : Ajouter une étape « Alors » précise pour l'export vide.

## Mineurs (4)

- **[cas-limite]** Export des commandes : Aucun cas de volume maximal ni de commande contenant des caractères spéciaux dans un nom de client.
  - Signalé par : testeur
  - Piste : Ajouter un scénario avec 10 000 commandes et un nom contenant virgule et guillemets.
- **[ambiguite]** ligne 17 : Terme vague « etc » : chacun l'interprétera à sa façon.
  - Signalé par : lint
  - Piste : Remplacer par un critère mesurable (durée, seuil, nombre, valeur exacte).
- **[manque]** ligne 3 (user story) : La story n'a pas de partie « Afin de » : la valeur métier n'est pas expliquée.
  - Signalé par : lint
  - Piste : Ajouter le bénéfice visé pour pouvoir arbitrer et prioriser.
- **[cas-limite]** Scénario « export des commandes » : Si je clique deux fois sur « exporter », je ne sais pas si j'obtiens deux fichiers ou une erreur.
  - Signalé par : utilisateur
  - Piste : Préciser le comportement en cas de double demande.

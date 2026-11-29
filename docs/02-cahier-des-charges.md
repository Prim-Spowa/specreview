# 02 : Cahier des charges

## Objectifs
1. Faire relire une spécification par trois rôles indépendants sans contexte.
2. Détecter automatiquement les défauts repérables par règles.
3. Fusionner le tout en un rapport priorisé avec un verdict.

## Périmètre
**Inclus :** lint Markdown/Gherkin (français et anglais) ; trois sous-agents Claude Code ; validation et fusion des sorties ; rapport Markdown ; CLI ; skill d'orchestration ; tests ; CI.
**Exclus :** correction automatique de la spécification ; interface graphique ; autres formats que Markdown ; appel direct d'une API de modèle depuis le CLI.

## Fonctionnalités
- F1 Lint : termes vagues, scénarios incomplets, stories incomplètes, marqueurs d'inachèvement.
- F2 Relecteurs : testeur, développeur, utilisateur, sortie JSON stricte.
- F3 Validation : refus clair d'une sortie mal formée.
- F4 Fusion : regroupement des doublons, escalade, tri.
- F5 Rapport : verdict, tableau par gravité, constats avec pistes.
- F6 Orchestration : skill qui enchaîne les étapes sans fournir de contexte aux relecteurs.

## Contraintes
Node.js 20 minimum ; aucune dépendance d'exécution ; fonctionnement hors ligne pour le lint et la fusion ; sorties en français.

## Critères de succès
- Le lint détecte les défauts de l'exemple fourni et ne signale rien sur une story complète.
- Une sortie de relecteur invalide produit une erreur nommant le fichier et le constat.
- Le rapport donne un verdict cohérent avec la gravité maximale.
- Les tests passent en CI sur Node 20 et 22.

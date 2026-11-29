# PROJET : SpecReview

**État : Livré (MVP, version 0.1.0)**

## Origine
Projet n° 3 du top 3 du 19/11 de l'artefact « Dojo quotidien » (veille du 17/11), seul projet des trois marqué « J'aime ». Les deux autres (Angular Upgrade Radar, AgentReady) étaient marqués « Je n'aime pas » et n'ont pas été créés.

## Décisions
- Format : skill Claude Code + trois sous-agents + CLI Node/TypeScript pour la partie déterministe.
- Dépôt GitHub privé `Prim-Spowa/specreview` (à passer en public si souhaité pour le portfolio).
- Pipeline des six étapes appliqué sans points de validation intermédiaires, à la demande de l'utilisateur (« tu fais tout »).

## Hypothèses
- Le rendu final vise Claude Code ; les relecteurs sont des sous-agents Claude Code.
- Les spécifications relues sont en Markdown, en français ou en anglais.
- Les sorties d'exemple des relecteurs sont écrites à la main (illustratives).

## Prochaines actions
- Essai réel sur une vraie spécification d'Ali (cahier des charges de la suite d'agents).
- Stories « Could » : sortie SARIF, GitHub Action de commentaire de PR.

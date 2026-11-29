# 04 : Stack et stories techniques

## Stack
Node.js 20+ et TypeScript (ESM, `strict`), sans dépendance d'exécution, tests avec `node:test`. Les relecteurs sont des sous-agents Claude Code (fichiers Markdown) et l'orchestration est un skill Claude Code.
**Pourquoi :** c'est la stack d'Ali, l'outil est un petit CLI sans service à héberger, et `node:test` évite une dépendance de test. **Alternative :** Python, écartée pour rester dans l'écosystème Angular/Node du public visé.

## Architecture
`types.ts` (modèle) ← `lint.ts` et `report.ts` (logique pure, testable) ← `cli.ts` (entrées/sorties). Le CLI n'appelle aucun modèle : les sous-agents sont lancés par le skill, le CLI ne fait que le déterministe.

## Stories techniques

| Id | Story | Tâches | Definition of Done | Estimation |
|---|---|---|---|---|
| T1 | Modèle de constats (US1-5) | Types, énumérations, gardes de type | Compile en `strict` | 0,5 j |
| T2 | Lint (US1) | Normalisation, termes vagues, scénarios, stories, placeholders, blocs de code | Tests sur chaque règle ; aucun faux positif sur la story complète | 1 j |
| T3 | Validation des relecteurs (US3) | Objet ou tableau, rôle par défaut, messages d'erreur précis | Tests des erreurs | 0,5 j |
| T4 | Fusion (US4, US5) | Jaccard, seuils, gravité max, escalade, tri, lint non fusionné | Tests de fusion et d'escalade | 1 j |
| T5 | Rapport et verdict (US3) | Rendu Markdown, tableau, verdict | Tests de rendu | 0,5 j |
| T6 | CLI (US1, US3) | Commandes `lint` et `report`, options, codes de sortie | Essai bout en bout sur l'exemple | 0,5 j |
| T7 | Relecteurs et skill (US2) | Trois agents, skill, format JSON strict | Relecture manuelle des consignes ; le prompt n'ajoute aucun contexte | 1 j |
| T8 | CI et documentation | Workflow Node 20/22, README, exemples | CI verte, README à jour | 0,5 j |

Total estimé : environ 5,5 jours-homme ; réalisé en une session.

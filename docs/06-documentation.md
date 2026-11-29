# 06 : Documentation

## Guide utilisateur

### Relire une spécification
1. Construire l'outil une fois : `npm install && npm run build`.
2. Dans Claude Code, ouvrir le dépôt et demander : « Fais relire `ma-spec.md` avec SpecReview ».
3. Lire `specreview-out/rapport.md` : verdict, puis constats du plus grave au moins grave.
4. Corriger la spécification, puis relancer : les constats doivent disparaître.

### Lire le rapport
- **BLOQUÉ** : ne pas commencer à développer.
- **À REVOIR** : des décisions majeures manquent.
- **PRÊT** : aucun bloquant ni majeur.
Chaque constat indique sa catégorie, l'endroit, les rôles qui l'ont signalé et une piste. Un constat vu par plusieurs rôles mérite d'être traité en premier.

### Utiliser le lint seul
`node dist/src/cli.js lint ma-spec.md` : instantané, sans modèle, adapté à une CI. Le code de sortie vaut 1 s'il y a un bloquant.

## Documentation technique

### Modules
- `src/types.ts` : gravités (`bloquant`, `majeur`, `mineur`), catégories, rôles, types `Finding` et `MergedFinding`.
- `src/lint.ts` : `lintSpec(texte)` retourne des `Finding` de rôle `lint`. Listes `VAGUE_TERMS` et `PLACEHOLDER_TERMS` en forme normalisée (sans accents). Les termes sont cherchés avec des frontières de mots Unicode.
- `src/report.ts` : `validateReview`, `similarity`, `mergeFindings`, `verdict`, `renderReport`.
- `src/cli.ts` : commandes `lint`, `report`, `help`. Codes de sortie : 0 succès, 1 bloquant restant, 2 erreur d'usage ou de fichier.

### Maintenance courante
- **Ajouter un terme vague** : l'ajouter, sans accents et en minuscules, à `VAGUE_TERMS` et ajouter un test.
- **Régler la fusion** : constantes `SAME_PLACE_THRESHOLD` (0,4) et `ANYWHERE_THRESHOLD` (0,6) dans `report.ts`. Les baisser regroupe davantage, au risque de fusionner des problèmes distincts.
- **Ajouter un relecteur** : créer `.claude/agents/spec-reviewer-<rôle>.md` au même format de sortie, ajouter le rôle à `REVIEWER_ROLES` dans `types.ts`, l'ajouter au skill.
- **Tests** : `npm test` (compile puis exécute `dist/test/*.test.js`).

### Dépannage
- « rôle introuvable » : le JSON n'a pas de clé `role` et le fichier ne s'appelle pas `testeur.json`, `developpeur.json` ou `utilisateur.json`.
- « severity doit valoir… » : un relecteur a produit une gravité hors liste ; relancer ce relecteur en rappelant le format.
- Le skill ne trouve pas le CLI : lancer `npm run build` à la racine du dépôt.

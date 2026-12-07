<p align="center">
  <img src="assets/logo.svg" alt="Logo specreview" width="96" height="96">
</p>

# SpecReview

**Relecture de cahiers des charges et de user stories par des relecteurs sans contexte, avant d'écrire une ligne de code.**

SpecReview est un skill Claude Code accompagné d'un petit outil en ligne de commande (Node.js / TypeScript). Il prend une spécification en Markdown, la fait relire par trois sous-agents qui n'ont *que* le texte sous les yeux (un testeur, un développeur, un utilisateur), ajoute un lint déterministe, puis fusionne le tout en un rapport priorisé : ambiguïtés, cas limites manquants, critères d'acceptation non testables, incohérences.

## Pourquoi

Une spécification relue par quelqu'un qui connaît le projet paraît toujours claire : le relecteur comble les trous sans s'en rendre compte. Les défauts ressortent quand on la fait lire à quelqu'un qui n'a rien d'autre que le texte. C'est ce que fait SpecReview, de façon répétable et en quelques minutes, à l'étape où corriger coûte le moins cher : avant le développement.

## Ce que fait le projet

1. **Lint déterministe** (`specreview lint`) : une analyse par règles, sans modèle, qui relève :
   - les termes vagues et invérifiables (« rapide », « intuitif », « etc. », « si nécessaire », « fast », « easy »…), avec une gravité plus forte quand ils figurent dans une étape « Alors » ;
   - les scénarios Gherkin sans « Alors » (bloquant : rien n'est vérifié), sans « Quand » (majeur) ou sans « Étant donné » (mineur) ;
   - les user stories sans partie « Je veux », sans « Afin de », ou sans aucun critère d'acceptation ;
   - les marqueurs d'inachèvement (« à définir », « à confirmer », « TBD », « TODO »).
   Les blocs de code sont ignorés. Les mots-clés Gherkin français et anglais sont reconnus, avec ou sans accents.
2. **Trois relecteurs sans contexte** (sous-agents Claude Code, voir `.claude/agents/`) :
   - `spec-reviewer-testeur` : ce qu'on ne peut pas tester, les cas limites oubliés ;
   - `spec-reviewer-developpeur` : les décisions qu'il faudrait deviner pour coder ;
   - `spec-reviewer-utilisateur` : ce qui ne répond pas à un vrai besoin d'usage.
   Chacun reçoit uniquement le texte de la spécification et répond par un JSON strict.
3. **Fusion et rapport** (`specreview report`) : validation du JSON de chaque relecteur (une sortie mal formée produit une erreur claire, jamais un silence), regroupement des constats identiques signalés par plusieurs rôles, escalade de gravité, verdict global et rapport Markdown trié du plus grave au moins grave.

## Fonctionnement

```
spec.md ──┬─> lint (règles) ─────────────────────────┐
          │                                          │
          ├─> sous-agent testeur      ──> testeur.json ──┤
          ├─> sous-agent développeur  ──> developpeur.json ─┼─> fusion ──> rapport.md + verdict
          └─> sous-agent utilisateur  ──> utilisateur.json ─┘
              (texte de la spec uniquement, aucun contexte)
```

### Règles de fusion

- Deux constats sont considérés comme le même problème s'ils ont la **même catégorie** et un message proche (similarité de Jaccard sur les mots de plus de trois lettres : ≥ 0,4 si le même endroit est cité, ≥ 0,6 sinon).
- La gravité retenue est la **plus forte** des constats fusionnés.
- **Escalade** : un constat « mineur » signalé par au moins **deux relecteurs distincts** (hors lint) passe en « majeur » : plusieurs regards indépendants butent sur la même zone floue.
- Les constats du lint ne sont jamais fusionnés entre eux (un constat par terme).

### Verdict

| Verdict | Condition |
|---|---|
| BLOQUÉ | au moins un constat bloquant |
| À REVOIR | aucun bloquant, au moins un majeur |
| PRÊT | uniquement des mineurs, ou rien |

## Installation

Prérequis : Node.js 20 ou plus, et Claude Code pour la partie relecteurs.

```bash
git clone https://github.com/Prim-Spowa/specreview.git
cd specreview
npm install
npm run build
```

Pour utiliser le skill dans un autre projet, copier les dossiers `.claude/skills/specreview` et `.claude/agents/` dans `.claude/` du projet (ou dans `~/.claude/` pour tous les projets), puis garder le dépôt SpecReview construit à portée pour le CLI.

## Utilisation

### Avec Claude Code (relecture complète)

Dans le dépôt, demander : « Fais relire `docs/cahier-des-charges.md` avec SpecReview ». Le skill :
1. lance le lint ;
2. appelle les trois relecteurs en parallèle avec le seul texte de la spécification ;
3. enregistre leurs réponses dans `specreview-out/` ;
4. produit `specreview-out/rapport.md` et résume les cinq points les plus importants.

Le skill ne modifie jamais la spécification : les décisions restent à l'auteur.

### En ligne de commande (lint et fusion)

```bash
# Lint seul (code de sortie 1 s'il y a un constat bloquant)
node dist/src/cli.js lint examples/user-story-faible.md
node dist/src/cli.js lint spec.md --json

# Fusion du lint et des sorties des relecteurs (fichiers ou dossier)
node dist/src/cli.js report spec.md --reviews specreview-out --out rapport.md
node dist/src/cli.js report spec.md --reviews testeur.json developpeur.json --no-lint
```

Options de `report` : `--reviews` (fichiers ou dossiers JSON), `--out` (écrit le rapport dans un fichier), `--no-lint` (ignore le lint), `--no-fail` (code de sortie 0 même s'il reste un bloquant). Le rôle d'un relecteur est lu dans le JSON ou déduit du nom du fichier (`testeur.json`, `developpeur.json`, `utilisateur.json`).

### Format JSON d'un relecteur

```json
{
  "role": "testeur",
  "findings": [
    {
      "severity": "bloquant | majeur | mineur",
      "category": "ambiguite | cas-limite | non-testable | incoherence | manque",
      "location": "où dans la spécification",
      "message": "le problème",
      "suggestion": "comment le lever (facultatif)"
    }
  ]
}
```

## Exemple

`examples/user-story-faible.md` est une story volontairement défaillante. `examples/reviews/` contient des sorties de relecteurs **écrites à la main pour illustrer le format** (ce ne sont pas des réponses réelles de modèle). `examples/rapport.md` est le rapport produit par :

```bash
node dist/src/cli.js report examples/user-story-faible.md --reviews examples/reviews --out examples/rapport.md
```

Verdict de l'exemple : BLOQUÉ (2 bloquants, 10 majeurs, 4 mineurs), notamment parce que le format du fichier exporté n'est pas défini et qu'un scénario n'a pas d'étape « Alors ».

## Tests

```bash
npm test
```

29 tests (`node:test`) couvrent le lint (scénarios, termes vagues, blocs de code, stories, mots-clés anglais), la validation des JSON, la similarité, la fusion, l'escalade, le tri, le verdict et le rendu. La CI GitHub Actions les exécute sur Node 20 et 22.

## Structure

```
.claude/
  agents/              les trois relecteurs (testeur, développeur, utilisateur)
  skills/specreview/   le skill qui orchestre lint, relecteurs et fusion
src/
  types.ts             gravités, catégories, rôles, types de constats
  lint.ts              lint déterministe
  report.ts            validation, fusion, verdict, rendu Markdown
  cli.ts               commandes lint et report
test/                  tests du lint et de la fusion
examples/              story défaillante, sorties d'exemple, rapport généré
docs/                  besoin, cahier des charges, user stories, stories techniques, documentation
.github/workflows/     CI
```

## Limites connues

- Le lint travaille sur du texte Markdown : il ne comprend pas le sens, il repère des motifs. Un terme vague peut être légitime (« simple » dans « un simple export »), d'où une gravité mineure hors étape « Alors ».
- La qualité des relectures dépend du modèle qui joue les sous-agents. Les constats sont des pistes à arbitrer, pas des vérités.
- La fusion repose sur la proximité des mots, pas sur le sens : deux constats formulés très différemment peuvent rester séparés.
- Le skill suppose que le CLI a été construit (`npm run build`) ; sans lui, il fonctionne sans lint ni fusion automatique.

## Pistes d'évolution

Format de sortie SARIF pour GitHub, relecteurs supplémentaires (sécurité, accessibilité), seuils de fusion configurables, GitHub Action qui commente une pull request modifiant un fichier de spécification.

## Licence

MIT

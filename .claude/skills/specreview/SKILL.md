---
name: specreview
description: Fait relire un cahier des charges ou une user story par trois sous-agents sans contexte (testeur, développeur, utilisateur) puis produit un rapport fusionné des ambiguïtés, cas limites manquants et critères non testables. À utiliser avant de développer une spécification.
---

# SpecReview : relecture de spécification par des relecteurs sans contexte

## Principe

Un relecteur qui connaît le projet comble sans le voir les trous de la spécification. Ici, trois sous-agents reçoivent **uniquement le texte** à relire, jamais la conversation ni le code. Ce qu'ils ne comprennent pas est un vrai défaut du document.

## Étapes

1. **Repérer la spécification.** Fichier Markdown indiqué par l'utilisateur (cahier des charges, user stories). Sinon, demander lequel. Ne jamais relire de mémoire : lire le fichier.

2. **Lint déterministe.** Depuis la racine du dépôt SpecReview (build fait avec `npm install && npm run build`) :
   `node dist/src/cli.js lint <spec.md>`
   Cela relève les termes vagues, les scénarios sans « Alors », les stories sans critères, les marqueurs « à définir ». Si le CLI n'est pas disponible, passer cette étape et le dire.

3. **Lancer les trois relecteurs en parallèle**, dans un seul message avec trois appels à l'outil Agent :
   - `spec-reviewer-testeur`
   - `spec-reviewer-developpeur`
   - `spec-reviewer-utilisateur`

   Le prompt de chaque appel contient **uniquement** la phrase « Relis cette spécification. » suivie du texte intégral du fichier, entre balises `<specification>` et `</specification>`. Ne rien ajouter : ni contexte du projet, ni historique, ni hypothèses, ni extrait de code.

4. **Enregistrer les sorties.** Chaque agent répond par un objet JSON. Écrire chaque réponse telle quelle dans `specreview-out/testeur.json`, `specreview-out/developpeur.json`, `specreview-out/utilisateur.json`. Si une réponse n'est pas du JSON valide, relancer cet agent une fois en rappelant le format ; si ça échoue encore, le signaler dans le compte rendu au lieu de l'ignorer.

5. **Fusionner.**
   `node dist/src/cli.js report <spec.md> --reviews specreview-out --out specreview-out/rapport.md --no-fail`
   Le rapport regroupe les constats identiques signalés par plusieurs rôles, escalade un constat mineur vu par deux relecteurs, et donne un verdict : bloqué, à revoir ou prêt.

6. **Rendre compte.** Donner le verdict, le nombre de constats par gravité, puis les cinq constats les plus importants avec leur piste. Indiquer où se trouve `specreview-out/rapport.md`.

## À ne pas faire

- Ne pas corriger la spécification automatiquement : les décisions appartiennent à l'auteur. Proposer de traiter les constats un par un s'il le souhaite.
- Ne pas filtrer ni adoucir les constats des relecteurs.
- Ne pas donner de contexte aux sous-agents « pour les aider » : cela ruine le principe.

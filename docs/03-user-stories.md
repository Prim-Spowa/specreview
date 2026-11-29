# 03 : User stories (MoSCoW)

Périmètre MVP : toutes les stories **Must** et **Should**.

## Must

### US1 : Lancer un lint sur une spécification
En tant que développeur, je veux analyser un fichier Markdown par règles afin de voir tout de suite les défauts évidents.

```gherkin
Scénario : story défaillante
  Étant donné un fichier contenant un scénario sans étape « Alors »
  Quand je lance « specreview lint » sur ce fichier
  Alors un constat « bloquant » est affiché et le code de sortie vaut 1

Scénario : story complète
  Étant donné une story avec « Je veux », « Afin de » et un scénario complet
  Quand je lance le lint
  Alors aucun constat n'est affiché et le code de sortie vaut 0
```

### US2 : Faire relire la spécification par trois relecteurs sans contexte
En tant que développeur, je veux que trois sous-agents lisent uniquement le texte afin de révéler ce qui n'est pas dit.

```gherkin
Scénario : relecture parallèle
  Étant donné une spécification Markdown
  Quand je demande une relecture SpecReview dans Claude Code
  Alors trois sous-agents reçoivent uniquement le texte de la spécification
  Et chacun répond par un JSON conforme au format défini
```

### US3 : Obtenir un rapport fusionné avec un verdict
En tant que développeur, je veux un rapport unique afin de savoir si je peux commencer à développer.

```gherkin
Scénario : verdict bloqué
  Étant donné des constats dont un « bloquant »
  Quand je lance « specreview report »
  Alors le rapport indique « BLOQUÉ » et le code de sortie vaut 1

Scénario : sortie de relecteur invalide
  Étant donné un JSON avec une gravité « critique »
  Quand je lance « specreview report »
  Alors une erreur nomme le fichier, le numéro du constat et les valeurs permises
```

## Should

### US4 : Regrouper les constats identiques
En tant que lecteur du rapport, je veux qu'un même problème signalé par plusieurs rôles apparaisse une seule fois afin de ne pas me noyer.

```gherkin
Scénario : doublon entre deux rôles
  Étant donné deux constats de même catégorie et de messages proches
  Quand le rapport est produit
  Alors un seul constat apparaît, avec les deux rôles listés
```

### US5 : Escalader les points vus par plusieurs relecteurs
En tant que lecteur, je veux qu'un point mineur vu par deux relecteurs devienne majeur afin de traiter d'abord ce qui bute pour tous.

```gherkin
Scénario : escalade
  Étant donné un constat mineur signalé par le testeur et l'utilisateur
  Quand les constats sont fusionnés
  Alors sa gravité est « majeur »
```

## Could (hors MVP)
- US6 Sortie SARIF pour GitHub code scanning.
- US7 GitHub Action qui commente une pull request modifiant une spécification.
- US8 Seuils de fusion configurables.

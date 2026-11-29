# 01 : Besoin

## Contexte
Ali, développeur web (Angular, Spring Boot, tests Cypress/JUnit/Jasmine), vise des missions freelance qualité et test. Il a déjà une suite de six agents (besoin → cahier des charges → user stories → stories techniques → développement → documentation). Il manque une étape de contrôle de la spécification avant le développement.

## Problème
Une spécification relue par son auteur ou par quelqu'un qui connaît le projet semble claire : le relecteur comble les trous sans le voir. Les défauts (critères non testables, cas limites absents, décisions implicites) ne sont découverts qu'au développement ou en recette, quand ils coûtent cher.

## Besoin
Un outil qui fait relire une spécification par plusieurs regards **sans contexte** et rend une liste priorisée des défauts, utilisable avant de développer.

## Utilisateur cible
Un développeur ou un responsable qualité qui travaille avec Claude Code et rédige ou reçoit des cahiers des charges et des user stories en Markdown.

## Source
Idée tirée de la veille du 17/11 : un plugin de Google qui fait relire une spécification par des sous-agents sans contexte, et un outil de cartographie de pull request.

## Hypothèses
- Le Markdown est le format de travail.
- Un lint par règles apporte de la valeur en plus des sous-agents, car il est instantané, gratuit et reproductible.

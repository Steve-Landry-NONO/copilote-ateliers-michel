# Manifeste — Stéphane

**Rôle :** tech lead (socle, coque de l'interface, intégration, déploiement Vercel/Turso) · **Tickets :** #2, #7 (repris à la place de Ludovic), #8, #9, #12 · **PR :** #19, #21, #25, #26, #29

## Ce que j'ai fait
- **Prototype d'origine :** [`ateliers-michel-plateforme`](https://github.com/Killroy27/ateliers-michel-plateforme), retenu par le groupe comme base du projet et gelé au tag `gel-import` (commit `96d904d`).
- **Ticket #2, socle technique** ([PR #19](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/19), mergée le 18/12/2026) :
  - `6268393` configuration de Next.js, TypeScript, ESLint et Vitest ;
  - `00ef833` schéma Prisma, migrations et référentiels ;
  - `9cdbfb2` accès à la base, montants en centimes et fuseau de Paris ;
  - `fb5da3a` README technique, consignes agents, polices, logos et notes d'exemple.
- **Ticket #8, coque de l'interface** ([PR #21](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/21), mergée le 18/12/2026) :
  - `879dd7e` coque, styles V9 et composants partagés ;
  - `71af89e` Ma journée, listes et fiches contact ;
  - `c7cf96c` agenda et relances.
- **Ticket #7, services métier et API**, repris à la place de Ludovic, bloqué par son environnement ([PR #26](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/26), mergée le 18/12/2026) :
  - `7568498` géocodage et temps de trajet ;
  - `17e57e8` contacts, dossiers et agenda des visites ;
  - `a50ccdc` services du relevé aux relances ;
  - `fcebfac` routes API et écran des prix fournisseurs ;
  - `70c0c2e` jeu de démonstration fictif ;
  - `0617e5d` tests d'intégration du parcours.
- **Ticket #9, intégration** ([PR #29](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/29), mergée le 18/12/2026) :
  - `f01c4bb` migrations Turso et préparation de la base au build ;
  - `9b38a54` architecture, journal des décisions et conception ;
  - `599526d` CI complète : tests, types, lint et build ;
  - `f9d4898` tests de la CI à l'heure de Paris.
- **Déploiement :** application en ligne depuis `main` le 18/12/2026, sur <https://ateliers-michel.vercel.app>.
- **Ticket #12 :** [ADR-0002](../adr/0002-architecture.md), architecture, hébergement et base de données ([PR #25](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/25), mergée le 18/12/2026).

## La décision que je défends
**Aucun montant ne vient de l'IA.** Elle lit les notes et propose des ouvrages ; les prix sont calculés par un moteur testé, et le commercial valide avant tout envoi.

- **Pourquoi :** l'IA doit amplifier les compétences de Bruno, pas décider à sa place. Un devis engage l'atelier : son prix doit pouvoir être vérifié et expliqué.
- **Ce qu'elle coûte :** un moteur de calcul à écrire et à tester, et un temps de contrôle humain à chaque étape.

## Ce que j'ai appris
- **Architecture :** l'emplacement compte autant que le code. Avec le serveur et la base dans la même région, une page est passée de 1,5 à 2 s à environ 0,3 s ([architecture](../livrables/architecture.md)).
- **Mise en production :** un test qui passe sur mon ordinateur peut échouer ailleurs. Deux tests de dates échouaient sur GitHub, qui tourne en UTC et non à l'heure de Paris.
- **Méthode :** à six, des tickets, des branches séparées et des PR relues permettent d'avancer en parallèle. L'interface suit la maquette V9 de l'équipe CMO.

## Ce que je ferais autrement
- **Activer la CI complète dès le premier lot.** Nous l'avons activée à la fin, et elle a révélé tard le problème de fuseau et deux erreurs de lint.
- **Garder plus de temps pour comprendre.** Je veux privilégier la compréhension durable à la productivité immédiate, même quand le délai est court.

## Mon usage de l'IA
- **Outil :** Claude Code.
- **Pour quoi faire :** import des lots #2, #7, #8 et #9 (commits et PR), mise en place de la CI complète, déploiement, rédaction de l'ADR-0002 et relevé des prix, pré-remplissage des faits de ce manifeste.
- **Rédaction de ce manifeste :** les rubriques ci-dessus ont été mises en forme avec Claude Code, à partir de mon manifesto et de l'historique du projet.
- **Ce que j'ai vérifié moi-même :** j'ai arbitré le traitement des deux erreurs de lint dans la CI. Je reste responsable de la vérification, de la qualité et de la pertinence des résultats obtenus.

### Mon manifesto d’usage de l’intelligence artificielle

> L’IA doit amplifier mes compétences, et non devenir la condition de leur existence.

#### PRÉAMBULE

Pour moi, l’intelligence artificielle est avant tout un moyen d’étendre mes capacités, et non de remplacer mon intelligence. Son utilisation doit me permettre de travailler plus efficacement, d’apprendre davantage et de concrétiser des projets plus ambitieux, sans pour autant perdre mon autonomie intellectuelle et technique. Je souhaite devenir un professionnel capable de travailler avec l’IA, mais également capable de travailler sans elle.

#### 01 CE QUE JE FAIS AUJOURD’HUI

Je suis étudiant en Data et Intelligence Artificielle à HETIC, avec un profil à la fois technique et entrepreneurial.

En parallèle de mes études, je participe à des projets de développement d’applications, d’automatisation de processus métiers et de transformation digitale des entreprises. Je travaille notamment sur la conception de solutions technologiques répondant à des problématiques concrètes.

Mes activités quotidiennes impliquent l’analyse des besoins, le développement informatique, la gestion de projet, la recherche de solutions techniques et l’utilisation d’outils d’intelligence artificielle.

#### 02 CE QUE JE SOUHAITE DEVENIR

- Dans 3 ans : devenir un ingénieur Data & IA autonome, capable de concevoir, de développer et de déployer des solutions technologiques fiables.
- Dans 5 ans : évoluer vers un poste d’architecte de solutions IA ou de responsable technique, avec la capacité de piloter des projets complexes et d’encadrer une équipe.
- Dans 10 ans : devenir un entrepreneur technologique accompli, capable de diriger une entreprise innovante et de développer des solutions ayant un impact concret sur la société, notamment en Afrique.

Mon ambition n’est pas simplement de savoir utiliser les nouvelles technologies, mais de comprendre leur fonctionnement pour être capable de créer, d’innover et de prendre des décisions stratégiques.

#### 03 MES DOMAINES DE COMPÉTENCES

Grâce à ma formation et à mes expériences, j’ai acquis des compétences dans les domaines suivants :

- Programmation informatique et logique algorithmique.
- Analyse et manipulation de données.
- Conception fonctionnelle de solutions numériques.
- Analyse des besoins métiers.
- Gestion et coordination de projets.
- Intégration d’API et automatisation de processus.
- Utilisation des outils d’IA générative.

Dans ces domaines, je souhaite conserver une pratique régulière afin de maintenir mes acquis et de rester capable d’évaluer la pertinence des réponses produites par une IA.

#### 04 MES DOMAINES D’APPRENTISSAGE

Je dois encore approfondir certaines compétences essentielles à mon évolution professionnelle :

- Mathématiques et statistiques appliquées à l’IA.
- Machine Learning et Deep Learning.
- Architecture logicielle et systèmes complexes.
- Data Engineering et MLOps.
- Cybersécurité et gouvernance des données.
- Architecture et évaluation des systèmes multi-agents.

Dans ces domaines, je souhaite utiliser l’IA comme un accompagnateur pédagogique. Elle pourra m’expliquer des concepts, me proposer des exercices, analyser mes erreurs et orienter mes recherches, sans systématiquement me fournir la solution finale.

#### 05 CE QUE JE DÉLÈGUE À L’IA

Je considère qu’il est pertinent de déléguer certaines tâches répétitives ou secondaires qui ne constituent pas le cœur des compétences que je souhaite développer.

- Mise en forme de documents : exécution.
- Reformulation et correction : assistance.
- Synthèse de documents : assistance.
- Documentation technique : assistance.
- Génération de tests : assistance sous supervision.
- Tâches administratives répétitives : automatisation.
- Conception et décisions : regard critique, sans substitution.
- Apprentissage : accompagnement pédagogique.

Je reste responsable de la vérification, de la qualité et de la pertinence des résultats obtenus.

#### 06 MES ENGAGEMENTS PERSONNELS

- Réfléchir par moi-même avant de solliciter une IA.
- Ne pas utiliser une solution technique sans en comprendre le fonctionnement.
- Entretenir régulièrement mes compétences fondamentales.
- Vérifier les informations et les résultats générés.
- Respecter la confidentialité des données.
- Être transparent sur mon utilisation de l’intelligence artificielle.
- Privilégier la compréhension durable à la productivité immédiate.

#### CONCLUSION

Je ne souhaite pas devenir un professionnel performant uniquement lorsqu’il est accompagné d’une intelligence artificielle. Je souhaite construire une expertise personnelle suffisamment solide pour que l’IA devienne un véritable levier de performance. La rapidité d’exécution ne doit jamais se faire au détriment de la compréhension. Mon objectif est de trouver un équilibre entre autonomie, apprentissage et efficacité professionnelle.

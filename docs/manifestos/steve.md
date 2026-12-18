# Manifeste — Steve

**Rôle :** chef de projet / PO · **Tickets :** #1, #10, #11 · **PR :** #27

## Ce que j'ai fait
- **Cadrage (#1, terminé) :** plan par vagues, un prompt par personne, conventions, modèles de PR, de ticket, d'ADR et de manifeste (commit `c6edb67`).
- **Tickets :** création des 17 tickets du projet, avec responsable et étiquettes.
- **Relecture et merge :** huit PR approuvées puis mergées : #18 (CI), #19 (socle), #20 (IA et relevé), #21 (interface), #22 (authentification), #23 (calcul et PDF), #24 (dossier business), #25 (ADR-0002).
- **Décision documentée (#11) :** [ADR-0001, méthode de consolidation des deux prototypes](../adr/0001-methode-de-consolidation-des-deux-prototypes.md) (commit `510f0dd`).
- **En cours à la rédaction de ce manifeste :** README final, livrables et release v1.0.0 (#10).

## La décision que je défends
**Garder une seule base plutôt que fusionner deux prototypes.** Stéphane et Chantal avaient chacun construit une réponse solide. Mais le même chantier sortait à 2 110,49 € HT dans l'un et à 2 208,63 € HT dans l'autre, parce que les règles de calcul différaient. Fusionner les codes, c'était livrer à Bruno un outil dont on ne sait plus quel prix est le bon.

Ce choix a un coût : l'export d'agenda, l'export ProDevis simulé et la transcription locale de Chantal attendent la V2. Je préfère un parcours complet et vérifiable à une liste de fonctions plus longue.

## Ce que j'ai appris
- **Technique :** deux bons prototypes ne s'additionnent pas. Avant de comparer les écrans, il faut comparer les règles métier et les modèles de données.
- **Méthode :** pour travailler à six en parallèle, le découpage compte plus que la vitesse. Des chemins séparés, un ticket et une branche par lot : chacun avance sans attendre les autres.
- **Collaboration avec les CMO :** leur maquette a servi de référence commune. Notre rôle était de la mettre en production, pas de la réinventer.

## Ce que je ferais autrement
- Créer le dépôt commun, les tickets et les règles dès le premier jour, et non le jour du rendu.
- Lancer toute la suite de tests dans la CI dès le premier lot, au lieu de l'activer à la fin.
- Écrire dans chaque approbation ce que j'ai vérifié. Certaines des miennes, comme sur #19 et #24, sont trop courtes pour servir de preuve.

## Mon usage de l'IA
- **Outil :** Claude (Anthropic).
- **Pour quoi faire :** comparer les prototypes, préparer le plan et les prompts de l'équipe, m'aider à relire les PR, rédiger l'ADR-0001 et ce manifeste.
- **Ce que j'ai décidé :** la base retenue, l'organisation du groupe par tickets et par prompts, et chaque merge.

### Mon manifesto d'usage de l'intelligence artificielle

> L'IA peut préparer mes décisions. Elle ne les signe pas à ma place.

**Préambule.** J'utilise l'IA pour aller plus vite de l'idée au produit. Mais un livrable qui porte mon nom, je dois pouvoir l'expliquer et le défendre sans elle.

**01. Ce que je fais aujourd'hui.** Je suis data analyst en alternance chez Michelin et étudiant en Mastère Data & IA à HETIC, après un cursus d'ingénieur en informatique à l'ISTY. Je mène aussi des projets d'applications, d'automatisation et de vulgarisation de la data et de l'IA.

**02. Ce que je souhaite devenir.** D'abord chef de projet data ou data product manager, puis Head of Data, avec une dimension entrepreneuriale. Je veux relier un besoin métier, une équipe et une solution qui tourne vraiment.

**03. Les compétences que je garde en main.** Cadrer un besoin, piloter un groupe, analyser des données, automatiser un processus et expliquer simplement un sujet technique. Je continue à les pratiquer moi-même, sinon je ne saurai plus juger ce que l'IA me propose.

**04. Ce que j'apprends encore.** Le machine learning, le traitement de données en continu et l'anglais. Ici, l'IA me sert de tuteur : l'intuition, le concept, un exemple, un exercice que je fais, puis la correction.

**05. Ce que je délègue à l'IA.**

| Tâche | Part de l'IA |
|---|---|
| Mise en forme, reformulation, synthèse | Exécution, puis relecture |
| Documentation, code répétitif, tests | Proposition sous supervision |
| Comparaison de solutions, relecture de PR | Second avis |
| Choix d'architecture, priorités, merge | Avis au plus : je décide |

**06. Mes engagements.**
- Formuler le problème avant d'ouvrir une IA.
- Ne pas livrer ce que je ne sais pas expliquer.
- Vérifier chaque chiffre à sa source, ou écrire « à vérifier ».
- Ne jamais confier à une IA un secret ou une donnée confidentielle.
- Dire clairement quand et comment je l'ai utilisée, et créditer le travail des autres.

**Conclusion.** Je ne veux pas être celui qui utilise le plus d'IA, mais celui qui sait quand lui faire confiance, quand la contredire et quand s'en passer.

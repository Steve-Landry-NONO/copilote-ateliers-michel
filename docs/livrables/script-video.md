# Vidéo de soutenance — conducteur et chapitres

**Version rendue :** [voir la vidéo sur Google Drive](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link) · 9 min 40 s · MP4, 1080p.

## Chapitres de la vidéo montée

| Début | Intervenant | Sujet |
|---|---|---|
| 00:00 | Steve Landry NONO | Contexte métier |
| 01:26 | Chantal CAMARA | IA et contrôle humain |
| 02:42 | Steve Landry NONO | Parcours illustré : relevé, fiche, devis et relances |
| 05:27 | Chantal CAMARA | Architecture, garde-fous et qualité |
| 07:01 | Maëva QUENUM | Calcul déterministe et dossier business |
| 08:48 | Steve Landry NONO | Limites et conclusion |

Le montage utilise les voix originales de l'équipe, des captures authentiques de l'application et des repères animés. Les clics illustrent le parcours ; ce n'est pas une captation interactive en temps réel. Les sous-titres sont partiels. Les données restent fictives et les gains présentés sont des hypothèses à mesurer.

## Conducteur initial (préparation du tournage, conservé pour mémoire)

Démo à tourner **depuis l'URL publique** : https://ateliers-michel.vercel.app/. Les intervenants sont une proposition, à ajuster entre nous.

| Partie | Durée | Qui parle | Phrase clé |
|---|---|---|---|
| 1. Le métier | 0:00 → 2:00 | Steve | « Nous estimons qu'un devis prend 75 minutes, et le client n'attend pas. » |
| 2. La démo | 2:00 → 6:00 | Stéphane, puis Ludovic | « L'outil prépare, le commercial décide. » |
| 3. Les choix techniques | 6:00 → 8:00 | Chantal, puis Harrold | « L'IA lit les notes, mais c'est une calculatrice testée qui fait les prix. » |
| 4. Le chiffrage et l'impact | 8:00 → 9:30 | Maeva | « Notre scénario central libère 1 100 heures par an. » |
| 5. Limites et suite | 9:30 → 10:00 | Steve | « L'IA prépare, l'humain décide. » |

## Avant de tourner

- Vérifier que la démo s'ouvre et que la lecture par l'IA répond : le quota gratuit est partagé.
- Recopier à la main les [notes du scénario 1](../../plateforme/docs/exemples/notes-scenario1.txt), puis les photographier.
- Se connecter **avant** de lancer l'enregistrement. Ne jamais filmer un mot de passe, une clé ou `.env.local`.
- Vérifier le mode d’envoi : sans SMTP, l’envoi est simulé ; avec SMTP, confirmer la redirection vers une adresse contrôlée par l'équipe. Ne jamais envoyer de devis à un client réel pendant la démo.
- Dans « Logistique », tester « Calculer le trajet ». En cas d'échec BAN/OSRM, saisir manuellement la durée et les kilomètres avec les valeurs fictives de référence. Ne pas présenter ces valeurs comme un résultat calculé en direct.
- Faire un passage complet à blanc. Si l'IA ne répond pas, saisir les ouvrages à la main : c'est le mode de secours prévu.

## 1. Le métier (2 min) — Steve

| Temps | À l'écran | Ce qu'on dit |
|---|---|---|
| 0:00 | Titre, puis l'écran « Ma journée » | « Bruno dirige Les Ateliers Michel, une menuiserie du Maine-et-Loire. Nous sommes l'équipe SIJM. » |
| 0:20 | Photo des notes manuscrites | « Tout commence par des notes prises chez le client. De retour au bureau, il faut chercher les prix, calculer la pose, la TVA et le trajet, puis rédiger. » |
| 0:50 | Tableau « avant » du [rapport de temps gagné](time-saved-report.md) | « Nous estimons ce travail à 75 minutes par devis, pour environ 1 100 devis par an, avec ProDevis et trois tableurs. » |
| 1:15 | Même écran | « Le client demande en moyenne trois devis. Celui qui répond tard perd souvent le chantier. » |
| 1:35 | Maquette V9 | « Les CMO ont prouvé l'idée avec un prototype n8n. Pour que toute l'équipe de Bruno s'en serve chaque jour, il fallait un vrai produit : des comptes, un suivi et des calculs testés. » |

**Phrase clé :** « Nous estimons qu'un devis prend 75 minutes, et le client n'attend pas. »

## 2. La démo (4 min) — Stéphane, puis Ludovic

Scénario 1 du [README](../../README.md#rejouer-les-scénarios), avec le compte de Bruno.

| Temps | À l'écran | Action | Ce qu'on dit |
|---|---|---|---|
| 2:00 | Ma journée | Ouvrir la visite de **Luc Pasquier** | « Bruno voit ses visites, ses relances et les prix en attente. » |
| 2:15 | Relevé | Déposer la photo des notes, lancer la lecture | « L'IA lit l'écriture et propose les ouvrages. » |
| 2:45 | Ouvrages | Montrer une cote, la corriger, continuer | « **Contrôle 1 :** le commercial vérifie chaque cote. L'IA n'a donné aucun prix. » |
| 3:15 | Logistique | Trois poseurs, accès difficile ; calculer le trajet ou saisir les minutes et kilomètres à la main | « Le temps de trajet alimente le calcul. Si le service ne répond pas, le commercial garde la main. » |
| 3:35 | Fiche | Montrer l'alerte 213 / 215 cm, puis valider | « **Contrôle 2 :** l'outil signale une cote hors standard. Le commercial corrige ou valide. » |
| 4:10 | Devis | Faire défiler le PDF | « Le devis reprend la fiche, avec les schémas cotés et le bon pour accord. » |
| 4:35 | Message | Relire, vérifier le mode simulé ou la redirection de démo, puis confirmer | « **Contrôle 3 :** rien ne part sans validation humaine. En mode simulé, aucun e-mail n'est envoyé ; en mode réel de démo, il est redirigé vers l'équipe. » |
| 5:00 | Relances | Montrer un client à rappeler, « Noter un appel » | « La relance est programmée toute seule. » |
| 5:30 | Performances | Passer de 7 à 30 jours | « Bruno suit les devis envoyés et signés. Ces chiffres sont fictifs. » |

**Phrase clé :** « L'outil prépare, le commercial décide. »

À ne pas faire : présenter le « temps moyen de création » de l'écran Performances comme une mesure. Il vient des données de démonstration.

## 3. Les choix techniques, expliqués simplement (2 min) — Chantal, puis Harrold

À l'écran : le schéma d'architecture du README, puis le tableau des ADR.

| Décision | En clair |
|---|---|
| [ADR-0001](../adr/0001-methode-de-consolidation-des-deux-prototypes.md) · Une seule base | « Nous avions deux prototypes. Nous avons fini le plus avancé plutôt que d'en assembler deux le dernier jour. » |
| [ADR-0002](../adr/0002-architecture.md) · Un seul site web | « Rien à installer, rien à synchroniser : tout tient dans un seul site. » |
| [ADR-0003](../adr/0003-modeles-d-ia-et-garde-fous.md) · L'IA et ses limites | « L'IA lit les notes. Si elle se trompe ou tombe en panne, on corrige ou on saisit à la main. » |
| [ADR-0004](../adr/0004-calcul-deterministe-et-generation-du-pdf.md) · Le calcul | « L'IA lit les notes, mais c'est une calculatrice testée qui fait les prix. » |
| [ADR-0005](../adr/0005-calcul-du-trajet-et-envoi-des-e-mails.md) · Trajet et e-mails | « Nous utilisons BAN et OSRM pour la démo, avec repli manuel ; l'envoi est simulé ou redirigé après validation du commercial. L'ancienne URL BAN doit être migrée. » |
| [ADR-0006](../adr/0006-authentification-et-integration-continue.md) · Accès et contrôles | « Chaque commercial ne voit que ses clients, et un robot vérifie chaque modification du logiciel. » |

**Phrase clé :** « L'IA lit les notes, mais c'est une calculatrice testée qui fait les prix. »

## 4. Le chiffrage et l'impact (1 min 30) — Maeva

À l'écran : les tableaux du [dossier business](../business/dossier-business.md). Dire « hypothèse » ou « scénario » à chaque chiffre.

| Sujet | Chiffre à montrer | Ce qu'on dit |
|---|---|---|
| Temps gagné | De 75 à 15 min, soit 1 100 h par an | « C'est notre scénario central, pour 1 100 devis. Dans le scénario prudent, le gain est de 350 heures. » |
| Valeur | 49 500 € par an à 45 €/h | « C'est du temps rendu à l'équipe, pas un chiffre d'affaires garanti. » |
| Coût | 0 €/mois d'abonnements en démo ; ≈ 25,63 $/mois en payant | « Avant surcoûts, taxes et autres services. » |
| Comparaison | ProDevis START 75 € HT/mois, multi-utilisateurs 175 € HT/mois | « Ces tarifs sont anciens et à reconfirmer. Notre outil complète ProDevis, il ne le remplace pas. » |
| Retour sur investissement | ≈ 0,25 mois, avec 50 €/mois et 1 000 € de mise en service | « C'est théorique : il faut que tout le temps libéré soit bien utilisé. » |

**Phrase clé :** « Notre scénario central libère 1 100 heures par an. La prochaine étape est de le mesurer chez Bruno. »

## 5. Limites et suite (30 s) — Steve

À l'écran : le tableau des limites du README, puis « Ma journée ».

- Toutes les données sont fictives, et ProDevis n'est pas connecté. La migration BAN reste à réaliser ; le trajet peut être saisi à la main.
- Le graphe de connaissances et le RAG restent des pistes pour la V2.
- Le [backlog V2](../backlog-v2.md) prévoit l'export d'agenda, l'export vers ProDevis et la transcription locale des mémos.

**Phrase clé :** « L'IA prépare, l'humain décide. »

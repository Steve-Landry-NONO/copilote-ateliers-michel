# Copilote des Ateliers Michel
**Du relevé de chantier au devis envoyé, en un seul outil**

Hackathon HETIC « AI Agents for Founders » · Mastère Data & IA (MD5) × CMO · équipe SIJM · 18 décembre 2026

**[Ouvrir la démo](https://ateliers-michel.vercel.app/)** · **[Voir la vidéo de soutenance (9 min 40 s)](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link)** · **Notre client :** [Les Ateliers Michel](https://www.lesateliersmichel.fr/)

[![CI](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/actions/workflows/ci.yml)

[Le business](#le-business-en-une-minute) · [Le produit en images](#le-produit-en-images) · [Architecture](#architecture) · [Choix techniques](#choix-techniques) · [Lancer en local](#lancer-en-local) · [Notre équipe](#notre-équipe) · [Limites](#limites-connues)

![Écran « Ma journée » : prochaine visite, dossiers à traiter et indicateurs](docs/assets/readme/01-ma-journee.png)

## Le contexte

Bruno dirige Les Ateliers Michel, une menuiserie du Maine-et-Loire. Après chaque visite, ses commerciaux reprennent leurs notes manuscrites, cherchent les prix, calculent la pose et la TVA, puis rédigent le devis au bureau.
L'équipe CMO SIJM (Inès El Madini, Jade Houas, Sarah Ladjnef et Maude Calcul) a étudié ce métier, prouvé l'idée avec un prototype n8n et dessiné la maquette.
L'équipe MD5 Data & IA (Steve, Stéphane, Maeva, Chantal, Ludovic et Harrold) en a fait une application en ligne, testée et documentée.

> **Données 100 % fictives.** Les clients, les prix, les devis et les indicateurs visibles dans la démo, dans les captures et dans ce dépôt sont inventés pour l'exercice. Ils ne décrivent pas l'activité réelle de l'entreprise.

## Le business en une minute

| Question | Réponse | Nature du chiffre |
|---|---|---|
| **Quel est le problème ?** | Un devis prend environ **75 min**, dont 20 min de recherche et 15 min de calcul. Une réponse tardive laisse le client choisir un concurrent. | Estimation |
| **Combien gagne-t-on par devis ?** | De 75 à 15 min, soit **60 min** | Scénario central, cible à mesurer |
| **Et sur un an ?** | **1 100 h**, soit **49 500 €** de temps à 45 €/h, pour 1 100 devis | Scénario central, taux à valider |
| **Combien coûte l'outil ?** | **0 €/mois** d'abonnements pour la démo ; **≈ 25,63 $/mois** en version payante, avant surcoûts et taxes | Tarifs officiels du 18/12/2026 |
| **Quand est-ce rentable ?** | Retour théorique en **≈ 0,25 mois**, avec un budget de 50 €/mois et 1 000 € de mise en service | Hypothèse |

Le scénario prudent (600 devis, de 45 à 10 min) donne 350 h par an, soit 15 750 € au même taux.

Ce temps libéré n'est ni un chiffre d'affaires garanti ni une économie de salaire automatique. Aucun gain n'a encore été chronométré chez Bruno.

[Dossier business complet](docs/business/dossier-business.md) · [Calcul rejouable](docs/business/calcul_gains.py) · [Protocole de mesure du temps gagné](docs/livrables/time-saved-report.md)

## Notre réponse

```mermaid
flowchart LR
  A["Relevé<br/>notes, photos, mémo"] --> B["Lecture par l'IA<br/>ouvrages et cotes, sans prix"]
  B --> C{{"Contrôle 1<br/>cotes confirmées"}}
  C --> D["Moteur de calcul<br/>sans IA"]
  D --> E{{"Contrôle 2<br/>fiche validée"}}
  E --> F["Devis PDF<br/>et message préparé"]
  F --> G{{"Contrôle 3<br/>message relu et envoyé"}}
  G --> H["Relances<br/>et performances"]
```

| Principe | Ce que cela change pour Bruno | Preuve |
|---|---|---|
| **L'IA lit, elle ne chiffre jamais** | Les prix viennent d'un moteur de calcul : mêmes données, même montant | [`calcul/fiche.ts`](plateforme/src/lib/calcul/fiche.ts), [ADR-0004](docs/adr/0004-calcul-deterministe-et-generation-du-pdf.md) |
| **Rien ne part sans un humain** | Le commercial valide les cotes, la fiche, puis l'envoi | [Human Judgment](docs/livrables/human-judgment.md) |
| **L'outil marche aussi sans IA** | Si la lecture échoue, les ouvrages se saisissent à la main | [ADR-0003](docs/adr/0003-modeles-d-ia-et-garde-fous.md) |
| **Chacun voit ses dossiers** | Bruno voit toute l'équipe, un commercial voit son portefeuille | [`acces.ts`](plateforme/src/lib/acces.ts), [ADR-0006](docs/adr/0006-authentification-et-integration-continue.md) |

## Le produit en images

Le parcours ci-dessous suit un client fictif, Luc Pasquier : deux fenêtres et une porte-fenêtre à Angers, au 3ᵉ étage sans ascenseur. Les captures viennent de l'application lancée en local avec les données de démonstration. Les ouvrages y sont saisis à la main, sans appel à l'IA.

### 1. Relever les ouvrages

Le commercial joint ses notes, vérifie chaque ouvrage et voit le prix se construire à droite.

![Étape Ouvrages : notes jointes, cotes de la fenêtre et résumé chiffré](docs/assets/readme/02-releve-ouvrages.png)

### 2. Contrôler la fiche

Ici, la porte-fenêtre mesure 213 cm de haut, contre 215 cm au catalogue. L'outil le signale avant la commande.

![Étape Fiche : taux de TVA, alerte sur une cote et total à valider](docs/assets/readme/03-fiche-de-controle.png)

### 3. Relire le devis et le message

Le PDF reprend les montants de la fiche validée, au centime près. Le message est prêt, et l'envoi attend le clic du commercial.

| Devis PDF | Message à relire |
|---|---|
| ![Première page du devis PDF, avec les schémas cotés et le total](docs/assets/readme/04-devis-pdf.png) | ![Fenêtre « Relire le message » avec le PDF joint](docs/assets/readme/05-message.png) |

### 4. Suivre jusqu'à la signature

| Dossiers par étape | Relances du matin |
|---|---|
| ![Dossiers classés par étape](docs/assets/readme/06-dossiers-kanban.png) | ![Liste des clients à rappeler](docs/assets/readme/07-relances.png) |
| **Performances de l'équipe** | **Agenda de la semaine** |
| ![Indicateurs commerciaux sur 30 jours](docs/assets/readme/08-performances.png) | ![Visites et rappels de la semaine](docs/assets/readme/09-agenda.png) |

## Architecture

Une seule application Next.js regroupe les écrans, les services et le moteur de calcul. Elle est hébergée sur Vercel, avec une base Turso (SQLite hébergé).

```mermaid
flowchart LR
  subgraph Navigateur["Navigateur (ordinateur ou tablette)"]
    UI[Écrans de la maquette CMO V9<br/>Ma journée · Agenda · Relevé · Fiche · Devis<br/>Dossiers · Relances · Performances · Réglages]
  end

  subgraph Vercel["Vercel — application Next.js 16"]
    R[Routes API + Server Actions<br/>session signée, contrôle d'accès par rôle]
    S[Services métier<br/>relevé, fiche, devis, relances, équipe, tarifs]
    M[Moteur de calcul<br/>centimes entiers, sans IA]
    G[Garde-fous IA<br/>schémas Zod, nettoyage des notes,<br/>refus de tout montant]
    P[Générateur PDF<br/>devis + schémas 2D]
  end

  subgraph IA["IA — offres gratuites"]
    GE[Gemini<br/>vision : photo des notes, mémo, tarifs PDF]
    GQ[Groq<br/>texte, en secours]
  end

  subgraph Ext["Services publics gratuits"]
    BAN[Base Adresse Nationale<br/>géocodage]
    OSRM[OSRM<br/>temps de trajet]
  end

  DB[(Turso — SQLite hébergé<br/>contacts, relevés, devis,<br/>catalogue, paramètres)]
  SMTP[Gmail SMTP<br/>envoi du devis PDF]

  UI -->|HTTPS| R --> S
  S --> M
  S --> G --> GE
  G -.secours.-> GQ
  S --> BAN & OSRM
  S --> P
  S --> DB
  S --> SMTP
```

| Couche | Technologies | Où regarder |
|---|---|---|
| Interface | Next.js 16, React 19, styles de la maquette V9 | [`src/app`](plateforme/src/app), [`src/components`](plateforme/src/components) |
| Services métier | TypeScript, validation Zod | [`src/lib`](plateforme/src/lib) |
| Calcul | Fonctions pures, montants en centimes entiers | [`src/lib/calcul`](plateforme/src/lib/calcul) |
| IA | Gemini pour lire, Groq en secours pour le texte | [`src/lib/ia`](plateforme/src/lib/ia) |
| Données | Prisma 7, SQLite en local, Turso en ligne | [`prisma/schema.prisma`](plateforme/prisma/schema.prisma) |
| Documents | PDF générés par `@react-pdf/renderer` | [`src/lib/pdf`](plateforme/src/lib/pdf) |
| Qualité | Vitest, TypeScript, ESLint, GitHub Actions | [`tests`](plateforme/tests), [`ci.yml`](.github/workflows/ci.yml) |

[Architecture détaillée et parcours d'un devis](docs/livrables/architecture.md) · [Journal des décisions](docs/livrables/decisions-techniques.md)

## Choix techniques

Chaque décision compare plusieurs options sur le coût, la robustesse et la pertinence pour Bruno.

| Décision | Auteur | Ce que nous avons retenu |
|---|---|---|
| [ADR-0001](docs/adr/0001-methode-de-consolidation-des-deux-prototypes.md) · Consolidation | Steve | Garder une seule base plutôt que fusionner deux prototypes le jour du rendu |
| [ADR-0002](docs/adr/0002-architecture.md) · Architecture | Stéphane | Une seule application sur Vercel, avec une base Turso : un seul déploiement à maintenir |
| [ADR-0003](docs/adr/0003-modeles-d-ia-et-garde-fous.md) · IA et garde-fous | Chantal | Gemini lit le relevé, Groq secourt le texte, et les montants restent hors de l'IA |
| [ADR-0004](docs/adr/0004-calcul-deterministe-et-generation-du-pdf.md) · Calcul et PDF | Maeva | Calculer en centimes entiers et produire le PDF depuis la fiche validée |
| [ADR-0005](docs/adr/0005-calcul-du-trajet-et-envoi-des-e-mails.md) · Trajet et e-mails | Ludovic | BAN et OSRM pour la démo, saisie manuelle en secours et SMTP redirigé ; migration de l'URL BAN à réaliser |
| [ADR-0006](docs/adr/0006-authentification-et-integration-continue.md) · Accès et CI | Harrold | Une authentification sans abonnement et une CI qui bloque les secrets |

## Lancer en local

Prérequis : Node.js 22 ou plus récent.

```bash
git clone https://github.com/Steve-Landry-NONO/copilote-ateliers-michel.git
cd copilote-ateliers-michel/plateforme
npm install
cp .env.example .env.local      # puis renseigner les valeurs ci-dessous
npx prisma generate             # génère le client de base de données
npx prisma migrate dev          # crée prisma/dev.db
npx prisma db seed              # données fictives, aux dates du jour
npm run dev                     # http://localhost:3000
```

Le fichier `.env.local` n'est jamais committé.

| Variable | Rôle |
|---|---|
| `SESSION_SECRET` | Chaîne aléatoire longue, qui signe le cookie de session |
| `DEMO_MOT_DE_PASSE` | Mot de passe des comptes de démo (10 caractères minimum), à renseigner **avant** le chargement des données |
| `GEMINI_API_KEY` | Clé Google AI Studio, offre gratuite : lecture des notes, photos et tarifs PDF |
| `GROQ_API_KEY` | Clé Groq, offre gratuite : repli pour les tâches de texte |
| `GEMINI_MODEL`, `GROQ_MODEL` | Modèles utilisés (valeurs par défaut dans `.env.example`) |
| `SMTP_…`, `MAIL_…` | Facultatif. Sans configuration SMTP complète, l'envoi est simulé. Pour tout envoi réel en démo, configurer `MAIL_REDIRECTION` vers une boîte contrôlée par l'équipe |

Sans clé d'IA, l'application reste utilisable : les ouvrages se saisissent à la main, et les tarifs Excel ou CSV s'importent par correspondance des noms de colonnes.

**Vérifier le code :** `npx vitest run` lance les **298 tests** (35 fichiers). `npm run build` compile l'application.

## Comptes de démo

Sur l'écran de connexion, choisir un profil remplit l'e-mail. Le mot de passe n'est pas publié ici : demandez-le à l'équipe.

| Compte | Rôle | Voit |
|---|---|---|
| Bruno L. | Administrateur | Toute l'équipe, Fournisseurs, Paramètres, Équipe |
| Anaïs R. | Commerciale | Son portefeuille, et celui qu'elle remplace pendant une absence |
| Nicolas B. | Commercial | Son portefeuille, avec la même règle de remplacement |

## Rejouer les scénarios

Les notes d'exemple sont fictives. Pour tester la lecture par l'IA, recopiez-les à la main puis photographiez-les.

**Scénario 1 : Angers, 3 ouvrages, 3 poseurs** ([notes](plateforme/docs/exemples/notes-scenario1.txt))
1. Se connecter avec le compte Bruno → Ma journée → visite de Luc Pasquier → « Ouvrir le relevé ».
2. Déposer la photo des notes, puis vérifier les ouvrages et leurs cotes. Compléter le contexte : dépose totale, 3ᵉ étage sans ascenseur, accès difficile. Dans « Logistique », calculer le trajet ; si BAN/OSRM ne répond pas, saisir la durée et les kilomètres manuellement avec des valeurs fictives de référence.
3. Contrôler la fiche et ses alertes « À vérifier », corriger au besoin, puis valider.
4. Relire le devis PDF, préparer le message, puis confirmer l'envoi : simulé sans SMTP, ou redirigé vers la boîte de l'équipe après vérification de la configuration de démo.
5. Retrouver le dossier dans Relances à l'échéance, et ses chiffres dans Performances.

Résultat attendu : **2 110,49 € HT / 2 226,57 € TTC** (TVA 5,5 %), avec le trajet de référence du test (22,35 min). Le total varie légèrement si le trajet change. Le cahier des charges annonçait 2 192,16 € HT ; l'écart vient des corrections E1 à E7 qu'il demandait, expliquées dans la [conception](docs/superpowers/specs/2026-12-18-plateforme-devis-menuiserie-design.md).

**Scénario 2 : Saumur, rénovation, fournisseur hors accord** ([notes](plateforme/docs/exemples/notes-scenario2.txt))
Cliquer sur « Nouveau relevé » et saisir le client fictif des notes, une fenêtre en bois de 145 × 110 cm, le fournisseur Millet et une pose en rénovation. Le trajet dépasse 45 min, ce qui déclenche le forfait de déplacement. Millet n'est plus sous accord, d'où l'alerte « hors accord ».

## Notre équipe

| Membre | Rôle | Lots et tickets | PR |
|---|---|---|---|
| **Steve Landry NONO** | Chef de projet, PO | Cadrage, ADR-0001, README et livrables · [#1][i1] [#10][i10] [#11][i11] | [#27][p27] [#33][p33] |
| **Stephane DOMI** | Tech lead | Socle, interface, intégration et déploiement, ADR-0002 · [#2][i2] [#8][i8] [#9][i9] [#12][i12], import du lot [#7][i7] | [#19][p19] [#21][p21] [#25][p25] [#26][p26] [#29][p29] [#32][p32] |
| **Maeva QUENUM** | Métier, calcul et business | Moteur de calcul, PDF, dossiers, dossier business, ADR-0004 · [#4][i4] [#14][i14] [#17][i17] | [#23][p23] [#24][p24] [#31][p31] |
| **Chantal CAMARA** | IA et garde-fous | Relevé, import de tarifs, exploration Supabase, ADR-0003 · [#5][i5] [#13][i13] | [#20][p20] [#28][p28] |
| **Harrold NWAGOUM WAMENE** | Sécurité et qualité | Authentification, accès, CI, ADR-0006 · [#3][i3] [#6][i6] [#16][i16] | [#18][p18] [#22][p22] [#30][p30] |
| **Ludovic TUEKAM** | Parcours et API | Lot parcours/API [#7][i7] attribué, exécuté par Stéphane ; ADR-0005 et manifeste [#15][i15] | [#34][p34] |

Le code du lot #7 a été importé par Stéphane, son auteur d'origine, car l'environnement de Ludovic n'avait pas accès à GitHub ([explication](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/7)).

**Équipe CMO SIJM :** Inès El Madini, Jade Houas, Sarah Ladjnef et Maude Calcul, pour l'étude du métier, le prototype n8n et la maquette V9.

**Encadrement pédagogique :** nous remercions **Hakim HORAIRY**, notre encadreur pédagogique, pour son accompagnement.

**Manifestes individuels :** [Steve](docs/manifestos/steve.md) · [Stéphane](docs/manifestos/stephane.md) · [Maeva](docs/manifestos/maeva.md) · [Chantal](docs/manifestos/chantal.md) · [Harrold](docs/manifestos/Harrold.md) · [Ludovic](docs/manifestos/ludovic.md)

## Comment on a travaillé

Nous avions deux prototypes. Nous avons gardé la [plateforme de Stéphane](https://github.com/Killroy27/ateliers-michel-plateforme) comme base, figée au tag `gel-import`, puis repris du [prototype de Chantal](https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel) le contrôle anti-secrets, l'exploration Supabase et le backlog V2.

1. **Un ticket par lot**, avec un responsable et des chemins séparés.
2. **Une branche et une pull request par ticket**, avec des commits atomiques.
3. **Une relecture par Steve** et une CI verte avant chaque merge. Steve merge ses propres PR en administrateur.
4. **Un merge commit**, jamais de squash, pour garder l'historique lisible.

| État de référence au 18/12/2026, avant la PR de clôture | Valeur |
|---|---:|
| Tickets fermés (terminés) | 17 sur 17 |
| Pull requests mergées | 17 |
| Commits sur `main` (dont merges) | 80 (18) |
| Tests automatisés réussis | 298 sur 298 ([CI #42](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/actions/runs/50309544239)) |

Repère historique avant la PR du README (18/12/2026, 14 h) — commits par personne, merges compris (`git shortlog -sn`) : Steve 19, Stéphane 19, Harrold 9, Chantal 8, Maeva 7. Ce nombre mesure l'activité dans ce dépôt, pas la valeur du travail. Une partie du code a été écrite dans les dépôts d'origine, et ses auteurs sont crédités dans les commits.

La CI lance à chaque PR le contrôle anti-secrets, les tests, la vérification des types, le lint et la compilation. Deux règles de lint restent en avertissement sur du code importé.

[Plan de consolidation](docs/pilotage/PLAN.md) · [Contribuer](CONTRIBUTING.md) · [Tickets](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues?q=is%3Aissue) · [Pull requests](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pulls?q=is%3Apr)

## Limites connues

| Limite actuelle | Évolution prévue |
|---|---|
| Les photos sont stockées dans un espace temporaire de Vercel. | Stockage objet (Vercel Blob ou S3) |
| Le quota gratuit d'IA est partagé par tous les testeurs. | Clés payantes ou quota par atelier |
| Turso et SQLite ne permettent qu'une écriture à la fois. | PostgreSQL dès qu'il y aura plusieurs ateliers actifs |
| L'écran de connexion liste les profils pour la démo. | Retirer cette liste avant un usage réel |
| Le temps gagné est une cible, pas une mesure. | Trois passages chronométrés, puis un essai chez Bruno |
| Certaines règles de calcul et de TVA restent à valider. | Validation métier et fiscale avant production ([ADR-0004](docs/adr/0004-calcul-deterministe-et-generation-du-pdf.md)) |
| L'ancienne URL de géocodage BAN peut être indisponible ; OSRM démo est sans garantie de service. | Migrer BAN vers la Géoplateforme, tester le trajet en démo ; saisir les minutes et kilomètres manuellement en cas d'échec ([ADR-0005](docs/adr/0005-calcul-du-trajet-et-envoi-des-e-mails.md)) |
| ProDevis n'est pas connecté, faute d'accès API démontré. | Export simulé à étudier ([backlog V2](docs/backlog-v2.md)) |
| Le graphe de connaissances et le RAG du kick-off ne sont pas inclus. | Piste pour la V2 |

## Usage de l'IA

**Dans le produit :** Gemini lit les notes, les photos et les tarifs. Groq prend le relais pour le texte. Aucun des deux ne calcule un prix ni n'envoie un message.

**Pour le construire :** nous avons utilisé des assistants d'IA pour le code, les tests et la documentation. Les prompts qui ont servi à monter ce dépôt sont publics, dans [`docs/pilotage`](docs/pilotage/).

[AI Disclosure](docs/livrables/ai-disclosure.md) · [IA responsable](docs/livrables/responsible-ai.md) · [Human Judgment](docs/livrables/human-judgment.md)

## Explorer le dossier

| Vous cherchez… | Allez voir |
|---|---|
| Le métier et les chiffres | [Dossier business](docs/business/dossier-business.md), [temps gagné](docs/livrables/time-saved-report.md) |
| Le code de l'application | [`plateforme/`](plateforme/) |
| Les décisions | [`docs/adr/`](docs/adr/), [journal](docs/livrables/decisions-techniques.md) |
| La vidéo et la page projet | [Vidéo de soutenance](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link), [conducteur et chapitres](docs/livrables/script-video.md), [page projet en anglais](docs/livrables/project-page-en.md) |
| Clôture du rendu | [Bilan, preuves et dernières vérifications](docs/livrables/cloture-rendu.md) |
| La suite du produit | [Backlog V2](docs/backlog-v2.md), [exploration Supabase](docs/exploration/prototype-supabase.md) |
| Le pilotage du groupe | [`docs/pilotage/`](docs/pilotage/) |

---

*Projet étudiant HETIC MD5 × CMO, décembre 2026. L'IA prépare, l'humain décide.*

[i1]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/1
[i2]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/2
[i3]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/3
[i4]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/4
[i5]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/5
[i6]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/6
[i7]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/7
[i8]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/8
[i9]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/9
[i10]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/10
[i11]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/11
[i12]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/12
[i13]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/13
[i14]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/14
[i15]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/15
[i16]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/16
[i17]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/17
[p18]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/18
[p19]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/19
[p20]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/20
[p21]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/21
[p22]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/22
[p23]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/23
[p24]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/24
[p25]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/25
[p26]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/26
[p27]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/27
[p28]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/28
[p29]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/29
[p30]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/30
[p31]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/31
[p32]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/32
[p33]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/33
[p34]: https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/34

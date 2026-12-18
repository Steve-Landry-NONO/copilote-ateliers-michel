# Architecture de la plateforme de devis — Ateliers Michel

**En une phrase :** une seule application web (Next.js), hébergée sur Vercel avec une base Turso. Elle accompagne le commercial du relevé chez le client jusqu'à l'envoi du devis et aux relances. L'IA lit les notes, mais **aucun montant ne vient de l'IA** : tous les prix sont calculés par un moteur déterministe et testé.

Démo en ligne : https://ateliers-michel.vercel.app (données 100 % fictives).

---

## 1. Vue d'ensemble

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

## 2. Le parcours d'un devis, et où l'humain garde la main

```mermaid
sequenceDiagram
  actor C as Commercial
  participant App as Plateforme
  participant IA as IA (Gemini)
  participant Moteur as Moteur de calcul
  C->>App: Photo des notes manuscrites / mémo / texte
  App->>IA: Lecture seule (les notes sont des données, jamais des instructions)
  IA-->>App: Ouvrages + cotes, SANS prix
  App-->>C: Ouvrages proposés, marqués « à vérifier »
  C->>App: Contrôle 1 — confirme produits et cotes
  App->>Moteur: Catalogue + temps de pose + trajet + TVA
  Moteur-->>App: Fiche chiffrée + alertes (cotes hors standard, TVA…)
  C->>App: Contrôle 2 — corrige ou valide la fiche
  App-->>C: Devis PDF + message pré-rédigé
  C->>App: Contrôle 3 — relit et clique « Envoyer le devis »
  App-->>C: E-mail envoyé avec le PDF, relance programmée
```

Le relevé prend environ 25 minutes avec la plateforme, contre 75 minutes à la main.

## 3. Nos choix et pourquoi

| Besoin | Choix | Pourquoi | Ce qu'on a écarté |
|---|---|---|---|
| Un seul outil pour l'atelier | **Application web sur mesure (Next.js 16, React 19)** | Front et back dans un seul projet : moins de pièces à maintenir, un seul déploiement. Elle reproduit à l'identique la maquette validée par les CMO. | Assembler des outils existants (CRM + logiciel de devis + Zapier) : plusieurs abonnements, des données éclatées. Le logiciel de devis de l'atelier (ProDevi) n'a pas d'API. |
| Des prix justes et vérifiables | **Moteur de calcul pur, en centimes entiers** | Même entrée, même résultat. Il est testé sur le scénario du cahier des charges et ne fait aucune erreur d'arrondi. Un devis engage l'atelier : son montant ne peut pas dépendre d'un modèle de langage. | Faire calculer le prix par l'IA : résultat non reproductible, erreurs possibles, impossible à auditer. |
| Lire des notes manuscrites | **IA derrière une interface unique** : Gemini (vision), Groq en secours | Offres gratuites. Gemini lit les photos et l'audio. Groq prend le relais pour le texte si Gemini tombe. Dans les tests, un faux fournisseur rend les tests gratuits et déterministes. | Un seul fournisseur d'IA : la démo tomberait avec lui. Une IA payante : hors budget. |
| L'IA ne doit pas déraper | **Garde-fous** : réponses validées par schéma Zod, notes nettoyées, tout montant de l'IA refusé | L'IA propose, l'humain confirme. Un ouvrage lu par l'IA reste « à vérifier » tant que le commercial ne l'a pas confirmé. | Faire confiance à la sortie brute du modèle. |
| Stocker les données | **Prisma + SQLite** en local, **Turso** (SQLite hébergé) en ligne | En local : aucune installation, un simple fichier. En ligne, Vercel efface les fichiers à chaque redémarrage : il faut une base hébergée. Turso garde le même moteur SQLite, donc le même schéma et les mêmes migrations : on n'a ajouté qu'un connecteur. L'offre gratuite suffit et s'active en un clic depuis Vercel. | PostgreSQL (Neon, Supabase) : il aurait fallu changer de moteur, refaire les migrations et retester tout le back-end le jour du rendu. C'est l'étape suivante pour une vraie mise en production. |
| Mettre la démo en ligne | **Vercel** | Hébergeur de référence de Next.js : déploiement en une commande, HTTPS, clés stockées comme secrets. Gratuit pour ce volume. | Un VPS : serveur à administrer et à sécuriser soi-même. |
| Un site rapide | **Serveur et base dans la même région** (Virginie, `iad1`) | Une page enchaîne environ 9 requêtes. Avec le serveur à Paris et la base aux États-Unis, chacune traversait l'Atlantique et une page mettait 1,5 à 2 s. Une fois les deux réunis, elle répond en environ 0,3 s. Le seul coût restant est un aller-retour transatlantique par page, de l'ordre de 0,1 s. | Laisser le serveur à Paris : 6 fois plus lent. Recréer la base en Europe (Irlande) : à faire pour une vraie mise en production en France. |
| Plusieurs commerciaux | **Comptes, rôles et portefeuilles** | L'administrateur (Bruno) voit tout. Un commercial voit ses clients, plus ceux d'un collègue qu'il remplace pendant une absence datée. Les mots de passe sont hachés (scrypt). La session est signée (HMAC) dans un cookie httpOnly. Les tentatives de connexion sont limitées. | Un service d'authentification externe (Auth0, Clerk) : une dépendance et un compte de plus pour un besoin simple. |
| Envoyer le devis | **SMTP (Gmail)**, envoyé seulement après relecture | Le PDF part en pièce jointe et la relance se programme toute seule. En démo, chaque e-mail est redirigé vers notre propre boîte : aucun message n'arrive à un tiers, et les adresses fictives sont refusées. Sans configuration SMTP, l'envoi est simulé. | Envoi automatique sans relecture : aucun message ne doit partir sans validation humaine. Un service payant (SendGrid…) : inutile à cette échelle. |
| Calculer le déplacement | **Base Adresse Nationale + OSRM** | API publiques et gratuites. Le temps de trajet réel alimente le chiffrage (déplacement, repas). | Google Maps : payant, clé obligatoire. |
| Préparer plusieurs ateliers | **Un `atelierId` sur chaque donnée** | Le produit peut accueillir d'autres menuiseries sans refonte. | Une base par client : plus lourd à exploiter. |

## 4. Qualité et sécurité

- **296 tests automatisés** (Vitest) : moteur de calcul, droits d'accès, IA simulée, PDF, sécurité. Ils passent tous avant chaque déploiement.
- **Aucun secret dans le code** : les clés d'IA, le mot de passe SMTP et le secret de session sont dans `.env.local` (non versionné) et dans les variables secrètes de Vercel.
- **Données fictives uniquement.** Aucune donnée réelle de client n'est envoyée à un service tiers.
- **Revue de sécurité finale** : les fichiers sont servis seulement s'ils appartiennent au relevé de l'utilisateur, la limitation de connexion ne peut pas être contournée et les adresses e-mail sont contrôlées. Les décisions sont détaillées dans `decisions-techniques.md`.

## 5. Limites connues et suite

| Limite actuelle | Évolution prévue |
|---|---|
| Les photos sont stockées dans un espace temporaire de Vercel. | Stockage objet (Vercel Blob ou S3). |
| Le quota IA gratuit est partagé par tous les testeurs. | Clés payantes ou quota par atelier. |
| Turso et SQLite ne permettent qu'une écriture à la fois. | PostgreSQL dès qu'il y aura plusieurs ateliers actifs. |
| L'écran de connexion liste les profils pour la démo. | Retirer cette liste avant un usage réel. |

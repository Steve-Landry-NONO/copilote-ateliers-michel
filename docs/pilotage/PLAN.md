# Plan de consolidation — Copilote Ateliers Michel

**Rendu : vendredi 18 décembre 2026, 16 h 00.** Livrables : dépôt GitHub · URL déployée · vidéo de 10 min · un manifeste par personne.

**Dépôt final :** `Steve-Landry-NONO/copilote-ateliers-michel` (public).
**Base retenue :** la plateforme de Stéphane (Next.js 16, Prisma/Turso, Vercel, ~3 000 lignes de tests), gelée au tag `gel-import`. Le prototype de Chantal (Next.js + Supabase) apporte le contrôle anti-secrets, la documentation d'exploration et le backlog V2. Ce choix est justifié dans l'ADR-0001.

## Règle d'or
Chaque lot suit le chemin **ticket → branche → commits atomiques détaillés → PR → relecture et validation par Steve → merge (merge commit)**. Les fichiers repris sont copiés à l'identique et l'auteur d'origine est crédité en `Co-authored-by`. **Steve relit, valide et merge toutes les PR.**

## Ordre de passage

| Heure cible | Vague | Qui lance son prompt | Prompt | Attend quoi |
|---|---|---|---|---|
| 12:10 | **0** | Steve | `V0-steve-cadrage.md` : rendre public, inviter, protéger `main` (le reste est fait) | — |
| 12:15 | 0 | **Tout le monde** | Accepter l'invitation GitHub au dépôt | l'invitation de Steve |
| 12:15 | **1** | Stéphane | `V1-stephane-socle.md` (pose d'abord le tag `gel-import`) | dépôt créé |
| 12:15 | 1 | Harold | `V1-harold-ci.md` | dépôt créé |
| 12:35 | — | Steve merge **#2 puis #3** (« Update branch » sur #3 avant) | | relectures |
| 12:40 | **2** | Maëva | `V2-maeva-calcul-pdf.md` | #2 et #3 mergées |
| 12:40 | 2 | Chantal | `V2-chantal-ia-releve.md` | #2 et #3 mergées |
| 12:40 | 2 | Harold | `V2-harold-auth-admin.md` | #2 et #3 mergées |
| 12:40 | 2 | Ludovic | `V2-ludovic-parcours-api.md` | #2 et #3 mergées |
| 12:40 | 2 | Stéphane | `V2-stephane-interface.md` | #2 et #3 mergées |
| 13:30 | — | Steve relit et merge #4 à #8 (ordre indifférent : chemins disjoints) | `RELECTURE.md` | |
| 13:45 | **3** | Stéphane | `V3-stephane-integration.md` puis déploiement | #4 à #8 mergées |
| 13:45 | 3 | Les 6 | `V3-<prénom>-adr-manifeste.md` | #4 à #8 mergées |
| 13:45 | 3 | Maëva | `V3-maeva-business.md` (dossier business, chiffres pour le README et la vidéo, avant 14 h 30) | #4 mergée |
| 14:30 | 3 | Steve | `V3-steve-readme-release.md` puis tag `v1.0.0` | #9 mergée + URL |
| 14:30 → 15:30 | — | Tournage de la vidéo (10 min, démo depuis l'URL) | `docs/livrables/script-video.md` | URL en ligne |
| 15:30 → 16:00 | — | Marge, manifestes finalisés, rendu | | |

À l'intérieur d'une vague, les prompts tournent **en parallèle** : aucun lot ne touche les fichiers d'un autre.

## Tickets (déjà créés)

| # | Ticket | Responsable | Relecteur |
|---|---|---|---|
| 1 | Cadrage du dépôt, conventions et pilotage | Steve | — (merge admin) |
| 2 | Socle technique | Stéphane | Steve |
| 3 | Intégration continue : secrets et tests unitaires | Harold | Steve |
| 4 | Moteur de calcul, devis PDF et écrans dossier | Maëva | Steve |
| 5 | IA, garde-fous, relevé de chantier, import de tarifs + exploration Supabase | Chantal | Steve |
| 6 | Authentification, contrôle d'accès et administration | Harold | Steve |
| 7 | Services métier et API du parcours devis | Ludovic | Steve |
| 8 | Coque de l'interface, accueil, agenda et relances | Stéphane | Steve |
| 9 | Intégration : CI complète, scripts Turso, déploiement | Stéphane | Steve |
| 10 | README final, livrables et release v1.0.0 | Steve | — (merge admin) |
| 11 | ADR-0001 méthode de consolidation + manifeste | Steve | — (merge admin) |
| 12 | ADR-0002 architecture, hébergement, base + manifeste | Stéphane | Steve |
| 13 | ADR-0003 modèles d'IA et garde-fous + manifeste | Chantal | Steve |
| 14 | ADR-0004 calcul déterministe et PDF + manifeste | Maëva | Steve |
| 15 | ADR-0005 trajet et e-mails + manifeste | Ludovic | Steve |
| 16 | ADR-0006 authentification et CI + manifeste | Harold | Steve |
| 17 | Dossier business : enjeux, chiffrage de la solution, gains métier | Maëva | Steve |

## Rôles

- **Steve — chef de projet / PO :** cadrage, tickets, merges, README, release, ADR de méthode.
- **Stéphane — tech lead :** socle, coque de l'interface, intégration, déploiement Vercel/Turso.
- **Maëva — métier, calcul et business :** moteur de calcul, TVA, PDF, écrans dossier et performances, dossier business (chiffrage, gains, retour sur investissement).
- **Chantal — IA :** Gemini/Groq, garde-fous, relevé, import de tarifs, exploration Supabase, backlog V2.
- **Ludovic — parcours et API :** trajet, services relevé → fiche → devis → relances, API, jeu de démo.
- **Harold — sécurité et qualité :** authentification, accès par rôle, administration, CI et contrôle anti-secrets.

## Règles de merge (Steve)
1. Steve relit chaque PR (`RELECTURE.md`), l'approuve avec un commentaire qui dit ce qu'il a vérifié, et la CI est verte (à partir de la vague 1).
2. Bouton **« Create a merge commit »** uniquement (squash et rebase sont désactivés).
3. Si la CI d'une PR ouverte avant le merge de #3 ne s'est pas lancée : bouton « Update branch ».
4. Les PR de Steve (#10, #11) sont mergées en administrateur après CI verte.

## Ce qui n'est PAS fait dans ce dépôt (à dire dans le README et la vidéo)
- Le graphe de connaissances et le RAG du kick-off ne sont pas dans la base retenue : à présenter comme limite et piste V2.
- Données 100 % fictives ; ProDevis n'est pas connecté (pas d'API).
- Les fonctionnalités du prototype de Chantal non reprises sont listées dans `docs/backlog-v2.md`.

## Ce que le correcteur doit voir (business + technique)
- **README** : « le business en une minute » avant toute technique, puis les preuves.
- **`docs/business/dossier-business.md`** : métier, gain de temps (3 scénarios), valeur, coût de la solution, retour sur investissement, indicateurs, risques ; chiffres recalculés par `calcul_gains.py`.
- **`docs/adr/`** : chaque choix comparé sur le coût, la robustesse et la pertinence, avec une section « En clair » et « Impact business ».
- **Vidéo (10 min)** : métier 2 min · démo 4 min · choix techniques vulgarisés 2 min · chiffrage et impact 1 min 30 · limites 30 s (`docs/livrables/script-video.md`).
- **Historique** : 17 tickets, une branche et une PR par lot, commits atomiques avec corps « Quoi / Pourquoi / Vérification », co-auteurs crédités.

## Clôture du rendu — 18 décembre 2026

La vidéo de soutenance (9 min 40 s) est disponible : [Google Drive](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link). Les 17 tickets initiaux sont fermés pour motif terminé. Le [bilan de clôture](../livrables/cloture-rendu.md) réunit les liens de livraison et les preuves, ainsi que les étapes restantes de validation et de publication de la release. Le planning ci-dessus reste la trace du plan initial.

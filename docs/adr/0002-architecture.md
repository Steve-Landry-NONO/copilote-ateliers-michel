# ADR-0002 — Une seule application Next.js, sur Vercel, avec une base Turso

- **Statut :** acceptée · **Date :** 2026-12-18 · **Auteur :** Stéphane · **Ticket :** #12
- **Code concerné :** [`plateforme/src/app/`](../../plateforme/src/app/), [`plateforme/src/lib/db.ts`](../../plateforme/src/lib/db.ts), [`plateforme/next.config.ts`](../../plateforme/next.config.ts), [`plateforme/prisma/schema.prisma`](../../plateforme/prisma/schema.prisma)

## Contexte
Bruno fait environ 1 100 devis par an ([plan](../pilotage/V3-maeva-business.md)), soit 92 par mois. Il lui faut un seul outil, utilisable au bureau et chez le client. Nos contraintes : un délai de hackathon, un budget nul et des données fictives. Vercel ne conserve pas les fichiers écrits par l'application : la base doit être hébergée à part [7].

## Options étudiées
Prix affichés le 18/12/2026 ; les numéros renvoient aux sources.

| Option | Coût (source, date) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** Next.js seul + Vercel + Turso | Démo : 0 $. Usage réel : Vercel Pro 20 $/mois pour un développeur [1], car l'offre gratuite est réservée au non commercial [2]. Turso : 0 $, ou 4,99 $/mois facturé à l'année [3] | Un seul déploiement. Restauration Turso : 1 jour (gratuit), 10 jours (4,99 $) [3]. Une seule écriture à la fois [7] | Un seul outil, une seule adresse web |
| Écartée : interface + API séparée (FastAPI ou Express) | API en plus : 7 $/mois chez Render ; la version gratuite s'endort après 15 min et met environ 1 min à repartir [4] | Deux déploiements et un contrat d'API à maintenir | Aucun gain visible pour Bruno |
| Écartée : Supabase (Postgres + RLS), exploré par Chantal | Gratuit : 500 Mo, pause après 1 semaine d'inactivité, sans sauvegarde. Pro : dès 25 $/mois, 7 jours de sauvegarde [5] | Postgres et droits par ligne (RLS), mais accès réels [encore à valider](../exploration/prototype-supabase.md) | Bon candidat à plusieurs ateliers ; migration trop risquée le jour du rendu |
| Écartée : Neon (Postgres) | Gratuit : 1 Go et 100 unités de calcul-heure (CU-h) par projet. Ensuite à l'usage : 0,106 $/CU-h et 0,35 $/Go par mois [6] | En gratuit, mise en veille après 5 min [6] | Même migration à faire, sans gain immédiat |

## Décision
Une seule application Next.js 16 sur Vercel, avec SQLite en local et Turso (SQLite hébergé) en ligne.

## En clair
Bruno, tout votre outil tient dans un seul site web : rien à installer, rien à synchroniser. Vos dossiers sont rangés dans une base en ligne, placée juste à côté du site pour que les pages s'ouvrent vite. Pour la démonstration, l'hébergement ne coûte rien ; pour travailler avec vos vrais clients, comptez 20 à 25 dollars par mois.

## Impact business
- **Coût :** 20 à 25 $/mois, soit 0,22 à 0,27 $ par devis (20 à 24,99 $ × 12 ÷ 1 100), hors IA et e-mails.
- **Temps :** une page répond en 0,3 s environ, contre 1,5 à 2 s quand le serveur et la base étaient sur deux continents [7].
- **Risque :** une seule application à maintenir, donc moins de pannes possibles.

## Conséquences
- **Positives :** même schéma et mêmes migrations en local et en ligne. Les limites gratuites de Turso (5 Go, 500 millions de lignes lues et 10 millions écrites par mois [3]) laissent environ 108 000 écritures par devis.
- **Négatives / limites assumées :** serveur et base sont en Virginie (`iad1`) : à déplacer en Europe avant d'y mettre de vrais clients. Les photos sont dans un espace temporaire [7]. SQLite n'a pas de RLS : les droits sont contrôlés dans le code ([`acces.ts`](../../plateforme/src/lib/acces.ts)). Turso a rejoint Supabase [3], qui annonce que rien ne change pour les utilisateurs actuels [8].
- **Ce qui nous ferait changer d'avis :** plusieurs ateliers actifs en même temps, ou un changement d'offre chez Turso. Nous passerions alors à Postgres.

## Preuves
- Choix automatique de la base : `configBase` dans [`db.ts`](../../plateforme/src/lib/db.ts), testé par [`base-distante.test.ts`](https://github.com/Killroy27/ateliers-michel-plateforme/blob/gel-import/plateforme/tests/base-distante.test.ts) (import prévu au ticket #9).
- Région : l'en-tête `x-vercel-id` de la [démo](https://ateliers-michel.vercel.app) indique `iad1` (vérifié le 18/12/2026).

## Sources
- [1] <https://vercel.com/pricing> — consultée le 18/12/2026
- [2] <https://vercel.com/legal/terms> (offre Hobby) — consultée le 18/12/2026
- [3] <https://turso.tech/pricing> — consultée le 18/12/2026
- [4] <https://render.com/pricing> et <https://render.com/docs/free> — consultées le 18/12/2026
- [5] <https://supabase.com/pricing> — consultée le 18/12/2026
- [6] <https://neon.com/pricing> — consultée le 18/12/2026
- [7] [`architecture.md`, section 3](https://github.com/Killroy27/ateliers-michel-plateforme/blob/gel-import/docs/livrables/architecture.md) — mesure de l'équipe, consultée le 18/12/2026
- [8] <https://supabase.com/blog/supabase-is-acquiring-turso> — consultée le 18/12/2026

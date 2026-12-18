# ADR-0001 — Méthode de consolidation des deux prototypes

- **Statut :** acceptée · **Date :** 2026-12-18 · **Auteur :** Steve · **Ticket :** #11
- **Code concerné :** `plateforme/`, `.github/scripts/check-secrets.mjs`

## Contexte
Bruno a besoin d'un seul outil, du relevé aux relances. L'équipe avait deux prototypes : celui de Stéphane (Next.js, Prisma/Turso) et celui de Chantal (Next.js, Supabase). Il faut une seule application le 18 décembre à 16 h ([plan](../pilotage/PLAN.md)). Critères : délai, couverture fonctionnelle, tests, déploiement existant.

## Options étudiées
| Option | Coût (source, date) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** base de Stéphane + apports ciblés de Chantal | Démo : 0 $ (Vercel Hobby, Turso Free). Payant : 20 $/mois par siège (Vercel Pro) + 4,99 $/mois (Turso Developer, facturé à l'année) [1][2] | 298 tests réussis sur 298 au tag `gel-import` ; choix tracés au [registre][reg] | Parcours complet du relevé aux relances, [déjà en ligne][demo] |
| Écartée : base de Chantal | Démo : 0 $ (Supabase Free, en pause après 1 semaine d'inactivité). Payant : 20 $/mois par siège (Vercel Pro) + dès 25 $/mois (Supabase Pro) [1][3] | 53 tests unitaires réussis sur 53 au commit `014d98f` ; Supabase et Vercel [non configurés][recette] | Bonnes idées (agenda ICS, export ProDevis simulé), mais [rôles et planification incomplets][limites] |
| Écartée : fusion des deux codes | Surtout du temps, non chiffré | Deux modèles de données à réconcilier, tests à refaire | Aucun gain visible pour Bruno avant 16 h |

## Décision
Nous importons à l'identique la plateforme de Stéphane (tag gelé `gel-import`), par lots, avec une PR relue par lot et l'auteur d'origine en `Co-authored-by` ([règles](../../CONTRIBUTING.md)), et nous reprenons de Chantal le contrôle anti-secrets, la documentation d'exploration et le backlog V2.

## En clair
Nous avions deux prototypes. Nous avons gardé celui qui couvrait déjà tout le trajet d'un devis et qui était en ligne, et nous avons noté les bonnes idées de l'autre pour la suite. C'est comme finir la fenêtre la plus avancée plutôt que d'en assembler deux le jour de la pose.

## Impact business
- **Coût :** 0 $ pour la démo. En payant, environ 25 $ par mois pour un siège, contre 45 $ avec Supabase Pro.
- **Risque :** un seul modèle de données, donc une source d'erreur en moins à la livraison.

## Conséquences
- Positives : origine des fichiers vérifiable, travail à six en parallèle, une seule base à maintenir.
- Négatives / limites assumées : l'agenda ICS, l'export ProDevis simulé et Whisper local attendent la V2 ([backlog](../backlog-v2.md)). La CI ne lance encore que les tests sans base de données ([ci.yml](../../.github/workflows/ci.yml) ; suite au ticket #9).
- Ce qui nous ferait changer d'avis : une vraie mise en production ([PostgreSQL envisagé][archi]).

## Preuves
- Tests des deux prototypes relancés le 18/12/2026 (`npx vitest run`).
- Copie exacte : `git diff --diff-filter=M --stat gel-import main -- plateforme` est vide le 18/12/2026.
- Code : [`db.ts`](../../plateforme/src/lib/db.ts) (SQLite local ou Turso), [`check-secrets.mjs`](../../.github/scripts/check-secrets.mjs) et [exploration](../exploration/prototype-supabase.md) (apports de Chantal). PR d'import relues : #19 à #23.

## Sources
- [1] https://vercel.com/pricing — consultée le 18/12/2026 (usage commercial en Hobby : à vérifier)
- [2] https://turso.tech/pricing — consultée le 18/12/2026
- [3] https://supabase.com/pricing — consultée le 18/12/2026

[reg]: https://github.com/Killroy27/ateliers-michel-plateforme/blob/gel-import/docs/livrables/decisions-techniques.md
[archi]: https://github.com/Killroy27/ateliers-michel-plateforme/blob/gel-import/docs/livrables/architecture.md
[demo]: https://ateliers-michel.vercel.app
[recette]: https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/docs/recette-fonctionnelle.md
[limites]: https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/docs/limites-et-hypotheses.md

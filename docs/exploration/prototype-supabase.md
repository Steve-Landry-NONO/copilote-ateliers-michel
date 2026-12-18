# Prototype Supabase de Chantal

Le [prototype SIJM au commit 014d98f](https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/tree/014d98fd43a940142ee09df59fe3249a41bc39de) explore le parcours du commercial, de la visite au suivi du devis. Les chemins ci-dessous renvoient à cette version.

## Accès aux dossiers et recette

Supabase Auth valide le profil et Storage conserve les pièces privées. La migration définit des politiques de sécurité par ligne (RLS). Les dossiers restent regroupés dans une ligne de `workspace_state`. Les routes serveur contrôlent donc les droits sur chaque dossier. Le stockage relationnel complet et les accès en conditions réelles restent à valider (`docs/architecture.md`, `docs/limites-et-hypotheses.md`).

La recette Playwright couvre notamment le dossier Gaudin sur ordinateur et mobile, les rôles et les pièces privées. Les résultats consignés dans `docs/recette-fonctionnelle.md` concernent le prototype.

## De la visite au devis

- **Visite.** L’export ICS conserve l’identifiant du rendez-vous et incrémente sa séquence lors des modifications. Bruno doit vérifier les doublons après réimport dans son calendrier (`src/modules/calendar.ts`, `README.md`).
- **Mémo vocal.** Après installation du modèle, Whisper peut transcrire sur le serveur local. Sur Vercel, le prototype prévoit une transcription dans le navigateur. Le commercial relit les cotes avant validation (`src/modules/transcription.ts`, `docs/deploiement.md`).
- **Catalogue.** Le connecteur simulé ProDevis exporte le devis en CSV ou JSON. La compatibilité avec l’API officielle Elcia reste à établir (`src/modules/prodevis.ts`).
- **Retour fournisseur.** Une fois les réponses complètes, le prototype compare la hausse aux plafonds en montant et en pourcentage du devis émis. Le dépassement de l’un des plafonds impose une nouvelle validation commerciale. La version précédente reste disponible (`src/modules/pricing/index.ts`, `README.md`).

## Choix du groupe

Le [plan de consolidation](../pilotage/PLAN.md) retient la plateforme Next.js et Prisma/Turso de Stéphane. Elle couvre déjà le parcours métier, dispose de tests et tourne sur Vercel. Conserver cette base évite de réconcilier deux modèles de données avant la livraison. Le groupe reprend de SIJM le contrôle anti-secrets et la documentation d’exploration, dont le [backlog V2](../backlog-v2.md).

La décision sera détaillée dans l’ADR-0001, « Méthode de consolidation des deux prototypes » ([ticket #11](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/11)).

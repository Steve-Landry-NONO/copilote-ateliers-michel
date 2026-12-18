# Manifeste — Chantal

**Rôle :** IA, garde-fous et relevé de chantier · **Tickets :** #5 et #13 · **PR :** [#20](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/20) (fusionnée)

## Ce que j'ai fait
- #5 — Import à l’identique depuis `gel-import`, avec Stéphane crédité comme co-auteur. Les cinq commits couvrent Gemini, Groq et le cache (`ae5213d`), le filtrage des notes (`7fee171`), le relevé et son API (`2cf6b08`), l’import de tarifs (`40cf01e`) et la documentation sur l’IA responsable (`657680b`).
- #5 — Documentation du prototype Supabase et préparation du backlog V2 (`e1a88fd`).
- #13 — Rédaction de l’[ADR-0003 sur les modèles d’IA et les garde-fous](../adr/0003-modeles-d-ia-et-garde-fous.md) (`77673da`).

## La décision que je défends
Je défends le choix de laisser le commercial valider chaque ouvrage avant le calcul du devis. Si l’IA lit 125 cm au lieu de 120 cm, les deux mesures peuvent sembler crédibles. Le logiciel peut vérifier le format, mais seul un retour au relevé permet de trancher.

Cette vérification prend du temps. Je préfère le prévoir au moment de préparer la fiche plutôt que de devoir expliquer à un client pourquoi son devis a changé.

## Ce que j'ai appris
Avec mon prototype Supabase, j’ai exploré plusieurs pistes, dont la transcription locale des mémos et l’export des rendez-vous vers un agenda. Quand le groupe a retenu la plateforme de Stéphane, j’ai appris à distinguer ce qu’on pouvait reprendre tout de suite de ce qui méritait d’attendre. Le contrôle anti-secrets a servi au groupe. J’ai documenté les autres pistes pour qu’on puisse y revenir en V2.

## Ce que je ferais autrement
Je comparerais les deux prototypes plus tôt, à partir du même dossier de chantier. Je choisirais un cas avec une cote difficile à lire, puis je referais le parcours avec l’IA indisponible. Je mesurerais le temps nécessaire pour obtenir une fiche validée, corrections comprises. C’est ce chiffre que j’aimerais pouvoir donner à Bruno.

## Mon usage de l'IA
J’ai utilisé Codex pour importer les fichiers, vérifier leur conformité à la version de référence et préparer la documentation. Je lui ai aussi demandé de proposer une première rédaction de ce manifeste à partir de mes contributions.

Pour l’ADR, un détail compte particulièrement pour moi. Groq peut prendre le relais pour l’assistant texte, mais la lecture du relevé dépend de Gemini, même quand on saisit uniquement des notes. Si cette lecture échoue, le commercial peut continuer à la main.

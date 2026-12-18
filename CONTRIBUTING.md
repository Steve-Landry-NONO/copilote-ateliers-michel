# Contribuer

**Flux :** GitHub Flow. `main` est protégée ; tout passe par une branche et une pull request relue par un pair.

**Branches :** `<type>/<n° ticket>-<sujet>` — ex. `feat/4-calcul-devis-pdf`, `docs/12-adr-0002-manifeste-stephane`, `ci/3-integration-continue`.

**Commits :** [Conventional Commits](https://www.conventionalcommits.org/fr/) en français, un sujet par commit.
```
<type>(<portée>): <ce que fait le commit, à l'infinitif>

<pourquoi, si utile>

Origine : <dépôt source et tag, pour un import>
Refs: #<ticket>
Co-authored-by: <auteur d'origine> <email>
```
Types : `feat`, `fix`, `test`, `docs`, `ci`, `chore`, `perf`, `style`, `refactor`.

**Imports depuis les prototypes :** copie exacte avec `git checkout gel-import -- <chemins>` (dépôt de Stéphane gelé au tag `gel-import`), auteur d'origine en `Co-authored-by`. On ne modifie pas un fichier dans le commit qui l'importe.

**Pull requests :** une PR par ticket, `Closes #n` dans la description, un relecteur désigné, CI verte. Merge par **merge commit** (pas de squash : on garde les commits atomiques et le graphe des branches). La branche est supprimée après le merge.

**Secrets :** jamais de `.env`, `.env.local`, base `.db` ni de clé dans le dépôt. La CI le vérifie (`.github/scripts/check-secrets.mjs`).

**Décisions :** tout choix technique structurant fait l'objet d'une ADR dans `docs/adr/` (modèle `0000-modele.md`).

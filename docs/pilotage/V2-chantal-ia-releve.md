# Prompt V2-chantal — Chantal (@chantalnabiah-lang) · ticket #5

> **Quand lancer :** en vague 2, dès que Steve annonce que #2 (socle) et #3 (CI) sont mergés. Les cinq prompts de la vague 2 tournent en parallèle.
> Copie tout ce qui suit dans Claude Code / Codex, lancé dans un dossier de travail vide.

---

Tu es mon agent de développement (Claude Code ou Codex). Tu travailles dans un dépôt de groupe noté sur : la collaboration, la répartition des tâches, la gestion des branches, la qualité des commits et la gestion de projet. Suis les étapes **dans l'ordre**, sans improviser.

**Règles à respecter absolument**
- Tu travailles uniquement sur ta branche, jamais sur `main`. Pas de `push --force`, pas de rebase de `main`.
- Les fichiers importés sont copiés **à l'identique** avec `git checkout gel-import -- <chemins>`. Tu ne modifies ni ne reformates aucun fichier importé.
- Un commit = un sujet. Les messages sont fournis : utilise-les tels quels, avec leurs lignes `Origine`, `Refs` et `Co-authored-by` (l'auteur d'origine reste crédité).
- Ne touche à aucun chemin qui n'est pas listé dans ce prompt (d'autres personnes travaillent en parallèle sur le reste).
- Aucun secret : jamais de `.env`, `.env.local`, base `.db`, ni de clé d'API dans un commit.
- Si une commande échoue, arrête-toi et montre-moi l'erreur au lieu de contourner.

**Variables**
```bash
REPO=Steve-Landry-NONO/copilote-ateliers-michel
SOURCE=https://github.com/Killroy27/ateliers-michel-plateforme.git
GEL=gel-import
```

**Ta mission (ticket #5)** — importer tout ce qui touche à l'IA : fournisseurs Gemini/Groq, lecture du relevé, nettoyage des notes (anti-injection), écran relevé, import de tarifs, documents d'IA responsable ; puis documenter ton prototype Supabase.

**Préparation**
```bash
gh auth status                       # sinon : gh auth login
git config user.name; git config user.email   # doivent correspondre à ton compte GitHub, sinon demande-moi
gh repo clone "$REPO" 2>/dev/null || true
cd copilote-ateliers-michel
git fetch origin && git switch main && git pull --ff-only
git remote add source "$SOURCE" 2>/dev/null || true
git fetch source tag "$GEL" --no-tags
git rev-parse "$GEL"   # doit afficher un SHA : la version gelée du dépôt de Stéphane
git switch -c feat/5-ia-releve origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(ia): fournisseurs Gemini et Groq, lecture du relevé et cache`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/ia/' \
    'plateforme/tests/ia/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(ia): fournisseurs Gemini et Groq, lecture du relevé et cache

Quoi : couche d'accès aux modèles (Gemini en principal, Groq en secours), lecture
des notes, photos et mémos du relevé en ouvrages + cotes, validation de la réponse
par schéma, cache des lectures, assistant de rédaction, import de tarifs.
Pourquoi : l'IA apporte sa valeur là où les données sont non structurées (notes
manuscrites) ; elle ne calcule jamais un prix, ce rôle reste au moteur testé.
Vérification : tests/ia (suite complète en vague 3).

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #5
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 2** — `feat(securite): nettoyage des notes avant tout appel au modèle`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/securite/' \
    'plateforme/tests/securite/notes.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(securite): nettoyage des notes avant tout appel au modèle

Quoi : filtre appliqué aux notes de chantier avant leur envoi au modèle.
Pourquoi : les notes sont des données, jamais des instructions ; ce filtre limite
les injections de consignes et les fuites d'informations inutiles.
Vérification : npx vitest run tests/securite/notes.test.ts.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #5
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 3** — `feat(releve): relevé de chantier en étapes et API des relevés`
```bash
git checkout gel-import -- \
    'plateforme/src/components/v9/releve/' \
    'plateforme/src/app/(app)/releve/' \
    'plateforme/src/app/api/releves/' \
    'plateforme/scripts/essai-releve.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(releve): relevé de chantier en étapes et API des relevés

Quoi : écran de relevé en étapes (client, ouvrages, contexte, médias), routes API
d'analyse, de trajet, de simulation et de fiche, script d'essai de lecture.
Pourquoi : c'est le point d'entrée du parcours ; le commercial contrôle chaque
ouvrage lu par l'IA avant tout calcul (premier point de contrôle humain).

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #5
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 4** — `feat(tarifs): import de tarifs fournisseurs assisté par IA`
```bash
git checkout gel-import -- \
    'plateforme/src/app/api/import-tarif/' \
    'plateforme/src/components/reglages/' \
    'plateforme/src/app/(app)/fournisseurs/import/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(tarifs): import de tarifs fournisseurs assisté par IA

Quoi : import de grilles tarifaires (Excel, CSV, PDF) avec reconnaissance des
colonnes par l'IA, écran et API de validation.
Pourquoi : remplacer la ressaisie manuelle des catalogues ; l'import reste validé
par un humain avant d'être utilisé dans un chiffrage.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #5
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 5** — `docs(ia): déclaration d'usage de l'IA, IA responsable et jugement humain`
```bash
git checkout gel-import -- \
    'docs/livrables/ai-disclosure.md' \
    'docs/livrables/responsible-ai.md' \
    'docs/livrables/human-judgment.md'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
docs(ia): déclaration d'usage de l'IA, IA responsable et jugement humain

Quoi : déclaration d'usage de l'IA, principes d'IA responsable et points où
l'humain décide.
Pourquoi : rendre explicites les limites de l'IA et les garde-fous, comme le demande
la règle du projet : « une limite se dit ».

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #5
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 6** — `docs(exploration): prototype Supabase et backlog V2` (contenu nouveau, rédigé à partir de ton propre dépôt)

Lis ton dépôt https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel au commit `014d98f` (README, `docs/`, `src/modules/`) et écris deux fichiers **nouveaux** :
1. `docs/exploration/prototype-supabase.md` — ce que ton prototype a exploré (Supabase + RLS, Playwright, transcription locale, export ProDevis, révision des prix fournisseurs, export ICS…), lien vers le dépôt au commit `014d98f`, ce que le groupe a repris (contrôle anti-secrets, documentation) et pourquoi la base retenue est celle de Stéphane (renvoi vers l'ADR-0001). Factuel, sans inventer de chiffres.
2. `docs/backlog-v2.md` — tableau des fonctionnalités présentes dans ton prototype mais absentes de la V1 : fonctionnalité · valeur pour Bruno · effort estimé (S/M/L) · fichier source dans ton dépôt.
```bash
git add docs/exploration/prototype-supabase.md docs/backlog-v2.md
git commit -F - <<'MSG'
docs(exploration): prototype Supabase et backlog V2

Origine : https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel (014d98f)

Refs: #5
MSG
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/src/lib/ia/' 'plateforme/tests/ia/' 'plateforme/src/lib/securite/' 'plateforme/tests/securite/notes.test.ts' 'plateforme/src/components/v9/releve/' 'plateforme/src/app/(app)/releve/' 'plateforme/src/app/api/releves/' 'plateforme/scripts/essai-releve.ts' 'plateforme/src/app/api/import-tarif/' 'plateforme/src/components/reglages/' 'plateforme/src/app/(app)/fournisseurs/import/' 'docs/livrables/ai-disclosure.md' 'docs/livrables/responsible-ai.md' 'docs/livrables/human-judgment.md'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/5-ia-releve
gh pr create --base main --head feat/5-ia-releve \
  --title "feat(ia): IA, garde-fous, relevé de chantier et import de tarifs" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:ia" --label "type:import" --milestone "Vague 2 – Modules" \
  --body-file - <<'BODY'
Closes #5

## Contexte
<en 2 phrases : à quoi sert ce lot dans le parcours de Bruno (relevé → fiche → devis → relances)>

## Contenu
<une puce par commit : ce qu'il apporte et pourquoi>

## Origine
Import à l'identique depuis https://github.com/Killroy27/ateliers-michel-plateforme (tag `gel-import`), auteur d'origine crédité en co-auteur.

## Vérification
- [ ] `git diff gel-import -- <chemins du lot>` est vide (copie exacte)
- [ ] La CI est verte
BODY
```
Ensuite, affiche-moi l'URL de la PR. **Ne merge pas toi-même** : Steve relit, valide et merge toutes les PR.

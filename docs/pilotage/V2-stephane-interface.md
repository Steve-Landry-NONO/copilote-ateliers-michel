# Prompt V2-stephane — Stéphane (@Killroy27) · ticket #8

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

**Ta mission (ticket #8)** — importer la coque de l'interface V9 (styles, navigation, composants partagés) et les écrans Ma journée, listes, contacts, agenda et relances.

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
git switch -c feat/8-interface-coque origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(interface): coque, styles V9 et composants partagés`
```bash
git checkout gel-import -- \
    'plateforme/src/app/layout.tsx' \
    'plateforme/src/app/not-found.tsx' \
    'plateforme/src/app/favicon.ico' \
    'plateforme/src/app/globals.css' \
    'plateforme/src/app/v9.css' \
    'plateforme/src/app/finition.css' \
    'plateforme/src/components/v9/coque.tsx' \
    'plateforme/src/components/v9/ui.tsx'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(interface): coque, styles V9 et composants partagés

Quoi : mise en page générale, styles de la maquette V9 des CMO (couleurs, police,
finitions), navigation et composants d'interface partagés.
Pourquoi : respecter la maquette validée par l'équipe CMO ; un seul jeu de
composants garde l'interface cohérente d'un écran à l'autre.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #8
MSG
```

**Commit 2** — `feat(interface): Ma journée, listes et fiches contact`
```bash
git checkout gel-import -- \
    'plateforme/src/app/(app)/layout.tsx' \
    'plateforme/src/app/(app)/page.tsx' \
    'plateforme/src/app/(app)/loading.tsx' \
    'plateforme/src/components/v9/accueil/' \
    'plateforme/src/components/v9/liste/' \
    'plateforme/src/components/v9/contact/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(interface): Ma journée, listes et fiches contact

Quoi : écran d'accueil « Ma journée » (visites, alertes, relances du jour),
listes et fiches contact.
Pourquoi : le commercial ouvre l'application et voit tout de suite quoi faire.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #8
MSG
```

**Commit 3** — `feat(interface): agenda et relances`
```bash
git checkout gel-import -- \
    'plateforme/src/app/(app)/agenda/' \
    'plateforme/src/app/(app)/relances/' \
    'plateforme/src/components/v9/agenda/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(interface): agenda et relances

Quoi : agenda des visites (semaine, planification) et écran des relances.
Pourquoi : un devis non relancé est un devis perdu ; l'écran rend les relances
visibles à la bonne date.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #8
MSG
```


**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/src/app/layout.tsx' 'plateforme/src/app/not-found.tsx' 'plateforme/src/app/favicon.ico' 'plateforme/src/app/globals.css' 'plateforme/src/app/v9.css' 'plateforme/src/app/finition.css' 'plateforme/src/components/v9/coque.tsx' 'plateforme/src/components/v9/ui.tsx' 'plateforme/src/app/(app)/layout.tsx' 'plateforme/src/app/(app)/page.tsx' 'plateforme/src/app/(app)/loading.tsx' 'plateforme/src/components/v9/accueil/' 'plateforme/src/components/v9/liste/' 'plateforme/src/components/v9/contact/' 'plateforme/src/app/(app)/agenda/' 'plateforme/src/app/(app)/relances/' 'plateforme/src/components/v9/agenda/'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/8-interface-coque
gh pr create --base main --head feat/8-interface-coque \
  --title "feat(interface): coque, accueil, agenda et relances" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:interface" --label "type:import" --milestone "Vague 2 – Modules" \
  --body-file - <<'BODY'
Closes #8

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

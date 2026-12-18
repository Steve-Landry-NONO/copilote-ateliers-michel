# Prompt V3-stephane — Stéphane (@Killroy27) · ticket #9

> **Quand lancer :** en vague 3, quand les PR #4 à #8 sont toutes mergées.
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

**Ta mission (ticket #9)** — terminer l'import, activer la CI complète, vérifier que le dépôt est identique à ta version gelée, puis déployer.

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
git switch -c feat/9-integration-deploiement origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(hebergement): migrations Turso et préparation de la base au build`
```bash
git checkout gel-import -- \
    'plateforme/scripts/migrer-turso.ts' \
    'plateforme/scripts/preparer-base.ts' \
    'plateforme/tests/base-distante.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(hebergement): migrations Turso et préparation de la base au build

Quoi : rejeu des migrations sur Turso et chargement des données de démonstration
au build Vercel (uniquement si la base est vide), avec le test associé.
Pourquoi : déployer sans manipulation manuelle de la base et sans jamais écraser
les essais du jury.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #9
MSG
```

**Commit 2** — `docs(architecture): architecture, journal des décisions et conception`
```bash
git checkout gel-import -- \
    'docs/livrables/architecture.md' \
    'docs/livrables/decisions-techniques.md' \
    'docs/superpowers/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
docs(architecture): architecture, journal des décisions et conception

Quoi : document d'architecture (schémas, parcours, choix, limites), journal des
décisions prises pendant le développement, conception et plan d'implémentation.
Pourquoi : rendre la solution compréhensible et ses choix vérifiables ; base des
ADR rédigées en vague 3.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #9
MSG
```

**Commit 3** — `ci: activer la suite complète (intégration, typecheck, lint, build)`

Dans `.github/workflows/ci.yml`, remplace la ligne `npx vitest run tests/money.test.ts …` par la suite complète, et ajoute après : `npx tsc --noEmit`, `npm run lint`, `npm run build`. Reproduis d'abord en local (`cd plateforme && npm ci && npx prisma generate && npx vitest run && npx tsc --noEmit && npm run lint && npm run build`) ; si un test d'intégration a besoin d'une base préparée ou d'une variable d'environnement factice (ex. `SESSION_SECRET`), ajoute l'étape ou la variable **dans le workflow uniquement**, jamais de vrai secret.
```bash
git add .github/workflows/ci.yml
git commit -F - <<'MSG'
ci: activer la suite complète (intégration, typecheck, lint, build)

Tous les lots sont importés : la CI couvre maintenant 100 % des tests.

Refs: #9
MSG
```

**Contrôle d'intégrité** (à coller dans la description de la PR)
```bash
git diff gel-import --stat -- plateforme docs/livrables docs/superpowers   # doit être VIDE : rien n'a été perdu ni modifié
git shortlog -sn origin/main                                           # répartition des commits par personne
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/scripts/migrer-turso.ts' 'plateforme/scripts/preparer-base.ts' 'plateforme/tests/base-distante.test.ts' 'docs/livrables/architecture.md' 'docs/livrables/decisions-techniques.md' 'docs/superpowers/'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/9-integration-deploiement
gh pr create --base main --head feat/9-integration-deploiement \
  --title "feat(integration): CI complète, scripts Turso et déploiement" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:integration" --label "type:import" --milestone "Vague 3 – Intégration & livrables" \
  --body-file - <<'BODY'
Closes #9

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

**Après le merge de ta PR : déploiement**
1. Le projet Vercel existant (`ateliers-michel`) garde ses variables (Turso, Gemini, Groq, SMTP, `SESSION_SECRET`, `DEMO_MOT_DE_PASSE`).
2. Option A (préférée) : Vercel → Project Settings → Git → connecter `Steve-Landry-NONO/copilote-ateliers-michel` (Root Directory : `plateforme`). Option B si le compte Vercel n'a pas accès au dépôt : depuis un clone à jour de `main`, `cd plateforme && vercel link` (projet existant) puis `vercel --prod`.
3. Vérifie le parcours de démo du README sur l'URL publique, puis donne l'URL à Steve pour le README et la release.

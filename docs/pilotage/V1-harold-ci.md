# Prompt V1-harold — Harold (@harroldfree) · ticket #3

> **Quand lancer :** en même temps que Stéphane (vague 1). Ta PR sera mergée juste après la sienne.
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

**Ta mission (ticket #3)** — mettre en place l'intégration continue (GitHub Actions) : un contrôle anti-secrets et les tests unitaires. Le contrôle anti-secrets est **adapté** du script de Chantal (https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/check-secrets.mjs) : tu crédites Chantal en co-autrice.

**Préparation**
```bash
gh auth status                       # sinon : gh auth login
git config user.name; git config user.email   # doivent correspondre à ton compte GitHub, sinon demande-moi
gh repo clone "$REPO" 2>/dev/null || true
cd copilote-ateliers-michel
git fetch origin && git switch main && git pull --ff-only
git switch -c ci/3-integration-continue origin/main
```

**Commit 1** — `ci(securite): bloquer les secrets et les fichiers confidentiels`

Crée `.github/scripts/check-secrets.mjs` en reprenant la logique du script de Chantal, avec deux adaptations : le dépôt a un sous-dossier `plateforme/`, donc **tout fichier se terminant par `.env.example` est autorisé** (quel que soit son dossier), et les bases SQLite `*.db` et `*.sqlite` sont interdites. Le script doit :
- lister les fichiers suivis (`git ls-files -z`) et échouer si un `.env`, `.env.*` (hors `*.env.example`), `*.db` ou `*.sqlite` est suivi ;
- échouer si `git grep -IlE` trouve une empreinte de clé (clé privée PEM, `gh[pousr]_…`, `AIza…`, `gsk_…`, `sb_secret_…`, `sk-…` de plus de 20 caractères) ;
- afficher « Aucun secret détecté » sinon.
Vérifie-le : `node .github/scripts/check-secrets.mjs` doit réussir.
```bash
git add .github/scripts/check-secrets.mjs
git commit -F - <<'MSG'
ci(securite): bloquer les secrets et les fichiers confidentiels

Adapté du script check-secrets.mjs de Chantal (https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel, 014d98f) :
autorise les .env.example dans les sous-dossiers, interdit les bases SQLite.

Refs: #3
Co-authored-by: Chantal Nabiah Camara <chantalnabiah@gmail.com>
MSG
```

**Commit 2** — `ci: lancer le contrôle des secrets et les tests unitaires à chaque PR`

Crée `.github/workflows/ci.yml` :
```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  secrets:
    name: Secrets
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: node .github/scripts/check-secrets.mjs
  tests-unitaires:
    name: Tests unitaires
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: plateforme
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: plateforme/package-lock.json
      - run: npm ci
      - run: npx prisma generate
      # Périmètre volontairement réduit aux tests sans base de données pendant les imports.
      # La suite complète (intégration, typecheck, lint, build) est activée en vague 3 (ticket #9).
      - run: npx vitest run tests/money.test.ts tests/calcul tests/session.test.ts tests/trajet.test.ts tests/securite/notes.test.ts --passWithNoTests
```
```bash
git add .github/workflows/ci.yml
git commit -F - <<'MSG'
ci: lancer le contrôle des secrets et les tests unitaires à chaque PR

Les tests d'intégration attendent la fin des imports (vague 3, #9).

Refs: #3
MSG
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin ci/3-integration-continue
gh pr create --base main --head ci/3-integration-continue \
  --title "ci: intégration continue (secrets et tests unitaires)" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:qualite" --label "lot:securite" --milestone "Vague 1 – Socle" \
  --body-file - <<'BODY'
Closes #3

## Contexte
<en 2 phrases : à quoi sert ce lot dans le parcours de Bruno (relevé → fiche → devis → relances)>

## Contenu
<une puce par commit : ce qu'il apporte et pourquoi>

## Origine
Import à l'identique depuis https://github.com/Killroy27/ateliers-michel-plateforme (tag `gel-import`), auteur d'origine crédité en co-auteur.
Le contrôle anti-secrets est adapté du dépôt de Chantal (co-autrice).

## Vérification
- [ ] La CI est verte
BODY
```
Ensuite, affiche-moi l'URL de la PR. **Ne merge pas toi-même** : Steve relit, valide et merge toutes les PR.

> Note : tant que le socle (#2) n'est pas mergé, le job « Tests unitaires » échoue (pas encore de `plateforme/`). C'est normal : Steve mergera #2, puis cliquera « Update branch » sur ta PR pour relancer la CI.

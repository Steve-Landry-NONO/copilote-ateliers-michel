# Prompt V1-stephane — Stéphane (@Killroy27) · ticket #2

> **Quand lancer :** en premier après la vague 0 (dépôt créé, invitation acceptée). Harold lance le sien en même temps.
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

**Étape 0 — Geler ton dépôt source (à faire UNE fois, avant tout le reste)**
Dans ton dépôt `ateliers-michel-plateforme`, sur la branche `v1-demo` à jour :
```bash
git tag -a gel-import -m "Version gelée importée dans Steve-Landry-NONO/copilote-ateliers-michel" && git push origin gel-import
```
À partir de maintenant, tout nouveau travail se fait dans le nouveau dépôt, par PR. Préviens le groupe que le tag est posé : les prompts de tout le monde en dépendent.

**Ta mission (ticket #2)** — importer le socle technique (configuration, données, accès base, montants) dont dépendent tous les autres lots.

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
git switch -c feat/2-socle-technique origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `chore(socle): configurer Next.js, TypeScript, ESLint et Vitest`
```bash
git checkout gel-import -- \
    '.gitignore' \
    'plateforme/.env.example' \
    'plateforme/.gitignore' \
    'plateforme/.vercelignore' \
    'plateforme/eslint.config.mjs' \
    'plateforme/next.config.ts' \
    'plateforme/package.json' \
    'plateforme/package-lock.json' \
    'plateforme/tsconfig.json' \
    'plateforme/vitest.config.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
chore(socle): configurer Next.js, TypeScript, ESLint et Vitest

Quoi : configuration du projet Next.js 16 (TypeScript strict, ESLint, Vitest),
liste figée des dépendances (package-lock.json), règles d'exclusion Git et Vercel,
modèle de variables d'environnement sans aucune valeur secrète.
Pourquoi : tous les autres lots en dépendent ; figer les versions garantit que
chacun installe exactement les mêmes paquets que la version testée.
Vérification : npm ci puis npx vitest run tests/money.test.ts.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #2
MSG
```

**Commit 2** — `feat(donnees): schéma Prisma, migrations et référentiels des Ateliers Michel`
```bash
git checkout gel-import -- \
    'plateforme/prisma.config.ts' \
    'plateforme/prisma/schema.prisma' \
    'plateforme/prisma/migrations/' \
    'plateforme/prisma/data/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(donnees): schéma Prisma, migrations et référentiels des Ateliers Michel

Quoi : modèle de données relationnel (contacts, relevés, fiches, devis, catalogue,
paramètres, comptes), trois migrations SQL et les référentiels fournis par le cas
(14 produits, 9 règles RGE/TVA, 5 accords fournisseurs).
Pourquoi : passer des trois tableurs de Bruno à un schéma unique et versionné ;
les migrations rejouables garantissent la même base en local et sur Turso.
Vérification : npx prisma generate sans erreur.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #2
MSG
```

**Commit 3** — `feat(socle): accès à la base, montants en centimes et fuseau de Paris`
```bash
git checkout gel-import -- \
    'plateforme/src/instrumentation.ts' \
    'plateforme/src/lib/db.ts' \
    'plateforme/src/lib/money.ts' \
    'plateforme/src/lib/fuseau.ts' \
    'plateforme/tests/money.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(socle): accès à la base, montants en centimes et fuseau de Paris

Quoi : client de base (SQLite en local, Turso en ligne), utilitaires de montants
en centimes entiers, fuseau Europe/Paris côté serveur, test des montants.
Pourquoi : un devis faux d'un centime détruit la confiance du client ; calculer en
entiers évite les erreurs d'arrondi des nombres à virgule. Vercel tourne en UTC,
d'où le fuseau imposé pour les dates de devis et de relance.
Vérification : npx vitest run tests/money.test.ts.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #2
MSG
```

**Commit 4** — `docs(socle): README technique, consignes agents, polices, logos et notes d'exemple`
```bash
git checkout gel-import -- \
    'plateforme/README.md' \
    'plateforme/AGENTS.md' \
    'plateforme/public/' \
    'plateforme/docs/exemples/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
docs(socle): README technique, consignes agents, polices, logos et notes d'exemple

Quoi : documentation de lancement de l'application, consignes pour les agents de
code, police DM Sans (licence OFL), logos et notes de chantier d'exemple.
Pourquoi : rendre l'application relançable par n'importe quel membre ou correcteur,
et fournir les notes qui servent aux deux scénarios de démonstration.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #2
MSG
```


**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- '.gitignore' 'plateforme/.env.example' 'plateforme/.gitignore' 'plateforme/.vercelignore' 'plateforme/eslint.config.mjs' 'plateforme/next.config.ts' 'plateforme/package.json' 'plateforme/package-lock.json' 'plateforme/tsconfig.json' 'plateforme/vitest.config.ts' 'plateforme/prisma.config.ts' 'plateforme/prisma/schema.prisma' 'plateforme/prisma/migrations/' 'plateforme/prisma/data/' 'plateforme/src/instrumentation.ts' 'plateforme/src/lib/db.ts' 'plateforme/src/lib/money.ts' 'plateforme/src/lib/fuseau.ts' 'plateforme/tests/money.test.ts' 'plateforme/README.md' 'plateforme/AGENTS.md' 'plateforme/public/' 'plateforme/docs/exemples/'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/2-socle-technique
gh pr create --base main --head feat/2-socle-technique \
  --title "feat(socle): socle technique de la plateforme" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:socle" --label "type:import" --milestone "Vague 1 – Socle" \
  --body-file - <<'BODY'
Closes #2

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

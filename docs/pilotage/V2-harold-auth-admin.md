# Prompt V2-harold — Harold (@harroldfree) · ticket #6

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

**Ta mission (ticket #6)** — importer l'authentification (sessions signées, mots de passe scrypt), le contrôle d'accès par rôle, l'écran de connexion et les écrans d'administration (équipe, paramètres, fournisseurs).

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
git switch -c feat/6-auth-administration origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(auth): sessions signées, mots de passe scrypt et contrôle d'accès par rôle`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/session-jeton.ts' \
    'plateforme/src/lib/mot-de-passe.ts' \
    'plateforme/src/lib/acces.ts' \
    'plateforme/src/lib/auth.ts' \
    'plateforme/src/lib/session.ts' \
    'plateforme/src/lib/comptes.ts' \
    'plateforme/src/lib/api.ts' \
    'plateforme/tests/session.test.ts' \
    'plateforme/tests/auth.test.ts' \
    'plateforme/tests/acces.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(auth): sessions signées, mots de passe scrypt et contrôle d'accès par rôle

Quoi : empreintes de mots de passe scrypt salées, jeton de session signé et
révocable, blocage après échecs répétés, contrôle d'accès par rôle (administrateur,
commercial, remplaçant), avec les tests.
Pourquoi : les devis contiennent des données clients ; chaque commercial ne voit
que son portefeuille et Bruno voit tout.
Vérification : npx vitest run tests/session.test.ts (tests/auth et tests/acces avec
la suite complète en vague 3).

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #6
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 2** — `feat(auth): écran de connexion`
```bash
git checkout gel-import -- \
    'plateforme/src/app/(auth)/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(auth): écran de connexion

Quoi : écran et actions serveur de connexion.
Pourquoi : point d'entrée unique et sécurisé de l'application pour le jury et Bruno.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #6
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 3** — `feat(admin): équipe, paramètres, préférences, transferts et fournisseurs`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/equipe.ts' \
    'plateforme/src/lib/reglages.ts' \
    'plateforme/src/app/api/compte/' \
    'plateforme/src/app/api/equipe/' \
    'plateforme/src/app/api/parametres/' \
    'plateforme/src/app/api/preferences/' \
    'plateforme/src/app/api/transferts/' \
    'plateforme/src/app/api/fournisseurs/' \
    'plateforme/src/components/v9/equipe/' \
    'plateforme/src/components/v9/reglages/' \
    'plateforme/src/app/(app)/equipe/' \
    'plateforme/src/app/(app)/parametres/' \
    'plateforme/src/app/(app)/compte/' \
    'plateforme/src/app/(app)/fournisseurs/page.tsx' \
    'plateforme/tests/api/e-parametres.test.ts' \
    'plateforme/tests/api/e-statistiques.test.ts' \
    'plateforme/tests/api/e-transferts.test.ts' \
    'plateforme/tests/api/parametres.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(admin): équipe, paramètres, préférences, transferts et fournisseurs

Quoi : services, routes API et écrans d'administration (gestion de l'équipe,
paramètres métier, préférences, transferts de portefeuille, fournisseurs), avec
leurs tests d'API.
Pourquoi : Bruno doit pouvoir ajuster les constantes « à valider par Bruno »
(taux horaire, forfaits, acompte) sans toucher au code.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #6
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 4** — `test(securite): tests de la revue de sécurité finale`
```bash
git checkout gel-import -- \
    'plateforme/tests/securite/revue-finale.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
test(securite): tests de la revue de sécurité finale

Quoi : tests de non-régression issus de la revue de sécurité (contrôle d'accès
aux fichiers, rafales de connexion, adresses e-mail refusées).
Pourquoi : chaque faille corrigée doit rester corrigée ; « un test se rejoue ».

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #6
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```


**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/src/lib/session-jeton.ts' 'plateforme/src/lib/mot-de-passe.ts' 'plateforme/src/lib/acces.ts' 'plateforme/src/lib/auth.ts' 'plateforme/src/lib/session.ts' 'plateforme/src/lib/comptes.ts' 'plateforme/src/lib/api.ts' 'plateforme/tests/session.test.ts' 'plateforme/tests/auth.test.ts' 'plateforme/tests/acces.test.ts' 'plateforme/src/app/(auth)/' 'plateforme/src/lib/equipe.ts' 'plateforme/src/lib/reglages.ts' 'plateforme/src/app/api/compte/' 'plateforme/src/app/api/equipe/' 'plateforme/src/app/api/parametres/' 'plateforme/src/app/api/preferences/' 'plateforme/src/app/api/transferts/' 'plateforme/src/app/api/fournisseurs/' 'plateforme/src/components/v9/equipe/' 'plateforme/src/components/v9/reglages/' 'plateforme/src/app/(app)/equipe/' 'plateforme/src/app/(app)/parametres/' 'plateforme/src/app/(app)/compte/' 'plateforme/src/app/(app)/fournisseurs/page.tsx' 'plateforme/tests/api/e-parametres.test.ts' 'plateforme/tests/api/e-statistiques.test.ts' 'plateforme/tests/api/e-transferts.test.ts' 'plateforme/tests/api/parametres.test.ts' 'plateforme/tests/securite/revue-finale.test.ts'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/6-auth-administration
gh pr create --base main --head feat/6-auth-administration \
  --title "feat(auth): authentification, contrôle d'accès et administration" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:securite" --label "type:import" --milestone "Vague 2 – Modules" \
  --body-file - <<'BODY'
Closes #6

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

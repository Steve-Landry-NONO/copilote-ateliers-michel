# Prompt V2-ludovic — Ludovic (@ludovictuekam9-hue) · ticket #7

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

**Ta mission (ticket #7)** — importer le parcours commercial côté serveur : trajet, dossiers, services relevé → fiche → devis → relances, routes API, jeu de démonstration et tests d'intégration.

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
git switch -c feat/7-parcours-api origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(trajet): géocodage BAN et temps de trajet OSRM, avec tests`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/trajet.ts' \
    'plateforme/tests/trajet.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(trajet): géocodage BAN et temps de trajet OSRM, avec tests

Quoi : géocodage par la Base Adresse Nationale et calcul du temps de trajet
depuis le siège du Lion-d'Angers avec OSRM, avec les tests.
Pourquoi : au-delà de 45 min aller, le forfait de déplacement s'applique ; un
trajet faux fausse directement le prix du devis.
Vérification : npx vitest run tests/trajet.test.ts.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 2** — `feat(dossiers): contacts, dossiers et agenda des visites`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/contacts.ts' \
    'plateforme/src/lib/dossiers.ts' \
    'plateforme/src/lib/agenda.ts' \
    'plateforme/tests/dossiers.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(dossiers): contacts, dossiers et agenda des visites

Quoi : services de contacts, de dossiers et d'agenda des visites, avec tests.
Pourquoi : relier chaque visite de chantier à un devis pour qu'aucune visite
n'oublie son devis (besoin identifié par l'équipe CMO).

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 3** — `feat(parcours): services relevé, fiche, devis, prix fournisseurs, relances et e-mail`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/releve-service.ts' \
    'plateforme/src/lib/releve-etat.ts' \
    'plateforme/src/lib/fiche-service.ts' \
    'plateforme/src/lib/devis-service.ts' \
    'plateforme/src/lib/dossier-detail.ts' \
    'plateforme/src/lib/prix-fournisseurs.ts' \
    'plateforme/src/lib/relances.ts' \
    'plateforme/src/lib/email.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(parcours): services relevé, fiche, devis, prix fournisseurs, relances et e-mail

Quoi : services du parcours complet : relevé → fiche validée → devis versionné →
demande de prix fournisseur → envoi par e-mail (brouillon validé par l'humain) →
relances à échéance.
Pourquoi : c'est la chaîne qui fait passer Bruno de 75 minutes à quelques minutes
par devis ; chaque étape garde un point de décision humain.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 4** — `feat(api): routes du parcours devis et écran des prix fournisseurs`
```bash
git checkout gel-import -- \
    'plateforme/src/app/api/brief/' \
    'plateforme/src/app/api/contacts/' \
    'plateforme/src/app/api/demandes-prix/' \
    'plateforme/src/app/api/devis/' \
    'plateforme/src/app/api/dossiers/' \
    'plateforme/src/app/api/fichiers/' \
    'plateforme/src/app/api/recherche/' \
    'plateforme/src/app/api/visites/' \
    'plateforme/src/app/(app)/prix-fournisseurs/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(api): routes du parcours devis et écran des prix fournisseurs

Quoi : routes REST du parcours (brief du matin, contacts, dossiers, devis : PDF,
envoi, statut, relance, prix ; fichiers, recherche, visites) et écran des prix
fournisseurs.
Pourquoi : exposer les services au front avec contrôle de session et de rôle sur
chaque route.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 5** — `feat(donnees): jeu de démonstration fictif (seed)`
```bash
git checkout gel-import -- \
    'plateforme/prisma/seed.ts' \
    'plateforme/prisma/seed-etendu.ts' \
    'plateforme/tests/seed.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(donnees): jeu de démonstration fictif (seed)

Quoi : jeu de données de démonstration (comptes, 23 contacts, historique de six
mois), chiffré par le moteur, avec son test.
Pourquoi : permettre au jury de rejouer les scénarios depuis l'URL ; toutes les
données sont fictives.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 6** — `test(api): tests d'intégration du parcours devis`
```bash
git checkout gel-import -- \
    'plateforme/tests/helpers/db.ts' \
    'plateforme/tests/helpers/scenario.ts' \
    ':(glob)plateforme/tests/api/a-*' \
    ':(glob)plateforme/tests/api/b-*' \
    ':(glob)plateforme/tests/api/c-*' \
    ':(glob)plateforme/tests/api/d-*' \
    'plateforme/tests/api/email.test.ts' \
    'plateforme/tests/api/envoi.test.ts' \
    'plateforme/tests/api/fiche.test.ts' \
    'plateforme/tests/api/releves.test.ts' \
    'plateforme/tests/api/relances.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
test(api): tests d'intégration du parcours devis

Quoi : aides de test (base de test, scénario type) et tests d'intégration des
routes du parcours devis.
Pourquoi : prouver de bout en bout que le parcours fonctionne et que les droits
sont respectés ; ces tests tournent dans la CI complète en vague 3.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #7
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```


**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/src/lib/trajet.ts' 'plateforme/tests/trajet.test.ts' 'plateforme/src/lib/contacts.ts' 'plateforme/src/lib/dossiers.ts' 'plateforme/src/lib/agenda.ts' 'plateforme/tests/dossiers.test.ts' 'plateforme/src/lib/releve-service.ts' 'plateforme/src/lib/releve-etat.ts' 'plateforme/src/lib/fiche-service.ts' 'plateforme/src/lib/devis-service.ts' 'plateforme/src/lib/dossier-detail.ts' 'plateforme/src/lib/prix-fournisseurs.ts' 'plateforme/src/lib/relances.ts' 'plateforme/src/lib/email.ts' 'plateforme/src/app/api/brief/' 'plateforme/src/app/api/contacts/' 'plateforme/src/app/api/demandes-prix/' 'plateforme/src/app/api/devis/' 'plateforme/src/app/api/dossiers/' 'plateforme/src/app/api/fichiers/' 'plateforme/src/app/api/recherche/' 'plateforme/src/app/api/visites/' 'plateforme/src/app/(app)/prix-fournisseurs/' 'plateforme/prisma/seed.ts' 'plateforme/prisma/seed-etendu.ts' 'plateforme/tests/seed.test.ts' 'plateforme/tests/helpers/db.ts' 'plateforme/tests/helpers/scenario.ts' ':(glob)plateforme/tests/api/a-*' ':(glob)plateforme/tests/api/b-*' ':(glob)plateforme/tests/api/c-*' ':(glob)plateforme/tests/api/d-*' 'plateforme/tests/api/email.test.ts' 'plateforme/tests/api/envoi.test.ts' 'plateforme/tests/api/fiche.test.ts' 'plateforme/tests/api/releves.test.ts' 'plateforme/tests/api/relances.test.ts'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/7-parcours-api
gh pr create --base main --head feat/7-parcours-api \
  --title "feat(parcours): services métier et API du parcours devis" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:parcours" --label "type:import" --milestone "Vague 2 – Modules" \
  --body-file - <<'BODY'
Closes #7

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

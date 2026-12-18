# Prompt V2-maeva — Maëva (@Maeva70) · ticket #4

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

**Ta mission (ticket #4)** — importer le cœur métier : le moteur de calcul déterministe (TVA, majorations, trajet, repas), le devis PDF et les écrans dossier/performances.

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
git switch -c feat/4-calcul-devis-pdf origin/main
```

**Commits atomiques** (dans cet ordre)

**Commit 1** — `feat(calcul): moteur de fiche, indication de TVA et alertes, avec tests`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/calcul/' \
    'plateforme/tests/calcul/' \
    'plateforme/tests/fixtures/'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(calcul): moteur de fiche, indication de TVA et alertes, avec tests

Quoi : moteur déterministe de la fiche de chiffrage (heures de pose, majorations
d'accès, de centre-ville et de dépose, trajet, repas, surcharge énergétique),
indication du taux de TVA (5,5 / 10 / 20 %) selon les règles RGE, alertes
« À vérifier », avec les tests et le référentiel Excel de test.
Pourquoi : c'est le cœur métier. Aucun montant ne vient de l'IA : la même saisie
donne toujours la même fiche, et chaque montant est traçable jusqu'à sa règle.
Vérification : npx vitest run tests/calcul.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #4
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 2** — `feat(pdf): devis PDF en trois parties et schémas 2D des ouvrages`
```bash
git checkout gel-import -- \
    'plateforme/src/lib/pdf/' \
    'plateforme/tests/pdf/' \
    'plateforme/tests/helpers/pdf.ts' \
    'plateforme/scripts/apercu-pdf.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(pdf): devis PDF en trois parties et schémas 2D des ouvrages

Quoi : génération du devis PDF (détail chiffré, récapitulatif et conditions,
acceptation, attestation de TVA réduite, rétractation) et schéma 2D coté de chaque
ouvrage ; script d'aperçu local.
Pourquoi : le livrable final attendu par Bruno est un devis prêt à envoyer ; le
générer dans l'application supprime le service payant PDF.co du prototype n8n.
Vérification : tests/pdf (exécutés avec la suite complète en vague 3).

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #4
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 3** — `feat(interface): panneau dossier, liste des dossiers et performances`
```bash
git checkout gel-import -- \
    'plateforme/src/components/v9/dossier/' \
    'plateforme/src/app/(app)/dossiers/' \
    'plateforme/src/app/(app)/performances/' \
    'plateforme/tests/prechargement-message.test.ts'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
feat(interface): panneau dossier, liste des dossiers et performances

Quoi : écrans Dossiers (liste et Kanban), panneau de détail d'un dossier et écran
Performances (devis, taux de signature, temps de saisie), issus de la maquette V9.
Pourquoi : donner au commercial une vue de son portefeuille et à Bruno les
indicateurs qui mesurent le gain de temps promis.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #4
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 4** — `docs(livrables): rapport de temps gagné`
```bash
git checkout gel-import -- \
    'docs/livrables/time-saved-report.md'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
docs(livrables): rapport de temps gagné

Quoi : protocole de mesure du temps gagné par devis (chronométrage avant/après).
Pourquoi : « un gain se chronomètre » ; ce rapport sert de preuve au dossier
business et à la vidéo.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #4
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```


**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
git diff gel-import --stat -- 'plateforme/src/lib/calcul/' 'plateforme/tests/calcul/' 'plateforme/tests/fixtures/' 'plateforme/src/lib/pdf/' 'plateforme/tests/pdf/' 'plateforme/tests/helpers/pdf.ts' 'plateforme/scripts/apercu-pdf.ts' 'plateforme/src/components/v9/dossier/' 'plateforme/src/app/(app)/dossiers/' 'plateforme/src/app/(app)/performances/' 'plateforme/tests/prechargement-message.test.ts' 'docs/livrables/time-saved-report.md'   # doit être VIDE
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin feat/4-calcul-devis-pdf
gh pr create --base main --head feat/4-calcul-devis-pdf \
  --title "feat(calcul): moteur de calcul, devis PDF et écrans dossier" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:calcul" --label "type:import" --milestone "Vague 2 – Modules" \
  --body-file - <<'BODY'
Closes #4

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

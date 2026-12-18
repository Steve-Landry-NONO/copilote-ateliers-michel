# Prompt V3-maeva — ADR-0004 et manifeste — Maëva (@Maeva70) · ticket #14

> **Quand lancer :** en vague 3, dès que les PR #4 à #8 sont mergées (en parallèle des autres ADR).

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

**Ta mission (ticket #14)** — rédiger l'ADR-0004 « calcul déterministe et génération du PDF » et préparer ton manifeste individuel.

**Préparation**
```bash
gh auth status                       # sinon : gh auth login
git config user.name; git config user.email   # doivent correspondre à ton compte GitHub, sinon demande-moi
gh repo clone "$REPO" 2>/dev/null || true
cd copilote-ateliers-michel
git fetch origin && git switch main && git pull --ff-only
git switch -c docs/14-adr-0004-manifeste-maeva origin/main
```

**Commit 1** — `docs(adr): ADR-0004 calcul déterministe et génération du PDF`

Crée `docs/adr/0004-calcul-deterministe-et-generation-du-pdf.md` en suivant **exactement** le modèle `docs/adr/0000-modele.md`. Sujet : Calcul en centimes entiers par du code testé (vs calcul par le LLM) ; écarts avec le cahier des charges (corrections E1 à E7) ; PDF généré par l'application avec @react-pdf (vs PDF.co utilisé dans le prototype n8n : coût après l'essai gratuit).
Exigences :
- lis d'abord le code concerné dans `plateforme/` et `docs/livrables/decisions-techniques.md` : chaque affirmation renvoie à un fichier ou à une source ;
- section **Coût** : prix vérifiés aujourd'hui sur les pages officielles, avec l'URL et la date de consultation ; si un prix n'est pas trouvable, écris « à vérifier » plutôt qu'un chiffre ;
- sections **Robustesse** et **Pertinence pour Bruno** obligatoires ; au moins deux options écartées, avec la raison ;
- section **En clair** : 2 ou 3 phrases sans jargon, comme si tu l'expliquais à Bruno (elles serviront telles quelles dans la vidéo) ;
- section **Impact business** : ce que ce choix change en coût, en temps gagné ou en risque pour l'atelier ;
- une page maximum, phrases courtes.
```bash
git add docs/adr/0004-calcul-deterministe-et-generation-du-pdf.md
git commit -F - <<'MSG'
docs(adr): ADR-0004 calcul déterministe et génération du PDF

Quoi : décision d'architecture documentée : contexte, options comparées sur le
coût, la robustesse et la pertinence métier, décision, conséquences, preuves.
Pourquoi : justifier un choix technique par des critères vérifiables et
l'expliquer simplement à Bruno.

Refs: #14
MSG
```

**Commit 2** — `docs(manifeste): manifeste de Maëva`

Crée `docs/manifestos/maeva.md` à partir de `docs/manifestos/MODELE.md`. **Pré-remplis seulement les faits** : mes tickets, mes PR et mes commits (`gh pr list --author @me --state all`, `git log --author="$(git config user.email)" --oneline origin/main`). Laisse les sections personnelles (ce que je défends, ce que j'ai appris, ce que je ferais autrement) avec la mention `<à rédiger par Maëva>` : **c'est moi qui les écris**, pas toi. Arrête-toi et montre-moi le fichier ; je le complète, puis tu commits :
```bash
git add docs/manifestos/maeva.md
git commit -m "docs(manifeste): manifeste de Maëva" -m "Refs: #14"
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin docs/14-adr-0004-manifeste-maeva
gh pr create --base main --head docs/14-adr-0004-manifeste-maeva \
  --title "docs: ADR-0004 et manifeste de Maëva" \
  --reviewer Steve-Landry-NONO --assignee @me --label "type:adr" --milestone "Vague 3 – Intégration & livrables" \
  --body-file - <<'BODY'
Closes #14

## Contexte
<en 2 phrases : à quoi sert ce lot dans le parcours de Bruno (relevé → fiche → devis → relances)>

## Contenu
<une puce par commit : ce qu'il apporte et pourquoi>

## Origine
Import à l'identique depuis https://github.com/Killroy27/ateliers-michel-plateforme (tag `gel-import`), auteur d'origine crédité en co-auteur.

## Vérification
- [ ] Prix sourcés et datés, ou marqués « à vérifier »
- [ ] La CI est verte
BODY
```
Ensuite, affiche-moi l'URL de la PR. **Ne merge pas toi-même** : Steve relit, valide et merge toutes les PR.

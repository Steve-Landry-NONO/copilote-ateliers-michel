# Prompt V3-steve — Steve (@Steve-Landry-NONO) · ticket #10

> **Quand lancer :** dès que #9 est mergé et que Stéphane a donné l'URL déployée.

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

**Ta mission (ticket #10)** — finaliser le README, importer les deux livrables restants, publier la release v1.0.0.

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
git switch -c docs/10-readme-livrables origin/main
```

**Commit 1** — `docs(livrables): page projet en anglais et script de la vidéo`
```bash
git checkout gel-import -- \
    'docs/livrables/project-page-en.md' \
    'docs/livrables/script-video.md'
git add -A
git diff --cached --stat
git commit -F - <<'MSG'
docs(livrables): page projet en anglais et script de la vidéo

Quoi : page de présentation du projet en anglais et première version du script
de la vidéo.
Pourquoi : livrables du hackathon ; le script est ensuite réorienté business.

Origine : https://github.com/Killroy27/ateliers-michel-plateforme (tag gel-import)
Refs: #10
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 2** — `docs(readme): README du dépôt (produit, équipe, architecture, limites, preuves)`

Réécris `README.md` à la racine en partant du README de Stéphane (`git show gel-import:README.md`). Garde « Lancer en local », « Comptes de démo » et « Rejouer les scénarios ». Ajoute :
- en tête : **URL de la démo** (<URL donnée par Stéphane>), lien vers la vidéo (<à compléter>), contexte en 3 lignes (Bruno, Ateliers Michel, équipe CMO SIJM : Inès El Madini, Jade Houas, Sarah Ladjnef, Maude Calcul ; équipe MD5 Data & IA : Steve, Stéphane, Maëva, Chantal, Ludovic, Harold) ;
- **Équipe et périmètres** : tableau personne · rôle · lots · tickets · PR (récupère les numéros avec `gh pr list --state merged`) ;
- **Architecture** : renvoi vers `docs/livrables/architecture.md` + le schéma mermaid principal ;
- **Choix techniques** : tableau des ADR (`docs/adr/`) avec une ligne de conclusion chacune ;
- **Comment on a travaillé** : GitHub Flow, une issue par lot, PR relues par un pair, merge commits, CI ; chiffres issus de `git shortlog -sn origin/main`, `gh pr list --state merged --json number | jq length`, `gh issue list --state closed --json number | jq length` ;
- **Limites connues** (reprends la section du document d'architecture) et **données 100 % fictives** ;
- **Usage de l'IA** : renvoi vers `docs/livrables/ai-disclosure.md` et `docs/pilotage/` (les prompts qui ont servi à monter ce dépôt).
- **Le business en une minute** (placé juste après le contexte, avant toute technique) : le problème de Bruno, le gain par devis, le gain annuel, le coût de fonctionnement, le retour sur investissement, avec un lien vers `docs/business/dossier-business.md` (ticket #17, Maëva). Reprends ses chiffres **tels quels**, sans en inventer.
```bash
git add README.md
git commit -F - <<'MSG'
docs(readme): README du dépôt (produit, équipe, business, architecture, preuves)

Quoi : README de rendu : URL de démonstration, vidéo, contexte du cas, le business
en une minute, équipe et périmètres, architecture, choix techniques (ADR),
méthode de travail chiffrée, limites, usage de l'IA.
Pourquoi : c'est la première page lue par le correcteur ; elle doit montrer la
compréhension du métier avant la technique, et relier chaque affirmation à sa
preuve (code, test, ADR, PR).

Refs: #10
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Commit 3** — `docs(video): script de la vidéo orienté métier et chiffrage`

Réécris `docs/livrables/script-video.md` pour une vidéo de 10 minutes, démo **depuis l'URL publique**, en reprenant ce qui est utile de la version de Stéphane :
1. **Le métier (2 min)** — Bruno, 75 min par devis, environ 1 100 devis par an, trois tableurs ; pourquoi la réactivité gagne le chantier (le client compare en moyenne 3 devis) ; ce que les CMO ont prouvé avec n8n et pourquoi il fallait un produit.
2. **La démo (4 min)** — scénario 1 du README : relevé → lecture IA → fiche validée → devis PDF → brouillon d'e-mail → relances → performances. Montrer les trois points de contrôle humain.
3. **Les choix techniques, expliqués simplement (2 min)** — une phrase « en clair » par ADR (ex. : « l'IA lit les notes, mais c'est une calculatrice testée qui fait les prix »).
4. **Le chiffrage et l'impact (1 min 30)** — chiffres du dossier business : temps gagné, valeur annuelle, coût mensuel de la solution, comparaison avec Prodevis, retour sur investissement, hypothèses affichées.
5. **Limites et suite (30 s)** — données fictives, ProDevis non connecté, graphe de connaissances et RAG en V2, backlog V2.
Indique pour chaque partie : qui parle, ce qu'on montre à l'écran, la phrase clé.
```bash
git add docs/livrables/script-video.md
git commit -F - <<'MSG'
docs(video): script de la vidéo orienté métier et chiffrage

Quoi : script minuté en cinq parties (métier, démo, choix techniques vulgarisés,
chiffrage et impact, limites), avec qui parle et ce qui est montré.
Pourquoi : la vidéo doit prouver la compréhension du business et justifier les
choix, pas seulement montrer des écrans.

Refs: #10
Co-authored-by: domi stéphane <winnerdomi@gmail.com>
MSG
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin docs/10-readme-livrables
gh pr create --base main --head docs/10-readme-livrables \
  --title "docs: README final, dossier vidéo et livrables" \
  --assignee @me --label "lot:docs" --label "type:import" --milestone "Vague 3 – Intégration & livrables" \
  --body-file - <<'BODY'
Closes #10

## Contexte
<en 2 phrases : à quoi sert ce lot dans le parcours de Bruno (relevé → fiche → devis → relances)>

## Contenu
<une puce par commit : ce qu'il apporte et pourquoi>

## Origine
Import à l'identique depuis https://github.com/Killroy27/ateliers-michel-plateforme (tag `gel-import`), auteur d'origine crédité en co-auteur.

## Vérification
- [ ] La CI est verte
BODY
```
Ensuite, affiche-moi l'URL de la PR. C'est ta propre PR : vérifie la CI puis merge-la en « Create a merge commit » (droits administrateur).

**Après merge de toutes les PR de la vague 3 : release**
```bash
git switch main && git pull --ff-only
git tag -a v1.0.0 -m "Copilote Ateliers Michel v1.0.0 — rendu du 18/12/2026"
git push origin v1.0.0
gh release create v1.0.0 --generate-notes --title "v1.0.0 — rendu du 18 décembre 2026"
```

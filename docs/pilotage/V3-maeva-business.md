# Prompt V3-maeva-business — Maëva (@Maeva70) · ticket #17

> **Quand lancer :** en vague 3, après ta PR ADR-0004 (ou en parallèle, sur une autre branche). Steve a besoin de tes chiffres pour le README et la vidéo : vise 14 h 30.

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

**Ta mission (ticket #17)** — écrire le dossier business du copilote : comprendre le métier de Bruno, chiffrer le gain, chiffrer le coût de la solution, en tirer l'impact. **Une affirmation sans preuve ne compte pas** : chaque chiffre a sa source, chaque hypothèse est affichée comme telle.

**Préparation**
```bash
gh auth status                       # sinon : gh auth login
git config user.name; git config user.email   # doivent correspondre à ton compte GitHub, sinon demande-moi
gh repo clone "$REPO" 2>/dev/null || true
cd copilote-ateliers-michel
git fetch origin && git switch main && git pull --ff-only
git switch -c docs/17-dossier-business origin/main
```

**Données de départ (sources du cas, toutes fictives)**

| Donnée | Valeur | Source |
|---|---|---|
| Temps actuel par devis | 75 min | Kick-off MD5 ; cahier des charges SIJM §3 (« à sourcer ») |
| Volume | ≈ 1 100 devis/an | Kick-off MD5 et pitch de la semaine |
| Temps mesuré avec le prototype n8n | 6 à 7 min par devis (≈ −90 %) | Cahier des charges SIJM §3 (« à re-mesurer ») |
| Hypothèse de l'équipe CMO | 45 → 10 min, 50 devis/mois, 350 h/an | Présentation CMO « Les Ateliers Michel – Agent IA » |
| Réactivité | le client demande en moyenne 3 devis ; tarder plusieurs semaines fait perdre le chantier | Guide ELCIA cité au cahier des charges §2 |
| Logiciel métier existant | Prodevis : 75 € HT/mois (START, 1 utilisateur), 175 € HT/mois (multi-utilisateurs, 24 mois) | Guide ELCIA cité au cahier des charges §4 |
| Taux horaire de pose par défaut | 55 € HT/h | Cahier des charges §7.1 (« à valider par Bruno ») |

Les mesures réelles de l'application sont dans l'écran Performances et dans `docs/livrables/time-saved-report.md` : utilise-les si elles existent, en le disant.

**Commit 1** — `docs(business): dossier business du copilote`

Crée `docs/business/dossier-business.md` (deux pages maximum) avec :
1. **Le métier en une page** — qui est Bruno, comment se fait un devis aujourd'hui (notes, catalogues, règles RGE et TVA, accords fournisseurs, trois tableurs), où se perd le temps, ce que coûte une erreur de TVA ou un devis en retard.
2. **Le gain de temps** — trois scénarios dans un tableau (prudent : hypothèse CMO 45 → 10 min sur 600 devis/an ; central : 75 → 15 min sur 1 100 devis/an ; haut : 75 → 7 min sur 1 100 devis/an), avec la formule écrite (`devis/an × minutes gagnées / 60 = heures/an`) et le résultat calculé **par du code**, pas de tête.
3. **La valeur** — heures gagnées converties en euros avec un coût horaire chargé présenté comme **hypothèse à valider par Bruno** (montre un tableau de sensibilité à 35, 45 et 55 €/h) ; valeur non chiffrable à part : réactivité (taux de signature), moins d'erreurs de TVA, relances qui ne s'oublient plus, soirées rendues à Bruno.
4. **Le coût de la solution** — coût mensuel d'exploitation aujourd'hui (offres gratuites : Vercel, Turso, Gemini, Groq, OSRM/BAN, SMTP Gmail) et coût à l'échelle si l'on passe aux offres payantes ; reprends les coûts des ADR-0002 à 0006 s'ils sont déjà écrits, sinon vérifie les prix sur les pages officielles avec l'URL et la date, ou écris « à vérifier ». Coût IA par devis : nombre d'appels × jetons (voir `docs/livrables/architecture.md` et le code `plateforme/src/lib/ia/`).
5. **Retour sur investissement** — valeur annuelle ÷ coût annuel, délai de retour ; comparaison avec Prodevis (complément, pas concurrent : le copilote prépare, Prodevis reste l'outil de chiffrage si Bruno le garde).
6. **Indicateurs à suivre** — temps par devis, délai visite → envoi, taux de signature, nombre de corrections au point de contrôle, coût IA mensuel.
7. **Risques et limites** — données fictives, gains à re-mesurer chez Bruno, dépendance aux offres gratuites, ProDevis non connecté.

Écris aussi `docs/business/calcul_gains.py` : un petit script sans dépendance qui recalcule les tableaux 2 et 3 et les affiche ; lance-le et colle sa sortie dans le dossier.
```bash
python3 docs/business/calcul_gains.py
git add docs/business/
git commit -F - <<'MSG'
docs(business): dossier business du copilote

Quoi : compréhension du métier de Bruno, gain de temps en trois scénarios,
valorisation avec hypothèses affichées, coût d'exploitation de la solution,
retour sur investissement, indicateurs et risques ; script de calcul rejouable.
Pourquoi : la valeur du copilote se démontre en heures et en euros ; chaque
chiffre est sourcé ou présenté comme hypothèse à valider par Bruno.

Refs: #17
MSG
```

**Vérification avant d'ouvrir la PR**
```bash
git log --oneline origin/main..HEAD          # tes commits, un par sujet
git diff --name-only origin/main..HEAD       # uniquement les chemins de ce prompt
```

**Pousser et ouvrir la pull request**
```bash
git push -u origin docs/17-dossier-business
gh pr create --base main --head docs/17-dossier-business \
  --title "docs(business): dossier business du copilote" \
  --reviewer Steve-Landry-NONO --assignee @me --label "lot:business" --milestone "Vague 3 – Intégration & livrables" \
  --body-file - <<'BODY'
Closes #17

## Contexte
<en 2 phrases : à quoi sert ce lot dans le parcours de Bruno (relevé → fiche → devis → relances)>

## Contenu
<une puce par commit : ce qu'il apporte et pourquoi>

## Origine
Import à l'identique depuis https://github.com/Killroy27/ateliers-michel-plateforme (tag `gel-import`), auteur d'origine crédité en co-auteur.

## Vérification
- [ ] Chaque chiffre a sa source ou est marqué comme hypothèse
- [ ] `python3 docs/business/calcul_gains.py` redonne les tableaux du dossier
- [ ] La CI est verte
BODY
```
Ensuite, affiche-moi l'URL de la PR. **Ne merge pas toi-même** : Steve relit, valide et merge toutes les PR.

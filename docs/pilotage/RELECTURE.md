# Prompt de relecture (pour le relecteur désigné d'une PR)

> Remplace `<N>` par le numéro de la PR à relire.

---

Tu es mon agent de relecture. Relis la PR `<N>` du dépôt `Steve-Landry-NONO/copilote-ateliers-michel` et rends-moi un avis court. N'écris rien dans le dépôt.
```bash
gh pr checkout <N> -R Steve-Landry-NONO/copilote-ateliers-michel
git fetch https://github.com/Killroy27/ateliers-michel-plateforme.git tag gel-import --no-tags
gh pr view <N> --json title,body,commits,files,statusCheckRollup
```
Vérifie :
1. **Copie exacte** pour les imports : `git diff gel-import --stat -- <fichiers de la PR>` est vide.
2. **Commits** : un sujet par commit, message conforme à CONTRIBUTING.md, `Refs: #` et `Co-authored-by` présents pour un import.
3. **Périmètre** : la PR ne touche que les chemins de son ticket (voir docs/pilotage/PLAN.md).
4. **CI** verte et aucun secret.
5. Pour une ADR : coûts sourcés et datés, au moins deux options écartées.

Si tout est bon : `gh pr review <N> --approve --body "<2 lignes : ce que tu as vérifié>"`.
Sinon : `gh pr review <N> --request-changes --body "<problèmes précis>"`. Montre-moi l'avis avant de l'envoyer.

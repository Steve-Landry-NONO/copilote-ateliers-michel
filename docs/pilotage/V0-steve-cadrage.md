# Vague 0 — Cadrage (ticket #1)

**Fait (par Claude, depuis le compte de Steve) :** dépôt `Steve-Landry-NONO/copilote-ateliers-michel` créé, premier commit (pack de pilotage, conventions, modèles), 13 labels, 4 jalons, 17 tickets.

**Reste à faire par Steve, à la main (5 min) :**
1. **Rendre le dépôt public** : Settings → General → Danger Zone → Change visibility → Public.
2. **Inviter les 5 membres** (Settings → Collaborators → Add people, rôle Write) :
   - `Killroy27` (Stéphane)
   - `Maeva70` (Maëva)
   - `chantalnabiah-lang` (Chantal)
   - `harroldfree` (Harold)
   - `ludovictuekam9-hue` (Ludovic)
3. **Protéger `main`** (Settings → Branches → Add rule, `main`) : Require a pull request before merging, 1 approbation ; Do not allow bypassing **décoché** (pour pouvoir merger tes propres PR en administrateur).
4. Quand les invitations sont acceptées, **assigner les tickets** :
```bash
REPO=Steve-Landry-NONO/copilote-ateliers-michel
gh issue edit 2 -R $REPO --add-assignee Killroy27
gh issue edit 3 -R $REPO --add-assignee harroldfree
gh issue edit 4 -R $REPO --add-assignee Maeva70
gh issue edit 5 -R $REPO --add-assignee chantalnabiah-lang
gh issue edit 6 -R $REPO --add-assignee harroldfree
gh issue edit 7 -R $REPO --add-assignee ludovictuekam9-hue
gh issue edit 8 -R $REPO --add-assignee Killroy27
gh issue edit 9 -R $REPO --add-assignee Killroy27
gh issue edit 12 -R $REPO --add-assignee Killroy27
gh issue edit 13 -R $REPO --add-assignee chantalnabiah-lang
gh issue edit 14 -R $REPO --add-assignee Maeva70
gh issue edit 15 -R $REPO --add-assignee ludovictuekam9-hue
gh issue edit 16 -R $REPO --add-assignee harroldfree
gh issue edit 17 -R $REPO --add-assignee Maeva70
gh issue close 1 -R $REPO --comment "Dépôt cadré : conventions, plan, tickets et protection de main en place."
```

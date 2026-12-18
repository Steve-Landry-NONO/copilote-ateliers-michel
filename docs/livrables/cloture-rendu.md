# Clôture du rendu — Copilote des Ateliers Michel

**Hackathon HETIC « AI Agents for Founders » · MD5 Data & IA × CMO · SIJM · 18 décembre 2026.**

## Livrables

| Livrable | Accès |
|---|---|
| Application de démonstration | [Vercel](https://ateliers-michel.vercel.app/) |
| Vidéo de soutenance (9 min 40 s, MP4 1080p) | [Google Drive](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link) |
| Vitrine du projet | [README](../../README.md) · [page projet en anglais](project-page-en.md) |
| Dossier business et calculs | [Dossier](../business/dossier-business.md) · [script de calcul](../business/calcul_gains.py) |
| Architecture et décisions | [Architecture](architecture.md) · [ADR](../adr/) |
| Manifestes individuels | [Les six manifestes](../manifestos/) |
| Usage responsable de l'IA | [AI Disclosure](ai-disclosure.md) · [Human Judgment](human-judgment.md) · [Responsible AI](responsible-ai.md) |

## État constaté avant la PR finale de documentation

- Branche `main` : `e65e066c89b1638a76421ae62e924d65c9a552f0`.
- 17 tickets sur 17 fermés, tous au motif « completed » : [tickets fermés](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues?q=is%3Aissue+is%3Aclosed).
- 17 PR fusionnées, aucune PR ouverte à cet instant : [historique des PR](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pulls?q=is%3Apr+is%3Amerged).
- 80 commits accessibles depuis `main`, dont 18 commits de merge (avant cette PR).
- [CI #42](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/actions/runs/50309544239) réussie sur ce commit ; 298 tests automatisés documentés, contrôle anti-secrets, types, lint et build. La CI de la PR de clôture doit également passer avant fusion.
- La PR de clôture ne modifie aucun code applicatif. Les 17 tickets sont déjà fermés : aucune réouverture artificielle.

## Vidéo et périmètre de la livraison

Le fichier Drive est identifié comme `Copilote_Ateliers_Michel_Montage_V1.mp4` (28 281 976 octets). Le lien a été fourni par Steve ; l'accès anonyme du jury n'a pas pu être vérifié. Les droits Drive ne sont pas modifiés par cette PR. La vidéo est un montage avec les voix originales, des captures de la démo, des repères animés et des sous-titres partiels. Voir le [conducteur et les chapitres](script-video.md).

La V1 est un démonstrateur sur données fictives, non un produit validé pour des clients réels. Les gains sont des scénarios, pas des mesures. ProDevis n'est pas connecté ; la migration BAN, les vérifications métier et les pistes RAG figurent parmi les suites à traiter. Voir les [limites](../../README.md#limites-connues) et le [backlog V2](../backlog-v2.md).

## Dernières étapes de livraison

- [x] Application, documentation, manifestes et vidéo référencés.
- [x] Vérifier la fermeture des 17 tickets initiaux et la CI de référence.
- [ ] Vérifier que le jury peut ouvrir la vidéo Drive sans demande d'autorisation (depuis un compte externe ou une fenêtre privée).
- [ ] Relire la dernière PR, vérifier sa CI et la fusionner par merge commit, conformément aux conventions.
- [ ] Après fusion, créer le tag et la release `v1.0.0` sur le commit final de `main` (aucune release ni tag v1.0.0 constaté avant cette PR). Ne pas taguer un commit qui ne contient pas la documentation finale.
- [ ] Confirmer le dépôt du rendu sur le canal demandé par HETIC, si nécessaire.

Le backlog V2 n'est pas une dette à masquer : il est volontairement distinct du périmètre de clôture du hackathon.

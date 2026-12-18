# ADR-0006 — Authentification maison et intégration continue progressive

- **Statut :** acceptée · **Date :** 2026-12-18 · **Auteur :** Harold · **Ticket :** #16
- **Code concerné :** `plateforme/src/lib/mot-de-passe.ts`, `plateforme/src/lib/session-jeton.ts`, `plateforme/src/lib/session.ts`, `plateforme/src/lib/auth.ts`, `plateforme/src/lib/acces.ts`, `.github/workflows/ci.yml`, `.github/scripts/check-secrets.mjs`

## Contexte
Les devis contiennent des données clients. Chaque commercial ne doit voir que son portefeuille, et Bruno doit tout voir ([acces.ts](../../plateforme/src/lib/acces.ts)). L'équipe est petite, le budget est nul et la livraison a lieu le 18/12. Le code arrive par lots importés en parallèle : chaque PR doit être contrôlée avant le merge, sans secret dans le dépôt.

## Options étudiées
| Option | Coût (source, date) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** authentification maison (scrypt salé, jeton HMAC signé et révocable, blocage après 5 échecs) + CI GitHub Actions à périmètre progressif et contrôle anti-secrets | 0 € : code Node sans dépendance ([mot-de-passe.ts](../../plateforme/src/lib/mot-de-passe.ts)). GitHub Actions gratuit sur un dépôt public (GitHub Docs, 18/12/2026) ; le dépôt est public. | Mots de passe jamais stockés en clair, comparaison à temps constant. Session relue en base à chaque requête : rôle courant, compte actif, version ([auth.ts](../../plateforme/src/lib/auth.ts) l. 51-55). Testé ([tests/auth.test.ts](../../plateforme/tests/auth.test.ts)). | Bruno coupe un accès ou déconnecte une personne partout, depuis l'écran Équipe ([auth.ts](../../plateforme/src/lib/auth.ts) l. 76-87). |
| Écartée : Auth.js | 0 € : libre, licence ISC (authjs.dev et GitHub, 18/12/2026). | Bibliothèque éprouvée, mais le projet « fait désormais partie de Better Auth », qui recommande Better Auth aux nouveaux projets (README GitHub, 18/12/2026) : maintenance future incertaine. | Ajoute une dépendance et sa configuration pour 2 rôles (`ADMIN`, `COMMERCIAL`, [session-jeton.ts](../../plateforme/src/lib/session-jeton.ts) l. 3). Le cloisonnement par portefeuille reste à écrire nous-mêmes. |
| Écartée : Supabase Auth | Free : 0 $/mois, 50 000 MAU, projet mis en pause après 1 semaine d'inactivité. Pro : 25 $/mois (supabase.com/pricing, 18/12/2026). | Service géré, mais second fournisseur à côté de Prisma/Turso, retenu par le groupe ([prototype-supabase.md](../exploration/prototype-supabase.md), « Choix du groupe »). | Une démo en pause ne répond plus le jour J, sauf à payer le plan Pro. |
| Écartée : CI complète dès la vague 1 (intégration, typecheck, lint, build) | 0 € (même source). | Toujours rouge tant que les lots ne sont pas importés : un signal ignoré ne protège rien. | Aucun gain avant la vague 3 (#9). |

## Décision
Nous gardons l'authentification maison et une CI GitHub Actions qui bloque les secrets à chaque PR et lance d'abord les seuls tests unitaires sans base, élargis en vague 3 (#9).

## En clair
Chaque commercial a un mot de passe et ne voit que ses clients ; Bruno voit tout et peut couper un accès en un clic. Après 5 erreurs de mot de passe, le compte est bloqué 15 minutes. À chaque modification du logiciel, un robot vérifie qu'aucun mot de passe ni aucune clé ne fuit et que les calculs donnent toujours le bon résultat.

## Impact business
- **Coût :** 0 € par mois, sans abonnement d'authentification ni de CI.
- **Risque :** pas de fuite de données clients entre commerciaux, ni de clé d'API publiée par erreur.
- **Temps :** une erreur est signalée à la PR, avant d'arriver chez Bruno, au lieu d'être découverte en rendez-vous client.

## Conséquences
- **Positives :** aucune dépendance externe ni compte tiers. Révocation immédiate par incrément de `versionSession` ([auth.ts](../../plateforme/src/lib/auth.ts) l. 62-87). CI gratuite et rapide.
- **Négatives / limites assumées :**
  - Le compteur d'échecs vit en mémoire ([auth.ts](../../plateforme/src/lib/auth.ts) l. 14) : il repart à zéro au redémarrage et n'est pas partagé entre plusieurs instances.
  - Un tiers peut bloquer un compte 15 minutes ([decisions-techniques.md](../livrables/decisions-techniques.md) l. 71).
  - Le « mot de passe actuel » n'a pas de limite d'essais (même fichier, l. 96).
  - Pas de double authentification ni de mot de passe oublié par e-mail.
  - Nous maintenons nous-mêmes un code sensible.
- **Ce qui nous ferait changer d'avis :** des comptes réels et nombreux, une exigence de double authentification, de SSO ou d'audit, ou un hébergement sur plusieurs instances. Il faudrait alors un limiteur partagé ou un fournisseur géré.

## Preuves
- Tests : [tests/session.test.ts](../../plateforme/tests/session.test.ts) (jeton modifié ou sans expiration refusé), [tests/auth.test.ts](../../plateforme/tests/auth.test.ts) (5 échecs → blocage 15 min, jeton expiré refusé, rôle relu en base, révocation), [tests/acces.test.ts](../../plateforme/tests/acces.test.ts) (Anaïs ne voit pas un client de Nicolas), [tests/securite/revue-finale.test.ts](../../plateforme/tests/securite/revue-finale.test.ts) (changer d'IP ne contourne pas le blocage).
- CI : [ci.yml](../../.github/workflows/ci.yml) (jobs « Secrets » et « Tests unitaires »), [check-secrets.mjs](../../.github/scripts/check-secrets.mjs), verte sur les PR #18 et #22.

## Sources
- https://supabase.com/pricing — consultée le 18/12/2026
- https://authjs.dev/ — consultée le 18/12/2026
- https://github.com/nextauthjs/next-auth — consultée le 18/12/2026
- https://docs.github.com/en/billing/concepts/product-billing/github-actions — consultée le 18/12/2026

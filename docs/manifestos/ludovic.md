# Manifeste — Ludovic

**Rôle :** Parcours et API · **Tickets :** [#7](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/7), [#15](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/15) · **PR :** [#26](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/26), [#34](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/34) · **Mes commits :** [historique de la PR #34](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/34/commits) (`cfe752a`, `59d1769`, et cette mise à jour)

## Ce que j'ai fait
- Le ticket #7 m’était attribué pour le parcours et l’API. Mon environnement n’avait pas accès à `github.com` ; Stéphane (@Killroy27) a donc exécuté et importé ce lot dans la PR #26. Les commits du lot sont crédités à Stéphane.
- Pour le ticket #15, j’ai préparé l’ADR-0005 et le manifeste dans la PR #34. Mes commits initiaux sont `cfe752a` (ADR) et `59d1769` (manifeste) ; cette mise à jour complète le manifeste.

## La décision que je défends
Pour la démo, je défends le calcul du trajet à partir de la BAN et d’OSRM : les kilomètres et la durée alimentent un calcul vérifiable, et le commercial peut corriger les valeurs. Je défends aussi l’envoi SMTP redirigé en démo : le devis est relu et aucun message ne part au client. Ce choix reste limité à la démo tant que l’API BAN n’est pas migrée et qu’OSRM démo n’offre pas de garantie commerciale.

## Ce que j'ai appris
J’ai appris qu’un service gratuit peut avoir des limites d’usage ou être retiré. Il faut vérifier l’URL, les quotas et les garanties avant de bâtir dessus, et prévoir une saisie manuelle pour ne pas bloquer le commercial.

## Ce que je ferais autrement
Je vérifierais dès le départ la durée de vie des API et leurs conditions d’usage commercial. Je choisirais ensuite le service de géocodage et de trajet en fonction de la démo ou d’un usage réel, puis je testerais le repli manuel.

## Mon usage de l'IA
Avec Codex, j’ai confronté l’ADR au code et aux tests du trajet et de l’envoi d’e-mails, puis vérifié les coûts et quotas dans les sources officielles citées. J’ai aussi vérifié que la CI de la PR #34 est passée. Je n’ai pas effectué d’envoi réel par Gmail : les tests d’e-mail utilisent un transport simulé.

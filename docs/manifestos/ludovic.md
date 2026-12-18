# Manifeste — Ludovic

**Rôle :** responsable du ticket #15 · **Tickets :** [#15](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/issues/15) · **PR :** aucune trouvée au 18/12/2026 · **Commits :** à vérifier (adresse Git non configurée)

## Ce que j'ai fait
- Le ticket #15 m’est attribué ; il porte sur l’ADR-0005 et le manifeste.
- La recherche GitHub n’a trouvé aucune PR antérieure sous le compte `ludovictuekam9-hue`.
- L’historique des commits reste à vérifier avec l’adresse configurée pour Git.

## La décision que je défends
Pour la démo, je défends le calcul du trajet à partir de la BAN et d’OSRM : les kilomètres et la durée alimentent un calcul vérifiable, et le commercial peut corriger les valeurs. Je défends aussi l’envoi SMTP redirigé en démo : le devis est relu et aucun message ne part au client. Ce choix reste limité à la démo tant que l’API BAN n’est pas migrée et qu’OSRM démo n’offre pas de garantie commerciale.

## Ce que j'ai appris
J’ai appris qu’un service gratuit peut avoir des limites d’usage ou être retiré. Il faut vérifier l’URL, les quotas et les garanties avant de bâtir dessus, et prévoir une saisie manuelle pour ne pas bloquer le commercial.

## Ce que je ferais autrement
Je vérifierais dès le départ la durée de vie des API et leurs conditions d’usage commercial. Je choisirais ensuite le service de géocodage et de trajet en fonction de la démo ou d’un usage réel, puis je testerais le repli manuel.

## Mon usage de l'IA
J’ai utilisé Codex pour retrouver les choix dans le code, comparer les options et préparer ces textes. Je dois encore relire les faits et modifier toute phrase qui ne reflète pas mon point de vue.

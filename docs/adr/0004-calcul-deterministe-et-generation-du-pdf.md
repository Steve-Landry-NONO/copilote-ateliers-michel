# ADR-0004 — Calcul déterministe et génération du PDF

- **Statut :** acceptée · **Date :** 2026-12-18 · **Auteur :** Maëva · **Ticket :** #14
- **Code concerné :** `plateforme/src/lib/{money.ts,calcul/,fiche-service.ts,devis-service.ts,pdf/}`

## Contexte
Bruno doit retrouver des montants reproductibles, justifier les écarts et valider le devis avant envoi. Le cahier des charges comporte les écarts E1 à E7 [S4]. Le prototype n8n utilise PDF.co ; la démonstration privilégie un faible coût récurrent.

## Options étudiées
| Option | Coût (source, date) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** TypeScript en centimes + @react-pdf | Licence MIT sans abonnement PDF [S1] ; hébergement et stockage à mesurer | Arrondis explicites, tests, fiche réutilisée | Montants explicables et contrôlables |
| Écartée : calcul par LLM | Exemple Gemini 2.5 Flash-Lite : 0,10 $/M jetons texte entrants, 0,40 $/M sortants, tarif payant [S2] | Réponses variables, erreurs arithmétiques possibles | Inacceptable pour un montant engageant |
| Écartée : PDF.co | Basic : 8,99 $/mois, facturés 107,89 $/an selon offre [S3] après essai | API externe, réseau et quotas | Dépendance et abonnement supplémentaires |

## Décision
Calculer en centimes entiers avec arrondis explicites et générer le PDF serveur depuis la fiche validée avec @react-pdf.

## En clair
Tu contrôles les cotes, les heures et les taux avant de valider. Le copilote applique les mêmes règles à chaque devis et reprend les montants dans le PDF, sans demander à l'IA de faire les calculs.

## Impact business
Évite un abonnement PDF.co dédié (107,89 $/an pour l'offre citée), limite les ressaisies et facilite la vérification des erreurs ; le gain de temps réel reste à mesurer.

## Conséquences
- Positives : E1/E2 prix unifié et accord fournisseur pris en compte ; E3 contrôle des options ; E4/E5 TVA par ligne et critères Uw/Sw ; E6 heures de la fiche reprises dans le PDF ; E7 tolérance de 1 cm, comparaison L/H indépendante de l'ordre.
- Négatives / limites assumées : le code applique encore la remise fournisseur avant marge, le forfait de déplacement et une surcharge sur fournitures + déplacement, différents des règles métier précisées ensuite. À valider/corriger avant production. Les paramètres actuels peuvent aussi être mélangés à une fiche figée [S5].
- Ce qui nous ferait changer d'avis : exigences de rendu, signature ou archivage non satisfaites après mesure du coût et validation.

## Preuves
`plateforme/tests/calcul/fiche.test.ts` : scénario 1 corrigé, 2 110,49 € HT / 2 226,57 € TTC (cahier : 2 192,16 € HT / 2 312,73 € TTC). `tva.test.ts` et `d-regles-v9.test.ts` vérifient seuils, majorations et frais. `plateforme/tests/pdf/devis.test.ts` vérifie le PDF, le montant et les mentions. [PR #23](https://github.com/Steve-Landry-NONO/copilote-ateliers-michel/pull/23), CI réussie. Ces tests vérifient le code, pas la conformité fiscale réelle.

## Sources
- [S1] https://github.com/diegomura/react-pdf/blob/master/LICENSE — consultée le 18/12/2026
- [S2] https://ai.google.dev/gemini-api/docs/pricing — consultée le 18/12/2026
- [S3] https://pdf.co/pricing — consultée le 18/12/2026
- [S4] https://github.com/Killroy27/ateliers-michel-plateforme/blob/v1-demo/docs/superpowers/specs/2026-12-18-plateforme-devis-menuiserie-design.md (§8) — consultée le 18/12/2026
- [S5] https://github.com/Killroy27/ateliers-michel-plateforme/blob/v1-demo/docs/livrables/decisions-techniques.md — consultée le 18/12/2026

# Dossier business — Copilote des Ateliers Michel

**18 décembre 2026 · Ticket #17 · Cas fictif**

## 1. Le métier

Bruno dirige un atelier de menuiserie. Après la visite, le commercial reprend ses notes et croquis, cherche les références dans ProDevis, croise trois tableurs (tarifs, accords fournisseurs, règles RGE/TVA), estime pose, dépose, trajet et frais, puis rédige le devis et programme la relance. La recherche et les calculs absorbent une large part du temps : 20 min de recherche et 15 min de calcul sur 75 min estimées ([rapport de temps gagné](../livrables/time-saved-report.md)). Un taux de TVA inadapté expose l'atelier à une correction et à un risque fiscal. Une réponse tardive laisse le client choisir un concurrent (guide ELCIA cité au cahier des charges §2). Le copilote préremplit, calcule et prépare le PDF sous contrôle du commercial.

## 2–3. Temps gagné et valeur

Formule : **devis/an × minutes gagnées / 60 = heures/an**. Scénarios de travail, non mesures : prudent issu du pitch CMO (45 → 10 min, 50/mois), central selon le kick-off MD5 (75 min, ≈ 1 100/an) et la cible du rapport (15 min), haut selon le prototype n8n (6–7 min, à re-mesurer, cahier des charges §3). Le rapport prévoit trois passages et une médiane, mais les trois résultats sont encore « à mesurer ». L'écran Performances calcule la durée à partir des enregistrements (page `plateforme/src/app/(app)/performances/page.tsx`), sans preuve chronométrée chez Bruno. Le volume de 22 devis/mois issu des notes d'entretien (deux commerciaux) n'est pas cohérent avec 1 100/an : confirmer le périmètre avant projection réelle.

Valeur annuelle = heures gagnées × coût horaire chargé. Les taux de 35/45/55 €/h sont des **hypothèses à valider**, indépendantes du tarif facturé au client. Les deux tableaux ci-dessous sont la sortie de [calcul_gains.py](calcul_gains.py), arrondie à l'euro pour la valeur.

| Scénario | Devis/an | Avant (min) | Après (min) | Gain (h/an) |
|---|---:|---:|---:|---:|
| Prudent | 600 | 45 | 10 | 350,00 |
| Central | 1100 | 75 | 15 | 1 100,00 |
| Haut | 1100 | 75 | 7 | 1 246,67 |

| Scénario | 35 €/h | 45 €/h | 55 €/h |
|---|---:|---:|---:|
| Prudent | 12 250 € | 15 750 € | 19 250 € |
| Central | 38 500 € | 49 500 € | 60 500 € |
| Haut | 43 633 € | 56 100 € | 68 567 € |

La capacité libérée peut servir aux visites, à la réactivité et aux relances. Elle n'est ni un chiffre d'affaires garanti ni une économie salariale automatique. Autres bénéfices à mesurer : signature, erreurs de TVA évitées, temps personnel rendu à Bruno.

## 4. Coût d'exploitation

Démo : **0 €/mois d'abonnements visés**, sous quotas, hors travail, équipement et hébergement commercial. Tarifs officiels consultés le 18/12/2026, en USD hors taxes.

| Service | Démo / passage au payant |
|---|---|
| [Vercel](https://vercel.com/pricing) | Hobby 0 $ ([non commercial](https://vercel.com/docs/plans/hobby)) ; Pro 20 $/mois par siège payant, dépassements possibles. |
| [Turso](https://turso.tech/pricing) | Free 0 $ ; Developer 4,99 $/mois avec facturation annuelle. |
| [Gemini](https://ai.google.dev/gemini-api/docs/pricing) | Gratuit sous quotas ; 3.1 Flash-Lite : 0,25 $/M jetons texte/image/vidéo, 0,50 $/M audio, 1,50 $/M sortie. |
| [Groq](https://console.groq.com/docs/model/openai/gpt-oss-120b) | Repli texte sous [quotas](https://console.groq.com/docs/rate-limits) ; GPT-OSS 120B : 0,33 $/M entrée, 0,71 $/M sortie. |
| [OSRM](https://project-osrm.org/), [BAN](https://adresse.data.gouv.fr/outils/api-doc/adresse), [Gmail](https://support.google.com/mail/answer/22839) | Démo sans abonnement dédié ; BAN dépréciée, vérifier Géoplateforme, usage professionnel, quotas, SMTP et coûts de service garanti. |
| PDF | Bibliothèque @react-pdf ([MIT](https://github.com/diegomura/react-pdf/blob/master/LICENSE)) sans coût de licence par document ; hébergement inclus selon usage. |

Architecture du tag gel-import : `docs/livrables/architecture.md`. `plateforme/src/lib/ia/{releve,assistant,provider,gemini,groq}.ts` : une génération en analyse hors cache, une génération pour l'e-mail ; alertes, relance et repli peuvent ajouter des appels. **Hypothèse** : 2 appels Gemini × (4 000 jetons entrée, tarif audio conservateur, + 1 000 sortie) = 2 × (4 000 × 0,50 + 1 000 × 1,50)/1 000 000 = 0,007 $/devis (≈ 0,64 $/mois à 1 100/an), hors reprises et import catalogue. Mesurer la consommation réelle. Un siège Vercel, Turso annuel et cette IA donnent ≈ 25,63 $/mois avant surcoûts, taxes et autres services ; budget complet à vérifier.

## 5. Retour sur investissement

Hypothèse de budget commercial de **50 €/mois** (600 €/an) et mise en service de **1 000 €** ; aucune facture constatée. Central à 45 €/h : 49 500/600 = 82,5 fois le coût annuel récurrent ; première année 49 500/1 600 ≈ 30,9 fois le coût total. Retour théorique : 1 000/(49 500/12 − 50) ≈ 0,25 mois, si toute la capacité est valorisée. À coût nul, le ratio n'est pas défini. ProDevis reste complémentaire (guide ELCIA cité au cahier §4 : START 75 € HT/mois, multi-utilisateurs 175 € HT/mois sur 24 mois, tarifs historiques à reconfirmer). Aucun accès API ProDevis n'est démontré.

## 6–7. Pilotage et limites

Suivre mensuellement le temps médian de création, le délai visite-envoi, le taux de signature, les corrections au contrôle humain et le coût IA. Comparer les mêmes cas avant/après, puis tester chez Bruno. Les données sont fictives, les quotas gratuits et la disponibilité des fournisseurs incertains, ProDevis simulé ; prévoir maintenance, sécurité, protection des données et validation fiscale avant production.

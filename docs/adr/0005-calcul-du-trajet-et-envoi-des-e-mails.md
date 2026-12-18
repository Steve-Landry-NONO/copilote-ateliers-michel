# ADR-0005 — Calcul du trajet et envoi des e-mails

- **Statut :** acceptée sous réserve de migrer BAN avant la prochaine démo · **Date :** 18/12/2026 · **Auteur :** Ludovic · **Ticket :** #15
- **Code concerné :** `plateforme/src/lib/trajet.ts`, `plateforme/src/lib/email.ts`, `plateforme/src/lib/devis-service.ts`

## Contexte
Après le relevé, Bruno doit estimer déplacement et repas, puis envoyer le devis PDF. Le code appelle l’ancienne API BAN et OSRM ; en cas d’erreur (délai : 8 s), le commercial peut saisir le trajet. L’envoi SMTP est facultatif et redirigé en démo. [trajet] [email] [service]

## Options étudiées
| Option | Coût (source, 18/12/2026) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** Géoplateforme (BAN) + OSRM démo ; Gmail redirigé | BAN/OSRM : 0 € ; compte Gmail dédié : à vérifier. | BAN à migrer ; OSRM sans garantie. | Pas de clé de carte ; trajet corrigeable ; mail isolé. |
| Écartée : OpenRouteService prototype n8n [8] + Gmail | Prix/quota : à vérifier [3]. | Clé ; domaine API déprécié. | Migration et secret en plus. |
| Écartée : Google Routes + Resend/Brevo | Google : 10 000 appels/mois gratuits puis 5 $/1 000 ; e-mail gratuit sous quota [4–6]. | Clés et limites d’envoi. | Trop de configuration pour la démo. |

## Coût
Au 18/12/2026 : BAN gratuite, 50 appels/IP/s ; l’ancienne URL du code devait être retirée fin janvier 2026. OSRM démo : gratuit, non commercial, 1 requête/s, sans garantie. Google Routes : 10 000 appels/mois gratuits, puis 5 $/1 000. Resend : 3 000/mois gratuits (100/jour), Pro 20 $/mois ; Brevo : 300/jour gratuits. Gmail : 500 messages/jour ; compte dédié **à vérifier**. [1–6]

## Décision
Garder BAN + OSRM et Gmail redirigé pour la démo. Migrer l’URL BAN avant la prochaine démo ; avant usage commercial, héberger OSRM ou choisir un fournisseur garanti.

## Robustesse
BAN limite les appels ; OSRM peut tomber. Le code permet une saisie manuelle ; les tests couvrent redirection et panne SMTP. [trajet] [service] [tests]

## Pertinence pour Bruno
Le trajet alimente les frais de déplacement et de repas, que Bruno peut corriger. Le commercial relit le devis ; l’e-mail de démo est redirigé. [calcul] [service]

## En clair
Le trajet proposé aide à estimer les frais, et Bruno peut le corriger si le service ne répond pas. Les e-mails de démo vont à la boîte de démonstration, pas au client.

## Impact business
La démo évite des frais et de la saisie ; une panne demande une correction manuelle. OSRM démo ne convient pas à l’usage commercial.

## Conséquences
- Positives : calcul reproductible, correction humaine, envoi de démo isolé.
- Négatives / limites assumées : migrer BAN avant la prochaine démo ; pas de SLA OSRM ; mot de passe Gmail moins sûr, réservé à la démo. [7]
- Ce qui nous ferait changer d’avis : usage client réel, besoin de disponibilité garantie ou dépassement des quotas Gmail.

## Preuves
- [Code du trajet](../../plateforme/src/lib/trajet.ts), [code e-mail](../../plateforme/src/lib/email.ts), [service devis](../../plateforme/src/lib/devis-service.ts), [calcul du déplacement](../../plateforme/src/lib/calcul/fiche.ts) ; tests : `plateforme/tests/trajet.test.ts` et `plateforme/tests/api/email.test.ts`.

## Sources
- [1] [BAN — gratuité](https://doc.adresse.data.gouv.fr/docs/documentation-generale/utiliser-la-base-adresse-nationale/foire-aux-questions), [API — migration, décommission et limite](https://adresse.data.gouv.fr/outils/api-doc/adresse) — consultées le 18/12/2026.
- [2] [OSRM — serveur de démonstration](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server) — consulté le 18/12/2026.
- [3] [OpenRouteService — plans](https://openrouteservice.org/plans/), [migration d’API](https://ask.openrouteservice.org/t/deprecating-api-openrouteservice-org-in-favour-of-api-heigit-org/7912) — consultés le 18/12/2026.
- [4] [Google Routes — tarifs](https://developers.google.com/maps/billing-and-pricing/pricing) — consulté le 18/12/2026.
- [5] [Gmail — limites d’envoi](https://support.google.com/mail/answer/22839) — consulté le 18/12/2026.
- [6] [Resend — tarifs](https://resend.com/pricing), [Brevo — tarifs](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans) — consultés le 18/12/2026.
- [7] [Google — mots de passe d’application](https://support.google.com/accounts/answer/185833) — consulté le 18/12/2026.
- [8] [Consigne du ticket #15](../pilotage/V3-ludovic-adr-manifeste.md) — consultée le 18/12/2026.

[trajet]: ../../plateforme/src/lib/trajet.ts
[email]: ../../plateforme/src/lib/email.ts
[service]: ../../plateforme/src/lib/devis-service.ts
[calcul]: ../../plateforme/src/lib/calcul/fiche.ts
[tests]: ../../plateforme/tests/api/email.test.ts

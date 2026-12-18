# ADR-0003 — Modèles d’IA et garde-fous

- **Statut :** acceptée · **Date :** 2026-12-18 · **Auteur :** Chantal · **Ticket :** #13
- **Code concerné :** `plateforme/src/lib/ia/` et `plateforme/src/lib/securite/notes.ts`

## Contexte
Bruno veut préparer la fiche à partir de notes, photos et mémos de chantier.
Une cote mal lue peut fausser le devis. Le commercial doit vérifier chaque ouvrage.
La saisie doit rester possible quand le service externe est indisponible [5].

## Options étudiées
| Option | Coût (source, date) | Robustesse | Pertinence pour Bruno |
|---|---|---|---|
| **Retenue :** Gemini 3.1 Flash-Lite et Groq GPT-OSS 120B | 0,25 (audio 0,50) / 1,50 et 0,33 / 0,71 [1–2] | Cache du relevé et secours pour l’assistant texte | Lecture des photos et mémos dans le même parcours |
| Écartée : OpenAI GPT-6.3 Astra, contexte court | 8 / 40 [3] | Intégration directe à tester | Surcoût sans gain démontré sur les cotes |
| Écartée : Mistral Large | 0,50 / 1,50 [4] | Compatibilité avec les médias à valider | Entrée texte plus chère à volume égal |
| Écartée : modèle local | Matériel à vérifier | Installation et maintenance à assurer | Charge supplémentaire pour l’atelier |

## Décision
Gemini lit le relevé, Groq peut secourir les appels texte et le moteur métier calcule seul les montants [5].

## En clair
Bruno, tu vérifies les mesures proposées avant de préparer le devis. Si la lecture échoue, tu peux saisir les ouvrages à la main. Les prix restent calculés selon les règles de l’atelier.

## Impact business
Tarifs standard en dollars par million de jetons, entrée / sortie, au 18/12/2026. Pour un devis avec un seul appel Gemini payant de 4 000 jetons texte en entrée et 1 000 en sortie, le coût serait de 0,0025 $ [1]. C’est une hypothèse. Une lecture en cache évite cet appel. Le gain de saisie reste à mesurer [5].

## Conséquences
- Positives : le filtre anti-injection retire les lignes suspectes. Zod contrôle la structure et le code écarte les références inconnues.
- Négatives / limites assumées : une cote plausible peut être fausse. Hors cache, sans clé Gemini ou si le quota gratuit bloque l’appel, le relevé passe en saisie manuelle. Même sans photo, il utilise le mode vision. Seul le mode texte bascule sur Groq si sa clé est configurée.
- Ce qui nous ferait changer d’avis : des erreurs de lecture répétées ou des interruptions fréquentes.

## Preuves
Dans `plateforme/src/lib/ia/`, voir `gemini.ts`, `groq.ts`, `provider.ts`, `assistant.ts` et `releve.ts`. Les tests `plateforme/tests/ia/releve.test.ts` et `plateforme/tests/securite/notes.test.ts` couvrent filtre, cache, panne et données invalides.

## Sources
- [1] https://ai.google.dev/gemini-api/docs/pricing — consultée le 18/12/2026
- [2] https://console.groq.com/docs/model/openai/gpt-oss-120b — consultée le 18/12/2026
- [3] https://developers.openai.com/api/docs/pricing/ — consultée le 18/12/2026
- [4] https://mistral.ai/pricing — consultée le 18/12/2026
- [5] [Décisions techniques, tâches 6, 8, 13 et 14](https://github.com/Killroy27/ateliers-michel-plateforme/blob/gel-import/docs/livrables/decisions-techniques.md) — consultée le 18/12/2026

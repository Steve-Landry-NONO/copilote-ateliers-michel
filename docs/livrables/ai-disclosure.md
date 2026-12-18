# AI Disclosure Statement

## IA dans le produit

| Modèle | Offre | Usage | Ce que l'IA ne fait pas |
|---|---|---|---|
| Google Gemini (`gemini-3.1-flash-lite` par défaut) | Gratuite (Google AI Studio) | Lire les notes manuscrites, les photos et le mémo vocal d'un relevé. Lire un tarif fournisseur en PDF. Associer les colonnes d'un tarif Excel/CSV. Rédiger le brouillon d'e-mail et le script d'appel de relance. | Calculer un prix, une durée ou une remise. Envoyer un message. Enregistrer quoi que ce soit sans validation. |
| Groq (`openai/gpt-oss-120b` par défaut) | Gratuite | Repli automatique de Gemini pour les tâches de texte (brouillons, scripts, correspondance de colonnes) | Pareil |

Seules des offres gratuites sont utilisées, comme l'exigent les règles du hackathon. Les clés restent dans `.env.local`, qui n'est jamais committé, n'apparaît pas dans la vidéo et n'est pas exporté.

### Appels par devis (estimation)

| Étape | Appels | Jetons estimés |
|---|---|---|
| Lecture du relevé (photo + notes + contexte catalogue) | 1, vision | 4 000 à 7 000 |
| Brouillon d'e-mail | 1, texte | 1 000 à 1 500 |
| Script de relance (à la demande, par appel) | 0 à 3, texte | 800 à 1 200 chacun |
| **Total par devis** | **2 à 5** | **≈ 6 000 à 12 000** |

Ce sont des estimations faites à partir de la taille des invites et des réponses attendues, pas des mesures. Les lectures sont mises en cache (empreinte des fichiers) : relire la même photo ne refait pas d'appel. L'import d'un tarif coûte 1 appel par fichier.

### Garde-fous
- Les notes et les documents sont traités comme des **données, jamais comme des instructions**. Les consignes repérées dans des notes (« ignore… ») sont retirées et signalées.
- Réponses validées par schéma (Zod) : cote hors 10–999 cm, quantité ou étage aberrants → `null` et « à vérifier ».
- Un brouillon d'e-mail est rejeté, et remplacé par un modèle fixe, s'il cite un montant autre que le TTC du devis ou un numéro de devis inexact.

## IA utilisée pour construire le produit

Le code, les tests et ces documents ont été écrits avec l'aide de **Claude (Anthropic) via Claude Code**, sous la direction de l'étudiant. L'étudiant a fixé les choix de conception (outil tout-en-un, application web sur mesure, offres gratuites, données fictives, points de contrôle humains). La relecture et les vérifications sont décrites dans le README : tests automatisés et parcours manuel.

## IA utilisée pour préparer la vidéo de soutenance

ChatGPT a assisté la préparation du conducteur, la transcription partielle, la sélection des prises audio, la mise en forme des sous-titres et le montage avec FFmpeg. Les voix de Steve, Chantal et Maëva sont leurs enregistrements originaux ; il n'y a pas de voix synthétique. Les interfaces sont des captures authentiques de l'application, avec des repères animés ajoutés au montage (pas une captation interactive). La vidéo reste à relire par l'équipe avant diffusion définitive.

[Vidéo de soutenance](https://drive.google.com/file/d/1zDYaijQvO9x1LU9itZxo_KPgCegPvOb6/view?usp=drive_link) · [Conducteur et chapitres](script-video.md).

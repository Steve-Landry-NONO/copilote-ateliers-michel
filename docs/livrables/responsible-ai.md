# Responsible AI (v1)

## Données
- **Uniquement des données fictives** : clients, adresses (rues réelles d'Angers, mais personnes inventées), notes, tarifs et accords fournisseurs, marqués « DONNÉES DE DÉMO ».
- L'offre gratuite de Gemini **peut servir à Google pour améliorer ses modèles**. C'est pourquoi aucune donnée réelle de client ou de l'atelier ne doit être envoyée tant qu'on utilise cette offre. Pour un usage réel, il faudrait une offre payante, dont les conditions excluent cet usage des données, ou un modèle hébergé en Europe.
- Les photos et les PDF sont stockés localement. Seules les adresses de chantier partent vers les services publics BAN et OSRM, pour le calcul du trajet.

## Limites connues
- **Écriture manuscrite** : la lecture se dégrade avec une écriture difficile, une photo floue ou des abréviations propres à l'atelier. Une valeur douteuse reste vide et marquée « à vérifier ». L'IA ne doit jamais deviner une cote.
- **Injection** : une note ou un PDF peut contenir du texte qui ressemble à une consigne. Ces contenus sont traités comme des données. Les consignes repérées sont retirées avant l'envoi au modèle et signalées au commercial. La sortie est contrainte par un schéma.
- **Biais de catalogue** : l'IA associe les ouvrages aux références du catalogue de l'atelier, dans l'ordre de préférence des fournisseurs. Elle favorise donc les fournisseurs déjà référencés. L'ordre est visible et modifiable (Fournisseurs), et le commercial peut toujours changer la référence.
- **Tarifs PDF** : un prix lu par l'IA peut être mal recopié. Il est affiché « à vérifier » et n'est importé qu'après validation ligne par ligne.

## Ce que l'IA ne fait jamais
- Calculer un montant. Tous les prix viennent du moteur de calcul, et un texte rédigé par l'IA qui cite un autre montant est rejeté.
- Envoyer un message ou modifier une donnée sans action humaine.
- Décider à la place du commercial (voir [Human Judgment](human-judgment.md)).

## Sécurité
- Clés d'API dans `.env.local` uniquement, jamais dans le dépôt, la vidéo ou une capture.
- Session signée (HMAC). Chaque commercial n'accède qu'à son portefeuille ; les remplacements sont datés et tracés.
- Mode dégradé : si l'IA est indisponible, la saisie manuelle et l'import Excel/CSV restent possibles.

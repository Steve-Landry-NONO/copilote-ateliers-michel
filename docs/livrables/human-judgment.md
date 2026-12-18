# Human Judgment

L'IA prépare, l'humain décide. Trois points de contrôle sont **obligatoires** sur chaque devis. Un quatrième s'applique quand on alimente le catalogue.

## 1. Vérification des ouvrages et des cotes
Après la lecture des notes, le commercial voit chaque ouvrage lu, avec l'extrait des notes qui le justifie et les incertitudes de l'IA. Une cote illisible reste vide : l'IA n'en invente jamais. Le commercial corrige, ajoute ou supprime des ouvrages. Il confirme ensuite chaque ligne, et le calcul ne démarre qu'après cette confirmation.

## 2. Fiche de calcul : valider, corriger ou rejeter
Le moteur chiffre la fiche à partir du catalogue et des paramètres de l'atelier, sans IA. Il signale ce qui demande un jugement : cotes hors standard, fournisseur hors accord, trajet long, prix à confirmer. Le commercial peut corriger le nombre de poseurs, les heures, le trajet, le déplacement ou la remise, avec un commentaire. Il **valide** ou **rejette** ensuite la fiche. Chaque correction crée une nouvelle version, ce qui garde la trace de qui a décidé quoi.

## 3. Envoi manuel
Le devis PDF et un brouillon d'e-mail sont préparés, mais **la plateforme n'envoie rien**. Le commercial relit, envoie depuis sa propre messagerie, puis clique « J'ai envoyé ». Ce clic démarre les relances.

## 4. Import de tarifs fournisseurs
Un tarif Excel, CSV ou PDF produit des **propositions** : lignes à cocher, champs modifiables, lignes invalides en rouge. Rien n'entre dans le catalogue avant le clic « Importer la sélection ». Le serveur revérifie chaque ligne (prix > 0, cotes 10–999 cm, Uw 0,5–3). Seul l'administrateur peut importer.

## Autres décisions laissées à l'humain
- Confirmer un prix fournisseur en attente (écran Prix fournisseurs). Tant qu'il n'est pas confirmé, un devis signé affiche « Commande bloquée ».
- Noter le résultat d'un appel de relance : accord, refus, pas de réponse, à rappeler. Le script d'appel proposé par l'IA n'est qu'une aide.
- Modifier les paramètres de calcul : administrateur seulement, chaque modification est horodatée.

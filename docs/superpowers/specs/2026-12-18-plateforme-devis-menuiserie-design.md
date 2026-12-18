# Plateforme de devis pour ateliers de menuiserie — conception

Date : 18/12/2026 · Statut : **approuvée par le porteur le 18/12/2026** · Auteur : équipe data/IA (développeur unique) avec Claude

> Légende : **[Décidé]** = dit par le porteur du projet. **[Mon choix]** = proposition de Claude, à corriger. **[Hypothèse]** = à confirmer auprès de Bruno ou en test.

## 1. Intention et pourquoi

Les commerciaux d'un atelier de menuiserie prennent leurs notes **à la main** chez le client, puis, de retour au bureau, chiffrent le devis à la main (≈ 75 min estimées, non mesurées) et l'envoient par e-mail. Le savoir de chiffrage est éparpillé (tableurs, logiciel de devis, tête du patron). Une erreur de prix ou de TVA détruit la confiance du client.

Le projet : un **produit tout-en-un, multi-ateliers, boosté par l'IA**, qui transforme des notes de terrain en devis prêt à envoyer, validé par un humain, et qui suit le dossier jusqu'à la signature. Il part du prototype n8n des CMO (équipe SIJM, client Les Ateliers Michel, Angers) comme **spécification métier**, pas comme code. **[Décidé]** Le but est un produit commercialisable, pas un outil de plus : il doit apporter une vraie valeur, chaque action doit être accélérée par l'IA quand c'est pertinent, et tout le parcours doit être simple et cohérent.

Deux pistes ont été distinguées : (A) améliorer le workflow n8n des CMO, (B) le produit commercialisable. **[Décidé]** On travaille d'abord la piste B. La piste A est hors de ce document.

## 2. Utilisateurs et parcours

- **Commercial** : prend ses notes sur papier chez le client, puis fait le devis **au bureau, sur ordinateur** **[Décidé]**. Le téléphone sur le terrain est un confort, pas un prérequis.
- **Administrateur d'atelier** (le patron, ex. Bruno) : règle le catalogue, les fournisseurs, la politique tarifaire, suit les performances, gère l'équipe et les absences.
- **Client final** : ne se connecte pas. Il reçoit un PDF et un e-mail.

Parcours cible :
1. **Installation de l'atelier** : l'administrateur renseigne son entreprise et dépose ses tarifs fournisseurs (PDF ou Excel) ; l'IA extrait références, prix, Uw, dimensions ; il valide.
2. **Relevé** : le commercial photographie ses notes manuscrites (ou dicte un mémo) et saisit le client/chantier ; l'IA propose les ouvrages, cotes et références.
3. **Vérification des ouvrages** : chaque cote est affichée **à côté de la photo d'origine** ; le commercial confirme ou corrige.
4. **Fiche chiffrée** : calcul déterministe, chaque montant avec sa source, encadré « À vérifier ». Le commercial valide, corrige ou rejette.
5. **Options et devis** : choix des gammes/options, TVA, remise ; génération du PDF (3 pages).
6. **Envoi** : brouillon d'e-mail rédigé par l'IA ; le commercial relit et envoie lui-même.
7. **Suivi** : relances à échéance, signature/refus, demandes de confirmation de prix fournisseur, tableau de performances.

## 3. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Réduire le temps de chiffrage par rapport aux ~75 min actuelles (cible de départ : ≤ 10 min, à mesurer en conditions réelles).
- Des montants **exacts et traçables** : reproductibles à partir du catalogue et des règles de l'atelier.
- Un produit qui s'installe sans compétence technique : l'atelier n'utilise aucun outil tiers à gérer (ni tableur, ni base, ni automatisation).
- Des données **strictement isolées** entre ateliers.
- Un parcours cohérent du premier relevé à la signature.

**Périmètre d'abord : un seul atelier [Décidé].** La V1 sert d'abord un atelier pilote (Les Ateliers Michel). Le multi-ateliers reste le cap commercial : **[Mon choix]** le modèle de données porte dès le départ un `atelier_id` sur chaque ligne (coût faible, évite une refonte), mais l'inscription en libre-service, la facturation de l'abonnement et l'administration multi-ateliers sont repoussées après la V1.

**Non-objectifs (V1)**
- Inscription et facturation de nouveaux ateliers (voir ci-dessus).
- Intégration avec Prodevis ou d'autres logiciels de devis (option ultérieure par import/export).
- Facturation, comptabilité, commandes fournisseurs.
- Application mobile native ; mode hors-ligne complet.
- Devis professionnels/tertiaire complexes ; la cible est le particulier (B2C).

**Anti-objectifs (échec même si « ça marche »)**
- Un seul montant, taux de TVA ou cote qui vient du modèle IA au lieu du code.
- Un devis ou un e-mail qui part chez le client sans validation humaine.
- Une fuite de données d'un atelier vers un autre.
- Un « outil de plus » : un parcours plus long ou plus confus que la méthode actuelle.
- Une démo jolie mais simulée (c'est déjà la maquette actuelle).

## 4. Contraintes

- **[Décidé]** Développeur unique (équipe de 6 sur le papier). Premier rendu dans 10 h (ce soir), mais **ce n'est pas bloquant** : si la V1 n'est pas finie, on continue ensuite.
- Aucun accès à l'API Prodevis (payante, non documentée publiquement). Aucune API gratuite de catalogue/tarifs de fabricants n'existe (recherche du 18/12/2026) : catalogue propre à chaque atelier, alimenté par import.
- **Catalogues BIM (BIMobject, Polantis)** : piste proposée par le porteur le 18/12/2026. Intérêt : fiches techniques (marque, gamme, dimensions, coefficients thermiques, extractibles en IFC). Limites constatées : **pas de prix ni de remises** (donc pas de substitut aux tarifs fournisseurs) ; les conditions de BIMobject limitent le téléchargement à un usage personnel/professionnel de projet et interdisent à une application tierce de télécharger les objets pour les intégrer ; conditions de Polantis non vérifiées ; Blum, Hettich et Egger concernent le mobilier et les panneaux (placards, dressings), pas les fenêtres. **[Décidé]** Le projet étant à usage scolaire, les téléchargements BIM sont considérés comme un usage personnel : on peut s'en servir comme source de **données techniques** (Uw, Sw, dimensions, références) pour pré-remplir le catalogue de l'atelier pilote, avec import manuel de fichiers téléchargés (aucune application qui télécharge en masse). **Avant toute commercialisation**, les conditions d'usage devront être revues ou remplacées par un accord écrit avec les plateformes ou les fabricants ; le produit ne doit pas en dépendre.
- RGPD : noms, adresses, téléphones et notes clients traités par des tiers (IA, géocodage). Prévoir hébergement UE, sous-traitants documentés, **aucun entraînement sur les données clients**.
- Règles du prototype à conserver : l'IA ne calcule jamais un montant ni une durée ; notes traitées comme données, jamais comme instructions ; aucune action externe sans validation humaine.
- Les constantes métier du cahier des charges (§7.1) sont des hypothèses fictives à valider par Bruno ; elles deviennent des **paramètres par atelier**, pas du code.

## 5. Approches considérées

| Approche | Intérêt | Limites |
|---|---|---|
| **A. Application web sur mesure**, base de données propre, multi-ateliers | Vraiment tout-en-un, maîtrise de la sécurité et du RGPD, vendable | Plus longue à construire |
| B. Interface web par-dessus n8n | Réutilise les CMO | n8n reste un outil externe par client, fragile en multi-ateliers, licence de revente à vérifier |
| C. No-code (Airtable + interface) | Rapide | Dépendances, coût par client, recrée le problème de départ |

**[Décidé] Approche A.** On reprend des CMO la logique métier (règles de calcul, TVA, alertes, jeu de test, points de contrôle), pas leur code.

Pour les 10 premières heures, trois usages possibles : conception seule + maquette ; **conception complète + une tranche réelle de bout en bout** ; tout en surface. **[Mon choix]** La deuxième, parce qu'elle prouve la valeur la plus difficile (IA sur notes manuscrites et catalogue, calcul fiable) et pose des fondations saines. Le porteur a indiqué qu'il n'est pas grave de ne pas tout finir ce soir.

## 6. Architecture proposée **[Mon choix, à confirmer par le builder]**

- Application web (TypeScript, interface réactive pour ordinateur, utilisable sur téléphone pour la photo des notes), API et jobs asynchrones pour les appels IA.
- Base PostgreSQL unique, **chaque ligne rattachée à un atelier** (`atelier_id`), isolation appliquée au niveau de la base (row-level security), pas seulement dans le code. Hébergement en UE.
- Stockage de fichiers (photos de notes, tarifs importés, PDF) cloisonné par atelier.
- **Couche IA derrière une interface unique** : le fournisseur de modèle est interchangeable (modèle multimodal pour photos et PDF ; options : API avec non-rétention ou modèle ouvert hébergé). Sorties JSON validées par schéma strict ; un appel = une tâche étroite.
- **Moteur de calcul pur et déterministe** (fonctions sans effets de bord, montants en centimes entiers), entièrement couvert par des tests, alimenté par les paramètres de l'atelier. Chaque montant porte sa source (référence catalogue, code de règle, trajet).
- Services externes gratuits ou peu coûteux : Base Adresse Nationale (géocodage), calcul d'itinéraire, API Professionnels RGE (vérification) ; génération du PDF côté serveur.
- Authentification avec rôles (administrateur, commercial) ; aucun lien d'action sans authentification (corrige E8).

## 7. Modèle fonctionnel (résumé)

Entités : Atelier, Utilisateur(rôle), Fournisseur(+accord, remise, fin), Produit/Gamme (référence, catégorie, matériau, prix d'achat m² et minimum, coefficient de marge, temps de pose, Uw/Sw, dimensions standard, source), Option(+compatibilité), Contact/Client, Visite/RDV, Relevé (photos, mémo, notes, ouvrages), Fiche (versionnée), Devis(+lignes, main-d'œuvre, statut), Relance, Demande de prix fournisseur, Transfert de portefeuille, Paramètres de politique tarifaire, Règles de TVA/majorations.

Statuts du devis : QCM à compléter → Prêt à générer → Envoyé → Relancé → Signé / Refusé / Expiré.

## 8. Règles de calcul : reprise et corrections

Base : §7 du cahier des charges (heures, majorations, trajet, repas, équipement, énergie, TVA indicative, totaux). Le builder doit traiter les écarts connus **comme exigences** :
- **E1/E2** : un seul modèle de prix partout ; la remise négociée du fournisseur est appliquée (avant ou après marge : question n° 2 pour Bruno, **[Hypothèse]** avant la marge, paramétrable).
- **E3** : compatibilité des options contrôlée. **E4** : TVA par ligne (devis à taux multiples). **E5** : critères Uw et Sw testés.
- **E6** : une seule définition des heures, identique fiche et PDF. **E7** : comparaison des cotes avec tolérance et ordre L/H. **E8** : actions authentifiées. **E9** : acompte lu dans les paramètres. **E10** : routage par commercial. **E11/E12/E13** : à reprendre en production (nom/prénom saisis séparément, mentions légales réelles, formule repas à valider).
- Jeu de test de référence : scénario 1 du cahier des charges (3 ouvrages, Angers, 3 poseurs, **2 192,16 € HT / 2 312,73 € TTC**) doit être reproduit après correction des écarts, ou documenté si les corrections le font légitimement changer. Scénario 2 (Saumur, trajet > 45 min, fournisseur hors accord, pose en rénovation).

## 9. Où l'IA intervient

| Étape | Tâche IA | Garde-fou |
|---|---|---|
| Installation | Extraction des références, prix, Uw, dimensions depuis PDF/Excel fournisseurs | Validation humaine ligne par ligne ; aucune importation silencieuse |
| Relevé | Lecture des notes manuscrites/mémo, ouvrages, cotes, contexte, association au catalogue | Photo d'origine affichée à côté ; cotes jamais inventées ; incertitudes listées |
| Fiche | Explication en clair des alertes | Les montants viennent du moteur de calcul |
| Devis | Rédaction du courriel d'accompagnement | Relu et envoyé par le commercial |
| Relances | Priorisation des appels, proposition de message/script | Le commercial décide |
| Prix fournisseurs | Rédaction des demandes, lecture des réponses | Confirmation humaine |
| Pilotage | Questions en langage naturel sur les données de l'atelier | Lecture seule, limitée aux données de l'atelier |

## 10. Méthode de travail **[Décidé : méthode rigoureuse]**

1. Spécification écrite et approuvée avant le code (ce document, puis un plan d'implémentation).
2. Construction par **tranches verticales** : chacune va de l'écran à la base de données et est testable de bout en bout.
3. **Tests d'abord** pour le moteur de calcul et les règles de sécurité/isolation ; jeu de test de référence automatisé.
4. Évaluation de l'IA sur un jeu d'exemples (notes manuscrites, tarifs PDF) avec mesure du taux d'erreurs sur les cotes et les références ; seuils avant déploiement.
5. Chaque hypothèse métier est tracée et envoyée à Bruno ; chaque constante est un paramètre.
6. Revue du code et du modèle de données à chaque tranche ; journal de décisions.
7. Mesure du gain de temps avec un protocole (chronométrage sur de vrais cas), pas d'estimation non sourcée.

## 11. Feuille de route par tranches

0. **Fondations** : projet, authentification, ateliers isolés, paramètres, intégration continue.
1. **Catalogue** : import de tarifs fournisseurs par IA + validation ; gammes, options, accords.
2. **Relevé** : photos/mémo/notes → ouvrages ; vérification avec photo d'origine.
3. **Fiche** : moteur de calcul, alertes, checkpoint de validation, versions.
4. **Devis** : options, TVA par ligne, PDF 3 pages, brouillon d'e-mail.
5. **Suivi** : statuts, relances, fiche d'appel, demandes de prix fournisseur.
6. **Pilotage** : performances, kanban, agenda, équipe et absences.
7. **Durcissement** : RGPD, sauvegardes, observabilité, tests de charge et de sécurité.
8. **Multi-ateliers commercial** (après la V1 pour l'atelier pilote) : inscription en libre-service, intégration guidée du catalogue, facturation de l'abonnement, revue des conditions des sources de données.

**Cible de ce soir : voir §14 ter (démo fonctionnelle de bout en bout), qui remplace le périmètre « tranche étroite » décrit dans une version précédente de ce document.**

## 12. Risques principaux

- Lecture de l'écriture manuscrite : mauvaise lecture d'une cote → mitigation par validation visuelle et jeux d'évaluation.
- Qualité d'extraction des tarifs PDF très variables selon les fabricants → import assisté, jamais automatique.
- Données fictives du prototype : les vraies règles de Bruno peuvent différer (questions du §13).
- Solo et délai court : périmètre ordonné par tranches, chacune utilisable seule.
- Modèle économique non défini.

## 13. Hypothèses à confirmer (reprend les questions du cahier des charges)

1. Remise fournisseur : avant la marge ? 2. Constantes §7.1 (45 min, 0,65 €/km, 12,50 €, 3,5 %, 7 h/jour, équipement). 3. Cumul des majorations accès et centre-ville ; dépose sur temps majoré ou non. 4. Devis à plusieurs taux de TVA. 5. Volume de devis par semaine et nombre de commerciaux. 6. Temps réel actuel par devis. 7. Un PDF autonome est-il acceptable face à Prodevis ? 8. Lien avec Prodevis (API, export, import) pour plus tard.

## 14. Ce qui est laissé au builder

Pile technique exacte, choix du fournisseur de modèle IA et du service de PDF/hébergement, schéma de base de données détaillé, conception visuelle (en s'appuyant sur la maquette existante), stratégie de sauvegarde, nom du produit, grille tarifaire commerciale.

## 14 bis. Précisions issues de la relecture builder (18/12/2026)

**Données et sources accessibles au builder**
- Cahier des charges SIJM : `d:\MICHEL ARTISAN\Cahier des charges — Agent de pré-devis Les Ateliers Michel.pdf` (règles §7, jeu de test §12, interfaces §9, écarts §11).
- Dépôt public `https://github.com/ineslmdi-dotcom/ateliers-michel` : formulaire de relevé, workflow n8n « API formulaire » (formules de calcul dans les nœuds « Calculer la fiche »), kit v6 dont `donnees/referentiels-ateliers-michel.xlsx` (catalogue, règles RGE, accords : données fictives, **utilisables comme données d'amorçage et de test**).
- Maquette en ligne `https://atelier-sijm-michel.folksytangerine6.chatgpt.site/` (compte de démonstration, sans mot de passe) : référence pour les écrans et le vocabulaire.
- **[Hypothèse]** Il n'existe pas de vraies notes manuscrites ni de vrais tarifs fournisseurs : le jeu d'évaluation IA sera construit avec des notes rédigées à la main et photographiées (données fictives) et les tarifs fictifs du kit. À confirmer par le porteur.

**Périmètre de la tranche de ce soir (REMPLACÉ par §14 ter) [Mon choix]**
- *Réel* : import IA d'un tarif (Excel du kit, puis un PDF), lecture IA d'une photo de notes manuscrites, moteur de calcul déterministe testé sur le scénario 1, fiche avec alertes et validation, devis PDF 3 pages, brouillon d'e-mail.
- *Simplifié* : un seul utilisateur et un seul atelier ; `atelier_id` présent sur chaque table, mais isolation par row-level security repoussée à la tranche 0 de la V1 ; aucun envoi réel d'e-mail (brouillon affiché) ; pas d'import BIM.
- *Ordre de coupe si le temps manque* : e-mail, puis PDF mis en forme, puis import PDF de tarifs (garder l'Excel).

**Choix par défaut [Mon choix]**
- Moteur de calcul : valeurs et formules du cahier des charges, toutes en paramètres modifiables ; majorations d'accès et centre-ville **additives** (comme dans le code des CMO), dépose calculée sur le temps non majoré ; TVA **par ligne** (E4), taux majoritaire affiché seulement à titre indicatif.
- PDF : reprendre la structure en 3 pages du §F7 ; mentions légales fictives, stockées dans les paramètres de l'atelier, à remplacer par les vraies.
- Données de test : **fictives uniquement** ; aucune donnée client réelle ne part chez un tiers.
- Exécution de ce soir en local ; déploiement UE ensuite.

## 14 ter. Décision du 18/12/2026 (soir) : démo fonctionnelle de bout en bout **[Décidé]**

**Nouvelle cible.** La maquette en ligne a été validée par les CMO. Le code de la maquette n'étant pas disponible, l'équipe **recode l'interface** (reproduction des écrans, du vocabulaire et de l'identité visuelle observés : orange #F27C00, gris #222221) **et construit tout le back-end** qui l'alimente. Le produit doit être **fonctionnel à 100 % de bout en bout avec des données fictives**, pour une **vidéo de démonstration** (≤ 3 min) présentée aux autres équipes et au jury. Si l'équipe gagne, une version « finale » commercialisable (multi-ateliers, durcissement, RGPD) suivra. Le porteur accepte la cible si elle est faisable en 10 h.

**Ce que « 100 % fonctionnel » veut dire.** Toute action visible dans la démo agit réellement sur la base de données et sur les services : aucun écran statique, aucune réponse codée en dur. Les données d'amorçage sont fictives : 3 comptes (Bruno administrateur, Anaïs et Nicolas commerciaux), fournisseurs et catalogue du kit v6, ~14 dossiers aux différents statuts, rendez-vous, relances. Le jeu de test de référence (scénario 1 : 2 192,16 € HT / 2 312,73 € TTC) est un test automatique.

**IA [Décidé : clés disponibles]** : Gemini (offre gratuite, clé du porteur) comme modèle principal, y compris pour la lecture des photos de notes et l'extraction de tarifs ; une seconde clé **Groq** (offre gratuite, confirmé par le porteur) en repli pour les tâches de texte. Seules les offres gratuites sont autorisées par les règles du hackathon. Les clés restent dans des variables d'environnement, jamais dans le dépôt, la vidéo ou une capture. L'offre gratuite de Gemini peut servir à améliorer le service : **aucune donnée réelle**, uniquement des exemples fictifs.

**Livrables hackathon à prévoir en plus du produit** (fiche élève) : vidéo de démo ≤ 3 min montrant un point de contrôle humain, accès de test gratuit, dépôt public sans secret, schéma d'architecture, AI Disclosure Statement, Time-Saved Report, Human Judgment, Responsible AI, page projet en anglais.

**Ordre de construction (par priorité ; ce qui n'est pas fini reste simplifié mais jamais simulé en dur)**
1. *Fondations* : base de données, connexion par les 3 comptes de démo, données d'amorçage, paramètres de l'atelier.
2. *Chaîne principale (indispensable pour la vidéo)* : Nouveau relevé en 6 étapes avec photo de notes lue par l'IA → fiche avec alertes et validation → options et TVA → devis PDF 3 pages → brouillon d'e-mail → statut « Envoyé ».
3. *Suivi* : Ma journée, Dossiers (liste et kanban), Relances (avec journal d'appels), Fournisseurs et Paramètres qui alimentent réellement le calcul.
4. *Pilotage* : Performances calculées depuis la base, Prix fournisseurs (demandes et relances), Agenda, Équipe et transfert de portefeuille avec absences.
5. *Finitions de démo* : import IA d'un tarif fournisseur (Excel puis PDF), recherche globale, état vide, scénario 2.

**Risques et réponses.** (a) Étendue : 10 écrans plus le moteur en 10 h par un seul développeur ; l'ordre ci-dessus garantit qu'une chaîne complète existe en premier. (b) Quotas de l'offre gratuite de Gemini : mise en cache des résultats de lecture des exemples de démonstration et mode dégradé clair. (c) Fidélité à la maquette : on reprend les écrans et libellés observés, pas leur code.

## 15. Sources analysées

Fiche élève du hackathon HETIC ; présentation et notes CMO5 ; cahier des charges SIJM (15/12/2026) ; dépôt GitHub `ineslmdi-dotcom/ateliers-michel` (formulaire de relevé, kits v3 à v6, workflow n8n « API formulaire » de 39 nœuds) ; maquette en ligne (écrans Ma journée, Agenda, Dossiers, Relances, Prix fournisseurs, Performances, Fournisseurs, Paramètres, Compte et absences, Équipe, Relevé en 6 étapes) ; recherche web sur les API gratuites de catalogue (aucune trouvée).

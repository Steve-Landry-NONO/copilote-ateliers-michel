# Backlog V2 issu du prototype SIJM

Ces pistes complètent la V1 gelée au tag `gel-import`. Les efforts estiment l’intégration et les tests dans la plateforme de Stéphane, de S (faible) à L (élevé).

| Fonctionnalité | Valeur pour Bruno | Effort estimé | Fichier source au commit 014d98f |
|---|---|---|---|
| Export ICS des visites avec identifiant stable et numéro de révision | Reporter une visite dans son agenda sans ressaisir l’horaire ni exposer le nom du client. | S | [calendar.ts](https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/src/modules/calendar.ts) |
| Export CSV et JSON du devis via le connecteur ProDevis simulé | Vérifier les lignes à transférer avant de préparer une intégration avec Elcia. | M | [prodevis.ts](https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/src/modules/prodevis.ts) |
| Transcription Whisper sur serveur local | Relire les mémos de chantier sans transmettre l’audio à un fournisseur externe. | L | [transcription.ts](https://github.com/chantalnabiah-lang/SIJM-Atelier-Michel/blob/014d98f/src/modules/transcription.ts) |

La révision après confirmation du prix fournisseur existe déjà dans la V1 (`plateforme/src/lib/prix-fournisseurs.ts`).

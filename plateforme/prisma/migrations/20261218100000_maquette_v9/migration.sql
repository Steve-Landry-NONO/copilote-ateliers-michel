-- AlterTable
ALTER TABLE "Visite" ADD COLUMN "famille" TEXT;
ALTER TABLE "Visite" ADD COLUMN "quantite" INTEGER;

-- AlterTable
ALTER TABLE "Ouvrage" ADD COLUMN "details" JSONB;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Parametres" (
    "atelierId" TEXT NOT NULL PRIMARY KEY,
    "tauxHoraireCents" INTEGER NOT NULL,
    "heuresParJour" REAL NOT NULL,
    "poseursParDefaut" INTEGER NOT NULL,
    "seuilTrajetMin" REAL NOT NULL,
    "coutKmCents" INTEGER NOT NULL,
    "forfaitDeplacementPoseurJourCents" INTEGER NOT NULL,
    "repasParHeureCents" INTEGER NOT NULL,
    "energiePct" REAL NOT NULL,
    "majAccesPct" REAL NOT NULL,
    "majCentrePct" REAL NOT NULL,
    "majDeposePct" REAL NOT NULL,
    "acomptePct" REAL NOT NULL,
    "validiteJours" INTEGER NOT NULL,
    "relanceJours" TEXT NOT NULL,
    "equipementNacelleCents" INTEGER NOT NULL,
    "equipementEchafaudageCents" INTEGER NOT NULL,
    "habillageMlCents" INTEGER NOT NULL DEFAULT 1800,
    "placesVehicule" INTEGER NOT NULL DEFAULT 2,
    "grueCents" INTEGER NOT NULL DEFAULT 140000,
    "plafondMajorationPct" REAL NOT NULL DEFAULT 30,
    "surMesurePct" REAL NOT NULL DEFAULT 15,
    "seuilRevisionHtCents" INTEGER NOT NULL DEFAULT 15000,
    "seuilRevisionPct" REAL NOT NULL DEFAULT 5,
    "revisionMois" INTEGER NOT NULL DEFAULT 6,
    "modifiePar" TEXT,
    "modifieLe" DATETIME
);
INSERT INTO "new_Parametres" ("acomptePct", "atelierId", "coutKmCents", "energiePct", "equipementEchafaudageCents", "equipementNacelleCents", "forfaitDeplacementPoseurJourCents", "heuresParJour", "majAccesPct", "majCentrePct", "majDeposePct", "modifieLe", "modifiePar", "poseursParDefaut", "relanceJours", "repasParHeureCents", "seuilTrajetMin", "tauxHoraireCents", "validiteJours") SELECT "acomptePct", "atelierId", "coutKmCents", "energiePct", "equipementEchafaudageCents", "equipementNacelleCents", "forfaitDeplacementPoseurJourCents", "heuresParJour", "majAccesPct", "majCentrePct", "majDeposePct", "modifieLe", "modifiePar", "poseursParDefaut", "relanceJours", "repasParHeureCents", "seuilTrajetMin", "tauxHoraireCents", "validiteJours" FROM "Parametres";
DROP TABLE "Parametres";
ALTER TABLE "new_Parametres" RENAME TO "Parametres";
CREATE TABLE "new_Contact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "adresse" TEXT NOT NULL,
    "ville" TEXT NOT NULL,
    "responsableId" TEXT NOT NULL,
    "origine" TEXT NOT NULL DEFAULT 'Site internet',
    "sansSuite" BOOLEAN NOT NULL DEFAULT false,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Contact" ("adresse", "atelierId", "creeLe", "email", "id", "nom", "prenom", "responsableId", "telephone", "ville") SELECT "adresse", "atelierId", "creeLe", "email", "id", "nom", "prenom", "responsableId", "telephone", "ville" FROM "Contact";
DROP TABLE "Contact";
ALTER TABLE "new_Contact" RENAME TO "Contact";
CREATE TABLE "new_Devis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "ficheId" TEXT,
    "responsableId" TEXT NOT NULL,
    "statut" TEXT NOT NULL,
    "totalHtCents" INTEGER NOT NULL,
    "totalTtcCents" INTEGER NOT NULL,
    "tauxTvaPrincipal" REAL NOT NULL DEFAULT 0.1,
    "pdfPath" TEXT,
    "emailBrouillon" TEXT,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "envoyeLe" DATETIME,
    "prochaineRelance" DATETIME,
    "nbRelances" INTEGER NOT NULL DEFAULT 0,
    "clotureLe" DATETIME,
    "version" INTEGER NOT NULL DEFAULT 1,
    "motifRefus" TEXT,
    "poseLe" DATETIME
);
INSERT INTO "new_Devis" ("atelierId", "clotureLe", "contactId", "creeLe", "emailBrouillon", "envoyeLe", "ficheId", "id", "nbRelances", "numero", "pdfPath", "prochaineRelance", "responsableId", "statut", "tauxTvaPrincipal", "totalHtCents", "totalTtcCents") SELECT "atelierId", "clotureLe", "contactId", "creeLe", "emailBrouillon", "envoyeLe", "ficheId", "id", "nbRelances", "numero", "pdfPath", "prochaineRelance", "responsableId", "statut", "tauxTvaPrincipal", "totalHtCents", "totalTtcCents" FROM "Devis";
DROP TABLE "Devis";
ALTER TABLE "new_Devis" RENAME TO "Devis";
CREATE UNIQUE INDEX "Devis_numero_key" ON "Devis"("numero");
CREATE UNIQUE INDEX "Devis_ficheId_key" ON "Devis"("ficheId");
CREATE TABLE "new_Transfert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "deUserId" TEXT NOT NULL,
    "versUserId" TEXT NOT NULL,
    "debut" DATETIME NOT NULL,
    "fin" DATETIME NOT NULL,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "definitif" BOOLEAN NOT NULL DEFAULT false,
    "contactIds" TEXT,
    "parUserId" TEXT,
    "interrompuLe" DATETIME,
    "interrompuPar" TEXT
);
INSERT INTO "new_Transfert" ("atelierId", "creeLe", "deUserId", "debut", "fin", "id", "versUserId") SELECT "atelierId", "creeLe", "deUserId", "debut", "fin", "id", "versUserId" FROM "Transfert";
DROP TABLE "Transfert";
ALTER TABLE "new_Transfert" RENAME TO "Transfert";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;


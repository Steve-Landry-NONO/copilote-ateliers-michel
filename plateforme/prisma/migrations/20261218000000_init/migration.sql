-- CreateTable
CREATE TABLE "Atelier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "raisonSociale" TEXT NOT NULL,
    "adresse" TEXT NOT NULL,
    "lonDepart" REAL NOT NULL,
    "latDepart" REAL NOT NULL,
    "siret" TEXT NOT NULL,
    "rcs" TEXT NOT NULL,
    "tvaIntra" TEXT NOT NULL,
    "rge" TEXT NOT NULL,
    "assureurDecennale" TEXT NOT NULL,
    "mediateur" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Parametres" (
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
    "modifiePar" TEXT,
    "modifieLe" DATETIME
);

-- CreateTable
CREATE TABLE "Utilisateur" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Fournisseur" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "accordActif" BOOLEAN NOT NULL,
    "remisePct" REAL NOT NULL,
    "finAccord" DATETIME,
    "note" TEXT,
    "email" TEXT
);

-- CreateTable
CREATE TABLE "PreferenceFournisseur" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "famille" TEXT NOT NULL,
    "fournisseurId" TEXT NOT NULL,
    "rang" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Gamme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "categorie" TEXT NOT NULL,
    "famille" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "fournisseurId" TEXT NOT NULL,
    "prixAchatM2Cents" INTEGER NOT NULL,
    "prixAchatMinCents" INTEGER NOT NULL,
    "coefMarge" REAL NOT NULL,
    "tempsPoseH" REAL NOT NULL,
    "tauxHoraireCents" INTEGER,
    "uw" REAL,
    "sw" REAL,
    "deltaR" REAL,
    "largeurStdCm" REAL NOT NULL,
    "hauteurStdCm" REAL NOT NULL,
    "prixAConfirmer" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "Option" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "supplementCents" INTEGER NOT NULL,
    "compatible" TEXT NOT NULL,
    "ameliorUw" REAL
);

-- CreateTable
CREATE TABLE "RegleTva" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "mention" TEXT NOT NULL,
    "source" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "adresse" TEXT NOT NULL,
    "ville" TEXT NOT NULL,
    "responsableId" TEXT NOT NULL,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Visite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "debut" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Releve" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "visiteId" TEXT,
    "auteurId" TEXT NOT NULL,
    "statut" TEXT NOT NULL,
    "contexte" JSONB NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "photos" JSONB NOT NULL,
    "memo" TEXT,
    "analyse" JSONB,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "majLe" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Ouvrage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "releveId" TEXT NOT NULL,
    "ordre" INTEGER NOT NULL,
    "gammeRef" TEXT,
    "designation" TEXT NOT NULL,
    "quantite" INTEGER,
    "largeurCm" REAL,
    "hauteurCm" REAL,
    "optionsIds" TEXT NOT NULL DEFAULT '',
    "lectureIa" JSONB,
    "confirme" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "Fiche" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "releveId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "entree" JSONB NOT NULL,
    "resultat" JSONB NOT NULL,
    "decision" TEXT NOT NULL,
    "commentaire" TEXT,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decideLe" DATETIME
);

-- CreateTable
CREATE TABLE "Devis" (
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
    "clotureLe" DATETIME
);

-- CreateTable
CREATE TABLE "Appel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "devisId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "resultat" TEXT NOT NULL,
    "note" TEXT,
    "auteurId" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "DemandePrix" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "devisId" TEXT NOT NULL,
    "fournisseurId" TEXT NOT NULL,
    "gammeRef" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "demandeLe" DATETIME NOT NULL,
    "delaiJours" INTEGER NOT NULL,
    "statut" TEXT NOT NULL,
    "prixConfirmeCents" INTEGER,
    "relances" INTEGER NOT NULL DEFAULT 0,
    "confirmeLe" DATETIME
);

-- CreateTable
CREATE TABLE "Transfert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "deUserId" TEXT NOT NULL,
    "versUserId" TEXT NOT NULL,
    "debut" DATETIME NOT NULL,
    "fin" DATETIME NOT NULL,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CacheIa" (
    "cle" TEXT NOT NULL PRIMARY KEY,
    "reponse" JSONB NOT NULL,
    "creeLe" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Gamme_atelierId_ref_key" ON "Gamme"("atelierId", "ref");

-- CreateIndex
CREATE UNIQUE INDEX "Devis_numero_key" ON "Devis"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "Devis_ficheId_key" ON "Devis"("ficheId");

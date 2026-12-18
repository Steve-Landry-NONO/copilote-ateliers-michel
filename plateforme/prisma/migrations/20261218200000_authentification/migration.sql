-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Utilisateur" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "atelierId" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "motDePasseHash" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "versionSession" INTEGER NOT NULL DEFAULT 0,
    "derniereConnexion" DATETIME
);
INSERT INTO "new_Utilisateur" ("atelierId", "description", "email", "id", "nom", "prenom", "role", "telephone") SELECT "atelierId", "description", "email", "id", "nom", "prenom", "role", "telephone" FROM "Utilisateur";
DROP TABLE "Utilisateur";
ALTER TABLE "new_Utilisateur" RENAME TO "Utilisateur";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;


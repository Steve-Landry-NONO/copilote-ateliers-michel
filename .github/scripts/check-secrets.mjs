// Contrôle anti-secrets exécuté par la CI.
// Adapté de check-secrets.mjs de Chantal (chantalnabiah-lang/SIJM-Atelier-Michel, 014d98f) :
// - tout fichier se terminant par .env.example est autorisé, quel que soit son dossier ;
// - les bases SQLite (*.db, *.sqlite) sont interdites.
import { execFileSync } from "node:child_process";

const files = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);

const confidentiels = files.filter(
  (f) =>
    (/(^|\/)\.env($|\.)/.test(f) && !f.endsWith(".env.example")) ||
    f.endsWith(".db") ||
    f.endsWith(".sqlite"),
);
if (confidentiels.length > 0)
  throw Error(`Fichier confidentiel suivi : ${confidentiels.join(", ")}`);

let fuites = "";
try {
  fuites = execFileSync(
    "git",
    [
      "grep",
      "-IlE",
      "(BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30,}|AIza[A-Za-z0-9_-]{35}|gsk_[a-zA-Z0-9_-]{30,}|sb_secret_[a-zA-Z0-9_-]{25,}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{21,})",
    ],
    { encoding: "utf8" },
  );
} catch (e) {
  // git grep renvoie 1 quand rien n'est trouvé ; tout autre code est une vraie erreur.
  if (e.status !== 1) throw e;
}
if (fuites.trim())
  throw Error(`Empreinte de secret détectée dans : ${fuites.trim().split("\n").join(", ")}`);

console.log("Aucun secret détecté");

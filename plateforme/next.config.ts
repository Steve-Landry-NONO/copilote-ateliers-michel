import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Application entièrement authentifiée : rendu à la requête, pas de Cache Components.
  serverExternalPackages: ["better-sqlite3", "@react-pdf/renderer", "@libsql/client", "libsql", "@prisma/adapter-libsql"],
  // Le PDF relit le logo sur disque : il doit être embarqué dans les fonctions serveur (Vercel).
  outputFileTracingIncludes: { "/**": ["./public/logo-v9.svg"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

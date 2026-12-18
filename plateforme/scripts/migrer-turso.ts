/*
 * Applique les migrations Prisma (prisma/migrations/<horodatage>_<nom>/migration.sql) à une base Turso.
 * `prisma migrate deploy` ne sait pas viser une base libSQL distante : on rejoue les mêmes fichiers SQL,
 * dans l'ordre, et on garde la trace de ceux déjà appliqués.
 * Usage : npx tsx scripts/migrer-turso.ts   (lit TURSO_DATABASE_URL et TURSO_AUTH_TOKEN dans .env.local)
 */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createClient, type Client } from '@libsql/client'

export async function appliquerMigrations(client: Client, dossier: string): Promise<string[]> {
  await client.execute('CREATE TABLE IF NOT EXISTS "_migrations_turso" ("nom" TEXT PRIMARY KEY, "appliqueeLe" TEXT NOT NULL)')
  const faites = new Set((await client.execute('SELECT "nom" FROM "_migrations_turso"')).rows.map((r) => String(r.nom)))
  const appliquees: string[] = []
  for (const nom of readdirSync(dossier, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    if (faites.has(nom)) continue
    const sql = readFileSync(path.join(dossier, nom, 'migration.sql'), 'utf8')
    await client.executeMultiple(sql)
    await client.execute({ sql: 'INSERT INTO "_migrations_turso" ("nom", "appliqueeLe") VALUES (?, ?)', args: [nom, new Date().toISOString()] })
    appliquees.push(nom)
  }
  return appliquees
}

async function main() {
  const { config } = await import('dotenv')
  config({ path: '.env.local', quiet: true })
  const url = process.env.TURSO_DATABASE_URL
  if (!url) throw new Error('TURSO_DATABASE_URL absent de .env.local')
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  const faites = await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))
  console.log(faites.length ? `Migrations appliquées : ${faites.join(', ')}` : 'Base Turso déjà à jour.')
  client.close()
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/migrer-turso.ts')) {
  main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
}

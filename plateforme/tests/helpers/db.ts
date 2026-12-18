import Database from 'better-sqlite3'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { creerClient } from '@/lib/db'
import { seeder } from '../../prisma/seed'

export const DATE_DEMO = new Date('2026-12-17T08:00:00+01:00')
const MIGRATIONS = path.resolve(__dirname, '../../prisma/migrations')

/** Crée un fichier SQLite NEUF pour un test (aucune base existante n'est modifiée), applique les migrations, seed. */
export async function preparerBaseTest(nom = 'test') {
  const fichier = path.resolve(__dirname, `../../prisma/test-${nom}.db`)
  rmSync(fichier, { force: true })
  const db = new Database(fichier)
  for (const dir of readdirSync(MIGRATIONS).filter((d) => /^\d+_/.test(d)).sort()) {
    db.exec(readFileSync(path.join(MIGRATIONS, dir, 'migration.sql'), 'utf8'))
  }
  db.close()
  const prisma = creerClient(`file:${fichier}`)
  await seeder(prisma, DATE_DEMO)
  return prisma
}

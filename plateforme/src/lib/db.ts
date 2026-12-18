import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient } from '@/generated/prisma/client'

/** Base utilisée : Turso (libSQL, en ligne) si configuré, sinon un fichier SQLite local. */
export type ConfigBase = { type: 'libsql'; url: string; jeton?: string } | { type: 'sqlite'; url: string }

export function configBase(env: Record<string, string | undefined>): ConfigBase {
  // L'intégration Vercel peut préfixer les noms (ex. ATELIER_MICHEL_TURSO_DATABASE_URL).
  const cleUrl = 'TURSO_DATABASE_URL' in env ? 'TURSO_DATABASE_URL' : Object.keys(env).find((k) => k.endsWith('_TURSO_DATABASE_URL') && env[k]?.trim())
  const jeton = cleUrl ? env[cleUrl.replace(/DATABASE_URL$/, 'AUTH_TOKEN')]?.trim() : undefined
  const distante = (cleUrl && env[cleUrl]?.trim()) || (/^(libsql|https?|wss?):\/\//.test(env.DATABASE_URL ?? '') ? env.DATABASE_URL!.trim() : '')
  if (distante) return { type: 'libsql', url: distante, ...(jeton ? { jeton } : {}) }
  return { type: 'sqlite', url: env.DATABASE_URL?.trim() || 'file:./prisma/dev.db' }
}

/** `creerClient('file:…')` reste accepté (tests, scripts). */
export function creerClient(c: ConfigBase | string): PrismaClient {
  const cfg: ConfigBase = typeof c === 'string' ? { type: 'sqlite', url: c } : c
  if (cfg.type === 'libsql') return new PrismaClient({ adapter: new PrismaLibSql({ url: cfg.url, authToken: cfg.jeton }) })
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: cfg.url }) })
}

const globale = globalThis as unknown as { prisma?: PrismaClient }
export const prisma: PrismaClient = globale.prisma ?? creerClient(configBase(process.env))
if (process.env.NODE_ENV !== 'production') globale.prisma = prisma

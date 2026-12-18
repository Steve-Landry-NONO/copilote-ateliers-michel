/* Hébergement : base Turso (libSQL) en ligne, SQLite fichier en local. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createClient } from '@libsql/client'
import { describe, expect, test } from 'vitest'
import { configBase, creerClient } from '@/lib/db'
import { appliquerMigrations } from '../scripts/migrer-turso'

describe('choix de la base', () => {
  test('Turso prioritaire quand il est configuré, avec son jeton', () => {
    expect(configBase({ TURSO_DATABASE_URL: 'libsql://demo.turso.io', TURSO_AUTH_TOKEN: 'jeton', DATABASE_URL: 'file:./x.db' }))
      .toEqual({ type: 'libsql', url: 'libsql://demo.turso.io', jeton: 'jeton' })
  })
  test('sinon SQLite fichier, avec la base de développement par défaut', () => {
    expect(configBase({ DATABASE_URL: 'file:./prisma/essai.db' })).toEqual({ type: 'sqlite', url: 'file:./prisma/essai.db' })
    expect(configBase({})).toEqual({ type: 'sqlite', url: 'file:./prisma/dev.db' })
  })
  test('une DATABASE_URL libsql:// passe aussi par Turso', () => {
    expect(configBase({ DATABASE_URL: 'libsql://autre.turso.io' }).type).toBe('libsql')
  })
})

describe('migrations sur une base libSQL', () => {
  test('toutes les migrations s’appliquent une fois, puis Prisma lit la base via l’adaptateur libSQL', async () => {
    const url = `file:${path.join(mkdtempSync(path.join(tmpdir(), 'turso-')), 'base.db').replace(/\\/g, '/')}`
    const client = createClient({ url })
    const premieres = await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))
    expect(premieres.length).toBeGreaterThanOrEqual(3)
    expect(await appliquerMigrations(client, path.join(process.cwd(), 'prisma', 'migrations'))).toEqual([])
    client.close()
    const prisma = creerClient({ type: 'libsql', url })
    expect(await prisma.utilisateur.count()).toBe(0)
    await prisma.$disconnect()
  })
})

describe('variables Turso créées par Vercel', () => {
  test('noms préfixés par l’intégration (ex. ATELIER_MICHEL_TURSO_*) reconnus', () => {
    expect(configBase({ ATELIER_MICHEL_TURSO_DATABASE_URL: 'libsql://am.turso.io', ATELIER_MICHEL_TURSO_AUTH_TOKEN: 'j' }))
      .toEqual({ type: 'libsql', url: 'libsql://am.turso.io', jeton: 'j' })
  })
})

describe('préparation de la base au build', () => {
  test('base vide : tables et données de démo ; ensuite, plus jamais écrasée', async () => {
    const { preparerBase } = await import('../scripts/preparer-base')
    const url = `file:${path.join(mkdtempSync(path.join(tmpdir(), 'prep-')), 'base.db').replace(/\\/g, '/')}`
    const env = { TURSO_DATABASE_URL: url, DEMO_MOT_DE_PASSE: 'Mot-de-passe-demo-1' }
    const r1 = await preparerBase(env)
    expect(r1.donnees).toBe('chargees')
    const prisma = creerClient(configBase(env))
    expect(await prisma.utilisateur.count({ where: { motDePasseHash: { not: null } } })).toBe(3)
    expect(await prisma.devis.count()).toBeGreaterThan(20)
    await prisma.contact.updateMany({ data: { origine: 'modifié pendant la démo' } })
    const r2 = await preparerBase(env)
    expect(r2).toEqual({ migrations: [], donnees: 'conservees' })
    expect(await prisma.contact.count({ where: { origine: 'modifié pendant la démo' } })).toBeGreaterThan(0)
    // Rechargement demandé explicitement (une seule fois, au build) : la démo repart de zéro.
    expect((await preparerBase({ ...env, DEMO_REINITIALISER: '1' })).donnees).toBe('rechargees')
    expect(await prisma.contact.count({ where: { origine: 'modifié pendant la démo' } })).toBe(0)
    await prisma.$disconnect()
  }, 120000)

  test('en local (SQLite fichier) : ne touche à rien', async () => {
    const { preparerBase } = await import('../scripts/preparer-base')
    expect(await preparerBase({ DATABASE_URL: 'file:./prisma/inexistante.db' })).toEqual({ migrations: [], donnees: 'local' })
  })
})

describe('fuseau horaire', () => {
  test('heure de Paris par défaut sur le serveur, sans écraser un choix explicite', async () => {
    const { fuseauParDefaut } = await import('@/lib/fuseau')
    const env: Record<string, string | undefined> = {}
    fuseauParDefaut(env)
    expect(env.TZ).toBe('Europe/Paris')
    // Vercel (Lambda) impose TZ=:UTC : ce n'est pas un choix de l'atelier.
    for (const tz of [':UTC', 'UTC']) { const e: Record<string, string | undefined> = { TZ: tz }; fuseauParDefaut(e); expect(e.TZ).toBe('Europe/Paris') }
    const autre: Record<string, string | undefined> = { TZ: 'America/Martinique' }
    fuseauParDefaut(autre)
    expect(autre.TZ).toBe('America/Martinique')
  })
})

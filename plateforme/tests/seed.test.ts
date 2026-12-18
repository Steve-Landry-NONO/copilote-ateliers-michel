import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { preparerBaseTest } from './helpers/db'

let prisma: PrismaClient
beforeAll(async () => { prisma = await preparerBaseTest('seed') }, 120000)
afterAll(async () => { await prisma?.$disconnect() })

describe('données de démo', () => {
  test('catalogue du kit converti', async () => {
    expect(await prisma.gamme.count()).toBe(15)
    const f = await prisma.gamme.findFirstOrThrow({ where: { ref: 'PVC-FEN-CONF-04' } })
    expect(f.prixAchatM2Cents).toBe(19333)
    expect(f.coefMarge).toBe(1.5)
    expect(f.uw).toBe(1.15)
    expect(f.categorie).toBe('FENETRE')
    expect(f.tauxHoraireCents).toBeNull()
    const pf = await prisma.gamme.findFirstOrThrow({ where: { ref: 'PVC-PORTE-FEN-05' } })
    expect(pf.prixAchatM2Cents).toBe(18605)
    expect(pf.categorie).toBe('PORTE_FENETRE')
    const vr = await prisma.gamme.findFirstOrThrow({ where: { ref: 'VR-SOLAIRE-BUB-08' } })
    expect(vr.deltaR).toBe(0.22)
    expect(vr.uw).toBeNull()
  })
  test('fournisseurs et accords', async () => {
    expect((await prisma.fournisseur.findFirstOrThrow({ where: { nom: { startsWith: 'Millet' } } })).accordActif).toBe(false)
    expect((await prisma.fournisseur.findFirstOrThrow({ where: { nom: 'Deceuninck' } })).remisePct).toBe(5)
  })
  test('équipe, contacts et paramètres', async () => {
    expect(await prisma.utilisateur.count()).toBe(3)
    expect(await prisma.contact.count()).toBe(14)
    expect((await prisma.parametres.findFirstOrThrow()).tauxHoraireCents).toBe(5500)
  })
})

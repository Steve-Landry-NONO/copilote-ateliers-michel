import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { genererPdfDevis } from '@/lib/devis-service'
import { actionFiche } from '@/lib/fiche-service'
import { enregistrerReleve, lireReleve } from '@/lib/releve-service'
import { preparerBaseTest } from '../helpers/db'
import { lirePdf } from '../helpers/pdf'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('d-devis-pdf') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('devis PDF : lignes V9', () => {
  test('sur-mesure, habillage, grue et frais annexes figurent au devis', async () => {
    const id = await releveScenario1(db)
    const { ouvrages } = await lireReleve(db, BRUNO, id)
    await enregistrerReleve(db, BRUNO, id, {
      contexte: { grue: true, fraisAnnexesCents: 5000 },
      ouvrages: ouvrages.map((o, i) => (i === 0 ? { ...o, largeurCm: 130, details: {} } : { ...o, details: { surMesure: true } })) as never,
    })
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
    const d = await db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    const { texte } = lirePdf(await genererPdfDevis(db, BRUNO, d.id))
    expect(texte).toContain('Location de grue')
    expect(texte).toContain('Frais annexes')
    expect(texte).toContain('habillage')
    expect(texte).toContain('prix indicatif')
    expect(texte).toContain('Total TTC estimatif')
  })
})

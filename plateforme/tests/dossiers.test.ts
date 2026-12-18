import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { indicateurs, listerDossiers, rechercher } from '@/lib/dossiers'
import { DATE_DEMO, preparerBaseTest } from './helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('dossiers') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('dossiers', () => {
  test('Bruno (admin) voit les 14 dossiers', async () => {
    expect(await listerDossiers(db, BRUNO, { filtre: 'tous', aujourdHui: DATE_DEMO })).toHaveLength(14)
  })
  test('Anaïs ne voit que ses 5 dossiers', async () => {
    const l = await listerDossiers(db, ANAIS, { filtre: 'tous', aujourdHui: DATE_DEMO })
    expect(l).toHaveLength(5)
    expect(l.every((d) => d.responsabilite.titulaireId === 'anais')).toBe(true)
  })
  test('Admin filtre sur un responsable', async () => {
    expect(await listerDossiers(db, BRUNO, { responsable: 'nicolas', aujourdHui: DATE_DEMO })).toHaveLength(4)
  })
  test('Marine Dupont : appeler aujourd’hui, prix à confirmer', async () => {
    const l = await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO })
    const m = l.find((d) => d.nom === 'Marine Dupont')!
    expect(m.etape).toBe('DEVIS_ENVOYE')
    expect(m.prochaineAction).toContain('Appeler aujourd’hui')
    expect(m.prix?.texte).toContain('Prix fournisseur attendu')
  })
  test('étapes : visite du jour, relevé effectué, signé bloqué', async () => {
    const l = await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO })
    expect(l.find((d) => d.nom === 'Luc Pasquier')!.etape).toBe('RDV_PLANIFIE')
    expect(l.find((d) => d.nom === 'Alex Robin')!.etape).toBe('RELEVE_EFFECTUE')
    expect(l.find((d) => d.nom === 'Lucas Bernard')!.prochaineAction).toBe('Confirmer le prix avant commande')
  })
  test('filtres signés et à relancer', async () => {
    expect(await listerDossiers(db, BRUNO, { filtre: 'signes', aujourdHui: DATE_DEMO })).toHaveLength(3)
    const r = await listerDossiers(db, BRUNO, { filtre: 'a_relancer', aujourdHui: DATE_DEMO })
    expect(r.map((d) => d.nom).sort()).toEqual(['Claire Martin', 'Marine Dupont', 'Sophie Marchand'])
  })
  test('indicateurs : transformation 3 / 9', async () => {
    const i = await indicateurs(db, BRUNO, { aujourdHui: DATE_DEMO })
    expect(i.envoyes).toBe(9)
    expect(i.signes).toBe(3)
    expect(i.signeHtCents).toBeGreaterThan(0)
    expect(i.attenteHtCents).toBeGreaterThan(0)
  })
  test('recherche par nom et par numéro, limitée au portefeuille', async () => {
    expect((await rechercher(db, BRUNO, 'dupont', DATE_DEMO)).map((r) => r.libelle)).toContain('Marine Dupont')
    expect((await rechercher(db, BRUNO, '2612-037', DATE_DEMO))[0].detail).toContain('DEV-2612-037')
    expect(await rechercher(db, ANAIS, 'bernard', DATE_DEMO)).toHaveLength(0)
  })
})

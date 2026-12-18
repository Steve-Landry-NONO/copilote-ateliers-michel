import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { actionFiche } from '@/lib/fiche-service'
import { ErreurMetier } from '@/lib/acces'
import type { FicheCalculee } from '@/lib/calcul/types'
import { actionDemandePrix, listerDemandesPrix, modifierParametres, ordonnerPreferences } from '@/lib/reglages'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('parametres') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('paramètres', () => {
  test('commercial : refusé (403)', async () => {
    const err = await modifierParametres(db, ANAIS, { tauxHoraireCents: 6000 }, DATE_DEMO).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(403)
  })
  test('admin : enregistré, horodaté, utilisé par le moteur', async () => {
    const p = await modifierParametres(db, BRUNO, { tauxHoraireCents: 6000 }, DATE_DEMO)
    expect(p.tauxHoraireCents).toBe(6000)
    expect(p.modifiePar).toBe('Bruno L.')
    expect(p.modifieLe).toEqual(DATE_DEMO)
    const id = await releveScenario1(db)
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE_DEMO)
    expect((f.resultat as unknown as FicheCalculee).moCents).toBe(58800)
  })
  test('pourcentage hors bornes : 400', async () => {
    const err = await modifierParametres(db, BRUNO, { energiePct: 150 }, DATE_DEMO).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(400)
    expect(err.message).toBe('Énergie (%) : entre 0 et 100')
  })
})

describe('préférences fournisseurs', () => {
  test('réordonner une famille', async () => {
    const prefs = await db.preferenceFournisseur.findMany({ where: { famille: 'Fenêtre PVC' }, orderBy: { rang: 'asc' } })
    const inverse = prefs.map((p) => p.fournisseurId).reverse()
    await ordonnerPreferences(db, BRUNO, { famille: 'Fenêtre PVC', fournisseurIds: inverse })
    const apres = await db.preferenceFournisseur.findMany({ where: { famille: 'Fenêtre PVC' }, orderBy: { rang: 'asc' } })
    expect(apres.map((p) => p.fournisseurId)).toEqual(inverse)
  })
  test('commercial : refusé', async () => {
    const err = await ordonnerPreferences(db, ANAIS, { famille: 'Fenêtre PVC', fournisseurIds: [] }).catch((e) => e)
    expect(err.statut).toBe(403)
  })
})

describe('demandes de prix', () => {
  test('liste groupée par fournisseur, avec retard', async () => {
    const l = await listerDemandesPrix(db, BRUNO, DATE_DEMO)
    const kline = l.find((g) => g.fournisseur === 'K-Line')!
    expect(kline.demandes).toHaveLength(2)
    expect(kline.demandes.every((d) => d.enRetard)).toBe(true)
  })
  test('relancer puis confirmer', async () => {
    const d = await db.demandePrix.findFirstOrThrow({ where: { statut: 'ATTENTE' } })
    const r = await actionDemandePrix(db, BRUNO, d.id, { action: 'relancer' }, DATE_DEMO)
    expect(r.relances).toBe(1)
    const c = await actionDemandePrix(db, BRUNO, d.id, { action: 'confirmer', prixConfirmeCents: 182000 }, DATE_DEMO)
    expect(c.statut).toBe('CONFIRME')
    expect(c.prixConfirmeCents).toBe(182000)
    expect(c.confirmeLe).toEqual(DATE_DEMO)
  })
  test('commercial : ne voit ni ne modifie les demandes d’un autre portefeuille', async () => {
    const l = await listerDemandesPrix(db, ANAIS, DATE_DEMO)
    const clients = l.flatMap((g) => g.demandes.map((d) => d.client))
    expect(clients).toEqual(['Marine Dupont'])
    const devisBernard = await db.devis.findFirstOrThrow({ where: { numero: 'DEV-2612-037' } })
    const d = await db.demandePrix.findFirstOrThrow({ where: { devisId: devisBernard.id } })
    const err = await actionDemandePrix(db, ANAIS, d.id, { action: 'relancer' }, DATE_DEMO).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(404)
  })
  test('confirmer sans prix : 400', async () => {
    const d = await db.demandePrix.findFirstOrThrow({ where: { statut: 'ATTENTE' } })
    const err = await actionDemandePrix(db, BRUNO, d.id, { action: 'confirmer' }, DATE_DEMO).catch((e) => e)
    expect(err.statut).toBe(400)
  })
})

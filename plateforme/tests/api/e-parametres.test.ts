import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from '@/lib/acces'
import { LIBELLES, modifierParametres, ordonnerPreferences, SchemaParametres } from '@/lib/reglages'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
beforeAll(async () => { db = await preparerBaseTest('e-parametres') }, 120000)
afterAll(async () => { await db?.$disconnect() })

/** Les 19 champs de la maquette (`settings`), dans l'ordre des quatre cartes. */
const CHAMPS_MAQUETTE = [
  'tauxHoraireCents', 'heuresParJour', 'repasParHeureCents', 'habillageMlCents',
  'coutKmCents', 'seuilTrajetMin', 'placesVehicule', 'grueCents',
  'energiePct', 'majAccesPct', 'majCentrePct', 'plafondMajorationPct', 'surMesurePct',
  'seuilRevisionHtCents', 'seuilRevisionPct', 'validiteJours', 'acomptePct', 'relanceJours', 'revisionMois',
]

describe('paramètres V9', () => {
  test('tous les champs de la maquette sont modifiables et libellés comme elle', () => {
    for (const c of CHAMPS_MAQUETTE) {
      expect(SchemaParametres.shape).toHaveProperty(c)
      expect(LIBELLES[c]).toBeTruthy()
    }
    expect(LIBELLES.tauxHoraireCents).toBe('Taux horaire HT (€)')
    expect(LIBELLES.habillageMlCents).toBe('Habillage HT (€ / m)')
    expect(LIBELLES.revisionMois).toBe('Révision (mois)')
  })

  test('nouveaux champs enregistrés', async () => {
    const p = await modifierParametres(db, BRUNO, {
      habillageMlCents: 2000, placesVehicule: 3, grueCents: 150000, plafondMajorationPct: 25, surMesurePct: 12,
      seuilRevisionHtCents: 20000, seuilRevisionPct: 4, revisionMois: 12,
    }, DATE_DEMO)
    expect(p).toMatchObject({ habillageMlCents: 2000, placesVehicule: 3, grueCents: 150000, plafondMajorationPct: 25, surMesurePct: 12, seuilRevisionHtCents: 20000, seuilRevisionPct: 4, revisionMois: 12 })
  })

  test('valeurs refusées comme dans la maquette (journée, places, taux horaire nuls ; relances mal formées)', async () => {
    for (const [champ, v, libelle] of [
      ['heuresParJour', 0, 'Journée (h)'], ['placesVehicule', 0, 'Places par véhicule'],
      ['tauxHoraireCents', 0, 'Taux horaire HT (€)'], ['relanceJours', '3;7', 'Relances (jours)'],
      ['plafondMajorationPct', 120, 'Plafond (%)'], ['revisionMois', 0, 'Révision (mois)'],
    ] as const) {
      const err = await modifierParametres(db, BRUNO, { [champ]: v }, DATE_DEMO).catch((e) => e)
      expect(err).toBeInstanceOf(ErreurMetier)
      expect(err.statut).toBe(400)
      expect(err.message.startsWith(`${libelle} : `)).toBe(true)
    }
  })

  test('champ inconnu refusé', async () => {
    const err = await modifierParametres(db, BRUNO, { atelierId: 'autre' }, DATE_DEMO).catch((e) => e)
    expect(err.statut).toBe(400)
  })
})

describe('ordre de préférence V9', () => {
  test('famille inconnue de la base refusée', async () => {
    const f = await db.fournisseur.findFirstOrThrow()
    const err = await ordonnerPreferences(db, BRUNO, { famille: 'Inexistante', fournisseurIds: [f.id] }).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.statut).toBe(400)
  })
  test('le premier devient le rang 1', async () => {
    const avant = await db.preferenceFournisseur.findMany({ where: { famille: 'Porte-fenêtre PVC' }, orderBy: { rang: 'asc' } })
    const ordre = [avant[2], avant[0], avant[1]].map((p) => p.fournisseurId)
    await ordonnerPreferences(db, BRUNO, { famille: 'Porte-fenêtre PVC', fournisseurIds: ordre })
    const apres = await db.preferenceFournisseur.findMany({ where: { famille: 'Porte-fenêtre PVC' }, orderBy: { rang: 'asc' } })
    expect(apres.map((p) => [p.fournisseurId, p.rang])).toEqual(ordre.map((id, i) => [id, i + 1]))
  })
  test('liste différente des fournisseurs de la famille refusée', async () => {
    const avant = await db.preferenceFournisseur.findMany({ where: { famille: 'Fenêtre PVC' }, orderBy: { rang: 'asc' } })
    const err = await ordonnerPreferences(db, BRUNO, { famille: 'Fenêtre PVC', fournisseurIds: [avant[0].fournisseurId] }).catch((e) => e)
    expect(err.statut).toBe(400)
  })
})

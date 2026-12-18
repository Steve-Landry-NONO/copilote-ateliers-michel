import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from '@/lib/acces'
import type { FicheCalculee } from '@/lib/calcul/types'
import { actionFiche, construireEntreeFiche, parametresAtelier, simulerFiche } from '@/lib/fiche-service'
import { creerReleve, enregistrerReleve, lireReleve } from '@/lib/releve-service'
import { etatReleve } from '@/lib/releve-etat'
import { preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('d-releve-v9') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('relevé V9 : saisie et paramètres', () => {
  test('paramètres de l’atelier : nouvelles valeurs lues', async () => {
    const p = await parametresAtelier(db, 'atelier-michel')
    expect(p).toMatchObject({ habillageMlCents: 1800, placesVehicule: 2, grueCents: 140000, plafondMajorationPct: 30, surMesurePct: 15 })
  })

  test('contexte V9 enregistré et transmis au moteur ; l’étape reste hors du contexte', async () => {
    const id = await releveScenario1(db)
    await enregistrerReleve(db, BRUNO, id, { contexte: {
      accesDifficile: true, fraisAnnexesCents: 5000, grue: true, materielLourd: true, nbVehicules: 4, heuresPose: 6, heuresDepose: 1,
      grandDeplacementCents: 30000, commentaireInterne: 'Prévoir bâche', etape: 6,
    } as never })
    const { releve } = await lireReleve(db, BRUNO, id)
    expect(releve.contexte.etape).toBe(4)
    expect(releve.contexte.commentaireInterne).toBe('Prévoir bâche')
    const e = await construireEntreeFiche(db, BRUNO, id, DATE)
    expect(e.contexte).toMatchObject({ accesDifficile: true, fraisAnnexesCents: 5000, grue: true, materielLourd: true, nbVehicules: 4, heuresPose: 6, heuresDepose: 1, grandDeplacementCents: 30000 })
    expect(e.params.grueCents).toBe(140000)
  })

  test('détails d’ouvrage (sur-mesure, options, TVA, Uw) enregistrés et transmis au moteur', async () => {
    const id = await releveScenario1(db)
    const { ouvrages } = await lireReleve(db, BRUNO, id)
    await enregistrerReleve(db, BRUNO, id, { ouvrages: ouvrages.map((o, i) => ({
      ...o, details: i === 0
        ? { surMesure: true, prixIndicatifCents: 50000, optionsHtCents: 2000, tauxTva: 0.2, uw: 1.1, sw: 0.42, vitrage: 'Triple', finition: 'Gris 7016' }
        : { tauxTva: 0.07, optionsHtCents: -5 },
    })) as never })
    const apres = await lireReleve(db, BRUNO, id)
    expect(apres.ouvrages[0].details).toMatchObject({ surMesure: true, vitrage: 'Triple', finition: 'Gris 7016' })
    const e = await construireEntreeFiche(db, BRUNO, id, DATE)
    expect(e.lignes[0]).toMatchObject({ surMesure: true, prixIndicatifCents: 50000, optionsCents: 2000, tauxTva: 0.2, uw: 1.1, sw: 0.42 })
    expect(e.lignes[1]).toMatchObject({ tauxTva: null, optionsCents: 0 })
  })

  test('photos retirées et mémo supprimé depuis l’écran', async () => {
    const id = await releveScenario1(db)
    const a = { nom: 'a.jpg', mime: 'image/jpeg', chemin: `atelier-michel/${id}/a.jpg` }
    const b = { nom: 'b.jpg', mime: 'image/jpeg', chemin: `atelier-michel/${id}/b.jpg` }
    await db.releve.update({ where: { id }, data: { photos: [a, b], memo: JSON.stringify({ nom: 'memo.wav', mime: 'audio/wav', chemin: `atelier-michel/${id}/m.wav` }) } })
    await enregistrerReleve(db, BRUNO, id, { photos: [b.chemin, 'atelier-michel/autre/x.jpg'], memo: null })
    const r = await lireReleve(db, BRUNO, id)
    expect(r.releve.photos).toEqual([b])
    expect(r.releve.memo).toBeNull()
  })

  test('remise client bornée', async () => {
    const id = await releveScenario1(db)
    await enregistrerReleve(db, BRUNO, id, { contexte: { remiseCommercialePct: 80 } })
    expect((await lireReleve(db, BRUNO, id)).releve.contexte.remiseCommercialePct).toBe(50)
  })

  test('passage à la logistique refusé tant que les ouvrages ne sont pas validés', async () => {
    const id = await releveScenario1(db)
    const { ouvrages } = await lireReleve(db, BRUNO, id)
    await enregistrerReleve(db, BRUNO, id, { ouvrages: ouvrages.map((o) => ({ ...o, confirme: false })) })
    await expect(enregistrerReleve(db, BRUNO, id, { etape: 3 })).rejects.toThrow(ErreurMetier)
    await enregistrerReleve(db, BRUNO, id, { ouvrages: ouvrages.map((o) => ({ ...o, confirme: true })), etape: 3 })
    expect((await lireReleve(db, BRUNO, id)).ouvrages.every((o) => o.confirme)).toBe(true)
  })
})

describe('simulation (résumé chiffré) sans écriture', () => {
  test('calcule la fiche sans créer de version, même avec des ouvrages à vérifier', async () => {
    const id = await releveScenario1(db)
    const o = await db.ouvrage.findFirstOrThrow({ where: { releveId: id } })
    await db.ouvrage.update({ where: { id: o.id }, data: { confirme: false } })
    const avant = await db.releve.findUniqueOrThrow({ where: { id } })
    const f = await simulerFiche(db, BRUNO, id, DATE)
    expect(f.totalHtCents).toBe(211049)
    expect(f.bloquants).toEqual([])
    expect(await db.fiche.count({ where: { releveId: id } })).toBe(0)
    expect((await db.releve.findUniqueOrThrow({ where: { id } })).majLe).toEqual(avant.majLe)
  })

  test('points bloquants du relevé : client et cotes', async () => {
    const id = await creerReleve(db, BRUNO, {})
    await db.ouvrage.create({ data: { releveId: id, ordre: 0, gammeRef: 'PVC-FEN-CONF-04', designation: 'Fenêtre', quantite: 1, largeurCm: null, hauteurCm: 120 } })
    const f = await simulerFiche(db, BRUNO, id, DATE)
    expect(f.bloquants).toEqual(expect.arrayContaining(['Compléter le client et l’adresse.', 'Vérifier les cotes et la quantité.']))
  })

  test('l’état du relevé porte la simulation, la visite et le départ', async () => {
    const visite = await db.visite.findFirstOrThrow({ where: { titre: { contains: 'Luc Pasquier' } } })
    const id = await creerReleve(db, BRUNO, { visiteId: visite.id })
    const etat = await etatReleve(db, BRUNO, id)
    expect(etat.visite?.debut).toEqual(visite.debut)
    expect(etat.depart).toContain('Lion')
    expect(etat.simulation?.bloquants).toContain('Vérifier les cotes et la quantité.')
  })
})

describe('validation de la fiche V9', () => {
  test('valider refusé tant qu’un point bloquant demeure', async () => {
    const id = await releveScenario1(db)
    await enregistrerReleve(db, BRUNO, id, { contexte: { nbPoseurs: 1, trajet: { minutes: 100, km: 120 } } })
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const err = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE).catch((e) => e)
    expect(err).toBeInstanceOf(ErreurMetier)
    expect(err.code).toBe('POINTS_BLOQUANTS')
    expect(err.message).toContain('Grand déplacement à chiffrer manuellement.')
  })

  test('ouvrage sur-mesure : devis indicatif et demande de prix au fournisseur', async () => {
    const id = await releveScenario1(db)
    const { ouvrages } = await lireReleve(db, BRUNO, id)
    await enregistrerReleve(db, BRUNO, id, { ouvrages: ouvrages.map((o, i) => ({ ...o, details: i === 0 ? { surMesure: true } : {} })) as never })
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
    expect((f.resultat as unknown as FicheCalculee).indicatif).toBe(true)
    const d = await db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
    const demandes = await db.demandePrix.findMany({ where: { devisId: d.id } })
    expect(demandes.map((x) => x.gammeRef)).toEqual(['PVC-FEN-CONF-04'])
    expect(demandes[0].statut).toBe('ATTENTE')
  })

  test('commentaire interne repris dans la version calculée', async () => {
    const id = await releveScenario1(db)
    await enregistrerReleve(db, BRUNO, id, { contexte: { commentaireInterne: 'Client pressé' } })
    const f = await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
    expect(f.commentaire).toBe('Client pressé')
  })
})

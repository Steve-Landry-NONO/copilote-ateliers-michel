import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { statistiques } from '@/lib/equipe'
import { actionFiche } from '@/lib/fiche-service'
import { actionDemandePrix } from '@/lib/reglages'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('e-statistiques') }, 120000)
afterAll(async () => { await db?.$disconnect() })

describe('performances : compteurs et comparaison', () => {
  test('30 jours : comparaison avec les 30 jours précédents', async () => {
    const st = await statistiques(db, BRUNO, 30, DATE_DEMO)
    expect(st.devisEnvoyes).toBe(8)
    expect(st.envoyesPeriodePrecedente).toBe(1) // Éva Petit, envoyé il y a 45 jours
    expect(st.evolutionEnvois).toBe(7)
  })
  test('7 jours : comparaison négative', async () => {
    const st = await statistiques(db, BRUNO, 7, DATE_DEMO)
    expect(st.devisEnvoyes).toBe(2)
    expect(st.envoyesPeriodePrecedente).toBe(3)
    expect(st.evolutionEnvois).toBe(-1)
  })
  test('parcours commercial, montant moyen des devis envoyés, refus et expirés', async () => {
    const st = await statistiques(db, BRUNO, 30, DATE_DEMO)
    expect(st.parcours).toEqual({ relevesAvecDevis: 8, envoyes: 8, relances: 2, signesApresRelance: 0 })
    const envoyes = await db.devis.findMany({ where: { envoyeLe: { gte: new Date(DATE_DEMO.getTime() - 30 * 86_400_000) } } })
    expect(st.montantMoyenEnvoyeHtCents).toBe(Math.round(envoyes.reduce((t, d) => t + d.totalHtCents, 0) / envoyes.length))
    expect(st.motifsRefus).toEqual(['Prix'])
    expect(st.expires).toBe(0)
    expect((await statistiques(db, BRUNO, 90, DATE_DEMO)).expires).toBe(1)
  })
  test('temps de création non mesurable sans fiche validée', async () => {
    const st = await statistiques(db, BRUNO, 30, DATE_DEMO)
    expect(st.creationMoyenneMinutes).toBeNull()
  })
  test('commercial : refus et suivi limités à son portefeuille', async () => {
    const st = await statistiques(db, ANAIS, 30, DATE_DEMO)
    expect(st.motifsRefus).toEqual([]) // le refus est chez Nicolas
    expect(st.fournisseur.envoisIndicatifs).toBe(1) // Marine Dupont
  })
})

describe('performances : suivi fournisseur', () => {
  test('avant confirmation : envois indicatifs seulement', async () => {
    const f = (await statistiques(db, BRUNO, 30, DATE_DEMO)).fournisseur
    expect(f).toEqual({ envoisIndicatifs: 2, reponseMoyenneJours: null, versionsReviseesPct: null, montantAbsorbeHtCents: 0, produitsPreferesPct: null })
  })
  test('après une confirmation : délai de réponse et part des versions révisées', async () => {
    const dupont = await db.devis.findFirstOrThrow({ where: { numero: 'DEV-2612-038' } })
    const d = await db.demandePrix.findFirstOrThrow({ where: { devisId: dupont.id } })
    await actionDemandePrix(db, BRUNO, d.id, { action: 'confirmer', prixConfirmeCents: 180000 }, DATE_DEMO)
    const f = (await statistiques(db, BRUNO, 30, DATE_DEMO)).fournisseur
    expect(f.envoisIndicatifs).toBe(2)
    expect(f.reponseMoyenneJours).toBe(6) // demandé le 11/12 à 9 h, confirmé le 17/12 à 8 h
    expect(f.versionsReviseesPct).toBe(0)
  })
  test('fiche validée : temps de création, produits préférés, montant absorbé', async () => {
    const id = await releveScenario1(db)
    await db.releve.update({ where: { id }, data: { creeLe: new Date(DATE_DEMO.getTime() - 40 * 60_000) } })
    await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE_DEMO)
    await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE_DEMO)
    const st = await statistiques(db, BRUNO, 30, DATE_DEMO)
    expect(st.creationMoyenneMinutes).toBe(40)
    expect(st.parcours.relevesAvecDevis).toBe(9) // le devis prêt compte, il n'est pas encore envoyé
    expect(st.devisEnvoyes).toBe(8)
    // Deux lignes Deceuninck, premier choix pour « Fenêtre PVC » et « Porte-fenêtre PVC ».
    expect(st.fournisseur.produitsPreferesPct).toBe(100)

    // Prix confirmé au-dessus de la ligne, sur un devis non révisé : surcoût absorbé.
    const devis = await db.devis.findFirstOrThrow({ where: { statut: 'PRET', contactId: (await db.releve.findUniqueOrThrow({ where: { id } })).contactId } })
    const fiche = await db.fiche.findUniqueOrThrow({ where: { id: devis.ficheId! } })
    const ligne = (fiche.resultat as unknown as { lignes: { gammeRef: string; totalHtCents: number }[] }).lignes[0]
    await db.demandePrix.create({ data: {
      atelierId: 'atelier-michel', devisId: devis.id, fournisseurId: (await db.fournisseur.findFirstOrThrow()).id, gammeRef: ligne.gammeRef,
      designation: 'test', demandeLe: DATE_DEMO, delaiJours: 3, statut: 'CONFIRME', prixConfirmeCents: ligne.totalHtCents + 5000, confirmeLe: DATE_DEMO,
    } })
    expect((await statistiques(db, BRUNO, 30, DATE_DEMO)).fournisseur.montantAbsorbeHtCents).toBe(5000)
  })
})

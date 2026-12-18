import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier } from '@/lib/acces'
import { changerStatut, preparerCommande } from '@/lib/devis-service'
import { listerRelances, noterAppel } from '@/lib/relances'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('b-appels') }, 120000)
afterAll(async () => { await db?.$disconnect() })
const devisDe = async (nom: string) => {
  const c = await db.contact.findFirstOrThrow({ where: { nom } })
  return db.devis.findFirstOrThrow({ where: { contactId: c.id } })
}
const jour = (d: Date | null) => d?.toLocaleDateString('fr-FR')

describe('appels (callForm)', () => {
  test('relances : identifiant du responsable fourni pour le filtre d’équipe', async () => {
    const r = await listerRelances(db, BRUNO, DATE_DEMO)
    expect(r.find((x) => x.client === 'Marine Dupont')?.responsableId).toBe('anais')
  })
  test('joint : relance suivante selon Parametres.relanceJours, note conservée', async () => {
    const d = await devisDe('Dupont')
    const m = await noterAppel(db, ANAIS, d.id, { resultat: 'JOINT', note: 'Réfléchit' }, DATE_DEMO)
    expect(m.statut).toBe('RELANCE')
    expect(m.nbRelances).toBe(1)
    expect(jour(m.prochaineRelance)).toBe('20/12/2026')
    const a = await db.appel.findFirstOrThrow({ where: { devisId: d.id }, orderBy: { date: 'desc' } })
    expect(a.resultat).toBe('JOINT')
    expect(a.note).toBe('Réfléchit')
  })
  test('rappeler le… : fixe la relance à la date choisie', async () => {
    const d = await devisDe('Martin')
    const m = await noterAppel(db, ANAIS, d.id, { resultat: 'RAPPELER', rappelLe: new Date('2026-12-22T00:00:00') }, DATE_DEMO)
    expect(jour(m.prochaineRelance)).toBe('22/12/2026')
    expect(m.statut).toBe('RELANCE')
  })
  test('rappeler le… : date obligatoire et au plus tôt demain', async () => {
    const d = await devisDe('Marchand')
    await expect(noterAppel(db, BRUNO, d.id, { resultat: 'RAPPELER' }, DATE_DEMO)).rejects.toThrow(/date de rappel/i)
    await expect(noterAppel(db, BRUNO, d.id, { resultat: 'RAPPELER', rappelLe: new Date('2026-12-17T18:00:00') }, DATE_DEMO)).rejects.toThrow(/demain/i)
    const m = await noterAppel(db, BRUNO, d.id, { resultat: 'RAPPELER', rappelLe: new Date('2026-12-18T00:00:00') }, DATE_DEMO)
    expect(jour(m.prochaineRelance)).toBe('18/12/2026')
  })
})

describe('statut (sign8 / refusal)', () => {
  test('signé : relances arrêtées', async () => {
    const d = await devisDe('Rouxel')
    const m = await changerStatut(db, BRUNO, d.id, { statut: 'SIGNE' }, DATE_DEMO)
    expect(m.statut).toBe('SIGNE')
    expect(m.prochaineRelance).toBeNull()
    expect(m.clotureLe).toEqual(DATE_DEMO)
  })
  test('refusé : motif obligatoire parmi Prix / Délai / Concurrence / Autre', async () => {
    const d = await devisDe('Marchand')
    await expect(changerStatut(db, BRUNO, d.id, { statut: 'REFUSE', motif: 'Couleur' }, DATE_DEMO)).rejects.toThrow(/motif/i)
    const m = await changerStatut(db, BRUNO, d.id, { statut: 'REFUSE', motif: 'Délai' }, DATE_DEMO)
    expect(m.statut).toBe('REFUSE')
    expect(m.motifRefus).toBe('Délai')
  })
  test('devis déjà clos : refusé', async () => {
    const d = await devisDe('Colin')
    await expect(changerStatut(db, BRUNO, d.id, { statut: 'SIGNE' }, DATE_DEMO)).rejects.toBeInstanceOf(ErreurMetier)
  })
  test('hors portefeuille : introuvable', async () => {
    const d = await devisDe('Bernard')
    await expect(changerStatut(db, ANAIS, d.id, { statut: 'SIGNE' }, DATE_DEMO)).rejects.toThrow(/introuvable/i)
  })
})

describe('préparation de commande (order8)', () => {
  test('prix fournisseur en attente : commande bloquée', async () => {
    const d = await devisDe('Bernard')
    await expect(preparerCommande(db, BRUNO, d.id, { date: '2026-12-21', heure: '09:00', verifie: true }, DATE_DEMO)).rejects.toThrow(/bloquée/i)
  })
  test('dimanche refusé, case obligatoire, puis pose enregistrée', async () => {
    const d = await devisDe('Gaudin')
    await expect(preparerCommande(db, BRUNO, d.id, { date: '2026-12-20', heure: '09:00', verifie: true }, DATE_DEMO)).rejects.toThrow(/lundi au samedi/i)
    await expect(preparerCommande(db, BRUNO, d.id, { date: '2026-12-21', heure: '09:00', verifie: false }, DATE_DEMO)).rejects.toThrow(/vérifiés/i)
    await expect(preparerCommande(db, BRUNO, d.id, { date: '2026-12-10', heure: '09:00', verifie: true }, DATE_DEMO)).rejects.toThrow(/passée/i)
    const m = await preparerCommande(db, BRUNO, d.id, { date: '2026-12-21', heure: '14:30', verifie: true }, DATE_DEMO)
    expect(m.poseLe!.toLocaleString('fr-FR')).toContain('21/12/2026 14:30')
  })
  test('devis non signé : impossible', async () => {
    const d = await devisDe('Martin')
    await expect(preparerCommande(db, BRUNO, d.id, { date: '2026-12-21', heure: '09:00', verifie: true }, DATE_DEMO)).rejects.toThrow(/signé/i)
  })
})

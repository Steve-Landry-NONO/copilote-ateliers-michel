import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import type { FicheCalculee } from '@/lib/calcul/types'
import { lirePdfDevis } from '@/lib/devis-service'
import { detailDossier } from '@/lib/dossier-detail'
import { actionFiche } from '@/lib/fiche-service'
import { apercuConfirmation, confirmerPrix, ficheFournisseur, suiviPrixFournisseurs } from '@/lib/prix-fournisseurs'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'
import { releveScenario1 } from '../helpers/scenario'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const DATE = new Date('2026-12-18T10:00:00')
beforeAll(async () => { db = await preparerBaseTest('b-prix') }, 120000)
afterAll(async () => { await db?.$disconnect() })

const devisNumero = (n: string) => db.devis.findFirstOrThrow({ where: { numero: n } })

/** Devis issu d'une fiche avec une baie K-Line « prix à confirmer ». */
async function devisAvecBaie() {
  const id = await releveScenario1(db)
  await db.ouvrage.create({ data: { releveId: id, ordre: 2, gammeRef: 'KL-BAIE-XL-16', designation: 'Baie aluminium grande dimension', quantite: 1, largeurCm: 238, hauteurCm: 214, confirme: true } })
  await actionFiche(db, BRUNO, id, { action: 'calculer' }, DATE)
  const f = await actionFiche(db, BRUNO, id, { action: 'valider' }, DATE)
  return db.devis.findUniqueOrThrow({ where: { ficheId: f.id } })
}

describe('confirmation des prix (confirmPrice / reprice8)', () => {
  test('aperçu : une ligne par demande en attente, rien n’est écrit', async () => {
    const d = await devisNumero('DEV-2612-038')
    const a = await apercuConfirmation(db, ANAIS, d.id, {}, DATE_DEMO)
    expect(a.lignes).toHaveLength(1)
    expect(a.lignes[0].fournisseur).toBe('K-Line')
    expect(a.lignes[0].quantite).toBe(1)
    expect(a.lignes[0].puInitialCents).toBeGreaterThan(0)
    expect(a.resultat).toBeNull()
    expect((await db.demandePrix.findFirstOrThrow({ where: { devisId: d.id } })).statut).toBe('ATTENTE')
  })
  test('prix inchangé : prix client conservé', async () => {
    const d = await devisNumero('DEV-2612-038')
    const a = await apercuConfirmation(db, ANAIS, d.id, {}, DATE_DEMO)
    const prix = { [a.lignes[0].demandeId]: a.lignes[0].puInitialCents }
    const r = await confirmerPrix(db, ANAIS, d.id, prix, DATE_DEMO)
    expect(r.resultat.revision).toBe(false)
    expect(r.resultat.decision).toBe('Prix client conservé.')
    expect(r.resultat.ecartTtcCents).toBe(0)
    expect(r.devis.totalTtcCents).toBe(d.totalTtcCents)
    expect(r.devis.version).toBe(1)
    const dp = await db.demandePrix.findFirstOrThrow({ where: { devisId: d.id } })
    expect(dp.statut).toBe('CONFIRME')
    expect(dp.prixConfirmeCents).toBe(a.lignes[0].puInitialCents)
  })
  test('prix nul : refusé', async () => {
    const d = await devisNumero('DEV-2612-037')
    const a = await apercuConfirmation(db, BRUNO, d.id, {}, DATE_DEMO)
    await expect(apercuConfirmation(db, BRUNO, d.id, { [a.lignes[0].demandeId]: 0 }, DATE_DEMO)).rejects.toThrow(/supérieur à zéro/)
  })
  test('hausse au-delà du seuil : nouvelle version à renvoyer (devis sans fiche)', async () => {
    const d = await devisNumero('DEV-2612-037')
    expect(d.statut).toBe('SIGNE')
    const a = await apercuConfirmation(db, BRUNO, d.id, {}, DATE_DEMO)
    const prix = { [a.lignes[0].demandeId]: a.lignes[0].puInitialCents + 50000 }
    const ap = await apercuConfirmation(db, BRUNO, d.id, prix, DATE_DEMO)
    expect(ap.resultat!.ecartHtCents).toBe(50000)
    expect(ap.resultat!.ecartTtcCents).toBe(55000)
    expect(ap.resultat!.nouveauTtcCents).toBe(d.totalTtcCents + 55000)
    expect(ap.resultat!.revision).toBe(true)
    expect(ap.resultat!.decision).toBe('Nouvelle version requise, à renvoyer au client.')
    const r = await confirmerPrix(db, BRUNO, d.id, prix, DATE_DEMO)
    expect(r.devis.version).toBe(2)
    expect(r.devis.statut).toBe('PRET')
    expect(r.devis.totalTtcCents).toBe(d.totalTtcCents + 55000)
    expect(r.devis.totalHtCents).toBe(d.totalHtCents + 50000)
    expect(r.devis.clotureLe).toBeNull()
  })
  test('déjà confirmé : plus rien à confirmer', async () => {
    const d = await devisNumero('DEV-2612-038')
    await expect(confirmerPrix(db, ANAIS, d.id, {}, DATE_DEMO)).rejects.toThrow(/aucun prix/i)
  })
  test('hors portefeuille : introuvable', async () => {
    const d = await devisNumero('DEV-2612-037')
    await expect(apercuConfirmation(db, ANAIS, d.id, {}, DATE_DEMO)).rejects.toThrow(/introuvable/i)
  })

  test('devis avec fiche : petite hausse conservée, la fiche ne change pas', async () => {
    const d = await devisAvecBaie()
    const a = await apercuConfirmation(db, BRUNO, d.id, {}, DATE)
    expect(a.lignes).toHaveLength(1)
    const fiche = (await db.fiche.findUniqueOrThrow({ where: { id: d.ficheId! } })).resultat as unknown as FicheCalculee
    expect(a.lignes[0].puInitialCents).toBe(fiche.lignes.find((l) => l.gammeRef === 'KL-BAIE-XL-16')!.puHtCents)
    const r = await confirmerPrix(db, BRUNO, d.id, { [a.lignes[0].demandeId]: a.lignes[0].puInitialCents + 100 }, DATE)
    expect(r.resultat.revision).toBe(false)
    expect(r.resultat.ecartHtCents).toBe(100)
    expect(r.devis.ficheId).toBe(d.ficheId)
    expect(r.devis.totalTtcCents).toBe(d.totalTtcCents)
  })
  test('devis avec fiche : révision, nouvelle fiche, ancienne version consultable', async () => {
    const d = await devisAvecBaie()
    const a = await apercuConfirmation(db, BRUNO, d.id, {}, DATE)
    const r = await confirmerPrix(db, BRUNO, d.id, { [a.lignes[0].demandeId]: a.lignes[0].puInitialCents + 100000 }, DATE)
    expect(r.resultat.revision).toBe(true)
    expect(r.devis.version).toBe(2)
    expect(r.devis.statut).toBe('PRET')
    expect(r.devis.ficheId).not.toBe(d.ficheId)
    const nouvelle = (await db.fiche.findUniqueOrThrow({ where: { id: r.devis.ficheId! } })).resultat as unknown as FicheCalculee
    expect(nouvelle.totalTtcCents).toBe(r.devis.totalTtcCents)
    expect(nouvelle.totalHtCents).toBe(d.totalHtCents + 100000)
    expect(nouvelle.lignes.find((l) => l.gammeRef === 'KL-BAIE-XL-16')!.puHtCents).toBe(a.lignes[0].puInitialCents + 100000)
    expect(await db.fiche.findUnique({ where: { id: d.ficheId! } })).not.toBeNull()
    const detail = await detailDossier(db, BRUNO, d.contactId, DATE)
    expect(detail.versions).toEqual([{ libelle: 'Version 1', url: `/api/devis/${d.id}/pdf?fiche=${d.ficheId}` }])
    expect(detail.historique.some((h) => h.startsWith('18/12/2026 · Nouvelle version v2 · version précédente'))).toBe(true)
    const pdf = await lirePdfDevis(db, BRUNO, d.id, d.ficheId!)
    expect(pdf.fichier).toBe(`${d.numero}-v1.pdf`)
    expect(pdf.contenu.subarray(0, 4).toString()).toBe('%PDF')
    await expect(lirePdfDevis(db, BRUNO, d.id, 'autre-fiche')).rejects.toThrow(/introuvable/i)
  }, 60000)
})

describe('suivi fournisseurs (vendors8 / supplier8)', () => {
  test('cartes par fournisseur, filtrées par portefeuille', async () => {
    const tous = await suiviPrixFournisseurs(db, BRUNO, DATE_DEMO)
    const kline = tous.find((f) => f.nom === 'K-Line')!
    expect(kline.devis.length).toBeGreaterThanOrEqual(2)
    expect(tous.find((f) => f.nom === 'Deceuninck')!.enAttente).toBe(0)
    const anais = await suiviPrixFournisseurs(db, ANAIS, DATE_DEMO)
    expect(anais.flatMap((f) => f.devis.map((d) => d.client))).toEqual(['Marine Dupont'])
  })
  test('fiche fournisseur : accord, familles, demandes', async () => {
    const f = await db.fournisseur.findFirstOrThrow({ where: { nom: 'K-Line' } })
    const fiche = await ficheFournisseur(db, BRUNO, f.id, DATE_DEMO)
    expect(fiche.accord).toBe('Actif')
    expect(fiche.familles).toContain('Baie aluminium')
    const millet = await db.fournisseur.findFirstOrThrow({ where: { nom: 'Millet Portes & Fenêtres' } })
    expect((await ficheFournisseur(db, BRUNO, millet.id, DATE_DEMO)).accord).toBe('À renouveler')
  })
})

import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { detailDossier } from '@/lib/dossier-detail'
import { changerStatut, marquerEnvoye, messageEnvoi, preparerCommande } from '@/lib/devis-service'
import type { IaProvider } from '@/lib/ia/provider'
import { apercuConfirmation, confirmerPrix } from '@/lib/prix-fournisseurs'
import { noterAppel } from '@/lib/relances'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
beforeAll(async () => { db = await preparerBaseTest('b-dossier') }, 120000)
afterAll(async () => { await db?.$disconnect() })
const contact = (nom: string) => db.contact.findFirstOrThrow({ where: { nom } })

describe('panneau dossier (detail)', () => {
  test('contrôle d’accès : hors portefeuille → introuvable', async () => {
    const c = await contact('Bernard')
    await expect(detailDossier(db, ANAIS, c.id, DATE_DEMO)).rejects.toThrow(/introuvable/i)
  })
  test('devis envoyé échu : état, prix attendu, note danger, historique', async () => {
    const c = await contact('Dupont')
    const d = await detailDossier(db, ANAIS, c.id, DATE_DEMO)
    expect(d.contact.nom).toBe('Marine Dupont')
    expect(d.contact.origine).toBe('Site internet')
    expect(d.responsable).toEqual({ titulaire: 'Anaïs', remplacant: null, retourLe: null })
    expect(d.devis?.numero).toBe('DEV-2612-038')
    expect(d.devis?.version).toBe(1)
    expect(d.etat).toEqual({ texte: 'Devis envoyé', c: 1 })
    expect(d.prix).toEqual({ texte: 'Prix fournisseur attendu · 6 j', c: 0, ecart: null })
    expect(d.action).toEqual({ texte: 'Appeler aujourd’hui · Relancer le fournisseur', danger: true })
    expect(d.ouvrages[0].libelle).toBe('1 × Baie aluminium')
    expect(d.ouvrages[0].reference).toContain('K-Line · KL-BAIE-XL-16')
    expect(d.peutTransferer).toBe(true)
    expect(d.historique.some((h) => h.includes('Devis envoyé'))).toBe(true)
  })
  test('appel noté : visible dans l’historique avec sa note', async () => {
    const c = await contact('Martin')
    const dv = await db.devis.findFirstOrThrow({ where: { contactId: c.id } })
    await noterAppel(db, ANAIS, dv.id, { resultat: 'JOINT', note: 'Rappeler après les fêtes' }, DATE_DEMO)
    const d = await detailDossier(db, ANAIS, c.id, DATE_DEMO)
    expect(d.historique[0]).toBe('17/12/2026 · Anaïs · Joint · Rappeler après les fêtes')
    expect(d.action.danger).toBe(false)
    expect(d.action.texte).toBe('Appeler le 20/12/2026')
  })
  test('refus : motif dans l’historique', async () => {
    const c = await contact('Marchand')
    const dv = await db.devis.findFirstOrThrow({ where: { contactId: c.id } })
    await changerStatut(db, BRUNO, dv.id, { statut: 'REFUSE', motif: 'Concurrence' }, DATE_DEMO)
    const d = await detailDossier(db, BRUNO, c.id, DATE_DEMO)
    expect(d.etat).toEqual({ texte: 'Refusé', c: 3 })
    expect(d.historique.some((h) => h.includes('Refusé · Concurrence'))).toBe(true)
    expect(d.action.texte).toBe('Dossier clôturé')
  })
  test('signé sans prix en attente : préparer la commande, puis pose', async () => {
    const c = await contact('Gaudin')
    let d = await detailDossier(db, ANAIS, c.id, DATE_DEMO)
    expect(d.action.texte).toBe('Préparer la commande')
    await preparerCommande(db, ANAIS, d.devis!.id, { date: '2026-12-21', heure: '09:00', verifie: true }, DATE_DEMO)
    d = await detailDossier(db, ANAIS, c.id, DATE_DEMO)
    expect(d.action.texte).toBe('Pose le 21/12/2026')
    expect(d.devis!.poseLe).not.toBeNull()
  })
  test('signé avec prix en attente : confirmer le prix avant commande', async () => {
    const c = await contact('Bernard')
    const d = await detailDossier(db, NICOLAS, c.id, DATE_DEMO)
    expect(d.prixEnAttente).toBe(true)
    expect(d.action.texte).toBe('Confirmer le prix avant commande')
  })
  test('après révision : v2 à renvoyer, étiquette Révisé', async () => {
    const c = await contact('Bernard')
    const dv = await db.devis.findFirstOrThrow({ where: { contactId: c.id } })
    const a = await apercuConfirmation(db, NICOLAS, dv.id, {}, DATE_DEMO)
    await confirmerPrix(db, NICOLAS, dv.id, { [a.lignes[0].demandeId]: a.lignes[0].puInitialCents + 50000 }, DATE_DEMO)
    const d = await detailDossier(db, NICOLAS, c.id, DATE_DEMO)
    expect(d.devis!.version).toBe(2)
    expect(d.etat.texte).toBe('En préparation')
    expect(d.prix?.texte).toBe('Révisé')
    expect(d.prix?.c).toBe(1)
    expect(d.action.texte).toBe('Envoyer la révision v2')
    expect(d.historique.some((h) => h.includes('Nouvelle version v2'))).toBe(true)
  })
  test('relevé sans devis : reprendre', async () => {
    const c = await contact('Robin')
    const d = await detailDossier(db, NICOLAS, c.id, DATE_DEMO)
    expect(d.devis).toBeNull()
    expect(d.releve?.id).toBeTruthy()
    expect(d.etat).toEqual({ texte: 'En préparation', c: 5 })
  })
  test('commercial : ne peut transférer que ses contacts ; remplacement affiché', async () => {
    const c = await contact('Dupont')
    await db.transfert.create({ data: { atelierId: 'atelier-michel', deUserId: 'anais', versUserId: 'nicolas', debut: new Date('2026-12-16T00:00:00'), fin: new Date('2026-12-19T23:59:59') } })
    const d = await detailDossier(db, NICOLAS, c.id, DATE_DEMO)
    expect(d.responsable).toEqual({ titulaire: 'Anaïs', remplacant: 'Nicolas', retourLe: '20/12/2026' })
    expect(d.peutTransferer).toBe(false)
  })
})

describe('message d’envoi (mail)', () => {
  test('brouillon, objet et destinataire ; envoi simulé', async () => {
    const c = await contact('Bernard')
    const dv = await db.devis.findFirstOrThrow({ where: { contactId: c.id } })
    const panne: IaProvider = { nom: 'gemini', genererJson: async () => { throw new Error('x') } }
    const m = await messageEnvoi(db, NICOLAS, dv.id, { provider: panne })
    expect(m.objet).toBe('Votre devis DEV-2612-037 · v2')
    expect(m.destinataire).toBe('lucas.bernard@exemple.fr')
    expect(m.fichier).toBe('DEV-2612-037-v2.pdf')
    expect(m.texte).toContain('DEV-2612-037')
    const e = await marquerEnvoye(db, NICOLAS, dv.id, DATE_DEMO, m.texte)
    expect(e.statut).toBe('ENVOYE')
  })
})

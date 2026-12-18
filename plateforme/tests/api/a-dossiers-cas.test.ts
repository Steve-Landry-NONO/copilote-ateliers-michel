import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaClient } from '@/generated/prisma/client'
import { briefDuMatin, journee, listerDossiers, type Dossier } from '@/lib/dossiers'
import { DATE_DEMO, preparerBaseTest } from '../helpers/db'

/* Cas qui modifient la base de démo : base de test séparée. */
let db: PrismaClient
const BRUNO = { userId: 'bruno', atelierId: 'atelier-michel', role: 'ADMIN' as const }
const ANAIS = { userId: 'anais', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const NICOLAS = { userId: 'nicolas', atelierId: 'atelier-michel', role: 'COMMERCIAL' as const }
const A = 'atelier-michel'
beforeAll(async () => { db = await preparerBaseTest('a-dossiers-cas') }, 120000)
afterAll(async () => { await db?.$disconnect() })

const jour = (decalage: number, h = 9, m = 0) => { const d = new Date(DATE_DEMO); d.setDate(d.getDate() + decalage); d.setHours(h, m, 0, 0); return d }
const contact = (prenom: string, nom: string, resp = 'bruno', sansSuite = false) =>
  db.contact.create({ data: { atelierId: A, prenom, nom, telephone: '01 99 00 00 99', email: 'x@exemple.fr', adresse: '1 rue Test', ville: 'Angers', responsableId: resp, sansSuite } })
const trouver = (l: Dossier[], nom: string) => l.find((d) => d.nom === nom)

describe('V9 · règles d’étape (cas construits)', () => {
  test('contact « Pas de devis à faire » exclu des listes', async () => {
    await contact('Paul', 'Classé', 'bruno', true)
    expect(trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Paul Classé')).toBeUndefined()
  })

  test('visite passée sans relevé ni devis → Relevé effectué', async () => {
    const c = await contact('Hugo', 'Passé')
    await db.visite.create({ data: { atelierId: A, contactId: c.id, debut: jour(-2, 10), type: 'VISITE', titre: 'Visite' } })
    const d = trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Hugo Passé')!
    expect(d.etapeLibelle).toBe('Relevé effectué')
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b[0].elements.find((e) => e.nom === 'Hugo Passé')?.pastille).toEqual({ texte: 'Depuis 2 j', c: 3 })
  })

  test('visite à venir (demain) → RDV planifié, absente du brief', async () => {
    const c = await contact('Nina', 'Demain')
    await db.visite.create({ data: { atelierId: A, contactId: c.id, debut: jour(1, 14, 15), type: 'VISITE', titre: 'Visite' } })
    const d = trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Nina Demain')!
    expect(d.etapeLibelle).toBe('RDV planifié')
    expect(d.prochaineAction).toBe('Faire le relevé · 18/12/2026 à 14:15')
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b[0].elements.map((e) => e.nom)).not.toContain('Nina Demain')
  })

  test('visite ancienne de 4 jours : pastille « Depuis 4 j » en t4', async () => {
    const c = await contact('Olga', 'Ancienne')
    await db.visite.create({ data: { atelierId: A, contactId: c.id, debut: jour(-4, 10), type: 'VISITE', titre: 'Visite' } })
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b[0].elements.find((e) => e.nom === 'Olga Ancienne')?.pastille).toEqual({ texte: 'Depuis 4 j', c: 4 })
  })

  test('devis PRET → En préparation, onglet Brouillons, brief', async () => {
    const c = await contact('Yves', 'Brouillon')
    await db.devis.create({ data: { atelierId: A, numero: 'DEV-2612-090', contactId: c.id, responsableId: 'bruno', statut: 'PRET', totalHtCents: 100000, totalTtcCents: 110000 } })
    const l = await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO })
    const d = trouver(l, 'Yves Brouillon')!
    expect(d).toMatchObject({ etapeLibelle: 'En préparation', etapeCouleur: 5, prochaineAction: 'Envoyer le devis', aDevis: true })
    expect((await listerDossiers(db, BRUNO, { filtre: 'brouillons', aujourdHui: DATE_DEMO })).map((x) => x.nom)).toEqual(['Yves Brouillon'])
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b[0].elements.find((e) => e.nom === 'Yves Brouillon')).toMatchObject({ detail: 'DEV-2612-090 · Angers' })
  })

  test('révision v2 en brouillon → « Envoyer la révision v2 », section du brief, carte À traiter', async () => {
    const c = await contact('Zoé', 'Révision')
    await db.devis.create({ data: { atelierId: A, numero: 'DEV-2612-091', contactId: c.id, responsableId: 'bruno', statut: 'ENVOYE', totalHtCents: 100000, totalTtcCents: 110000, envoyeLe: jour(-5), creeLe: jour(-6) } })
    await db.devis.create({ data: { atelierId: A, numero: 'DEV-2612-091-V2', contactId: c.id, responsableId: 'bruno', statut: 'PRET', version: 2, totalHtCents: 120000, totalTtcCents: 132000, creeLe: jour(-1) } })
    const d = trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Zoé Révision')!
    expect(d.prochaineAction).toBe('Envoyer la révision v2')
    expect(d.totalTtcCents).toBe(132000)
    const b = await briefDuMatin(db, BRUNO, DATE_DEMO)
    expect(b.at(-1)).toMatchObject({ titre: 'Versions révisées à envoyer', elements: [expect.objectContaining({ nom: 'Zoé Révision' })] })
    // Portée « Bruno » : aucune commande bloquée, la révision passe en tête.
    const j = await journee(db, BRUNO, { responsable: 'bruno', aujourdHui: DATE_DEMO })
    expect(j.aTraiter.premier).toMatchObject({ titre: 'Révision à envoyer', detail: 'Zoé Révision', contactId: c.id, aDevis: true })
    // Portée « Nicolas » : la commande bloquée de Lucas Bernard reste prioritaire.
    expect((await journee(db, NICOLAS, { aujourdHui: DATE_DEMO })).aTraiter.premier.titre).toBe('Commande bloquée')
  })

  test('pose planifiée → « Pose le … »', async () => {
    const c = await contact('Marc', 'Pose')
    await db.devis.create({ data: { atelierId: A, numero: 'DEV-2612-092', contactId: c.id, responsableId: 'bruno', statut: 'SIGNE', totalHtCents: 100000, totalTtcCents: 110000, envoyeLe: jour(-9), poseLe: jour(20) } })
    expect(trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Marc Pose')!.prochaineAction).toBe('Pose le 06/01/2027')
  })

  test('prix confirmé : « Confirmé » (v1) ou « Révisé » (v2)', async () => {
    const c = await contact('Lina', 'Confirmée')
    const dv = await db.devis.create({ data: { atelierId: A, numero: 'DEV-2612-093', contactId: c.id, responsableId: 'bruno', statut: 'ENVOYE', totalHtCents: 100000, totalTtcCents: 110000, envoyeLe: jour(-3) } })
    const f = await db.fournisseur.findFirstOrThrow({ where: { atelierId: A } })
    await db.demandePrix.create({ data: { atelierId: A, devisId: dv.id, fournisseurId: f.id, gammeRef: 'X', designation: 'X', demandeLe: jour(-3), delaiJours: 3, statut: 'CONFIRME', prixConfirmeCents: 5000, confirmeLe: jour(-1) } })
    const d = trouver(await listerDossiers(db, BRUNO, { aujourdHui: DATE_DEMO }), 'Lina Confirmée')!
    expect(d.prix).toEqual({ texte: 'Confirmé', c: 2 })
    expect(d.prixEnAttente).toBe(false)
    expect(d.prochaineAction).toBe('Suivre le client')
  })
})

describe('V9 · remplacement (Transfert)', () => {
  test('ownership « Nicolas · remplacement », titulaire, retour ; portée par responsable actuel', async () => {
    const quand = new Date('2027-01-12T09:00:00+01:00')
    await db.transfert.create({ data: { atelierId: A, deUserId: 'anais', versUserId: 'nicolas', debut: new Date('2027-01-10T00:00:00+01:00'), fin: new Date('2027-01-15T23:59:00+01:00') } })
    const l = await listerDossiers(db, BRUNO, { aujourdHui: quand })
    const d = trouver(l, 'Marine Dupont')!
    expect(d.responsabilite).toMatchObject({ titulaire: 'Anaïs', actuel: 'Nicolas', actuelId: 'nicolas', remplacement: true })
    expect(d.responsabilite.retourLe?.toLocaleDateString('fr-FR')).toBe('16/01/2027')
    expect(await listerDossiers(db, BRUNO, { responsable: 'nicolas', aujourdHui: quand })).toHaveLength(9)
    expect(await listerDossiers(db, BRUNO, { responsable: 'anais', aujourdHui: quand })).toHaveLength(0)
    expect(await listerDossiers(db, NICOLAS, { aujourdHui: quand })).toHaveLength(9)
    expect(await listerDossiers(db, ANAIS, { aujourdHui: quand })).toHaveLength(0)
  })

  test('remplacement limité à certains contacts (contactIds)', async () => {
    const quand = new Date('2027-02-12T09:00:00+01:00')
    const dupont = await db.contact.findFirstOrThrow({ where: { nom: 'Dupont' } })
    await db.transfert.create({ data: { atelierId: A, deUserId: 'anais', versUserId: 'bruno', debut: new Date('2027-02-10T00:00:00+01:00'), fin: new Date('2027-02-15T23:59:00+01:00'), contactIds: JSON.stringify([dupont.id]) } })
    const l = await listerDossiers(db, BRUNO, { aujourdHui: quand })
    expect(trouver(l, 'Marine Dupont')!.responsabilite).toMatchObject({ actuel: 'Bruno', remplacement: true })
    expect(trouver(l, 'Claire Martin')!.responsabilite).toMatchObject({ actuel: 'Anaïs', remplacement: false })
  })

  test('remplacement interrompu : plus de remplaçant', async () => {
    const quand = new Date('2027-03-12T09:00:00+01:00')
    await db.transfert.create({ data: { atelierId: A, deUserId: 'anais', versUserId: 'nicolas', debut: new Date('2027-03-10T00:00:00+01:00'), fin: new Date('2027-03-15T23:59:00+01:00'), interrompuLe: new Date('2027-03-11T10:00:00+01:00'), interrompuPar: 'bruno' } })
    const d = trouver(await listerDossiers(db, BRUNO, { aujourdHui: quand }), 'Marine Dupont')!
    expect(d.responsabilite.remplacement).toBe(false)
  })
})
